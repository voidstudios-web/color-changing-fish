/* Lenfoz OS App Store apps: downloaded on demand from the App Store. */
'use strict';

/* Small helper for game screens with a top bar and a back button */
function gameShell(body, title, onBack, extra = '') {
  body.classList.add('noscroll');
  body.innerHTML = `<div class="game-wrap"><div class="game-top"><button class="btn sm" data-g="back">‹ ${t('back')}</button><b class="grow">${esc(title)}</b>${extra}</div><div class="game-area"></div></div>`;
  $('[data-g=back]', body).onclick = onBack;
  return $('.game-area', body);
}
function swipe(el, cb) {
  let sx = 0, sy = 0;
  el.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  el.addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
}
const KEYDIR = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

/* ================= Basic Minigames ================= */
registerApp('minigames', {
  store: true, cat: 'games', size: '1.2 MB', rating: '4.7',
  desc: 'Snake, Tic-Tac-Toe, 2048 and Memory. Quick games for short breaks.',
  name: 'app_minigames', icon: '🎲', color: 'linear-gradient(135deg,#2fbf71,#16b8c9)', w: 560, h: 640,
  render(body, win) {
    let stop = () => {};
    const key = e => cur && cur.key && WM.active === win && cur.key(e);
    let cur = null;
    document.addEventListener('keydown', key);
    win.onClose(() => { document.removeEventListener('keydown', key); stop(); });
    const hub = () => {
      stop(); stop = () => {}; cur = null;
      body.classList.remove('noscroll');
      const games = [['snake', '🐍', 'Snake', '#2fbf71'], ['ttt', '❌', 'Tic-Tac-Toe', '#4f8cff'], ['2048', '🔢', '2048', '#ff8a3d'], ['memory', '🧠', 'Memory', '#9b5cff']];
      body.innerHTML = `<div class="app-pad"><h2 style="margin-top:0">${t('app_minigames')}</h2><div class="game-hub">${games.map(g => `<button class="game-card" data-game="${g[0]}" style="background:linear-gradient(135deg,${g[3]},#0006)"><span class="gi">${g[1]}</span><b>${g[2]}</b><span>${t('best')}: ${US.get('best_' + g[0], 0)}</span></button>`).join('')}</div></div>`;
      body.onclick = e => { const b = e.target.closest('[data-game]'); if (b && body.contains(b)) { body.onclick = null; G[b.dataset.game](); } };
    };
    const best = (k, v) => { if (v > US.get('best_' + k, 0)) { US.set('best_' + k, v); return true; } return false; };
    const G = {
      snake() {
        const area = gameShell(body, 'Snake', hub, `<span class="small">${t('score')}: <b data-sc>0</b> · ${t('best')}: ${US.get('best_snake', 0)}</span>`);
        area.innerHTML = `<div style="display:grid;gap:8px;justify-items:center"><canvas width="400" height="400"></canvas><div class="pad-btns"><span></span><button data-d="up">▲</button><span></span><button data-d="left">◀</button><button data-d="down">▼</button><button data-d="right">▶</button></div></div>`;
        const cv = $('canvas', area), g = cv.getContext('2d'), N = 20, S = 20;
        cv.style.width = 'min(100%, 400px, 52vh)';
        let snake, dir, next, food, score, dead, loop;
        const place = () => { do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; } while (snake.some(p => p.x === food.x && p.y === food.y)); };
        const reset = () => { snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]; dir = next = 'right'; score = 0; dead = false; place(); $('[data-sc]', body).textContent = 0; };
        const turn = d => { const opp = { up: 'down', down: 'up', left: 'right', right: 'left' }; if (d && opp[d] !== dir) next = d; if (dead) { reset(); } };
        const step = () => {
          if (dead) return draw();
          dir = next;
          const h = { ...snake[0] };
          h.x += dir === 'right' ? 1 : dir === 'left' ? -1 : 0; h.y += dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
          if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || snake.some(p => p.x === h.x && p.y === h.y)) { dead = true; beep(150, .3, 'sawtooth', .1); best('snake', score); return draw(); }
          snake.unshift(h);
          if (h.x === food.x && h.y === food.y) { score++; $('[data-sc]', body).textContent = score; beep(880, .06); place(); } else snake.pop();
          draw();
        };
        const draw = () => {
          g.fillStyle = '#10151f'; g.fillRect(0, 0, 400, 400);
          g.fillStyle = '#ff5c8a'; g.beginPath(); g.arc(food.x * S + S / 2, food.y * S + S / 2, S / 2 - 2, 0, 7); g.fill();
          snake.forEach((p, i) => { g.fillStyle = i ? '#2fbf71' : '#7dffb0'; g.fillRect(p.x * S + 1, p.y * S + 1, S - 2, S - 2); });
          if (dead) { g.fillStyle = '#000a'; g.fillRect(0, 0, 400, 400); g.fillStyle = '#fff'; g.font = 'bold 30px system-ui'; g.textAlign = 'center'; g.fillText(t('game_over'), 200, 190); g.font = '16px system-ui'; g.fillText(t('restart') + ': ▲▼◀▶', 200, 225); }
        };
        reset(); draw(); loop = setInterval(step, 120); stop = () => clearInterval(loop);
        cur = { key: e => { const d = KEYDIR[e.key]; if (d) { e.preventDefault(); turn(d); } } };
        area.onclick = e => { const b = e.target.closest('[data-d]'); if (b) turn(b.dataset.d); };
        swipe(cv, turn);
      },
      ttt() {
        const area = gameShell(body, 'Tic-Tac-Toe', hub, `<button class="btn sm" data-mode></button>`);
        let b, turnX, over, vsCpu = US.get('tttCpu', true), wins = 0;
        const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        const winner = s => { for (const l of lines) if (s[l[0]] && s[l[0]] === s[l[1]] && s[l[0]] === s[l[2]]) return s[l[0]]; return s.every(Boolean) ? 'D' : null; };
        const minimax = (s, me) => {
          const w = winner(s); if (w === 'O') return { v: 1 }; if (w === 'X') return { v: -1 }; if (w === 'D') return { v: 0 };
          let bestM = { v: me ? -2 : 2 };
          s.forEach((c, i) => { if (c) return; s[i] = me ? 'O' : 'X'; const r = minimax(s, !me).v; s[i] = null; if (me ? r > bestM.v : r < bestM.v) bestM = { v: r, i }; });
          return bestM;
        };
        const modeBtn = $('[data-mode]', body);
        const reset = () => { b = Array(9).fill(null); turnX = true; over = null; modeBtn.textContent = vsCpu ? '1P vs CPU' : '2 players'; draw(); };
        const draw = () => {
          area.innerHTML = `<div style="display:grid;gap:14px;justify-items:center"><div class="muted">${over ? (over === 'D' ? t('draw') : vsCpu && over === 'O' ? t('game_over') : (over === 'X' ? '❌' : '⭕') + ' ' + t('you_win')) : (turnX ? '❌' : '⭕')}</div>
            <div class="ttt">${b.map((c, i) => `<button data-c="${i}" style="color:${c === 'X' ? '#4f8cff' : '#ff5c8a'}">${c === 'X' ? '✕' : c === 'O' ? '○' : ''}</button>`).join('')}</div>
            <button class="btn primary" data-r>${t('new_game')}</button><div class="small muted">${t('best')}: ${US.get('best_ttt', 0)}</div></div>`;
        };
        const play = i => {
          if (over || b[i]) return;
          b[i] = turnX ? 'X' : 'O'; turnX = !turnX; beep(turnX ? 520 : 660, .06);
          over = winner(b);
          if (!over && vsCpu && !turnX) { const m = minimax(b.slice(), true); b[m.i] = 'O'; turnX = true; over = winner(b); }
          if (over === 'X' && vsCpu) { wins++; best('ttt', US.get('best_ttt', 0) + 1); }
          draw();
        };
        area.onclick = e => { const c = e.target.closest('[data-c]'); if (c) play(+c.dataset.c); if (e.target.closest('[data-r]')) reset(); };
        modeBtn.onclick = () => { vsCpu = !vsCpu; US.set('tttCpu', vsCpu); reset(); };
        reset();
      },
      '2048'() {
        const area = gameShell(body, '2048', hub, `<span class="small">${t('score')}: <b data-sc>0</b></span><button class="btn sm" data-r>${t('new_game')}</button>`);
        let grid, score;
        const colors = { 2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e' };
        const add = () => { const e = []; grid.forEach((v, i) => !v && e.push(i)); if (e.length) grid[e[Math.floor(Math.random() * e.length)]] = Math.random() < .9 ? 2 : 4; };
        const reset = () => { grid = Array(16).fill(0); score = 0; add(); add(); draw(); };
        const draw = () => {
          $('[data-sc]', body).textContent = score;
          const lost = !canMove();
          area.innerHTML = `<div style="display:grid;gap:10px;justify-items:center"><div class="g2048">${grid.map(v => `<div style="background:${v ? colors[v] || '#3c3a32' : '#cdc1b4'};color:${v > 4 ? '#fff' : '#776e65'};font-size:${v >= 1024 ? 20 : v >= 128 ? 23 : 28}px">${v || ''}</div>`).join('')}</div>${lost ? `<b>${t('game_over')}</b>` : ''}<span class="small muted">${t('best')}: ${US.get('best_2048', 0)}</span></div>`;
          swipe($('.g2048', area), move);
        };
        const canMove = () => grid.some((v, i) => !v || (i % 4 < 3 && v === grid[i + 1]) || (i < 12 && v === grid[i + 4]));
        const move = d => {
          const idx = []; for (let r = 0; r < 4; r++) { const row = []; for (let c = 0; c < 4; c++) row.push(d === 'left' ? r * 4 + c : d === 'right' ? r * 4 + 3 - c : d === 'up' ? c * 4 + r : (3 - c) * 4 + r); idx.push(row); }
          let moved = false;
          idx.forEach(row => {
            const vals = row.map(i => grid[i]).filter(Boolean);
            for (let i = 0; i < vals.length - 1; i++) if (vals[i] === vals[i + 1]) { vals[i] *= 2; score += vals[i]; vals.splice(i + 1, 1); }
            row.forEach((i, k) => { const nv = vals[k] || 0; if (grid[i] !== nv) moved = true; grid[i] = nv; });
          });
          if (moved) { add(); beep(400 + Math.min(score, 4000) / 10, .04, 'triangle', .06); best('2048', score); draw(); }
        };
        cur = { key: e => { const d = KEYDIR[e.key]; if (d) { e.preventDefault(); move(d); } } };
        $('[data-r]', body).onclick = reset;
        reset();
      },
      memory() {
        const area = gameShell(body, 'Memory', hub, `<span class="small">${t('moves')}: <b data-mv>0</b></span><button class="btn sm" data-r>${t('new_game')}</button>`);
        let cards, open, moves, lock;
        const reset = () => {
          const e = ['🐟', '🍕', '🚀', '🎸', '🌵', '🐙', '🍩', '⚽'];
          cards = [...e, ...e].sort(() => Math.random() - .5).map(v => ({ v, up: false, done: false }));
          open = []; moves = 0; lock = false; draw();
        };
        const draw = () => {
          $('[data-mv]', body).textContent = moves;
          const won = cards.every(c => c.done);
          area.innerHTML = `<div style="display:grid;gap:12px;justify-items:center"><div class="mem">${cards.map((c, i) => `<button data-i="${i}" class="${c.up ? 'up' : ''} ${c.done ? 'done' : ''}">${c.v}</button>`).join('')}</div>${won ? `<b>${t('you_win')}! ${moves} ${t('moves').toLowerCase()}</b>` : ''}</div>`;
        };
        area.onclick = e => {
          const b = e.target.closest('[data-i]'); if (!b || lock) return;
          const c = cards[b.dataset.i]; if (c.up || c.done) return;
          c.up = true; open.push(c); beep(600, .05);
          if (open.length === 2) {
            moves++;
            if (open[0].v === open[1].v) { open.forEach(x => x.done = true); open = []; beep(990, .1); if (cards.every(x => x.done)) { const sc = Math.max(1, 40 - moves); best('memory', sc); } }
            else { lock = true; setTimeout(() => { open.forEach(x => x.up = false); open = []; lock = false; draw(); }, 750); }
          }
          draw();
        };
        $('[data-r]', body).onclick = reset;
        reset();
      }
    };
    hub();
  }
});

