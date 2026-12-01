/* Lenfoz OS built-in apps. */
'use strict';

/* ================= Browser ================= */
registerApp('browser', {
  name: 'app_browser', icon: '🌐', color: 'linear-gradient(135deg,#3a8dff,#1b5fd6)', w: 960, h: 640, single: false,
  render(body, win, args) {
    body.classList.add('noscroll');
    body.innerHTML = `<div class="br">
      <div class="br-bar">
        <button class="btn ghost" data-a="back" aria-label="${t('back')}">‹</button>
        <button class="btn ghost" data-a="fwd" aria-label="Forward">›</button>
        <button class="btn ghost" data-a="reload" aria-label="Reload">⟳</button>
        <button class="btn ghost" data-a="home" aria-label="Home">⌂</button>
        <form><input class="input br-url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="${esc(t('br_home'))}"></form>
      </div>
      <div class="br-note" hidden><span class="grow">${t('br_note')}</span><button class="btn sm ghost" data-a="hide">✕</button></div>
      <div class="br-view"><iframe referrerpolicy="no-referrer" allow="autoplay; fullscreen; clipboard-write; encrypted-media; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-presentation allow-pointer-lock"></iframe>
        <div class="br-home"></div></div></div>`;
    if (LZ.artifact) $('.br-bar', body).insertAdjacentHTML('afterend', artifactNoteHTML('outside web pages'));
    const frame = $('iframe', body), home = $('.br-home', body), url = $('.br-url', body), note = $('.br-note', body);
    let hist = [], idx = -1;
    const tiles = [
      ['Google', 'G', '#4285f4', 'https://www.google.com/webhp?igu=1'],
      ['Wikipedia', 'W', '#555', 'https://en.m.wikipedia.org/wiki/Main_Page'],
      ['Maps', '🗺', '#2fbf71', 'https://www.openstreetmap.org/export/embed.html?bbox=-10,35,30,60&layer=mapnik'],
      ['Blockverse', '🧱', '#ff8a3d', new URL(LZ.games.blockverse, location.href).href],
      ['Fish Tank', '🐟', '#16b8c9', new URL(LZ.games.fish, location.href).href],
      ['Example', 'E', '#9b5cff', 'https://example.com']
    ];
    home.innerHTML = `<div class="br-home-in"><div class="logo-mark">L</div>
      <form style="width:100%"><input class="input br-url" placeholder="${esc(t('br_home'))}"></form>
      <div class="br-tiles">${tiles.map((x, i) => `<button class="br-tile" data-t="${i}"><span class="aicon md" style="background:${x[2]};color:#fff;font-weight:800">${x[1]}</span>${esc(x[0])}</button>`).join('')}</div></div>`;
    const toUrl = q => {
      q = q.trim();
      if (!q) return null;
      if (/^https?:\/\//i.test(q)) return q;
      if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(q) && !q.includes(' ')) return 'https://' + q;
      return 'https://www.google.com/search?igu=1&q=' + encodeURIComponent(q);
    };
    const show = u => {
      if (!u) { home.hidden = false; frame.removeAttribute('src'); url.value = ''; note.hidden = true; win.setTitle(t('app_browser')); return; }
      home.hidden = true; frame.src = u; url.value = u;
      win.setTitle(u.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0] || t('app_browser'));
      note.hidden = US.get('brNoteHidden', false);
    };
    const go = u => { hist = hist.slice(0, idx + 1); hist.push(u); idx = hist.length - 1; show(u); };
    $$('form', body).forEach(f => f.onsubmit = e => { e.preventDefault(); const u = toUrl($('input', f).value); if (u) go(u); });
    home.onclick = e => { const b = e.target.closest('[data-t]'); if (b) go(tiles[b.dataset.t][3]); };
    body.querySelector('.br-bar').onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'back' && idx > 0) show(hist[--idx]);
      if (a === 'back' && idx === 0) { idx = -1; show(null); }
      if (a === 'fwd' && idx < hist.length - 1) show(hist[++idx]);
      if (a === 'reload' && idx >= 0) { const s = frame.src; frame.src = 'about:blank'; setTimeout(() => frame.src = s, 30); }
      if (a === 'home') go(null);
    };
    $('[data-a=hide]', note).onclick = () => { note.hidden = true; US.set('brNoteHidden', true); };
    url.onfocus = () => url.select();
    show(args ? toUrl(args) : null);
    if (args) { hist = [toUrl(args)]; idx = 0; }
  }
});

/* ================= Discord (via WidgetBot embed, stays inside the window) ================= */
registerApp('discord', {
  name: 'app_discord', icon: '💬', color: 'linear-gradient(135deg,#7289ff,#4f5fd6)', w: 980, h: 640,
  render(body) {
    const draw = () => {
      const cfg = US.get('discord', null);
      body.classList.toggle('noscroll', !!cfg);
      if (cfg) {
        body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%"><div class="row small" style="padding:6px 10px;border-bottom:1px solid var(--line);background:var(--surface-2)"><span class="grow muted">Discord · WidgetBot</span><button class="btn sm" data-a="chg">${t('change_server')}</button></div>
          <iframe style="flex:1;border:0;width:100%;background:#36393f" allow="clipboard-write; fullscreen"
            sandbox="allow-scripts allow-same-origin allow-forms" src="https://e.widgetbot.io/channels/${encodeURIComponent(cfg.server)}/${encodeURIComponent(cfg.channel)}"></iframe></div>`;
        $('[data-a=chg]', body).onclick = () => { US.set('discord', null); draw(); };
        return;
      }
      body.innerHTML = `<div class="app-pad" style="max-width:520px;margin:0 auto;display:grid;gap:14px">${artifactNoteHTML('Discord')}
        <div class="row"><span class="aicon lg" style="background:linear-gradient(135deg,#7289ff,#4f5fd6)">💬</span><h2 style="margin:0">${t('discord_setup')}</h2></div>
        <p class="muted" style="margin:0">${t('discord_help')}</p>
        <form class="card" style="display:grid;gap:10px">
          <label class="field">${t('server_id')}<input class="input" name="s" inputmode="numeric" placeholder="123456789012345678" required></label>
          <label class="field">${t('channel_id')}<input class="input" name="c" inputmode="numeric" placeholder="123456789012345678" required></label>
          <button class="btn primary">${t('connect')}</button></form></div>`;
      $('form', body).onsubmit = e => {
        e.preventDefault();
        const s = e.target.s.value.replace(/\D/g, ''), c = e.target.c.value.replace(/\D/g, '');
        if (s.length < 15 || c.length < 15) { toast('Discord', 'IDs are 17 to 20 digit numbers.'); return; }
        US.set('discord', { server: s, channel: c }); draw();
      };
    };
    draw();
  }
});

/* ================= Weather (Open-Meteo, no key) ================= */
const WX = c => c === 0 ? ['☀️', 'wx_clear'] : c <= 2 ? ['⛅', 'wx_partly'] : c === 3 ? ['☁️', 'wx_cloudy'] : c <= 48 ? ['🌫️', 'wx_fog']
  : c <= 57 ? ['🌦️', 'wx_drizzle'] : c <= 67 ? ['🌧️', 'wx_rain'] : c <= 77 ? ['🌨️', 'wx_snow'] : c <= 82 ? ['🌦️', 'wx_showers']
  : c <= 86 ? ['🌨️', 'wx_snow'] : ['⛈️', 'wx_thunder'];
registerApp('weather', {
  name: 'app_weather', icon: '⛅', color: 'linear-gradient(135deg,#5aa6f0,#2f6fd6)', w: 460, h: 680,
  render(body) {
    body.innerHTML = `<div class="wx"><div class="empty" style="color:#fff">${t('wx_locating')}…</div></div>`;
    const root = $('.wx', body);
    if (LZ.artifact) { root.innerHTML = artifactNoteHTML('live weather'); return; }
    const unit = () => US.get('wxUnit', 'C');
    const load = async (lat, lon, place) => {
      root.innerHTML = `<div class="empty" style="color:#fff">${t('wx_locating')}…</div>`;
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=7${unit() === 'F' ? '&temperature_unit=fahrenheit&wind_speed_unit=mph' : ''}`;
        const d = await (await fetch(u)).json();
        if (!place) {
          try {
            const g = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${LANG}`)).json();
            place = g.city || g.locality || g.principalSubdivision || g.countryName;
          } catch {}
        }
        US.set('wxLast', { lat, lon, place });
        draw(d, place || `${(+lat).toFixed(2)}, ${(+lon).toFixed(2)}`);
      } catch (e) {
        root.innerHTML = `<div class="empty" style="color:#fff">Could not load the forecast. Check your connection.<button class="btn" data-a="retry">${t('reset')}</button></div>`;
        $('[data-a=retry]', root).onclick = locate;
      }
    };
    const draw = (d, place) => {
      const c = d.current, [ico, lbl] = WX(c.weather_code);
      root.className = 'wx' + (c.is_day ? '' : ' night') + (c.weather_code >= 51 && c.weather_code < 100 ? ' rain' : '');
      const nowH = d.hourly.time.findIndex(x => x >= c.time.slice(0, 13));
      const hrs = d.hourly.time.slice(Math.max(0, nowH), Math.max(0, nowH) + 24);
      const lo = Math.min(...d.daily.temperature_2m_min), hi = Math.max(...d.daily.temperature_2m_max);
      const tm = s => new Date(s).toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit' });
      root.innerHTML = `
        <form class="row" style="margin-bottom:8px"><input class="input grow" name="q" placeholder="${esc(t('wx_city'))}"><button class="btn" type="button" data-a="me" title="${esc(t('wx_mine'))}">📍</button><button class="btn" type="button" data-a="unit">°${unit() === 'C' ? 'F' : 'C'}</button></form>
        <div class="wx-results"></div>
        <div class="wx-now"><div style="font-size:22px;font-weight:600">${esc(place)}</div><div class="ico">${ico}</div><div class="temp">${Math.round(c.temperature_2m)}°</div>
          <div style="font-size:17px">${t(lbl)}</div><div style="opacity:.85">H ${Math.round(d.daily.temperature_2m_max[0])}°  L ${Math.round(d.daily.temperature_2m_min[0])}°</div></div>
        <div class="wx-card"><div class="small" style="opacity:.8;margin-bottom:8px">${t('wx_hourly')}</div><div class="wx-hours">${hrs.map((h, i) => {
          const j = d.hourly.time.indexOf(h);
          return `<div><span>${i === 0 ? t('today') : new Date(h).getHours() + ':00'}</span><span style="font-size:20px">${WX(d.hourly.weather_code[j])[0]}</span><b>${Math.round(d.hourly.temperature_2m[j])}°</b></div>`;
        }).join('')}</div></div>
        <div class="wx-card"><div class="small" style="opacity:.8;margin-bottom:4px">${t('wx_week')}</div>${d.daily.time.map((day, i) => {
          const a = d.daily.temperature_2m_min[i], b = d.daily.temperature_2m_max[i];
          return `<div class="wx-day"><span>${i === 0 ? t('today') : new Date(day + 'T12:00').toLocaleDateString(LANG, { weekday: 'short' })}</span><span>${WX(d.daily.weather_code[i])[0]}</span>
            <div class="row" style="flex-wrap:nowrap"><span style="opacity:.75;width:30px;text-align:right">${Math.round(a)}°</span><div class="wx-range grow"><i style="left:${(a - lo) / (hi - lo || 1) * 100}%;right:${100 - (b - lo) / (hi - lo || 1) * 100}%"></i></div><span style="width:30px">${Math.round(b)}°</span></div></div>`;
        }).join('')}</div>
        <div class="wx-grid">
          <div class="wx-card"><div class="small" style="opacity:.8">${t('wx_feels')}</div><b style="font-size:24px">${Math.round(c.apparent_temperature)}°</b></div>
          <div class="wx-card"><div class="small" style="opacity:.8">${t('wx_humidity')}</div><b style="font-size:24px">${c.relative_humidity_2m}%</b></div>
          <div class="wx-card"><div class="small" style="opacity:.8">${t('wx_wind')}</div><b style="font-size:24px">${Math.round(c.wind_speed_10m)}</b> ${unit() === 'F' ? 'mph' : 'km/h'}</div>
          <div class="wx-card"><div class="small" style="opacity:.8">${t('wx_sunrise')} / ${t('wx_sunset')}</div><b>${tm(d.daily.sunrise[0])} · ${tm(d.daily.sunset[0])}</b></div>
        </div><p class="small" style="opacity:.7;text-align:center">Open-Meteo.com</p>`;
      bindSearch();
    };
    const bindSearch = () => {
      const f = $('form', root); if (!f) return;
      f.onsubmit = async e => {
        e.preventDefault();
        const q = f.q.value.trim(); if (!q) return;
        const res = $('.wx-results', root);
        try {
          const r = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=${LANG}`)).json();
          res.innerHTML = (r.results || []).map((p, i) => `<button class="btn block" style="margin-bottom:6px;justify-content:flex-start" data-i="${i}">${esc(p.name)}, ${esc(p.admin1 || '')} ${esc(p.country || '')}</button>`).join('') || '<p>No matches.</p>';
          res.onclick = ev => { const b = ev.target.closest('[data-i]'); if (b) { const p = r.results[b.dataset.i]; load(p.latitude, p.longitude, p.name); } };
        } catch { res.innerHTML = '<p>Search failed.</p>'; }
      };
      $('[data-a=me]', root).onclick = locate;
      $('[data-a=unit]', root).onclick = () => { US.set('wxUnit', unit() === 'C' ? 'F' : 'C'); const l = US.get('wxLast', null); l ? load(l.lat, l.lon, l.place) : locate(); };
    };
    const locate = () => {
      if (!navigator.geolocation) return denied();
      root.innerHTML = `<div class="empty" style="color:#fff">${t('wx_locating')}…</div>`;
      navigator.geolocation.getCurrentPosition(p => load(p.coords.latitude.toFixed(3), p.coords.longitude.toFixed(3)), denied, { timeout: 12000, maximumAge: 600000 });
    };
    const denied = () => {
      const l = US.get('wxLast', null);
      if (l) return load(l.lat, l.lon, l.place);
      root.innerHTML = `<form class="row"><input class="input grow" name="q" placeholder="${esc(t('wx_city'))}"><button class="btn" type="button" data-a="me">📍</button><button class="btn" type="button" data-a="unit">°${unit() === 'C' ? 'F' : 'C'}</button></form><div class="wx-results" style="margin-top:10px"></div><div class="empty" style="color:#fff">${t('wx_denied')}</div>`;
      bindSearch();
    };
    locate();
  }
});

