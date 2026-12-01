/* Lenfoz OS core: storage, accounts, i18n, window manager, shell, networking. */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isMobile = () => window.matchMedia('(max-width:700px)').matches;

/* ---------- storage ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Storage full', 'Free some space in Photos or Notes.'); } },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
let USER = null; // username, or 'guest'
const US = {
  get: (k, d) => LS.get('lz:' + USER + ':' + k, d),
  set: (k, v) => LS.set('lz:' + USER + ':' + k, v)
};

/* IndexedDB for photos (too big for localStorage) */
const IDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('lenfoz-os', 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore('photos', { keyPath: 'id' }); s.createIndex('user', 'user'); };
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async all() {
    const db = await this.open();
    return new Promise(res => {
      const out = [];
      const req = db.transaction('photos').objectStore('photos').index('user').openCursor(IDBKeyRange.only(USER), 'prev');
      req.onsuccess = () => { const c = req.result; if (c) { out.push(c.value); c.continue(); } else res(out.sort((a, b) => b.ts - a.ts)); };
      req.onerror = () => res(out);
    });
  },
  async put(p) { const db = await this.open(); return new Promise(res => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').put(p); tx.oncomplete = res; }); },
  async del(id) { const db = await this.open(); return new Promise(res => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').delete(id); tx.oncomplete = res; }); },
  async clearUser() { for (const p of await this.all()) await this.del(p.id); }
};
async function savePhoto(dataUrl, name) {
  await IDB.put({ id: uid(), user: USER, ts: Date.now(), name: name || 'photo', src: dataUrl });
  bus.emit('photos');
}

function artifactNoteHTML(what) {
  if (!window.LZ || !LZ.artifact) return '';
  return `<div class="card small" style="margin:10px;border-color:var(--warn)"><b>Full version only.</b> This preview runs inside Claude, which blocks ${esc(what)}. Open Lenfoz OS from your own website to use it.</div>`;
}

/* ---------- event bus ---------- */
const bus = {
  h: {},
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); return () => this.off(e, f); },
  off(e, f) { this.h[e] = (this.h[e] || []).filter(x => x !== f); },
  emit(e, d) { (this.h[e] || []).slice().forEach(f => { try { f(d); } catch (err) { console.error(err); } }); }
};

/* ---------- i18n ---------- */
let LANG = LS.get('lz:lang', null) || (navigator.language || 'en').slice(0, 2);
if (!I18N[LANG]) LANG = 'en';
const t = k => (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;
function setLang(l) {
  LANG = I18N[l] ? l : 'en';
  LS.set('lz:lang', LANG);
  if (USER) US.set('lang', LANG);
  document.documentElement.lang = LANG;
  applyI18nStatic();
  if (USER) { renderDesktop(); renderTaskbar(); WM.retitle(); }
  bus.emit('lang');
}
function applyI18nStatic(root = document) {
  $$('[data-i18n]', root).forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-ph]', root).forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
}

/* ---------- toasts ---------- */
function toast(title, text, onClick) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<div><b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}</div>`;
  el.onclick = () => { el.remove(); onClick && onClick(); };
  box.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

function modal(html, onMount) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal">${html}</div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('pointerdown', e => { if (e.target === ov) close(); });
  onMount && onMount(ov.firstElementChild, close);
  return close;
}
function prompt2(title, fields, onOk) {
  modal(`<h3>${esc(title)}</h3>${fields.map((f, i) => `<label class="field">${esc(f.label)}<input class="input" data-i="${i}" value="${esc(f.value || '')}" ${f.type ? `type="${f.type}"` : ''} placeholder="${esc(f.ph || '')}"></label>`).join('')}
    <div class="row" style="justify-content:flex-end"><button class="btn" data-x>${t('cancel')}</button><button class="btn primary" data-ok>${t('save')}</button></div>`,
  (m, close) => {
    const first = $('input', m); first && first.focus();
    $('[data-x]', m).onclick = close;
    const ok = () => { const vals = $$('input', m).map(i => i.value.trim()); if (onOk(vals) !== false) close(); };
    $('[data-ok]', m).onclick = ok;
    m.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  });
}

/* ---------- sounds ---------- */
let AC = null;
function audio() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
function beep(freq = 660, dur = 0.12, type = 'sine', vol = 0.15, when = 0) {
  try {
    const a = audio(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + when + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + when); o.stop(a.currentTime + when + dur + 0.02);
  } catch {}
}

/* ---------- accounts (Lenfoz) ---------- */
async function hashPw(pw, salt) {
  const data = new TextEncoder().encode(salt + ':' + pw);
  if (crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0; for (const b of data) h = (h * 31 + b) | 0; return 'x' + h; // fallback for insecure http contexts
}
const AVATAR_COLORS = ['#4f8cff', '#9b5cff', '#ff5c8a', '#2fbf71', '#ff8a3d', '#16b8c9', '#e04f5f', '#7a7f8c'];
const Accounts = {
  all() { return LS.get('lz:accounts', {}); },
  save(a) { LS.set('lz:accounts', a); },
  async create(username, name, pw) {
    const all = this.all();
    if (all[username]) throw t('err_taken');
    const salt = uid();
    all[username] = { name, salt, hash: await hashPw(pw, salt), color: AVATAR_COLORS[Object.keys(all).length % AVATAR_COLORS.length], created: Date.now(), number: newNumber() };
    this.save(all);
  },
  async check(username, pw) {
    const a = this.all()[username];
    return !!a && a.hash === await hashPw(pw, a.salt);
  },
  profile() {
    if (USER === 'guest') {
      let g = LS.get('lz:guest', null);
      if (!g) { g = { name: 'Guest', color: '#7a7f8c', number: newNumber() }; LS.set('lz:guest', g); }
      return g;
    }
    return this.all()[USER] || { name: USER, color: '#4f8cff', number: newNumber() };
  },
  update(patch) {
    if (USER === 'guest') { LS.set('lz:guest', { ...this.profile(), ...patch }); return; }
    const all = this.all(); all[USER] = { ...all[USER], ...patch }; this.save(all);
  },
  remove(username) { const all = this.all(); delete all[username]; this.save(all); }
};
function newNumber() { let n = ''; for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10); return (n[0] === '0' ? '7' : '') + n.slice(n[0] === '0' ? 1 : 0); }
function avatarHTML(p, size = 34) {
  return `<span class="avatar" style="background:${esc(p.color)};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px">${esc((p.name || '?').trim().charAt(0).toUpperCase())}</span>`;
}

/* ---------- app registry ---------- */
const APPS = {}; // id -> {name, icon, color, render, w, h, store?, cat?, desc?, single?}
function registerApp(id, def) { APPS[id] = { id, w: 760, h: 520, single: true, ...def }; }
function appName(a) { return a.custom ? a.name : t(a.name); }
function installedIds() {
  const inst = US.get('installed', []);
  const sys = Object.values(APPS).filter(a => !a.store).map(a => a.id);
  const custom = US.get('custom', []).map(c => 'c_' + c.id);
  return [...sys, ...inst.filter(id => APPS[id]), ...custom];
}
function getApp(id) {
  if (id.startsWith('c_')) {
    const c = US.get('custom', []).find(x => 'c_' + x.id === id);
    if (!c) return null;
    return { id, custom: true, name: c.name, icon: c.icon || '★', color: c.color || '#4f8cff', w: 700, h: 500, single: true, render: (body) => runCustomApp(body, c) };
  }
  return APPS[id];
}
function iconHTML(a, cls = '') {
  return `<span class="aicon ${cls}" style="background:${esc(a.color)}">${esc(a.icon)}</span>`;
}
function runCustomApp(body, c) {
  body.classList.add('noscroll');
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-pointer-lock');
  f.style.cssText = 'width:100%;height:100%;border:0;background:#fff;display:block';
  f.srcdoc = c.html;
  body.appendChild(f);
}

/* ---------- window manager ---------- */
const WM = {
  wins: [], z: 10, cascade: 0,
  open(id, opts = {}) {
    const app = getApp(id);
    if (!app) return;
    closeLauncher();
    if (app.single && !opts.multi) {
      const ex = this.wins.find(w => w.appId === id);
      if (ex) { this.restore(ex); if (opts.args) bus.emit('args:' + id, opts.args); return ex; }
    }
    const area = $('#windows').getBoundingClientRect();
    const w = Math.min(opts.w || app.w, area.width - 20), h = Math.min(opts.h || app.h, area.height - 20);
    const off = (this.cascade++ % 6) * 28;
    const x = clamp((area.width - w) / 2 - 80 + off, 0, area.width - w);
    const y = clamp((area.height - h) / 2 - 40 + off, 0, area.height - h);
    const el = document.createElement('section');
    el.className = 'win';
    el.setAttribute('role', 'dialog');
    el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    el.innerHTML = `<header class="win-bar">${iconHTML(app, 'sm')}<div class="win-title"></div>
      <div class="win-btns">
        <button class="mn" aria-label="Minimize"><svg viewBox="0 0 16 16"><path d="M3 8h10"/></svg></button>
        <button class="mx" aria-label="Maximize"><svg viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" rx="1.5"/></svg></button>
        <button class="x" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
      </div></header><div class="win-body"></div><div class="win-shield"></div><div class="win-rs"></div>`;
    $('#windows').appendChild(el);
    const win = { id: uid(), appId: id, app, el, body: $('.win-body', el), cleanups: [], title: opts.title || null };
    win.onClose = f => win.cleanups.push(f);
    win.setTitle = s => { win.title = s; $('.win-title', el).textContent = s; };
    win.setTitle(opts.title || appName(app));
    this.wins.push(win);
    if (isMobile() || opts.max) el.classList.add('max');
    if (isMobile()) { try { history.pushState({ lzwin: win.id }, ''); win.pushed = true; } catch {} }
    this.bind(win);
    this.focus(win);
    try { app.render(win.body, win, opts.args); } catch (e) { console.error(e); win.body.innerHTML = `<div class="empty">Error: ${esc(e.message)}</div>`; }
    renderTaskbar();
    return win;
  },
  bind(win) {
    const el = win.el, bar = $('.win-bar', el);
    el.addEventListener('pointerdown', () => this.focus(win), true);
    $('.x', el).onclick = () => this.close(win);
    $('.mn', el).onclick = () => this.minimize(win);
    $('.mx', el).onclick = () => this.toggleMax(win);
    bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) this.toggleMax(win); });
    const drag = (e, mode) => {
      if (e.button !== 0 || (mode === 'move' && e.target.closest('button'))) return;
      if (isMobile()) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, r = el.getBoundingClientRect(), area = $('#windows').getBoundingClientRect();
      if (mode === 'move' && el.classList.contains('max')) {
        el.classList.remove('max');
      }
      const ox = r.left - area.left, oy = r.top - area.top;
      document.body.classList.add('dragging');
      const mv = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (mode === 'move') {
          el.style.left = clamp(ox + dx, -r.width + 80, area.width - 80) + 'px';
          el.style.top = clamp(oy + dy, 0, area.height - 42) + 'px';
        } else {
          el.style.width = Math.max(280, r.width + dx) + 'px';
          el.style.height = Math.max(200, r.height + dy) + 'px';
        }
      };
      const up = () => { document.body.classList.remove('dragging'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); bus.emit('resize:' + win.id); };
      window.addEventListener('pointermove', mv);
      window.addEventListener('pointerup', up);
    };
    bar.addEventListener('pointerdown', e => drag(e, 'move'));
    $('.win-rs', el).addEventListener('pointerdown', e => drag(e, 'size'));
  },
  focus(win) {
    this.wins.forEach(w => w.el.classList.toggle('focused', w === win));
    win.el.style.zIndex = ++this.z;
    this.active = win;
    $$('.tb-app').forEach(b => b.classList.toggle('active', b.dataset.win === win.id && !win.el.classList.contains('min')));
  },
  close(win, fromBack) {
    if (win.pushed && !fromBack) { MobileBack.skip++; try { history.back(); } catch { MobileBack.skip--; } }
    win.cleanups.forEach(f => { try { f(); } catch (e) { console.error(e); } });
    win.el.classList.add('closing');
    setTimeout(() => win.el.remove(), 140);
    this.wins = this.wins.filter(w => w !== win);
    const top = this.wins.filter(w => !w.el.classList.contains('min')).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
    if (top) this.focus(top);
    renderTaskbar();
  },
  topVisible() { return this.wins.filter(w => !w.el.classList.contains('min')).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; },
  home() { this.wins.forEach(w => w.el.classList.add('min')); this.active = null; closeLauncher(); renderTaskbar(); },
  minimize(win) { win.el.classList.add('min'); this.active = null; renderTaskbar(); },
  restore(win) { win.el.classList.remove('min'); this.focus(win); renderTaskbar(); },
  toggleMax(win) { if (isMobile()) return; win.el.classList.toggle('max'); bus.emit('resize:' + win.id); },
  closeAll() { this.wins.slice().forEach(w => this.close(w)); },
  retitle() { this.wins.forEach(w => { if (!w.app.custom) w.setTitle(appName(w.app)); }); }
};
const openApp = (id, opts) => WM.open(id, opts);
const MobileBack = { skip: 0 };
window.addEventListener('popstate', () => {
  if (MobileBack.skip > 0) { MobileBack.skip--; return; }
  if ($('#launcher')) return closeLauncher();
  const ov = $('.ph-view'); if (ov) return ov.remove();
  const top = WM.topVisible();
  if (top) WM.close(top, true);
});

/* ---------- shell ---------- */
function renderDesktop() {
  const d = $('#desktop');
  d.innerHTML = installedIds().map(id => { const a = getApp(id); return a ? `<button class="dicon" data-app="${esc(id)}">${iconHTML(a)}<span class="lbl">${esc(appName(a))}</span></button>` : ''; }).join('');
}
function renderTaskbar() {
  const box = $('#tb-apps');
  if (!box) return;
  box.innerHTML = WM.wins.map(w => `<button class="tb-app ${WM.active === w && !w.el.classList.contains('min') ? 'active' : ''}" data-win="${w.id}" title="${esc(w.title)}">${iconHTML(w.app, 'sm')}<span class="t">${esc(w.title)}</span></button>`).join('');
  const p = Accounts.profile();
  $('#tb-user').innerHTML = avatarHTML(p, 26);
  $('#tb-lang').textContent = LANG.toUpperCase();
}
function tickClock() {
  const el = $('#tb-clock'); if (!el) return;
  const d = new Date();
  el.innerHTML = `<div>${d.toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit' })}</div><div class="d muted">${d.toLocaleDateString(LANG, { day: 'numeric', month: 'short' })}</div>`;
}
function openLauncher() {
  if ($('#launcher')) return closeLauncher();
  const p = Accounts.profile();
  const el = document.createElement('div');
  el.id = 'launcher';
  el.innerHTML = `<div class="ln-search"><input class="input" placeholder="${esc(t('search_apps'))}" aria-label="${esc(t('search_apps'))}"></div>
    <div class="ln-grid"></div>
    <div class="ln-foot">${avatarHTML(p)}<div class="grow"><b>${esc(p.name)}</b><div class="small muted">${USER === 'guest' ? t('guest') : '@' + esc(USER)}</div></div>
      <button class="btn sm" data-a="lock">${t('lock')}</button><button class="btn sm" data-a="out">${t('sign_out')}</button></div>`;
  document.body.appendChild(el);
  const grid = $('.ln-grid', el), inp = $('input', el);
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    grid.innerHTML = installedIds().map(getApp).filter(a => a && appName(a).toLowerCase().includes(q))
      .sort((a, b) => appName(a).localeCompare(appName(b)))
      .map(a => `<button class="dicon" data-app="${esc(a.id)}">${iconHTML(a)}<span class="lbl">${esc(appName(a))}</span></button>`).join('');
  };
  draw();
  inp.oninput = draw;
  inp.onkeydown = e => { if (e.key === 'Enter') { const b = $('[data-app]', grid); b && openApp(b.dataset.app); } if (e.key === 'Escape') closeLauncher(); };
  grid.onclick = e => { const b = e.target.closest('[data-app]'); if (b) openApp(b.dataset.app); };
  $('[data-a=lock]', el).onclick = () => { closeLauncher(); lockScreen(); };
  $('[data-a=out]', el).onclick = () => { closeLauncher(); signOut(); };
  if (!isMobile()) inp.focus();
}
function closeLauncher() { const l = $('#launcher'); if (l) l.remove(); }