/* ================= Oofy Games ================= */
registerApp('oofy', {
  store: true, cat: 'games', size: '3.8 MB', rating: '4.9',
  desc: 'Blocky games: Oofy Run, Blockverse 3D obby and the Fish Tank. Fall down and you hear the oof.',
  name: 'app_oofy', icon: '🟥', color: 'linear-gradient(135deg,#ff4d4d,#ff9f1a)', w: 900, h: 620,
  render(body, win) {
    let stop = () => {};
    win.onClose(() => stop());
    const hub = () => {
      stop(); stop = () => {};
      body.classList.remove('noscroll');
      body.innerHTML = `<div class="app-pad"><div class="store-hero" style="background:linear-gradient(135deg,#ff4d4d,#ff9f1a)"><h2>Oofy Games</h2><div>Pick a world and jump in.</div></div>
        <div class="game-hub">
          <button class="game-card" data-g="run" style="background:linear-gradient(135deg,#ff4d4d,#7a1010)"><span class="gi">🏃</span><b>Oofy Run</b><span>${t('best')}: ${US.get('best_oofyrun', 0)}</span></button>
          <button class="game-card" data-g="tower" style="background:linear-gradient(135deg,#9b5cff,#2b1060)"><span class="gi">🗼</span><b>Oofy Tower</b><span>${t('best')}: ${US.get('best_oofytower', 0)}</span></button>
          <button class="game-card" data-g="blockverse" style="background:linear-gradient(135deg,#2f8cff,#0b3a80)"><span class="gi">🧱</span><b>Blockverse 3D</b><span>Obby and building</span></button>
          <button class="game-card" data-g="fish" style="background:linear-gradient(135deg,#16b8c9,#0a4f63)"><span class="gi">🐟</span><b>Fish Tank</b><span>Color-changing fish</span></button>
        </div></div>`;
      body.onclick = e => {
        const b = e.target.closest('[data-g]'); if (!b || !body.contains(b) || b.dataset.g === 'back') return;
        body.onclick = null;
        const g = b.dataset.g;
        if (g === 'run') runner(false);
        if (g === 'tower') runner(true);
        if (g === 'blockverse' || g === 'fish') {
          const area = gameShell(body, g === 'fish' ? 'Fish Tank' : 'Blockverse 3D', hub);
          area.style.padding = 0;
          area.innerHTML = `<iframe src="${g === 'fish' ? LZ.games.fish : LZ.games.blockverse}" style="width:100%;height:100%;border:0;display:block" allow="fullscreen; autoplay" title="${g}"></iframe>`;
        }
      };
    };
    const oof = () => { try { const a = audio(), o = a.createOscillator(), gn = a.createGain(); o.type = 'square'; o.frequency.setValueAtTime(420, a.currentTime); o.frequency.exponentialRampToValueAtTime(110, a.currentTime + .28); gn.gain.setValueAtTime(.12, a.currentTime); gn.gain.exponentialRampToValueAtTime(.001, a.currentTime + .32); o.connect(gn).connect(a.destination); o.start(); o.stop(a.currentTime + .34); } catch {} };

    /* Oofy Run (side runner) and Oofy Tower (climb platforms) share one canvas engine */
    const runner = tower => {
      const area = gameShell(body, tower ? 'Oofy Tower' : 'Oofy Run', hub, `<span class="small">${t('score')}: <b data-sc>0</b> · ${t('best')}: <b data-bs>${US.get(tower ? 'best_oofytower' : 'best_oofyrun', 0)}</b></span>`);
      area.style.padding = 0;
      area.innerHTML = '<canvas style="width:100%;height:100%;border-radius:0;display:block"></canvas>';
      const cv = $('canvas', area), g = cv.getContext('2d');
      let W = 0, H = 0, raf, last = 0;
      const fit = () => { const r = area.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
      fit();
      const ro = new ResizeObserver(fit); ro.observe(area);
      const P = { x: 0, y: 0, vx: 0, vy: 0, w: 26, h: 38, ground: false, jumps: 0 };
      let st, obs, coins, plats, speed, score, dead, deadT, camY, keys = {}, txt = [];
      const reset = () => {
        dead = false; score = 0; speed = 300; obs = []; coins = []; txt = []; camY = 0;
        if (tower) {
          plats = [{ x: 0, y: 0, w: 9999 }];
          for (let i = 1; i < 12; i++) plats.push(newPlat(plats[i - 1]));
          P.x = W / 2; P.y = -P.h; P.vx = 0; P.vy = 0;
        } else { P.x = Math.min(140, W * .2); P.y = -P.h; P.vy = 0; }
        st = 'play';
      };
      const newPlat = prev => ({ x: clamp(prev.x === 0 ? W / 2 - 60 : prev.x + (Math.random() - .5) * 260, 10, Math.max(20, W - 130)), y: prev.y - (80 + Math.random() * 40), w: 80 + Math.random() * 60 });
      const jump = () => {
        if (dead) { if (performance.now() - deadT > 500) reset(); return; }
        if (P.ground || P.jumps < 2) { P.vy = tower ? -640 : -620; P.jumps++; P.ground = false; beep(520 + P.jumps * 120, .07, 'square', .05); }
      };
      const die = () => {
        if (dead) return; dead = true; deadT = performance.now(); oof();
        txt.push({ x: P.x, y: P.y - 20, s: 'OOF!', t: 1 });
        const k = tower ? 'best_oofytower' : 'best_oofyrun';
        if (score > US.get(k, 0)) { US.set(k, score); $('[data-bs]', body).textContent = score; }
      };
      const groundY = () => H * .78;
      const update = dt => {
        if (dead) return;
        const gy = tower ? 0 : groundY();
        if (tower) {
          const dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
          P.vx = dir * 300;
          P.x = (P.x + P.vx * dt + W) % W;
        }
        P.vy += 1700 * dt; P.y += P.vy * dt;
        P.ground = false;
        if (tower) {
          for (const p of plats) if (P.vy > 0 && P.x + P.w / 2 > p.x && P.x - P.w / 2 < p.x + p.w && P.y >= p.y && P.y - P.vy * dt <= p.y + 1) { P.y = p.y; P.vy = 0; P.ground = true; P.jumps = 0; }
          const top = Math.min(...plats.map(p => p.y));
          while (plats.length < 14 || top > camY - H) { plats.push(newPlat(plats[plats.length - 1])); if (plats.length > 40) plats.shift(); break; }
          const target = P.y - H * .6; if (target < camY) camY += (target - camY) * Math.min(1, dt * 5);
          score = Math.max(score, Math.floor(-P.y / 40));
          if (P.y > camY + H + 60) die();
          if (Math.random() < dt * 0.8) { const p = plats[plats.length - 1 - Math.floor(Math.random() * 4)]; if (p && p.y < camY) coins.push({ x: p.x + p.w / 2, y: p.y - 30 }); }
          coins = coins.filter(c => { if (Math.abs(c.x - P.x) < 24 && Math.abs(c.y - (P.y - P.h / 2)) < 30) { score += 5; beep(1200, .06); return false; } return c.y < camY + H + 50; });
        } else {
          if (P.y >= gy) { P.y = gy; P.vy = 0; P.ground = true; P.jumps = 0; }
          speed += dt * 6;
          score += dt * 10;
          const lastO = obs[obs.length - 1];
          if (!lastO || lastO.x < W - (240 + Math.random() * 280)) {
            const type = Math.random() < .55 ? 'spike' : Math.random() < .6 ? 'block' : 'fly';
            obs.push(type === 'spike' ? { t: type, x: W + 20, w: 30, h: 30 } : type === 'block' ? { t: type, x: W + 20, w: 34, h: 44 + Math.random() * 30 } : { t: type, x: W + 20, w: 40, h: 22, fy: 62 + Math.random() * 30 });
            if (Math.random() < .5) coins.push({ x: W + 160, y: gy - 90 - Math.random() * 60 });
          }
          obs.forEach(o => o.x -= speed * dt); coins.forEach(c => c.x -= speed * dt);
          obs = obs.filter(o => o.x > -60); coins = coins.filter(c => c.x > -30);
          for (const o of obs) {
            const oy = o.t === 'fly' ? gy - o.fy - o.h : gy - o.h;
            const pad = o.t === 'spike' ? 7 : 2;
            if (P.x + P.w / 2 - pad > o.x && P.x - P.w / 2 + pad < o.x + o.w && P.y > oy + pad && P.y - P.h < oy + o.h) die();
          }
          coins = coins.filter(c => { if (Math.abs(c.x - P.x) < 24 && Math.abs(c.y - (P.y - P.h / 2)) < 30) { score += 10; beep(1200, .06); txt.push({ x: c.x, y: c.y, s: '+10', t: .8 }); return false; } return true; });
        }
        txt.forEach(x => { x.t -= dt; x.y -= 40 * dt; }); txt = txt.filter(x => x.t > 0);
        $('[data-sc]', body).textContent = Math.floor(score);
      };
      const drawGuy = (x, y) => {
        g.save(); g.translate(x, y);
        const legs = P.ground && !dead ? Math.sin(performance.now() / 70) * 5 : 0;
        g.fillStyle = '#2b6fd6'; g.fillRect(-11, -14, 9, 14 + legs * .2); g.fillRect(2, -14, 9, 14 - legs * .2);
        g.fillStyle = '#22b14c'; g.fillRect(-13, -30, 26, 17);
        g.fillStyle = '#f5cd30'; g.fillRect(-19, -30, 6, 14); g.fillRect(13, -30, 6, 14);
        g.fillRect(-9, -44, 18, 14);
        g.fillStyle = '#111'; g.fillRect(-5, -40, 3, 3); g.fillRect(3, -40, 3, 3);
        g.fillRect(-4, -35, 8, 2);
        g.restore();
      };
      const draw = () => {
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, tower ? '#2b1060' : '#4fa8f5'); sky.addColorStop(1, tower ? '#9b5cff' : '#d2ecff');
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        if (tower) {
          g.save(); g.translate(0, -camY);
          plats.forEach(p => { g.fillStyle = p.w > 2000 ? '#3a2a6a' : '#ffb020'; g.fillRect(p.x, p.y, Math.min(p.w, W), 14); g.fillStyle = '#0003'; g.fillRect(p.x, p.y + 10, Math.min(p.w, W), 4); });
          coins.forEach(c => { g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(c.x, c.y, 9, 0, 7); g.fill(); });
          drawGuy(P.x, P.y);
          txt.forEach(x => { g.fillStyle = `rgba(255,255,255,${x.t})`; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText(x.s, x.x, x.y); });
          g.restore();
        } else {
          const gy = groundY(), off = (performance.now() / 1000 * speed) % 60;
          g.fillStyle = '#fff8'; for (let i = 0; i < 4; i++) { const cx = ((i * 260 - performance.now() / 30) % (W + 200) + W + 200) % (W + 200) - 100; g.fillRect(cx, 50 + i * 25, 90, 22); g.fillRect(cx + 20, 38 + i * 25, 50, 18); }
          g.fillStyle = '#4caf50'; g.fillRect(0, gy, W, 14);
          g.fillStyle = '#8d5a2b'; g.fillRect(0, gy + 14, W, H - gy);
          g.fillStyle = '#0002'; for (let x = -off; x < W; x += 60) g.fillRect(x, gy + 14, 30, H - gy);
          obs.forEach(o => {
            if (o.t === 'spike') { g.fillStyle = '#d8dde6'; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(o.x + k * 15, gy); g.lineTo(o.x + k * 15 + 7.5, gy - o.h); g.lineTo(o.x + k * 15 + 15, gy); g.fill(); } }
            else if (o.t === 'block') { g.fillStyle = '#e04f5f'; g.fillRect(o.x, gy - o.h, o.w, o.h); g.fillStyle = '#0003'; g.fillRect(o.x, gy - o.h, o.w, 6); }
            else { const y = gy - o.fy - o.h; g.fillStyle = '#7a2bd6'; g.fillRect(o.x, y, o.w, o.h); g.fillStyle = '#fff'; g.fillRect(o.x + 6, y + 6, 6, 6); }
          });
          coins.forEach(c => { g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(c.x, c.y, 9, 0, 7); g.fill(); g.fillStyle = '#e5a800'; g.fillRect(c.x - 2, c.y - 5, 4, 10); });
          drawGuy(P.x, P.y);
          txt.forEach(x => { g.fillStyle = `rgba(0,0,0,${x.t})`; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText(x.s, x.x, x.y); });
        }
        if (dead) {
          g.fillStyle = '#0008'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center';
          g.font = 'bold 44px system-ui'; g.fillText('OOF!', W / 2, H / 2 - 20);
          g.font = '18px system-ui'; g.fillText(`${t('score')}: ${Math.floor(score)}  ·  ${t('restart')}: tap / space`, W / 2, H / 2 + 20);
        } else if (score < 1 && !tower) {
          g.fillStyle = '#000a'; g.font = '16px system-ui'; g.textAlign = 'center'; g.fillText('Tap or press Space to jump. Jump twice for a double jump.', W / 2, 30);
        } else if (tower && score < 2) {
          g.fillStyle = '#fffc'; g.font = '16px system-ui'; g.textAlign = 'center'; g.fillText('← → or tilt with the side buttons. Space or tap the middle to jump.', W / 2, 30);
        }
      };
      const frame = ts => { const dt = Math.min(.033, (ts - (last || ts)) / 1000); last = ts; if (W) update(dt); draw(); raf = requestAnimationFrame(frame); };
      const kd = e => {
        if (WM.active !== win) return;
        if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); if (!e.repeat) jump(); }
        if (['ArrowLeft', 'a', 'A'].includes(e.key)) keys.left = true;
        if (['ArrowRight', 'd', 'D'].includes(e.key)) keys.right = true;
      };
      const ku = e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) keys.left = false; if (['ArrowRight', 'd', 'D'].includes(e.key)) keys.right = false; };
      const pd = e => {
        if (tower) { const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width; if (fx < .33) keys.left = true; else if (fx > .67) keys.right = true; else jump(); if (dead) jump(); }
        else jump();
      };
      const pu = () => { keys.left = keys.right = false; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
      cv.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu);
      stop = () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('pointerup', pu); };
      requestAnimationFrame(() => { fit(); reset(); raf = requestAnimationFrame(frame); });
    };
    hub();
  }
});