/* ================= App Store ================= */
function installApp(id, btn, done) {
  const a = APPS[id]; if (!a) return;
  const card = btn.closest('.store-item');
  btn.disabled = true;
  const bar = document.createElement('div');
  bar.innerHTML = `<div class="small muted st">${t('downloading')}… 0%</div><div class="prog"><i></i></div>`;
  btn.after(bar);
  let p = 0;
  const step = () => {
    p = Math.min(100, p + 6 + Math.random() * 14);
    $('i', bar).style.width = p + '%';
    $('.st', bar).textContent = (p < 70 ? t('downloading') : t('installing')) + '… ' + Math.round(p) + '%';
    if (p < 100) setTimeout(step, 120);
    else {
      const inst = US.get('installed', []);
      if (!inst.includes(id)) inst.push(id);
      US.set('installed', inst);
      renderDesktop();
      toast(appName(a), t('app_installed'), () => openApp(id));
      done && done();
    }
  };
  step();
  if (card) card.classList.add('busy');
}
function uninstallApp(id) {
  if (id.startsWith('c_')) US.set('custom', US.get('custom', []).filter(c => 'c_' + c.id !== id));
  else US.set('installed', US.get('installed', []).filter(x => x !== id));
  WM.wins.filter(w => w.appId === id).forEach(w => WM.close(w));
  renderDesktop();
  bus.emit('apps');
  toast(id.startsWith('c_') ? 'App' : appName(APPS[id]), t('app_removed'));
}
registerApp('store', {
  name: 'app_store', icon: '🛍️', color: 'linear-gradient(135deg,#ff5c8a,#9b5cff)', w: 860, h: 620,
  render(body, win) {
    let tab = 'featured';
    const storeApps = () => Object.values(APPS).filter(a => a.store);
    const draw = () => {
      const inst = US.get('installed', []);
      const custom = US.get('custom', []);
      let list = storeApps();
      if (tab === 'games') list = list.filter(a => a.cat === 'games');
      if (tab === 'tools') list = list.filter(a => a.cat === 'tools');
      const item = a => {
        const has = inst.includes(a.id);
        return `<div class="store-item">${iconHTML(a, 'lg')}<div><h4>${esc(appName(a))}</h4><div class="small muted">${a.cat === 'games' ? t('store_games') : t('store_tools')} · ${esc(a.size || '2 MB')} · ★ ${a.rating || '4.8'}</div>
          <p>${esc(a.desc || '')}</p><div class="row">${has ? `<button class="btn primary sm" data-open="${a.id}">${t('open')}</button><button class="btn sm" data-un="${a.id}">${t('uninstall')}</button>` : `<button class="btn primary sm" data-get="${a.id}">${t('get')}</button>`}</div></div></div>`;
      };
      body.innerHTML = `<div class="tabs">${['featured', 'games', 'tools', 'yours'].map(k => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${t('store_' + k)}</button>`).join('')}</div>
        <div class="app-pad">${tab === 'featured' ? `<div class="store-hero"><div class="small" style="opacity:.85">Lenfoz App Store</div><h2>${t('store_hero')}</h2></div>` : ''}
        ${tab === 'yours'
          ? `<div class="row" style="margin-bottom:12px"><button class="btn primary sm" data-a="maker">＋ ${t('app_maker')}</button><label class="btn sm">${t('install_from_file')}<input type="file" accept=".html,.htm,text/html" hidden></label></div>
             ${custom.length ? `<div class="store-list">${custom.map(c => `<div class="store-item">${iconHTML({ icon: c.icon, color: c.color }, 'lg')}<div><h4>${esc(c.name)}</h4><div class="small muted">${t('my_apps')}</div><p>${(c.html.length / 1024).toFixed(1)} KB</p><div class="row"><button class="btn primary sm" data-open="c_${c.id}">${t('open')}</button><button class="btn sm" data-edit="${c.id}">${t('edit')}</button><button class="btn sm" data-un="c_${c.id}">${t('delete')}</button></div></div></div>`).join('')}</div>` : `<div class="empty">${t('store_none')}</div>`}`
          : `<div class="store-list">${list.map(item).join('')}</div>`}</div>`;
      const file = $('input[type=file]', body);
      if (file) file.onchange = async () => {
        const f = file.files[0]; if (!f) return;
        const html = await f.text();
        const c = US.get('custom', []);
        c.push({ id: uid(), name: f.name.replace(/\.html?$/i, '').slice(0, 30), icon: '📦', color: '#16b8c9', html });
        US.set('custom', c); renderDesktop(); draw(); toast(f.name, t('app_installed'));
      };
    };
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; draw(); }
      if (b.dataset.get) installApp(b.dataset.get, b, draw);
      if (b.dataset.open) openApp(b.dataset.open);
      if (b.dataset.un) uninstallApp(b.dataset.un);
      if (b.dataset.edit) openApp('maker', { args: b.dataset.edit });
      if (b.dataset.a === 'maker') openApp('maker');
    };
    const off = bus.on('apps', draw); win.onClose(off);
    const off2 = bus.on('lang', draw); win.onClose(off2);
    draw();
  }
});

/* ================= App Maker ================= */
const MAKER_TEMPLATES = {
  blank: `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f4f6fb; color: #111; }
  h1 { color: #4f8cff; }
</style>
</head>
<body>
  <h1>Hello from my app</h1>
  <p>Edit the code on the left. The preview updates as you type.</p>
</body>
</html>`,
  counter: `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: system-ui, sans-serif; display: grid; place-items: center; height: 100vh; margin: 0; background: linear-gradient(135deg,#4f8cff,#9b5cff); color: #fff; }
  .n { font-size: 96px; font-weight: 800; text-align: center; }
  button { font-size: 24px; padding: 12px 24px; margin: 6px; border: 0; border-radius: 14px; cursor: pointer; }
</style>
</head>
<body>
  <div>
    <div class="n" id="n">0</div>
    <button onclick="add(-1)">−</button>
    <button onclick="add(1)">+</button>
  </div>
<script>
  let n = 0;
  function add(d) { n += d; document.getElementById('n').textContent = n; }
</script>
</body>
</html>`,
  todo: `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: system-ui, sans-serif; max-width: 420px; margin: 24px auto; padding: 0 16px; }
  form { display: flex; gap: 8px; }
  input { flex: 1; padding: 10px; border-radius: 10px; border: 1px solid #ccc; font-size: 16px; }
  button { padding: 10px 16px; border: 0; border-radius: 10px; background: #2fbf71; color: #fff; font-size: 16px; }
  li { padding: 10px 0; border-bottom: 1px solid #eee; cursor: pointer; list-style: none; }
  li.done { text-decoration: line-through; color: #999; }
  ul { padding: 0; }
</style>
</head>
<body>
  <h2>My to-do list</h2>
  <form id="f"><input id="i" placeholder="Add a task"><button>Add</button></form>
  <ul id="list"></ul>
<script>
  const list = document.getElementById('list');
  document.getElementById('f').onsubmit = e => {
    e.preventDefault();
    const v = document.getElementById('i').value.trim();
    if (!v) return;
    const li = document.createElement('li');
    li.textContent = v;
    li.onclick = () => li.classList.toggle('done');
    list.appendChild(li);
    document.getElementById('i').value = '';
  };
</script>
</body>
</html>`,
  clicker: `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: system-ui, sans-serif; text-align: center; background: #111827; color: #fff; margin: 0; padding: 30px; }
  #cookie { font-size: 120px; background: none; border: 0; cursor: pointer; transition: transform .08s; }
  #cookie:active { transform: scale(.9); }
  .shop button { margin: 6px; padding: 10px 14px; border-radius: 10px; border: 0; background: #ffb020; font-weight: 700; }
</style>
</head>
<body>
  <h1><span id="s">0</span> coins</h1>
  <button id="cookie">🪙</button>
  <p>+<span id="p">1</span> per click · <span id="a">0</span> per second</p>
  <div class="shop">
    <button onclick="buy('p',10)">+1 per click (10)</button>
    <button onclick="buy('a',25)">+1 per second (25)</button>
  </div>
<script>
  let s = 0, p = 1, a = 0;
  const show = () => { document.getElementById('s').textContent = Math.floor(s); document.getElementById('p').textContent = p; document.getElementById('a').textContent = a; };
  document.getElementById('cookie').onclick = () => { s += p; show(); };
  function buy(k, cost) { if (s < cost) return; s -= cost; if (k === 'p') p++; else a++; show(); }
  setInterval(() => { s += a / 10; show(); }, 100);
</script>
</body>
</html>`
};
registerApp('maker', {
  name: 'app_maker', icon: '🛠️', color: 'linear-gradient(135deg,#ffb020,#ff6a3d)', w: 1040, h: 660,
  render(body, win, args) {
    body.classList.add('noscroll');
    let editing = null;
    const draft = US.get('makerDraft', null);
    body.innerHTML = `<div class="mk">
      <div class="mk-left">
        <div class="mk-meta">
          <input class="input" name="name" placeholder="${esc(t('maker_name'))}" maxlength="30">
          <input class="input" name="icon" maxlength="4" style="text-align:center;font-size:20px;padding:6px" aria-label="Icon">
          <input type="color" name="color" style="width:100%;height:100%;border:0;background:none;padding:0" aria-label="Color">
        </div>
        <div class="mk-tools">
          <select class="input" name="tpl" style="width:auto;padding:6px 8px"><option value="">${t('template')}…</option><option value="blank">Blank</option><option value="counter">Counter</option><option value="todo">To-do list</option><option value="clicker">Clicker game</option></select>
          <button class="btn sm" data-a="mine">${t('my_apps')}</button>
          <span class="grow"></span>
          <button class="btn sm" data-a="new">${t('new')}</button>
          <label class="btn sm">${t('import')}<input type="file" accept=".html,.htm" hidden></label>
          <button class="btn sm" data-a="export">${t('export')}</button>
          <button class="btn primary sm" data-a="save">${t('save_install')}</button>
          <button class="btn sm mobile-only" data-a="prev">Preview ›</button>
        </div>
        <textarea class="mk-code" spellcheck="false" autocapitalize="off" aria-label="HTML code"></textarea>
      </div>
      <div class="mk-right"><div class="mk-tools"><button class="btn sm mobile-only" data-a="code">‹ Code</button><b class="grow small">Preview</b><button class="btn sm" data-a="run">▶ ${t('run')}</button></div>
        <iframe sandbox="allow-scripts allow-forms allow-modals" title="Preview"></iframe></div></div>`;
    const code = $('.mk-code', body), fr = $('iframe', body), nm = $('[name=name]', body), ic = $('[name=icon]', body), col = $('[name=color]', body);
    const run = () => { fr.srcdoc = code.value; };
    let tm;
    const persist = () => US.set('makerDraft', { id: editing, name: nm.value, icon: ic.value, color: col.value, html: code.value });
    code.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { run(); persist(); }, 500); };
    [nm, ic, col].forEach(i => i.oninput = persist);
    code.onkeydown = e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = code.selectionStart;
        code.setRangeText('  ', s, code.selectionEnd, 'end');
        code.oninput();
      }
    };
    const load = c => { editing = c.id || null; nm.value = c.name || ''; ic.value = c.icon || '⭐'; col.value = /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#4f8cff'; code.value = c.html || MAKER_TEMPLATES.blank; run(); persist(); };
    if (args) { const c = US.get('custom', []).find(x => x.id === args); if (c) load(c); else load({}); }
    else if (draft) load(draft);
    else load({ name: '', icon: '⭐', color: '#4f8cff', html: MAKER_TEMPLATES.blank });
    win.onClose(bus.on('args:maker', id => { const c = US.get('custom', []).find(x => x.id === id); if (c) load(c); }));
    $('[name=tpl]', body).onchange = e => { if (e.target.value) { code.value = MAKER_TEMPLATES[e.target.value]; run(); persist(); e.target.value = ''; } };
    $('input[type=file]', body).onchange = async e => { const f = e.target.files[0]; if (f) { load({ name: f.name.replace(/\.html?$/i, ''), icon: '📦', color: '#16b8c9', html: await f.text() }); } };
    body.querySelector('.mk').addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'run') run();
      if (a === 'prev') { run(); body.querySelector('.mk').classList.add('show-prev'); }
      if (a === 'code') body.querySelector('.mk').classList.remove('show-prev');
      if (a === 'new') load({ icon: '⭐', color: '#4f8cff', html: MAKER_TEMPLATES.blank });
      if (a === 'export') {
        const blob = new Blob([code.value], { type: 'text/html' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = (nm.value || 'my-app').replace(/[^\w-]+/g, '-') + '.html';
        link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 2000);
      }
      if (a === 'save') {
        const name = nm.value.trim();
        if (!name) { nm.focus(); toast(t('app_maker'), t('err_fill')); return; }
        const list = US.get('custom', []);
        const app = { id: editing || uid(), name, icon: ic.value.trim() || '⭐', color: col.value, html: code.value };
        const i = list.findIndex(x => x.id === app.id);
        if (i >= 0) list[i] = app; else list.push(app);
        US.set('custom', list); editing = app.id; persist();
        renderDesktop(); bus.emit('apps');
        WM.wins.filter(w => w.appId === 'c_' + app.id).forEach(w => WM.close(w));
        toast(name, t('app_saved'), () => openApp('c_' + app.id));
      }
      if (a === 'mine') {
        const list = US.get('custom', []);
        modal(`<h3>${t('my_apps')}</h3>${list.length ? list.map(c => `<div class="row">${iconHTML(c, 'md')}<b class="grow">${esc(c.name)}</b><button class="btn sm" data-e="${c.id}">${t('edit')}</button><button class="btn sm" data-o="${c.id}">${t('open')}</button></div>`).join('') : `<p class="muted">${t('store_none')}</p>`}<button class="btn" data-x>${t('close')}</button>`, (m, close) => {
          m.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.e) { load(list.find(x => x.id === b.dataset.e)); close(); } if (b.dataset.o) { openApp('c_' + b.dataset.o); close(); } if (b.hasAttribute('data-x')) close(); };
        });
      }
    });
  }
});

/* ================= Messages (SMS-style, peer to peer) ================= */
const Messages = {
  threads() { return US.get('msgs', {}); },
  save(m) { US.set('msgs', m); },
  add(num, msg) { const m = this.threads(); (m[num] = m[num] || []).push(msg); this.save(m); bus.emit('sms', num); },
  receive(num, d) {
    const text = String(d.text || '').slice(0, 4000);
    this.add(num, { me: false, text, ts: Date.now() });
    const names = US.get('msgNames', {}); if (d.name) { names[num] = String(d.name).slice(0, 40); US.set('msgNames', names); }
    Contacts.learn(num, d.name);
    const open = WM.wins.find(w => w.appId === 'messages');
    if (!open || WM.active !== open) { toast(t('new_message_from') + ': ' + (Contacts.name(num)), text.slice(0, 80), () => openApp('messages', { args: num })); beep(880, .1); beep(1320, .12, 'sine', .12, .12); }
  }
};
const Contacts = {
  all() { return US.get('contacts', []); },
  save(c) { US.set('contacts', c); bus.emit('contacts'); },
  name(num) { const c = this.all().find(x => x.number === num); return c ? c.name : (US.get('msgNames', {})[num] || fmtNum(num)); },
  learn(num, name) { if (!name) return; const c = this.all(); if (!c.find(x => x.number === num)) return; },
  add(name, number) { const c = this.all().filter(x => x.number !== number); c.push({ name, number }); c.sort((a, b) => a.name.localeCompare(b.name)); this.save(c); }
};
const fmtNum = n => String(n).replace(/\D/g, '').replace(/(\d{3})(?=\d)/g, '$1 ').trim();

registerApp('messages', {
  name: 'app_messages', icon: '✉️', color: 'linear-gradient(135deg,#34d17a,#1ea85a)', w: 820, h: 580,
  render(body, win, args) {
    body.classList.add('noscroll');
    let sel = args || null;
    if (LZ.artifact) { body.classList.remove('noscroll'); body.innerHTML = artifactNoteHTML('sending messages'); return; }
    body.innerHTML = `<div class="split"><aside class="side"><div class="row" style="padding:10px"><b class="grow">${t('app_messages')}</b><button class="btn sm primary" data-a="new">＋</button></div>
      <div class="small muted" style="padding:0 12px 8px">${t('your_number')}: <b class="mynum"></b> <span class="net-dot"></span></div><div class="convs" style="padding:0 6px 10px"></div></aside>
      <section class="main"></section></div>`;
    const split = $('.split', body), convs = $('.convs', body), main = $('.main', body);
    const drawStatus = () => { $('.mynum', body).textContent = fmtNum(Net.myNumber()); $('.side .net-dot', body).className = 'net-dot ' + (Net.status === 'online' ? 'on' : Net.status === 'error' ? 'err' : ''); };
    const drawList = () => {
      const m = Messages.threads();
      const nums = Object.keys(m).sort((a, b) => (m[b].at(-1)?.ts || 0) - (m[a].at(-1)?.ts || 0));
      convs.innerHTML = nums.map(n => { const last = m[n].at(-1); return `<button class="list-item ${n === sel ? 'on' : ''}" data-n="${n}">${avatarHTML({ name: Contacts.name(n), color: '#34d17a' })}<span class="grow" style="min-width:0"><b style="display:block">${esc(Contacts.name(n))}</b><span class="small muted" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(last ? last.text : '')}</span></span></button>`; }).join('') || `<div class="empty small">${t('new_chat')} ＋</div>`;
      split.classList.toggle('has-sel', !!sel);
    };
    const drawThread = () => {
      if (!sel) { main.innerHTML = `<div class="empty">✉️<div>${t('new_chat')}</div></div>`; return; }
      const msgs = Messages.threads()[sel] || [];
      main.innerHTML = `<div class="row" style="padding:8px 10px;border-bottom:1px solid var(--line)"><button class="btn sm back-btn" data-a="back">‹ ${t('back')}</button>${avatarHTML({ name: Contacts.name(sel), color: '#34d17a' }, 30)}<b class="grow">${esc(Contacts.name(sel))}<span class="small muted"> ${fmtNum(sel)}</span></b>
        <button class="btn sm" data-a="call" title="${t('call')}">📞</button><button class="btn sm" data-a="vcall" title="${t('video_call')}">🎥</button></div>
        <div class="thread">${msgs.map(x => `<div class="bub ${x.me ? 'me' : 'them'}">${esc(x.text)}</div><div class="bub-meta ${x.me ? '' : 'l'}">${new Date(x.ts).toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit' })}${x.me && x.failed ? ' · ' + t('not_delivered') : ''}</div>`).join('')}</div>
        <form class="composer"><input class="input grow" placeholder="${esc(t('type_message'))}" maxlength="4000" autocomplete="off"><button class="btn primary">${t('send')}</button></form>`;
      const th = $('.thread', main); th.scrollTop = th.scrollHeight;
      const f = $('form', main), inp = $('input', f);
      if (!isMobile()) inp.focus();
      f.onsubmit = async e => {
        e.preventDefault();
        const text = inp.value.trim(); if (!text) return;
        inp.value = '';
        const msg = { me: true, text, ts: Date.now() };
        Messages.add(sel, msg);
        try { await Net.start(); await Net.send(sel, { type: 'sms', text }); }
        catch { const m = Messages.threads(); const last = m[sel].find(x => x.ts === msg.ts && x.me); if (last) { last.failed = true; Messages.save(m); drawThread(); } }
      };
    };
    const newChat = () => prompt2(t('new_chat'), [{ label: t('enter_number'), type: 'tel', ph: '123 456 789' }], ([n]) => {
      n = n.replace(/\D/g, ''); if (n.length < 6) return false;
      sel = n; const m = Messages.threads(); m[n] = m[n] || []; Messages.save(m); drawList(); drawThread();
    });
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) { sel = b.dataset.n; drawList(); drawThread(); }
      if (b.dataset.a === 'new') newChat();
      if (b.dataset.a === 'back') { sel = null; drawList(); drawThread(); }
      if (b.dataset.a === 'call') Phone.call(sel, false);
      if (b.dataset.a === 'vcall') Phone.call(sel, true);
    });
    win.onClose(bus.on('sms', n => { drawList(); if (n === sel) drawThread(); }));
    win.onClose(bus.on('net', drawStatus));
    win.onClose(bus.on('args:messages', n => { sel = n; drawList(); drawThread(); }));
    drawStatus(); drawList(); drawThread();
    Net.start();
  }
});

/* ================= Phone (WebRTC calls, peer to peer) ================= */
const Phone = {
  call_: null, stream: null, screen: null, ringTimer: null, startTs: 0, tick: null, ringing: null,
  async media(video) {
    try { return await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { facingMode: 'user' } : false }); }
    catch { toast(t('app_phone'), 'Allow microphone' + (video ? ' and camera' : '') + ' access to call.'); return null; }
  },
  log(num, dir, video, ok) { const r = US.get('recents', []); r.unshift({ num, dir, video, ok, ts: Date.now() }); US.set('recents', r.slice(0, 50)); bus.emit('recents'); },
  async call(num, video) {
    num = String(num || '').replace(/\D/g, '');
    if (!num || this.call_) return;
    if (num === Net.myNumber()) { toast(t('app_phone'), 'That is your own number.'); return; }
    await Net.start(); await Net.waitOnline();
    if (Net.status !== 'online') { toast(t('app_phone'), t('offline')); return; }
    const stream = await this.media(video); if (!stream) return;
    this.stream = stream;
    const call = Net.peer.call(Net.idFor(num), stream, { metadata: { name: Accounts.profile().name, number: Net.myNumber(), video } });
    this.call_ = call; this.num = num; this.video = video; this.dir = 'out';
    this.showScreen(num, t('calling') + '…', true);
    this.ringTone(true);
    const off = bus.on('peer-unavailable', () => { off(); this.end(t('not_delivered')); });
    this.ringTimer = setTimeout(() => { off(); if (!this.startTs) this.end(t('no_answer')); }, 40000);
    call.on('stream', rs => { off(); this.connected(rs); });
    call.on('close', () => this.end());
    call.on('error', () => this.end());
  },
  incoming(call) {
    const md = call.metadata || {};
    const num = String(md.number || call.peer.replace('lenfoz-os-', ''));
    if (this.call_) { call.close(); return; }
    this.call_ = call; this.num = num; this.video = !!md.video; this.dir = 'in';
    if (md.name) { const n = US.get('msgNames', {}); n[num] = String(md.name).slice(0, 40); US.set('msgNames', n); }
    this.ringTone(false);
    const ov = document.createElement('div');
    ov.className = 'call-screen';
    ov.innerHTML = `<div class="ci"><div class="small" style="opacity:.8">${t('incoming')}${md.video ? ' · ' + t('video_call') : ''}</div>${avatarHTML({ name: Contacts.name(num), color: '#2fbf71' }, 96)}<h2 style="margin:8px 0 0">${esc(Contacts.name(num))}</h2><div style="opacity:.75">${fmtNum(num)}</div></div>
      <div class="ctl"><button class="call-btn end" data-a="no" aria-label="${t('decline')}">✕</button><button class="call-btn pulse" data-a="yes" aria-label="${t('answer')}">📞</button></div>`;
    document.body.appendChild(ov);
    this.screen = ov;
    call.on('close', () => this.end());
    $('[data-a=no]', ov).onclick = () => { Net.send(num, { type: 'decline' }).catch(() => {}); this.log(num, 'in', this.video, false); this.end(null, true); };
    $('[data-a=yes]', ov).onclick = async () => {
      this.stopRing();
      const stream = await this.media(this.video); if (!stream) { this.end(); return; }
      this.stream = stream;
      call.answer(stream);
      call.on('stream', rs => this.connected(rs));
      ov.remove(); this.screen = null;
      this.showScreen(num, t('connecting') + '…', false);
    };
    this.ringTimer = setTimeout(() => { if (!this.startTs) { this.log(num, 'in', this.video, false); this.end(null, true); toast(t('app_phone'), 'Missed call: ' + Contacts.name(num)); } }, 40000);
  },
  showScreen(num, status) {
    if (this.screen) this.screen.remove();
    const ov = document.createElement('div');
    ov.className = 'call-screen';
    ov.innerHTML = `<video class="remote" playsinline autoplay ${this.video ? '' : 'hidden'}></video><video class="local" playsinline autoplay muted ${this.video ? '' : 'hidden'}></video>
      <div class="ci">${avatarHTML({ name: Contacts.name(num), color: '#2fbf71' }, 96)}<h2 style="margin:8px 0 0">${esc(Contacts.name(num))}</h2><div class="st" style="opacity:.8">${esc(status)}</div></div>
      <div class="ctl"><button class="call-btn alt" data-a="mute" aria-label="${t('mute')}">🎙️</button>${this.video ? `<button class="call-btn alt" data-a="cam" aria-label="${t('camera_off')}">📷</button>` : ''}<button class="call-btn end" data-a="end" aria-label="${t('hang_up')}">✕</button></div>`;
    document.body.appendChild(ov);
    this.screen = ov;
    if (this.stream && this.video) $('video.local', ov).srcObject = this.stream;
    $('[data-a=end]', ov).onclick = () => { if (!this.startTs && this.dir === 'out') Net.send(num, { type: 'cancel' }).catch(() => {}); this.end(); };
    $('[data-a=mute]', ov).onclick = e => { const tr = this.stream?.getAudioTracks()[0]; if (tr) { tr.enabled = !tr.enabled; e.currentTarget.style.opacity = tr.enabled ? 1 : .5; } };
    const cam = $('[data-a=cam]', ov); if (cam) cam.onclick = e => { const tr = this.stream?.getVideoTracks()[0]; if (tr) { tr.enabled = !tr.enabled; e.currentTarget.style.opacity = tr.enabled ? 1 : .5; } };
  },
  connected(remote) {
    if (this.startTs) return;
    this.stopRing(); clearTimeout(this.ringTimer);
    this.startTs = Date.now();
    if (!this.screen) this.showScreen(this.num, '');
    const v = $('video.remote', this.screen);
    v.srcObject = remote; v.play().catch(() => {});
    if (!this.video) { v.hidden = true; }
    const st = $('.st', this.screen);
    if (this.video) $('.ci', this.screen).style.marginTop = 'auto';
    this.tick = setInterval(() => { const s = Math.floor((Date.now() - this.startTs) / 1000); st.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);
  },
  remoteEnded(kind) { if (this.call_) this.end(kind === 'decline' ? t('decline') : t('call_ended')); },
  end(reason, silent) {
    if (!this.call_ && !this.screen) return;
    const dur = this.startTs ? Date.now() - this.startTs : 0;
    if (this.call_ && this.dir === 'out') this.log(this.num, 'out', this.video, dur > 0);
    if (this.call_ && this.dir === 'in' && dur > 0) this.log(this.num, 'in', this.video, true);
    try { this.call_ && this.call_.close(); } catch {}
    this.stream && this.stream.getTracks().forEach(tr => tr.stop());
    this.stopRing(); clearTimeout(this.ringTimer); clearInterval(this.tick);
    this.call_ = null; this.stream = null; this.startTs = 0;
    if (this.screen) {
      const sc = this.screen; this.screen = null;
      const st = $('.st', sc); if (st) st.textContent = reason || t('call_ended');
      $$('video', sc).forEach(v => { v.srcObject = null; v.hidden = true; });
      setTimeout(() => sc.remove(), silent ? 0 : 1200);
    }
    if (!silent) beep(420, .25, 'sine', .12);
  },
  ringTone(out) {
    this.stopRing();
    const ring = () => out ? (beep(440, .4, 'sine', .08), beep(480, .4, 'sine', .08)) : (beep(880, .15, 'triangle', .15), beep(660, .15, 'triangle', .15, .18), beep(880, .15, 'triangle', .15, .36));
    ring(); this.ringing = setInterval(ring, out ? 3000 : 1600);
  },
  stopRing() { clearInterval(this.ringing); this.ringing = null; }
};
registerApp('phone', {
  name: 'app_phone', icon: '📞', color: 'linear-gradient(135deg,#34d17a,#119a4f)', w: 420, h: 660,
  render(body, win) {
    let tab = 'keypad', num = '';
    const draw = () => {
      body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%"><div class="tabs">${['keypad', 'contacts', 'recents'].map(k => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${t(k)}</button>`).join('')}</div>
        <div class="small muted" style="padding:8px 14px;text-align:center">${t('your_number')}: <b style="color:var(--ink)">${fmtNum(Net.myNumber())}</b> <span class="net-dot ${Net.status === 'online' ? 'on' : Net.status === 'error' ? 'err' : ''}"></span> ${t(Net.status === 'online' ? 'online' : Net.status === 'connecting' ? 'connecting' : 'offline')}</div>
        ${artifactNoteHTML('calls')}<div class="pv" style="flex:1;overflow:auto;padding:10px 14px"></div></div>`;
      const pv = $('.pv', body);
      if (tab === 'keypad') {
        const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
        pv.innerHTML = `<div class="dial-num">${fmtNum(num) || '&nbsp;'}</div><div class="small muted" style="text-align:center;min-height:18px">${num ? esc(Contacts.all().find(c => c.number === num)?.name || '') : ''}</div>
          <div class="dial" style="margin:14px 0">${keys.map(k => `<button data-k="${k[0]}">${k[0]}<small>${k[1] || '&nbsp;'}</small></button>`).join('')}</div>
          <div class="row" style="justify-content:center;gap:22px"><button class="call-btn alt" data-a="v" aria-label="${t('video_call')}">🎥</button><button class="call-btn" data-a="c" aria-label="${t('call')}">📞</button><button class="call-btn alt" data-a="del" aria-label="Delete">⌫</button></div>
          <p class="small muted" style="text-align:center;margin-top:18px">Calls go peer to peer between Lenfoz OS users who are online.</p>`;
      } else if (tab === 'contacts') {
        const c = Contacts.all();
        pv.innerHTML = `<button class="btn primary block" data-a="addc">＋ ${t('add_contact')}</button><div style="margin-top:10px">${c.map(x => `<div class="list-item">${avatarHTML({ name: x.name, color: '#2fbf71' })}<span class="grow"><b>${esc(x.name)}</b><div class="small muted">${fmtNum(x.number)}</div></span>
          <button class="btn sm" data-call="${x.number}">📞</button><button class="btn sm" data-vcall="${x.number}">🎥</button><button class="btn sm" data-sms="${x.number}">✉️</button><button class="btn sm ghost" data-delc="${x.number}">✕</button></div>`).join('') || `<div class="empty">${t('contacts')}</div>`}</div>`;
      } else {
        const r = US.get('recents', []);
        pv.innerHTML = r.map(x => `<div class="list-item"><span style="width:20px">${x.dir === 'in' ? '↙' : '↗'}</span><span class="grow"><b style="${x.ok ? '' : 'color:var(--bad)'}">${esc(Contacts.name(x.num))}</b><div class="small muted">${x.video ? '🎥 ' : ''}${new Date(x.ts).toLocaleString(LANG, { dateStyle: 'short', timeStyle: 'short' })}</div></span><button class="btn sm" data-call="${x.num}">📞</button></div>`).join('') || `<div class="empty">${t('recents')}</div>`;
      }
    };
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; draw(); return; }
      if (b.dataset.k) { if (num.length < 15) num += b.dataset.k; beep(700 + '0123456789'.indexOf(b.dataset.k) * 40, .08, 'sine', .08); draw(); }
      if (b.dataset.a === 'del') { num = num.slice(0, -1); draw(); }
      if (b.dataset.a === 'c') Phone.call(num, false);
      if (b.dataset.a === 'v') Phone.call(num, true);
      if (b.dataset.call) Phone.call(b.dataset.call, false);
      if (b.dataset.vcall) Phone.call(b.dataset.vcall, true);
      if (b.dataset.sms) openApp('messages', { args: b.dataset.sms });
      if (b.dataset.delc) { Contacts.save(Contacts.all().filter(x => x.number !== b.dataset.delc)); draw(); }
      if (b.dataset.a === 'addc') prompt2(t('add_contact'), [{ label: t('name') }, { label: t('number'), type: 'tel' }], ([n, nb]) => { nb = nb.replace(/\D/g, ''); if (!n || nb.length < 6) return false; Contacts.add(n, nb); draw(); });
    });
    const keyh = e => { if (tab === 'keypad' && WM.active === win && /^[0-9*#]$/.test(e.key)) { num += e.key; draw(); } if (tab === 'keypad' && WM.active === win && e.key === 'Backspace') { num = num.slice(0, -1); draw(); } if (tab === 'keypad' && WM.active === win && e.key === 'Enter') Phone.call(num, false); };
    document.addEventListener('keydown', keyh); win.onClose(() => document.removeEventListener('keydown', keyh));
    win.onClose(bus.on('net', draw)); win.onClose(bus.on('recents', () => tab === 'recents' && draw()));
    draw(); Net.start();
  }
});

/* ================= Photos ================= */
registerApp('photos', {
  name: 'app_photos', icon: '🖼️', color: 'linear-gradient(135deg,#ffb020,#ff5c8a 60%,#9b5cff)', w: 820, h: 580,
  render(body, win) {
    let photos = [];
    const draw = async () => {
      photos = await IDB.all();
      body.innerHTML = `<div class="row" style="padding:10px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--surface-solid);z-index:1"><b class="grow">${t('app_photos')} <span class="muted small">${photos.length}</span></b>
        <label class="btn sm primary">${t('upload')}<input type="file" accept="image/*" multiple hidden></label><button class="btn sm" data-a="cam">📷 ${t('take_photo')}</button></div>
        ${photos.length ? `<div class="ph-grid">${photos.map((p, i) => `<button data-i="${i}" style="background-image:url('${p.src}')" aria-label="${esc(p.name)}"></button>`).join('')}</div>` : `<div class="empty">🖼️<div>${t('no_photos')}</div></div>`}`;
      $('input[type=file]', body).onchange = async e => {
        for (const f of e.target.files) { const src = await shrinkImage(f, 2000); await savePhoto(src, f.name); }
      };
    };
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'cam') openApp('camera');
      if (b.dataset.i) view(+b.dataset.i);
    });
    const view = i => {
      const ov = document.createElement('div');
      ov.className = 'ph-view';
      const show = () => {
        const p = photos[i];
        ov.innerHTML = `<div class="row" style="padding:10px;color:#fff"><span class="grow small">${esc(p.name)} · ${new Date(p.ts).toLocaleDateString(LANG)}</span><button class="btn sm" data-v="x">✕</button></div>
          <img src="${p.src}" alt="${esc(p.name)}"><div class="row"><button class="btn sm" data-v="prev">‹</button><button class="btn sm" data-v="wp">${t('set_wallpaper')}</button><a class="btn sm" href="${p.src}" download="${esc(p.name.replace(/\.\w+$/, ''))}.jpg">${t('download')}</a><button class="btn sm danger" data-v="del">${t('delete')}</button><button class="btn sm" data-v="next">›</button></div>`;
      };
      show();
      document.body.appendChild(ov);
      const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') { i = (i + 1) % photos.length; show(); } if (e.key === 'ArrowLeft') { i = (i - 1 + photos.length) % photos.length; show(); } };
      const close = () => { ov.remove(); document.removeEventListener('keydown', key); };
      document.addEventListener('keydown', key);
      ov.onclick = async e => {
        const v = e.target.closest('[data-v]')?.dataset.v;
        if (v === 'x') close();
        if (v === 'next') { i = (i + 1) % photos.length; show(); }
        if (v === 'prev') { i = (i - 1 + photos.length) % photos.length; show(); }
        if (v === 'wp') { setWallpaper({ type: 'img', src: photos[i].src }); toast(t('wallpaper'), '✓'); }
        if (v === 'del') { await IDB.del(photos[i].id); close(); bus.emit('photos'); }
      };
    };
    win.onClose(bus.on('photos', draw));
    draw();
  }
});
function shrinkImage(file, max) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); };
    img.src = URL.createObjectURL(file);
  });
}

/* ================= Camera ================= */
registerApp('camera', {
  name: 'app_camera', icon: '📷', color: 'linear-gradient(135deg,#3b3f4a,#15171c)', w: 640, h: 560,
  render(body, win) {
    body.classList.add('noscroll');
    body.style.background = '#000';
    body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%"><video playsinline autoplay muted style="flex:1;min-height:0;width:100%;object-fit:cover;background:#000"></video>
      <div class="row" style="justify-content:center;padding:14px;gap:24px;background:#000"><button class="btn sm" data-a="flip">⟲ ${t('flip')}</button><button class="call-btn" data-a="snap" style="background:#fff;border:4px solid #888" aria-label="${t('capture')}"></button><button class="btn sm" data-a="photos">🖼️</button></div></div>`;
    const v = $('video', body);
    let stream = null, facing = 'user';
    const start = async () => {
      stream && stream.getTracks().forEach(x => x.stop());
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false }); v.srcObject = stream; v.style.transform = facing === 'user' ? 'scaleX(-1)' : ''; }
      catch { body.innerHTML = LZ.artifact ? artifactNoteHTML('the camera') : `<div class="empty" style="color:#fff">📷<div>Allow camera access to take photos.</div></div>`; }
    };
    body.onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'flip') { facing = facing === 'user' ? 'environment' : 'user'; start(); }
      if (a === 'photos') openApp('photos');
      if (a === 'snap' && v.videoWidth) {
        const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        const g = c.getContext('2d'); if (facing === 'user') { g.translate(c.width, 0); g.scale(-1, 1); }
        g.drawImage(v, 0, 0);
        v.style.opacity = .2; setTimeout(() => v.style.opacity = 1, 120); beep(1200, .05, 'square', .05);
        await savePhoto(c.toDataURL('image/jpeg', .9), 'IMG_' + new Date().toISOString().slice(0, 19).replace(/\D/g, ''));
        toast(t('app_camera'), t('saved_photos'), () => openApp('photos'));
      }
    };
    win.onClose(() => stream && stream.getTracks().forEach(x => x.stop()));
    start();
  }
});