function ctxMenu(x, y, items) {
  $$('.ctx').forEach(c => c.remove());
  const m = document.createElement('div');
  m.className = 'ctx';
  m.innerHTML = items.map((it, i) => `<button data-i="${i}">${esc(it[0])}</button>`).join('');
  document.body.appendChild(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px';
  m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (b) { m.remove(); items[b.dataset.i][1](); } };
  setTimeout(() => document.addEventListener('pointerdown', function h(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', h); } }), 0);
}

/* ---------- wallpaper + theme ---------- */
const WALLPAPERS = [
  { id: 'aurora', css: 'radial-gradient(at 20% 20%,#3b5bdb 0,transparent 50%),radial-gradient(at 80% 30%,#9c36b5 0,transparent 50%),radial-gradient(at 50% 90%,#0ca678 0,transparent 55%),#0b1020' },
  { id: 'sunset', css: 'linear-gradient(160deg,#ff7e5f,#feb47b 45%,#6a5acd)' },
  { id: 'ocean', css: 'linear-gradient(180deg,#0f2027,#203a43 50%,#2c5364)' },
  { id: 'mint', css: 'linear-gradient(135deg,#43cea2,#185a9d)' },
  { id: 'candy', css: 'linear-gradient(135deg,#f093fb,#f5576c)' },
  { id: 'night', css: 'radial-gradient(ellipse at bottom,#1b2735 0,#090a0f 100%)' }
];
function wallpaperCSS(w) {
  if (!w) return WALLPAPERS[0].css;
  if (w.type === 'img') return `center/cover no-repeat url("${w.src.replace(/"/g, '%22')}")`;
  if (w.type === 'css') return w.css;
  const p = [...WALLPAPERS, ...(window.EXTRA_WALLPAPERS || [])].find(x => x.id === w.id);
  return p ? p.css : WALLPAPERS[0].css;
}
function applyWallpaper() {
  const w = USER ? US.get('wallpaper', { id: 'aurora' }) : LS.get('lz:lastwp', { id: 'aurora' });
  $('#wallpaper').style.background = wallpaperCSS(w);
}
function setWallpaper(w) { US.set('wallpaper', w); LS.set('lz:lastwp', w.type === 'img' && w.src.length > 200000 ? { id: 'aurora' } : w); applyWallpaper(); }
function applyTheme() {
  const th = USER ? US.get('theme', 'dark') : 'dark';
  document.documentElement.dataset.theme = th;
  document.documentElement.style.setProperty('--accent', USER ? US.get('accent', '#4f8cff') : '#4f8cff');
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = th === 'light' ? '#e9eef6' : '#0d1117';
}

/* ---------- networking for Phone + Messages (PeerJS, peer to peer) ---------- */
const Net = {
  peer: null, status: 'offline', conns: {}, starting: null,
  idFor: num => 'lenfoz-os-' + String(num).replace(/\D/g, ''),
  myNumber: () => Accounts.profile().number,
  setStatus(s) { this.status = s; const d = $('#tb-net'); if (d) { d.className = 'net-dot ' + (s === 'online' ? 'on' : s === 'error' ? 'err' : ''); d.title = t(s === 'online' ? 'online' : s === 'connecting' ? 'connecting' : 'offline'); } bus.emit('net', s); },
  loadLib() {
    if (window.Peer) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  },
  async start() {
    if (this.peer && !this.peer.destroyed) return;
    if (!US.get('netOn', true) || LZ.artifact) return;
    if (this.starting) return this.starting;
    this.setStatus('connecting');
    this.starting = (async () => {
      try { await this.loadLib(); } catch { this.setStatus('error'); this.starting = null; return; }
      const peer = new Peer(this.idFor(this.myNumber()), { debug: 0 });
      this.peer = peer;
      peer.on('open', () => this.setStatus('online'));
      peer.on('connection', c => this.bindConn(c));
      peer.on('call', call => Phone.incoming(call));
      peer.on('disconnected', () => { this.setStatus('connecting'); setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 2000); });
      peer.on('close', () => this.setStatus('offline'));
      peer.on('error', e => {
        if (e.type === 'peer-unavailable') { bus.emit('peer-unavailable', e.message); return; }
        if (e.type === 'unavailable-id') { this.setStatus('error'); toast('Lenfoz', 'This number is already online in another tab.'); return; }
        if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') this.setStatus('error');
      });
      this.starting = null;
    })();
    return this.starting;
  },
  stop() { if (this.peer) { this.peer.destroy(); this.peer = null; } this.conns = {}; this.setStatus('offline'); },
  bindConn(c) {
    const num = c.peer.replace('lenfoz-os-', '');
    this.conns[num] = c;
    c.on('data', d => this.onData(num, d));
    c.on('close', () => { if (this.conns[num] === c) delete this.conns[num]; });
    c.on('error', () => { if (this.conns[num] === c) delete this.conns[num]; });
  },
  conn(num) {
    num = String(num).replace(/\D/g, '');
    const ex = this.conns[num];
    if (ex && ex.open) return Promise.resolve(ex);
    return new Promise((res, rej) => {
      if (!this.peer || this.status !== 'online') return rej(new Error('offline'));
      const c = this.peer.connect(this.idFor(num), { reliable: true });
      let done = false;
      const fail = () => { if (!done) { done = true; off(); rej(new Error('unavailable')); } };
      const off = bus.on('peer-unavailable', msg => { if (String(msg).includes(this.idFor(num))) fail(); });
      const tm = setTimeout(fail, 9000);
      c.on('open', () => { if (done) return; done = true; clearTimeout(tm); off(); this.bindConn(c); res(c); });
      c.on('error', fail);
    });
  },
  waitOnline(ms = 8000) {
    if (this.status === 'online') return Promise.resolve();
    return new Promise(res => { const off = bus.on('net', s => { if (s === 'online') { off(); clearTimeout(tm); res(); } }); const tm = setTimeout(() => { off(); res(); }, ms); });
  },
  async send(num, msg) { await this.start(); await this.waitOnline(); const c = await this.conn(num); c.send({ ...msg, from: this.myNumber(), name: Accounts.profile().name }); },
  onData(num, d) {
    if (!d || typeof d !== 'object') return;
    if (d.type === 'sms') Messages.receive(num, d);
    else if (d.type === 'decline' || d.type === 'cancel') Phone.remoteEnded(d.type);
  }
};

/* ---------- login / session ---------- */
function showLogin(lockUser) {
  closeLauncher();
  const L = $('#login');
  L.hidden = false;
  const accounts = Accounts.all();
  let mode = lockUser ? 'signin' : (Object.keys(accounts).length ? 'signin' : 'create');
  const draw = () => {
    const names = Object.keys(Accounts.all());
    L.innerHTML = `<form class="login-card" autocomplete="on">
      <div class="login-head"><div class="logo-mark">L</div><h1>${t('welcome')}</h1><p>${t('signin_sub')}</p></div>
      ${lockUser ? '' : `<div class="seg" role="tablist"><button type="button" data-m="signin" class="${mode === 'signin' ? 'on' : ''}">${t('signin')}</button><button type="button" data-m="create" class="${mode === 'create' ? 'on' : ''}">${t('create')}</button></div>`}
      ${mode === 'signin' && !lockUser && names.length ? `<div class="acct-list">${names.slice(0, 4).map(n => `<button type="button" class="acct-pill" data-u="${esc(n)}">${avatarHTML(Accounts.all()[n], 28)}<span class="grow">${esc(Accounts.all()[n].name)}<span class="small muted"> @${esc(n)}</span></span></button>`).join('')}</div>` : ''}
      ${mode === 'create' ? `<label class="field">${t('display_name')}<input class="input" name="name" autocomplete="name" maxlength="30"></label>` : ''}
      <label class="field">${t('username')}<input class="input" name="user" autocomplete="username" autocapitalize="off" maxlength="20" value="${esc(lockUser || '')}" ${lockUser ? 'readonly' : ''}></label>
      <label class="field">${t('password')}<input class="input" name="pw" type="password" autocomplete="${mode === 'create' ? 'new-password' : 'current-password'}"></label>
      <div class="login-msg" role="alert"></div>
      <button class="btn primary block" type="submit">${mode === 'create' ? t('create') : t('signin')}</button>
      ${lockUser ? `<button class="btn ghost block" type="button" data-a="switch">${t('sign_out')}</button>` : `<button class="btn ghost block" type="button" data-a="guest">${t('guest')}</button>`}
      <div class="login-foot"><span>${t('local_note')}</span>
        <select class="input" style="width:auto;padding:6px 8px" aria-label="${t('set_language')}">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === LANG ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    </form>`;
    const f = $('form', L), msg = $('.login-msg', L);
    $$('[data-m]', L).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    $$('[data-u]', L).forEach(b => b.onclick = () => { f.user.value = b.dataset.u; f.pw.focus(); });
    $('select', L).onchange = e => { setLang(e.target.value); draw(); };
    const g = $('[data-a=guest]', L); if (g) g.onclick = () => startSession('guest');
    const sw = $('[data-a=switch]', L); if (sw) sw.onclick = () => signOut();
    f.onsubmit = async e => {
      e.preventDefault();
      const user = f.user.value.trim().toLowerCase(), pw = f.pw.value, name = f.name ? f.name.value.trim() : '';
      if (!user || !pw || (mode === 'create' && !name)) { msg.textContent = t('err_fill'); return; }
      if (!/^[a-z0-9_]{3,20}$/.test(user)) { msg.textContent = t('err_user'); return; }
      if (mode === 'create') {
        if (pw.length < 4) { msg.textContent = t('err_short'); return; }
        try { await Accounts.create(user, name, pw); } catch (err) { msg.textContent = err; return; }
        startSession(user);
      } else {
        if (await Accounts.check(user, pw)) startSession(user);
        else { msg.textContent = t('err_wrong'); f.pw.value = ''; f.pw.focus(); }
      }
    };
    const first = lockUser ? f.pw : (f.name || f.user);
    if (!isMobile()) setTimeout(() => first.focus(), 50);
  };
  draw();
}
function lockScreen() { if (USER === 'guest') return signOut(); showLogin(USER); }
function startSession(user) {
  const wasSame = USER === user;
  USER = user;
  LS.set('lz:session', user);
  const l = US.get('lang', null); if (l && l !== LANG) setLang(l); else document.documentElement.lang = LANG;
  $('#login').hidden = true;
  $('#login').innerHTML = '';
  applyTheme(); applyWallpaper();
  if (!wasSame) { WM.closeAll(); }
  $('#shell').hidden = false;
  renderDesktop(); renderTaskbar(); tickClock();
  Net.stop(); Net.start();
  bus.emit('session');
  if (!US.get('welcomed', false)) { US.set('welcomed', true); setTimeout(() => toast(t('welcome'), Accounts.profile().name), 500); }
}
function signOut() {
  WM.closeAll(); Net.stop();
  LS.del('lz:session');
  USER = null;
  $('#shell').hidden = true;
  applyTheme(); applyWallpaper();
  showLogin();
}

/* ---------- PWA ---------- */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; bus.emit('installable'); });
window.addEventListener('appinstalled', () => { installEvt = null; bus.emit('installable'); toast('Lenfoz OS', t('install_done')); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
async function promptInstall() { if (!installEvt) return false; installEvt.prompt(); await installEvt.userChoice; installEvt = null; bus.emit('installable'); return true; }
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !LZ.artifact) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------- boot ---------- */
function boot() {
  document.documentElement.lang = LANG;
  applyTheme(); applyWallpaper();
  $('#desktop').addEventListener('click', e => { const b = e.target.closest('[data-app]'); if (b) openApp(b.dataset.app); });
  $('#desktop').addEventListener('contextmenu', e => {
    e.preventDefault();
    const b = e.target.closest('[data-app]');
    if (b) {
      const id = b.dataset.app, a = getApp(id);
      const items = [[t('open'), () => openApp(id)]];
      if (a.store || a.custom) items.push([t('uninstall'), () => uninstallApp(id)]);
      ctxMenu(e.clientX, e.clientY, items);
    } else {
      ctxMenu(e.clientX, e.clientY, [[t('desktop_wallpaper'), () => openApp(US.get('installed', []).includes('wallpapers') ? 'wallpapers' : 'settings', { args: 'appearance' })], [t('desktop_settings'), () => openApp('settings')], [t('desktop_refresh'), renderDesktop]]);
    }
  });
  $('#tb-start').onclick = openLauncher;
  $('#tb-home').onclick = () => WM.home();
  let lp = null, lpFired = false;
  $('#desktop').addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    lpFired = false;
    const x = e.clientX, y = e.clientY, tgt = e.target;
    lp = setTimeout(() => { lpFired = true; tgt.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y })); }, 550);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => $('#desktop').addEventListener(ev, e => { if (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(lp); }));
  $('#desktop').addEventListener('click', e => { if (lpFired) { e.stopImmediatePropagation(); lpFired = false; } }, true);
  $('#tb-apps').onclick = e => {
    const b = e.target.closest('[data-win]'); if (!b) return;
    const w = WM.wins.find(x => x.id === b.dataset.win); if (!w) return;
    if (w.el.classList.contains('min')) WM.restore(w); else if (WM.active === w) WM.minimize(w); else WM.focus(w);
  };
  $('#tb-user').onclick = () => openApp('settings', { args: 'account' });
  $('#tb-lang').onclick = () => openApp('settings', { args: 'language' });
  $('#tb-netbtn').onclick = () => openApp('settings', { args: 'network' });
  document.addEventListener('pointerdown', e => { const l = $('#launcher'); if (l && !l.contains(e.target) && !e.target.closest('#tb-start')) closeLauncher(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLauncher();
    if ((e.metaKey || e.ctrlKey) && e.key === ' ' && USER) { e.preventDefault(); openLauncher(); }
  });
  window.addEventListener('resize', () => { if (isMobile()) WM.wins.forEach(w => w.el.classList.add('max')); });
  setInterval(tickClock, 10000);
  applyI18nStatic();

  setTimeout(() => {
    $('#boot').classList.add('gone');
    const s = LS.get('lz:session', null);
    if (s && (s === 'guest' || Accounts.all()[s])) startSession(s); else showLogin();
    const p = new URLSearchParams(location.search).get('app');
    if (p && USER) setTimeout(() => openApp(p), 300);
  }, 700);
}