/* ================= Wallpapers ================= */
window.EXTRA_WALLPAPERS = [
  { id: 'lava', css: 'radial-gradient(circle at 30% 70%,#ff3d00,transparent 45%),radial-gradient(circle at 70% 30%,#ffb300,transparent 40%),#2a0a00' },
  { id: 'forest', css: 'linear-gradient(180deg,#134e5e,#71b280)' },
  { id: 'peach', css: 'linear-gradient(135deg,#ffecd2,#fcb69f)' },
  { id: 'galaxy', css: 'radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 80%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 60%,#fff,transparent),radial-gradient(1px 1px at 85% 20%,#fff,transparent),radial-gradient(ellipse at 60% 40%,#5f2c82,#0b0b2b 70%)' },
  { id: 'grid', css: 'linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(160deg,#1e3c72,#2a5298)' },
  { id: 'stripes', css: 'repeating-linear-gradient(45deg,#ff5c8a 0 40px,#ff7aa0 40px 80px)' },
  { id: 'dots', css: 'radial-gradient(#ffffff22 2px,transparent 2px) 0 0/24px 24px,linear-gradient(135deg,#0f9b8e,#0b3d6e)' },
  { id: 'sky', css: 'linear-gradient(180deg,#4fa8f5,#d2ecff)' },
  { id: 'mono', css: 'linear-gradient(160deg,#232526,#414345)' },
  { id: 'neon', css: 'linear-gradient(135deg,#00f5a0,#00d9f5 50%,#a100f5)' },
  { id: 'berry', css: 'linear-gradient(135deg,#8e2de2,#4a00e0)' },
  { id: 'citrus', css: 'linear-gradient(135deg,#f7971e,#ffd200)' },
  { id: 'blocks', css: 'conic-gradient(from 90deg at 2px 2px,#0000 90deg,#ffffff18 0) 0 0/48px 48px,linear-gradient(135deg,#ff4d4d,#ff9f1a)' },
  { id: 'waves', css: 'radial-gradient(circle at 100% 50%,transparent 20%,#ffffff10 21%,#ffffff10 34%,transparent 35%,transparent) 0 0/60px 60px,linear-gradient(180deg,#0f2027,#2c5364)' }
];
registerApp('wallpapers', {
  store: true, cat: 'tools', size: '0.6 MB', rating: '4.8',
  desc: 'Twenty wallpapers, your own pictures and an auto-change timer for the desktop.',
  name: 'app_wallpapers', icon: '🏞️', color: 'linear-gradient(135deg,#43cea2,#185a9d)', w: 760, h: 560,
  render(body, win) {
    const draw = async () => {
      const cur = US.get('wallpaper', { id: 'aurora' }), auto = US.get('wpAuto', 0);
      const all = [...WALLPAPERS, ...EXTRA_WALLPAPERS];
      const photos = (await IDB.all()).slice(0, 12);
      body.innerHTML = `<div class="app-pad">
        <div class="row" style="margin-bottom:12px"><b class="grow">${t('app_wallpapers')}</b><label class="btn sm primary">${t('upload')}<input type="file" accept="image/*" hidden></label><button class="btn sm" data-a="shuffle">🔀</button></div>
        <div class="set-row"><span class="grow"><b>Auto-change</b><span class="small muted">Every few minutes, a new wallpaper</span></span><select class="input" style="width:auto" data-a="auto">${[[0, 'Off'], [1, '1 min'], [5, '5 min'], [15, '15 min'], [60, '1 hour']].map(([v, l]) => `<option value="${v}" ${auto == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <h2 class="sec">Collection</h2><div class="wp-grid">${all.map(w => `<button data-wp="${w.id}" class="${cur.id === w.id ? 'on' : ''}" style="background:${w.css}" aria-label="${w.id}"></button>`).join('')}</div>
        ${photos.length ? `<h2 class="sec">${t('app_photos')}</h2><div class="wp-grid">${photos.map(p => `<button data-ph="${p.id}" style="background-image:url('${p.src}')" aria-label="${esc(p.name)}"></button>`).join('')}</div>` : ''}
        <h2 class="sec">From a link</h2><form class="row"><input class="input grow" type="url" placeholder="https://…/image.jpg" name="u"><button class="btn">${t('set_wallpaper')}</button></form></div>`;
      $('input[type=file]', body).onchange = async e => { const f = e.target.files[0]; if (!f) return; const src = await shrinkImage(f, 2400); await savePhoto(src, f.name); setWallpaper({ type: 'img', src }); draw(); };
      $('form', body).onsubmit = e => { e.preventDefault(); const u = e.target.u.value.trim(); if (/^https?:\/\//.test(u)) { setWallpaper({ type: 'img', src: u }); draw(); } };
      $('[data-a=auto]', body).onchange = e => { US.set('wpAuto', +e.target.value); scheduleWpAuto(); };
      body.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.wp) { setWallpaper({ id: b.dataset.wp }); draw(); }
        if (b.dataset.ph) { const p = photos.find(x => x.id === b.dataset.ph); if (p) { setWallpaper({ type: 'img', src: p.src }); draw(); } }
        if (b.dataset.a === 'shuffle') { setWallpaper({ id: all[Math.floor(Math.random() * all.length)].id }); draw(); }
      };
    };
    draw();
  }
});
let wpTimer = null;
function scheduleWpAuto() {
  clearInterval(wpTimer);
  if (!USER || !US.get('installed', []).includes('wallpapers')) return;
  const m = US.get('wpAuto', 0); if (!m) return;
  wpTimer = setInterval(() => { const all = [...WALLPAPERS, ...EXTRA_WALLPAPERS]; setWallpaper({ id: all[Math.floor(Math.random() * all.length)].id }); }, m * 60000);
}
bus.on('session', scheduleWpAuto);

/* ================= Paint ================= */
registerApp('paint', {
  store: true, cat: 'tools', size: '0.4 MB', rating: '4.6',
  desc: 'Draw with brushes and colors, then save your art to Photos.',
  name: 'app_paint', icon: '🎨', color: 'linear-gradient(135deg,#ff5c8a,#ffb020)', w: 820, h: 600,
  render(body, win) {
    body.classList.add('noscroll');
    const sw = ['#111111', '#ffffff', '#e03131', '#f08c00', '#ffd43b', '#2fbf71', '#16b8c9', '#4f8cff', '#9b5cff', '#ff5c8a'];
    body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%"><div class="paint-tools"><input type="color" value="#4f8cff" aria-label="Color">${sw.map(c => `<button class="swatch" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}
      <input type="range" min="1" max="60" value="8" aria-label="Size" style="width:100px"><button class="btn sm" data-a="er">Eraser</button><button class="btn sm" data-a="undo">↶</button><button class="btn sm" data-a="clr">${t('reset')}</button><span class="grow"></span><button class="btn sm primary" data-a="save">${t('save')}</button></div>
      <div style="flex:1;min-height:0;position:relative;background:#fff"><canvas style="position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair"></canvas></div></div>`;
    const cv = $('canvas', body), g = cv.getContext('2d'), col = $('input[type=color]', body), size = $('input[type=range]', body);
    let erase = false, drawing = false, lx = 0, ly = 0, hist = [];
    const fit = () => {
      const r = cv.parentElement.getBoundingClientRect(); if (!r.width) return;
      const old = cv.width ? g.getImageData(0, 0, cv.width, cv.height) : null;
      cv.width = r.width; cv.height = r.height; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      if (old) g.putImageData(old, 0, 0);
    };
    const ro = new ResizeObserver(fit); ro.observe(cv.parentElement); win.onClose(() => ro.disconnect());
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); hist.push(g.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 20) hist.shift(); drawing = true; [lx, ly] = pos(e); line(lx, ly, lx + .1, ly + .1, e.pressure); };
    cv.onpointermove = e => { if (!drawing) return; const [x, y] = pos(e); line(lx, ly, x, y, e.pressure); lx = x; ly = y; };
    cv.onpointerup = cv.onpointercancel = () => drawing = false;
    const line = (a, b, c, d, p) => { g.strokeStyle = erase ? '#fff' : col.value; g.lineWidth = size.value * (p && p !== .5 ? p * 2 : 1); g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    body.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) { col.value = b.dataset.c; erase = false; $('[data-a=er]', body).classList.remove('primary'); }
      if (b.dataset.a === 'er') { erase = !erase; b.classList.toggle('primary', erase); }
      if (b.dataset.a === 'undo' && hist.length) g.putImageData(hist.pop(), 0, 0);
      if (b.dataset.a === 'clr') { hist.push(g.getImageData(0, 0, cv.width, cv.height)); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
      if (b.dataset.a === 'save') { await savePhoto(cv.toDataURL('image/png'), 'Drawing ' + new Date().toLocaleDateString(LANG)); toast(t('app_paint'), t('saved_photos'), () => openApp('photos')); }
    };
  }
});

/* ================= Piano ================= */
registerApp('piano', {
  store: true, cat: 'tools', size: '0.3 MB', rating: '4.7',
  desc: 'Two octaves to play with your mouse, finger or keyboard.',
  name: 'app_piano', icon: '🎹', color: 'linear-gradient(135deg,#232526,#5b6475)', w: 760, h: 360,
  render(body, win) {
    const whites = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const wKeys = 'asdfghjkl;\'zxc'.split('');
    const blacks = [[0, 'w'], [1, 'e'], [3, 't'], [4, 'y'], [5, 'u'], [7, 'o'], [8, 'p'], [10, '['], [11, ']'], [12, '\\']];
    const semi = [0, 2, 4, 5, 7, 9, 11];
    const freq = (wi, sharp) => 261.63 * Math.pow(2, (Math.floor(wi / 7) * 12 + semi[wi % 7] + (sharp ? 1 : 0)) / 12);
    body.innerHTML = `<div class="app-pad"><div class="row" style="margin-bottom:10px"><b class="grow">${t('app_piano')}</b><select class="input" style="width:auto" data-w><option value="triangle">Soft</option><option value="sine">Pure</option><option value="square">Retro</option><option value="sawtooth">Bright</option></select></div>
      <div style="overflow-x:auto;padding-bottom:6px"><div class="piano">${whites.map((n, i) => `<div class="w" data-f="${freq(i)}" data-k="${wKeys[i]}">${n}<br>${wKeys[i].toUpperCase()}</div>`).join('')}
      ${blacks.map(([i, k]) => `<div class="b" data-f="${freq(i, true)}" data-k="${k}" style="left:calc(${(i + 1) / 14 * 100}% - 3.2%);width:6.4%">${k.toUpperCase()}</div>`).join('')}</div></div>
      <p class="small muted">Play with the keyboard: white keys on A S D F…, black keys on W E T Y U…</p></div>`;
    const pn = $('.piano', body), wv = $('[data-w]', body);
    const play = el => {
      if (!el) return; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 180);
      try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = wv.value; o.frequency.value = +el.dataset.f; g.gain.setValueAtTime(.2, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + 1.2); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 1.25); } catch {}
    };
    pn.onpointerdown = e => { const k = e.target.closest('[data-f]'); play(k); };
    const kd = e => { if (WM.active !== win || e.repeat || e.target.tagName === 'SELECT') return; const el = $$('[data-k]', pn).find(x => x.dataset.k === e.key.toLowerCase()); if (el) { e.preventDefault(); play(el); } };
    document.addEventListener('keydown', kd); win.onClose(() => document.removeEventListener('keydown', kd));
  }
});