/* ================= Calculator ================= */
registerApp('calc', {
  name: 'app_calc', icon: '🧮', color: 'linear-gradient(135deg,#5b6475,#2b313c)', w: 340, h: 520,
  render(body, win) {
    body.classList.add('noscroll');
    let expr = '', last = '0';
    body.innerHTML = `<div class="calc"><div class="calc-disp"><div class="e"></div><div class="v">0</div></div><div class="calc-keys">
      ${['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '='].map(k => `<button data-k="${k}" class="${'÷×−+='.includes(k) ? 'op' : 'C()±'.includes(k) ? 'fn' : ''}">${k}</button>`).join('')}</div></div>`;
    const E = $('.e', body), V = $('.v', body);
    const evalExpr = s => {
      const js = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
      if (!/^[\d+\-*/().\s]*$/.test(js)) throw 0;
      const r = Function('"use strict";return (' + js + ')')();
      if (!isFinite(r)) throw 0;
      return +parseFloat(r.toPrecision(12));
    };
    const press = k => {
      if (k === 'C') { expr = ''; last = '0'; }
      else if (k === '=') { try { last = String(evalExpr(expr)); E.textContent = expr + ' ='; expr = last; V.textContent = last; return; } catch { last = 'Error'; expr = ''; } }
      else if (k === '±') { expr = expr ? `−(${expr})` : '−'; }
      else expr += k;
      E.textContent = '';
      V.textContent = expr || last;
      try { if (expr && /[+\-*/×÷−]/.test(expr)) E.textContent = '= ' + evalExpr(expr); } catch {}
    };
    body.onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
    const key = e => {
      if (WM.active !== win) return;
      const m = { '*': '×', '/': '÷', '-': '−', '+': '+', Enter: '=', '=': '=', Escape: 'C', Backspace: 'BS' }[e.key] || (/^[\d.()]$/.test(e.key) ? e.key : null);
      if (!m) return; e.preventDefault();
      if (m === 'BS') { expr = expr.slice(0, -1); V.textContent = expr || '0'; } else press(m);
    };
    document.addEventListener('keydown', key); win.onClose(() => document.removeEventListener('keydown', key));
  }
});

/* ================= Notes ================= */
registerApp('notes', {
  name: 'app_notes', icon: '📝', color: 'linear-gradient(135deg,#ffd43b,#f59f00)', w: 760, h: 520,
  render(body) {
    body.classList.add('noscroll');
    let notes = US.get('notes', []), sel = notes[0]?.id || null;
    body.innerHTML = `<div class="split ${sel ? '' : ''}"><aside class="side"><div class="row" style="padding:10px"><input class="input grow" placeholder="${esc(t('search'))}" data-q><button class="btn sm primary" data-a="new" aria-label="${t('note_new')}">＋</button></div><div class="nl" style="padding:0 6px 10px"></div></aside><section class="main"></section></div>`;
    const split = $('.split', body), nl = $('.nl', body), main = $('.main', body), q = $('[data-q]', body);
    const save = () => US.set('notes', notes);
    const title = n => (n.text.split('\n')[0] || t('untitled')).slice(0, 60);
    const list = () => {
      const s = q.value.toLowerCase();
      nl.innerHTML = notes.filter(n => n.text.toLowerCase().includes(s)).sort((a, b) => b.ts - a.ts).map(n => `<button class="list-item ${n.id === sel ? 'on' : ''}" data-id="${n.id}"><span class="grow" style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(title(n))}</b><span class="small muted">${new Date(n.ts).toLocaleDateString(LANG)}</span></span></button>`).join('') || `<div class="empty small">${t('note_new')}</div>`;
    };
    const ed = () => {
      split.classList.toggle('has-sel', !!sel);
      const n = notes.find(x => x.id === sel);
      if (!n) { main.innerHTML = `<div class="empty">📝<button class="btn primary" data-a="new">${t('note_new')}</button></div>`; return; }
      main.innerHTML = `<div class="row" style="padding:8px 10px;border-bottom:1px solid var(--line)"><button class="btn sm back-btn" data-a="back">‹ ${t('back')}</button><span class="grow small muted">${new Date(n.ts).toLocaleString(LANG)}</span><button class="btn sm" data-a="del">${t('delete')}</button></div>
        <textarea class="input" style="flex:1;border:0;border-radius:0;resize:none;padding:16px;font-size:16px;line-height:1.6;background:var(--surface-solid)" placeholder="${esc(t('note_empty'))}">${esc(n.text)}</textarea>`;
      const ta = $('textarea', main);
      ta.oninput = () => { n.text = ta.value; n.ts = Date.now(); save(); list(); };
      if (!isMobile() && !n.text) ta.focus();
    };
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.id) { sel = b.dataset.id; list(); ed(); }
      if (b.dataset.a === 'new') { const n = { id: uid(), text: '', ts: Date.now() }; notes.push(n); sel = n.id; save(); list(); ed(); }
      if (b.dataset.a === 'del') { notes = notes.filter(x => x.id !== sel); sel = null; save(); list(); ed(); }
      if (b.dataset.a === 'back') { sel = null; list(); ed(); }
    });
    q.oninput = list;
    if (isMobile()) sel = null;
    list(); ed();
  }
});

/* ================= Clock ================= */
registerApp('clock', {
  name: 'app_clock', icon: '⏰', color: 'linear-gradient(135deg,#232a36,#0b0e13)', w: 480, h: 560,
  render(body, win) {
    let tab = 'clock', sw = US.get('sw', { run: false, start: 0, acc: 0, laps: [] }), tmr = null, tmrEnd = 0, tmrLeft = 300000;
    const fmt = ms => { const s = Math.floor(ms / 1000); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60, cs = Math.floor(ms % 1000 / 10); return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0') + (tab === 'stopwatch' ? '.' + String(cs).padStart(2, '0') : ''); };
    const swNow = () => sw.acc + (sw.run ? Date.now() - sw.start : 0);
    const draw = () => {
      body.innerHTML = `<div class="tabs">${['clock', 'stopwatch', 'timer'].map(k => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${k === 'clock' ? t('app_clock') : t(k)}</button>`).join('')}</div><div class="app-pad cv" style="display:grid;gap:16px;justify-items:center"></div>`;
      const cv = $('.cv', body);
      if (tab === 'clock') {
        const zones = [['New York', 'America/New_York'], ['London', 'Europe/London'], ['Bucharest', 'Europe/Bucharest'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney']];
        cv.innerHTML = `<div class="clock-big" data-live></div><div class="muted" data-date></div><div style="width:100%">${zones.map(z => `<div class="set-row"><span class="grow">${z[0]}</span><b data-tz="${z[1]}"></b></div>`).join('')}</div>`;
      } else if (tab === 'stopwatch') {
        cv.innerHTML = `<div class="clock-big" data-sw>${fmt(swNow())}</div><div class="row"><button class="btn ${sw.run ? 'danger' : 'good'}" data-a="ss">${sw.run ? t('stop') : t('start')}</button><button class="btn" data-a="lap">${sw.run ? t('lap') : t('reset')}</button></div>
          <div style="width:100%">${sw.laps.map((l, i) => `<div class="set-row"><span class="grow">${t('lap')} ${sw.laps.length - i}</span><b>${fmt(l)}</b></div>`).join('')}</div>`;
      } else {
        cv.innerHTML = `<div class="clock-big" data-tm>${fmt(tmr ? tmrEnd - Date.now() : tmrLeft)}</div>
          <div class="row">${[1, 3, 5, 10, 15, 30].map(m => `<button class="btn sm" data-m="${m}">${m} min</button>`).join('')}</div>
          <div class="row"><button class="btn ${tmr ? 'danger' : 'good'}" data-a="tm">${tmr ? t('stop') : t('start')}</button><button class="btn" data-a="tr">${t('reset')}</button></div>`;
      }
      upd();
    };
    const upd = () => {
      const now = new Date();
      const live = $('[data-live]', body); if (live) { live.textContent = now.toLocaleTimeString(LANG); $('[data-date]', body).textContent = now.toLocaleDateString(LANG, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); $$('[data-tz]', body).forEach(el => { try { el.textContent = now.toLocaleTimeString(LANG, { timeZone: el.dataset.tz, hour: '2-digit', minute: '2-digit' }); } catch {} }); }
      const s = $('[data-sw]', body); if (s) s.textContent = fmt(swNow());
      const m = $('[data-tm]', body); if (m && tmr) { const left = tmrEnd - Date.now(); if (left <= 0) { clearInterval(tmr); tmr = null; tmrLeft = 0; draw(); toast(t('timer'), t('time_up')); for (let i = 0; i < 6; i++) beep(880, .2, 'square', .1, i * .35); } else m.textContent = fmt(left); }
    };
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; draw(); }
      if (b.dataset.a === 'ss') { if (sw.run) { sw.acc += Date.now() - sw.start; sw.run = false; } else { sw.start = Date.now(); sw.run = true; } US.set('sw', sw); draw(); }
      if (b.dataset.a === 'lap') { if (sw.run) sw.laps.unshift(swNow()); else sw = { run: false, start: 0, acc: 0, laps: [] }; US.set('sw', sw); draw(); }
      if (b.dataset.m && !tmr) { tmrLeft = b.dataset.m * 60000; draw(); }
      if (b.dataset.a === 'tm') { if (tmr) { tmrLeft = tmrEnd - Date.now(); clearInterval(tmr); tmr = null; } else if (tmrLeft > 0) { tmrEnd = Date.now() + tmrLeft; tmr = setInterval(upd, 250); } draw(); }
      if (b.dataset.a === 'tr') { clearInterval(tmr); tmr = null; tmrLeft = 300000; draw(); }
    });
    const iv = setInterval(upd, 50); win.onClose(() => { clearInterval(iv); clearInterval(tmr); });
    draw();
  }
});

/* ================= Calendar ================= */
registerApp('calendar', {
  name: 'app_calendar', icon: '📅', color: 'linear-gradient(135deg,#ff6b6b,#e03131)', w: 640, h: 600,
  render(body) {
    const today = new Date(); let y = today.getFullYear(), m = today.getMonth(), sel = today.toISOString().slice(0, 10);
    const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    sel = key(today);
    const draw = () => {
      const ev = US.get('events', {});
      const first = new Date(y, m, 1), start = new Date(y, m, 1 - ((first.getDay() + 6) % 7));
      const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
      const dows = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LANG, { weekday: 'short' }));
      body.innerHTML = `<div class="app-pad"><div class="row" style="margin-bottom:12px"><button class="btn sm" data-a="p">‹</button><h3 class="grow" style="margin:0;text-align:center;text-transform:capitalize">${first.toLocaleDateString(LANG, { month: 'long', year: 'numeric' })}</h3><button class="btn sm" data-a="n">›</button><button class="btn sm" data-a="t">${t('today')}</button></div>
        <div class="cal-grid">${dows.map(d => `<div class="dow">${d}</div>`).join('')}${days.map(d => { const k = key(d); return `<button data-d="${k}" class="${d.getMonth() !== m ? 'out' : ''} ${k === key(today) ? 'today' : ''} ${k === sel ? 'sel' : ''}">${d.getDate()}${ev[k]?.length ? '<i></i>' : '<span style="height:5px"></span>'}</button>`; }).join('')}</div>
        <div class="row" style="margin-top:16px"><b class="grow">${new Date(sel + 'T12:00').toLocaleDateString(LANG, { weekday: 'long', day: 'numeric', month: 'long' })}</b><button class="btn sm primary" data-a="add">＋ ${t('event_add')}</button></div>
        <div>${(ev[sel] || []).map((x, i) => `<div class="set-row"><b style="width:56px">${esc(x.time || '')}</b><span class="grow">${esc(x.title)}</span><button class="btn sm ghost" data-del="${i}">✕</button></div>`).join('') || `<p class="muted">${t('no_events')}</p>`}</div></div>`;
    };
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'p') { m--; if (m < 0) { m = 11; y--; } draw(); }
      if (b.dataset.a === 'n') { m++; if (m > 11) { m = 0; y++; } draw(); }
      if (b.dataset.a === 't') { y = today.getFullYear(); m = today.getMonth(); sel = key(today); draw(); }
      if (b.dataset.d) { sel = b.dataset.d; const d = new Date(sel + 'T12:00'); if (d.getMonth() !== m) { m = d.getMonth(); y = d.getFullYear(); } draw(); }
      if (b.dataset.del) { const ev = US.get('events', {}); ev[sel].splice(+b.dataset.del, 1); US.set('events', ev); draw(); }
      if (b.dataset.a === 'add') prompt2(t('event_add'), [{ label: t('name') }, { label: 'Time', type: 'time' }], ([title, time]) => { if (!title) return false; const ev = US.get('events', {}); (ev[sel] = ev[sel] || []).push({ title, time }); ev[sel].sort((a, b) => (a.time || '').localeCompare(b.time || '')); US.set('events', ev); draw(); });
    });
    draw();
  }
});

/* ================= Settings ================= */
const ACCENTS = ['#4f8cff', '#9b5cff', '#ff5c8a', '#ff8a3d', '#2fbf71', '#16b8c9', '#e5b400', '#e04f5f'];
registerApp('settings', {
  name: 'app_settings', icon: '⚙️', color: 'linear-gradient(135deg,#8a94a6,#4b5363)', w: 820, h: 580,
  render(body, win, args) {
    body.classList.add('noscroll');
    let sec = args || (isMobile() ? null : 'account');
    const secs = [['account', '👤'], ['language', '🌍'], ['appearance', '🎨'], ['install', '📲'], ['network', '📡'], ['storage', '💾'], ['about', 'ℹ️']];
    const draw = () => {
      const p = Accounts.profile();
      body.innerHTML = `<div class="split ${sec ? 'has-sel' : ''}"><aside class="side" style="padding:8px">
        <div class="list-item" style="margin-bottom:6px">${avatarHTML(p, 40)}<span class="grow"><b>${esc(p.name)}</b><div class="small muted">${USER === 'guest' ? t('guest') : 'Lenfoz · @' + esc(USER)}</div></span></div>
        ${secs.map(([k, ic]) => `<button class="list-item ${sec === k ? 'on' : ''}" data-s="${k}"><span>${ic}</span><span class="grow">${t('set_' + k)}</span></button>`).join('')}</aside>
        <section class="main"><div class="app-pad sv" style="max-width:620px;width:100%"></div></section></div>`;
      const sv = $('.sv', body);
      const back = `<button class="btn sm back-btn" data-a="back" style="margin-bottom:10px">‹ ${t('back')}</button>`;
      if (!sec) return;
      if (sec === 'account') {
        sv.innerHTML = back + `<h2 class="sec">${t('set_account')}</h2><div class="card"><div class="row">${avatarHTML(p, 64)}<div class="grow"><b style="font-size:18px">${esc(p.name)}</b><div class="muted small">${USER === 'guest' ? t('guest') : 'Lenfoz ID: @' + esc(USER)}</div><div class="muted small">${t('your_number')}: ${fmtNum(p.number)}</div></div></div></div>
          <div class="set-row"><span class="grow"><b>${t('display_name')}</b></span><input class="input" style="width:200px" data-f="name" value="${esc(p.name)}" maxlength="30"></div>
          <div class="set-row"><span class="grow"><b>Avatar</b></span><div class="accents">${AVATAR_COLORS.map(c => `<button data-av="${c}" class="${p.color === c ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
          ${USER !== 'guest' ? `<div class="set-row"><span class="grow"><b>${t('password')}</b></span><button class="btn sm" data-a="pw">${t('edit')}</button></div>` : ''}
          <div class="row" style="margin-top:16px"><button class="btn" data-a="lock">${t('lock')}</button><button class="btn" data-a="out">${t('sign_out')}</button>${USER !== 'guest' ? `<button class="btn danger" data-a="delacct">${t('delete')}</button>` : `<button class="btn primary" data-a="out">${t('create')}</button>`}</div>`;
        $('[data-f=name]', sv).onchange = e => { const v = e.target.value.trim(); if (v) { Accounts.update({ name: v }); renderTaskbar(); draw(); } };
      }
      if (sec === 'language') {
        sv.innerHTML = back + `<h2 class="sec">${t('set_language')}</h2><p class="muted">${t('lang_pick')}</p>${Object.entries(LANGS).map(([k, v]) => `<button class="list-item ${k === LANG ? 'on' : ''}" data-lang="${k}"><b class="grow">${v}</b><span class="small">${k.toUpperCase()}</span>${k === LANG ? '✓' : ''}</button>`).join('')}`;
      }
      if (sec === 'appearance') {
        const th = US.get('theme', 'dark'), ac = US.get('accent', '#4f8cff'), wp = US.get('wallpaper', { id: 'aurora' });
        sv.innerHTML = back + `<h2 class="sec">${t('set_appearance')}</h2>
          <div class="set-row"><span class="grow"><b>${t('theme')}</b></span><div class="seg" style="width:200px"><button data-th="dark" class="${th === 'dark' ? 'on' : ''}">${t('dark')}</button><button data-th="light" class="${th === 'light' ? 'on' : ''}">${t('light')}</button></div></div>
          <div class="set-row"><span class="grow"><b>${t('accent')}</b></span><div class="accents">${ACCENTS.map(c => `<button data-ac="${c}" class="${ac === c ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
          <h2 class="sec">${t('wallpaper')}</h2><div class="wp-grid">${WALLPAPERS.map(w => `<button data-wp="${w.id}" class="${wp.id === w.id ? 'on' : ''}" style="background:${w.css}" aria-label="${w.id}"></button>`).join('')}</div>
          <p class="small muted">${t('more_wallpapers')} <button class="btn sm" data-a="wpapp">${US.get('installed', []).includes('wallpapers') ? t('open') : t('app_store')}</button></p>`;
      }
      if (sec === 'install') {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        sv.innerHTML = back + `<h2 class="sec">${t('set_install')}</h2><div class="card" style="display:grid;gap:12px;justify-items:start"><div class="row"><div class="logo-mark" style="width:56px;height:56px;font-size:30px">L</div><div><b>Lenfoz OS</b><div class="small muted">Progressive Web App · offline ready</div></div></div>
          ${isStandalone() ? `<b style="color:var(--good)">✓ ${t('install_done')}</b>` : installEvt ? `<button class="btn primary" data-a="install">📲 ${t('install_btn')}</button>` : ''}
          ${!isStandalone() ? `<div class="small"><p style="margin:4px 0">${ios ? '<b>' + t('install_ios') + '</b>' : t('install_ios')}</p><p style="margin:4px 0">${t('install_android')}</p><p style="margin:4px 0">${t('install_desktop')}</p></div>` : ''}</div>`;
      }
      if (sec === 'network') {
        sv.innerHTML = back + `<h2 class="sec">${t('set_network')}</h2>
          <div class="set-row"><span class="grow"><b>${t('your_number')}</b><span class="muted small">${fmtNum(Net.myNumber())}</span></span><button class="btn sm" data-a="copynum">Copy</button></div>
          <div class="set-row"><span class="grow"><b>${t('net_toggle')}</b><span class="muted small"><span class="net-dot ${Net.status === 'online' ? 'on' : Net.status === 'error' ? 'err' : ''}"></span> ${t(Net.status === 'online' ? 'online' : Net.status === 'connecting' ? 'connecting' : 'offline')}</span></span><label class="switch"><input type="checkbox" data-a="net" ${US.get('netOn', true) ? 'checked' : ''}><span></span></label></div>
          <p class="small muted">Phone and Messages connect you straight to other Lenfoz OS users with WebRTC. The free PeerJS server only introduces the two devices. Share your number with a friend who also runs Lenfoz OS.</p>`;
      }
      if (sec === 'storage') {
        let used = 0; try { for (const k in localStorage) if (k.startsWith('lz:' + USER)) used += (localStorage[k] || '').length; } catch {}
        sv.innerHTML = back + `<h2 class="sec">${t('set_storage')}</h2><div class="set-row"><span class="grow"><b>Settings, notes, messages</b></span><span>${(used / 1024).toFixed(1)} KB</span></div>
          <div class="set-row"><span class="grow"><b>${t('app_photos')}</b></span><span class="phc">…</span></div>
          <button class="btn danger" data-a="wipe" style="margin-top:14px">${t('clear_data')}</button>`;
        IDB.all().then(p => { const el = $('.phc', sv); if (el) el.textContent = p.length + ' · ' + (p.reduce((s, x) => s + x.src.length, 0) / 1048576).toFixed(1) + ' MB'; });
      }
      if (sec === 'about') {
        sv.innerHTML = back + `<h2 class="sec">${t('set_about')}</h2><div class="card" style="display:grid;gap:8px"><div class="row"><div class="logo-mark" style="width:56px;height:56px;font-size:30px">L</div><div><b style="font-size:18px">Lenfoz OS</b><div class="muted small">Version 1.0</div></div></div>
          <p class="small muted" style="margin:0">A web operating system with real apps that run inside this page. Weather data from Open-Meteo. Calls and messages over WebRTC with PeerJS. Discord through WidgetBot.</p>
          <p class="small muted" style="margin:0">Some sites, Roblox included, refuse to load inside other web pages. The Browser shows a blank page for those. Oofy Games brings blocky games that do run here.</p>
          <p class="small muted" style="margin:0">Tip: press Ctrl + Space to open the app launcher.</p></div>`;
      }
    };
    body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) { sec = b.dataset.s; draw(); }
      if (b.dataset.a === 'back') { sec = null; draw(); }
      if (b.dataset.lang) { setLang(b.dataset.lang); draw(); }
      if (b.dataset.th) { US.set('theme', b.dataset.th); applyTheme(); draw(); }
      if (b.dataset.ac) { US.set('accent', b.dataset.ac); applyTheme(); draw(); }
      if (b.dataset.av) { Accounts.update({ color: b.dataset.av }); renderTaskbar(); draw(); }
      if (b.dataset.wp) { setWallpaper({ id: b.dataset.wp }); draw(); }
      if (b.dataset.a === 'wpapp') openApp(US.get('installed', []).includes('wallpapers') ? 'wallpapers' : 'store');
      if (b.dataset.a === 'install') { await promptInstall(); draw(); }
      if (b.dataset.a === 'lock') lockScreen();
      if (b.dataset.a === 'out') signOut();
      if (b.dataset.a === 'copynum') { try { await navigator.clipboard.writeText(Net.myNumber()); toast(t('your_number'), '✓'); } catch {} }
      if (b.dataset.a === 'pw') prompt2(t('password'), [{ label: 'Current', type: 'password' }, { label: 'New', type: 'password' }], ([o, n]) => {
        (async () => { if (!(await Accounts.check(USER, o))) return toast(t('password'), t('err_wrong')); if (n.length < 4) return toast(t('password'), t('err_short')); const salt = uid(); Accounts.update({ salt, hash: await hashPw(n, salt) }); toast(t('password'), '✓'); })();
      });
      if (b.dataset.a === 'wipe') modal(`<h3>${t('clear_data')}?</h3><p class="muted">Notes, messages, photos, apps and settings for this account go away.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x>${t('cancel')}</button><button class="btn danger" data-y>${t('delete')}</button></div>`, (m, close) => {
        $('[data-x]', m).onclick = close;
        $('[data-y]', m).onclick = async () => { await IDB.clearUser(); Object.keys(localStorage).filter(k => k.startsWith('lz:' + USER + ':')).forEach(k => localStorage.removeItem(k)); close(); WM.closeAll(); startSession(USER); };
      });
      if (b.dataset.a === 'delacct') modal(`<h3>${t('delete')} @${esc(USER)}?</h3><p class="muted">This removes the Lenfoz account and all its data from this device.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-x>${t('cancel')}</button><button class="btn danger" data-y>${t('delete')}</button></div>`, (m, close) => {
        $('[data-x]', m).onclick = close;
        $('[data-y]', m).onclick = async () => { const u = USER; await IDB.clearUser(); Object.keys(localStorage).filter(k => k.startsWith('lz:' + u + ':')).forEach(k => localStorage.removeItem(k)); Accounts.remove(u); close(); signOut(); };
      });
    });
    body.addEventListener('change', e => {
      if (e.target.dataset.a === 'net') { US.set('netOn', e.target.checked); if (e.target.checked) Net.start(); else Net.stop(); }
    });
    win.onClose(bus.on('args:settings', s => { sec = s; draw(); }));
    win.onClose(bus.on('net', () => sec === 'network' && draw()));
    win.onClose(bus.on('installable', () => sec === 'install' && draw()));
    draw();
  }
});
