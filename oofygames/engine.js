/* Oofy Games engine: Oofy Run, Oofy Tower and Oofy Dodge on one canvas.
   OofyGame.mount(canvas, { game, demo, still, onScore, onOver }) returns { stop, restart }. */
(function () {
  'use strict';
  const store = {
    get(k, d) { try { const v = localStorage.getItem('oofy:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('oofy:' + k, JSON.stringify(v)); } catch {} }
  };
  const SKINS = [
    { id: 'classic', name: 'Classic', head: '#f5cd30', shirt: '#22b14c', legs: '#2b6fd6' },
    { id: 'fire', name: 'Fire', head: '#f5cd30', shirt: '#ff4d4d', legs: '#2b2b2b' },
    { id: 'ocean', name: 'Ocean', head: '#ffd9b3', shirt: '#16b8c9', legs: '#0b3a80' },
    { id: 'royal', name: 'Royal', head: '#f5cd30', shirt: '#9b5cff', legs: '#ffd43b' },
    { id: 'ghost', name: 'Ghost', head: '#eef2f8', shirt: '#c9d3e3', legs: '#8a94a6' },
    { id: 'lime', name: 'Lime', head: '#c6f06e', shirt: '#2fbf71', legs: '#145c36' }
  ];
  const skin = () => SKINS.find(s => s.id === store.get('skin', 'classic')) || SKINS[0];

  let AC = null;
  const audio = () => { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
  const beep = (f, d = .08, type = 'square', v = .05) => {
    if (store.get('muted', false)) return;
    try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + .02); } catch {}
  };
  const oof = () => {
    if (store.get('muted', false)) return;
    try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.setValueAtTime(420, a.currentTime); o.frequency.exponentialRampToValueAtTime(110, a.currentTime + .28); g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .32); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .34); } catch {}
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function drawGuy(g, x, y, s, moving, t, dead) {
    g.save(); g.translate(x, y);
    if (dead) g.rotate(-.5);
    const legs = moving ? Math.sin(t / 70) * 5 : 0;
    g.fillStyle = s.legs; g.fillRect(-11, -14, 9, 14 + legs * .2); g.fillRect(2, -14, 9, 14 - legs * .2);
    g.fillStyle = s.shirt; g.fillRect(-13, -30, 26, 17);
    g.fillStyle = s.head; g.fillRect(-19, -30, 6, 14); g.fillRect(13, -30, 6, 14); g.fillRect(-9, -44, 18, 14);
    g.fillStyle = '#111'; g.fillRect(-5, -40, 3, 3); g.fillRect(3, -40, 3, 3);
    if (dead) g.fillRect(-4, -34, 8, 3); else g.fillRect(-4, -35, 8, 2);
    g.restore();
  }

  function mount(cv, opts) {
    const game = opts.game || 'run', demo = !!opts.demo;
    const g = cv.getContext('2d');
    let W = 0, H = 0, raf = 0, last = 0, running = true;
    const fit = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      if (!r.width || !r.height) return;
      W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
    };
    const ro = new ResizeObserver(() => { fit(); if (opts.still) draw(); }); ro.observe(cv);
    fit();

    const P = { x: 0, y: 0, vx: 0, vy: 0, w: 26, h: 44, ground: false, jumps: 0 };
    let obs, coins, plats, speed, score, dead, deadT, camY, txt, spawnT, clock, lava, climbing;
    const keys = { left: false, right: false };
    const bestKey = 'best_' + game;

    const groundY = () => Math.round(H * .8);
    const newPlat = prev => ({ x: clamp(prev.w > 2000 ? W / 2 - 60 : prev.x + (Math.random() - .5) * Math.min(300, W * .6), 10, Math.max(20, W - 140)), y: prev.y - (78 + Math.random() * 42), w: 80 + Math.random() * 60 });

    function reset() {
      dead = false; climbing = false; lava = 1e9; score = 0; speed = 300; obs = []; coins = []; txt = []; camY = 0; spawnT = 0; clock = 0;
      P.vx = 0; P.vy = 0; P.jumps = 0;
      if (game === 'tower') { plats = [{ x: 0, y: 0, w: 99999 }]; while (plats.length < 14) plats.push(newPlat(plats[plats.length - 1])); P.x = W / 2; P.y = 0; camY = -H * .85; }
      else if (game === 'dodge') { P.x = W / 2; P.y = groundY(); }
      else { P.x = Math.min(140, W * .2); P.y = groundY(); }
      opts.onScore && opts.onScore(0);
    }
    function jump() {
      if (dead) { if (performance.now() - deadT > 450) reset(); return; }
      if (game === 'dodge') return;
      if (P.ground || P.jumps < 2) { P.vy = -640; P.jumps++; P.ground = false; if (!demo) beep(520 + P.jumps * 120, .07); }
    }
    function die() {
      if (dead) return;
      if (demo) { reset(); return; }
      dead = true; deadT = performance.now(); oof();
      txt.push({ x: P.x, y: P.y - 50, s: 'OOF!', t: 1.2 });
      const best = store.get(bestKey, 0), s = Math.floor(score);
      if (s > best) store.set(bestKey, s);
      opts.onOver && opts.onOver(s, Math.max(best, s), s > best);
    }
    const addScore = (n, x, y) => { score += n; if (n >= 5) { txt.push({ x, y, s: '+' + n, t: .8 }); if (!demo) beep(1200, .06); } };

    function update(dt) {
      clock += dt;
      txt.forEach(x => { x.t -= dt; x.y -= 40 * dt; }); txt = txt.filter(x => x.t > 0);
      if (dead) return;
      const gy = groundY();
      if (game === 'run') {
        if (demo) { const nx = obs.find(o => o.x + o.w > P.x - 10); if (nx && P.ground && nx.x - P.x < speed * .26 && !(nx.t === 'fly' && nx.fy > 50)) jump(); }
        P.vy += 1700 * dt; P.y += P.vy * dt;
        if (P.y >= gy) { P.y = gy; P.vy = 0; P.ground = true; P.jumps = 0; } else P.ground = false;
        speed += dt * 6; score += dt * 10;
        const lastO = obs[obs.length - 1];
        if (!lastO || lastO.x < W - (260 + Math.random() * 280)) {
          const r = Math.random(), type = r < .5 ? 'spike' : r < .8 ? 'block' : 'fly';
          obs.push(type === 'spike' ? { t: type, x: W + 20, w: 30, h: 30 } : type === 'block' ? { t: type, x: W + 20, w: 34, h: 44 + Math.random() * 28 } : { t: type, x: W + 20, w: 40, h: 22, fy: 64 + Math.random() * 26 });
          if (Math.random() < .5) coins.push({ x: W + 170, y: gy - 90 - Math.random() * 60 });
        }
        obs.forEach(o => o.x -= speed * dt); coins.forEach(c => c.x -= speed * dt);
        obs = obs.filter(o => o.x > -60); coins = coins.filter(c => c.x > -30);
        for (const o of obs) {
          const oy = o.t === 'fly' ? gy - o.fy - o.h : gy - o.h, pad = o.t === 'spike' ? 7 : 2;
          if (P.x + P.w / 2 - pad > o.x && P.x - P.w / 2 + pad < o.x + o.w && P.y > oy + pad && P.y - P.h < oy + o.h) die();
        }
      } else if (game === 'tower') {
        const dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
        if (demo) {
          const next = plats.filter(p => p.y < P.y - 10).sort((a, b) => b.y - a.y)[0];
          if (next) { const cx = next.x + next.w / 2; keys.left = cx < P.x - 12; keys.right = cx > P.x + 12; if (P.ground) jump(); }
        }
        P.vx = dir * 320; P.x = ((P.x + P.vx * dt) % W + W) % W;
        P.vy += 1700 * dt; const py = P.y; P.y += P.vy * dt; P.ground = false;
        for (const p of plats) if (P.vy >= 0 && P.x + P.w / 2 > p.x && P.x - P.w / 2 < p.x + p.w && P.y >= p.y && py <= p.y + 1) { P.y = p.y; P.vy = 0; P.ground = true; P.jumps = 0; }
        while (plats[plats.length - 1].y > camY - H * .5) { const np = newPlat(plats[plats.length - 1]); plats.push(np); if (Math.random() < .35) coins.push({ x: np.x + np.w / 2, y: np.y - 30 }); }
        plats = plats.filter(p => p.y < camY + H + 200);
        const target = P.y - H * .6; if (target < camY) camY += (target - camY) * Math.min(1, dt * 5);
        score = Math.max(score, Math.floor(-P.y / 40));
        if (!climbing && P.y < -20) { climbing = true; lava = 160; }
        if (climbing) { lava = Math.min(lava - (22 + clock * 1.2) * dt, camY + H + 30); if (P.y > lava) die(); }
        if (P.y > camY + H + 60) die();
        coins = coins.filter(c => { if (Math.abs(c.x - P.x) < 24 && Math.abs(c.y - (P.y - P.h / 2)) < 32) { addScore(5, c.x, c.y); return false; } return c.y < camY + H + 50; });
      } else {
        if (demo) { const threat = obs.filter(o => o.y > H * .35 && Math.abs(o.x + o.w / 2 - P.x) < o.w / 2 + 40)[0]; keys.left = keys.right = false; if (threat) { if (threat.x + threat.w / 2 > P.x) keys.left = true; else keys.right = true; } if (P.x < 60) { keys.left = false; keys.right = true; } if (P.x > W - 60) { keys.right = false; keys.left = true; } }
        const dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
        P.x = clamp(P.x + dir * 380 * dt, 20, W - 20); P.y = gy; P.ground = true;
        score += dt * 10; spawnT -= dt;
        const rate = Math.max(.12, (.9 - clock * .012) * 640 / Math.max(640, W));
        if (spawnT <= 0) { spawnT = rate; const w = 28 + Math.random() * 46; obs.push({ x: Math.random() * (W - w), y: -60, w, h: w, vy: 180 + clock * 6 + Math.random() * 120, c: ['#e04f5f', '#9b5cff', '#ff8a3d', '#16b8c9'][Math.floor(Math.random() * 4)] }); if (Math.random() < .3) coins.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 160 }); }
        obs.forEach(o => o.y += o.vy * dt); coins.forEach(c => c.y += c.vy * dt);
        obs = obs.filter(o => o.y < H + 60);
        for (const o of obs) if (P.x + 10 > o.x && P.x - 10 < o.x + o.w && P.y - P.h + 4 < o.y + o.h && P.y > o.y) die();
        coins = coins.filter(c => { if (Math.abs(c.x - P.x) < 26 && Math.abs(c.y - (P.y - P.h / 2)) < 34) { addScore(10, c.x, c.y); return false; } return c.y < H + 30; });
      }
      if (game === 'run') coins = coins.filter(c => { if (Math.abs(c.x - P.x) < 24 && Math.abs(c.y - (P.y - P.h / 2)) < 32) { addScore(10, c.x, c.y); return false; } return true; });
      opts.onScore && opts.onScore(Math.floor(score));
    }

    function coin(x, y) { g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#e5a800'; g.fillRect(x - 2, y - 5, 4, 10); }
    function draw() {
      if (!W) return;
      const t = performance.now(), s = skin();
      if (game === 'tower') {
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2b1060'); sky.addColorStop(1, '#9b5cff'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffffff22'; for (let i = 0; i < 40; i++) { const sx = (i * 97) % W, sy = ((i * 53 - camY * .2) % H + H) % H; g.fillRect(sx, sy, 2, 2); }
        g.save(); g.translate(0, -camY);
        plats.forEach(p => { const w = Math.min(p.w, W); g.fillStyle = p.w > 2000 ? '#3a2a6a' : '#ffb020'; g.fillRect(p.x, p.y, w, p.w > 2000 ? H : 14); g.fillStyle = '#0003'; if (p.w < 2000) g.fillRect(p.x, p.y + 10, w, 4); });
        coins.forEach(c => coin(c.x, c.y));
        drawGuy(g, P.x, P.y, s, !P.ground || keys.left || keys.right, t, dead);
        if (climbing) { const lg = g.createLinearGradient(0, lava, 0, lava + 80); lg.addColorStop(0, '#ff7a1a'); lg.addColorStop(1, '#c42b2b'); g.fillStyle = lg; g.fillRect(0, lava, W, H * 2); g.fillStyle = '#ffd43b'; for (let x = 0; x < W; x += 24) g.fillRect(x + (t / 40 % 24), lava - 4 + Math.sin(x + t / 200) * 3, 12, 6); }
        txt.forEach(x => { g.fillStyle = `rgba(255,255,255,${Math.min(1, x.t)})`; g.font = 'bold 26px "Lilita One",system-ui'; g.textAlign = 'center'; g.fillText(x.s, x.x, x.y); });
        g.restore();
      } else {
        const gy = groundY();
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, game === 'dodge' ? '#ff9f1a' : '#4fa8f5'); sky.addColorStop(1, game === 'dodge' ? '#ffe3a3' : '#d2ecff'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffffff88';
        for (let i = 0; i < 4; i++) { const cx = ((i * 280 - t / 30) % (W + 220) + W + 220) % (W + 220) - 110; const cy = H * .1 + i * H * .06; g.fillRect(cx, cy, 90, 22); g.fillRect(cx + 20, cy - 12, 50, 18); }
        const off = game === 'run' ? (clock * speed) % 60 : 0;
        g.fillStyle = '#4caf50'; g.fillRect(0, gy, W, 14);
        g.fillStyle = '#8d5a2b'; g.fillRect(0, gy + 14, W, H - gy);
        g.fillStyle = '#0002'; for (let x = -off; x < W; x += 60) g.fillRect(x, gy + 14, 30, H - gy);
        if (game === 'run') obs.forEach(o => {
          if (o.t === 'spike') { g.fillStyle = '#d8dde6'; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(o.x + k * 15, gy); g.lineTo(o.x + k * 15 + 7.5, gy - o.h); g.lineTo(o.x + k * 15 + 15, gy); g.fill(); } }
          else if (o.t === 'block') { g.fillStyle = '#e04f5f'; g.fillRect(o.x, gy - o.h, o.w, o.h); g.fillStyle = '#0003'; g.fillRect(o.x, gy - o.h, o.w, 6); }
          else { const y = gy - o.fy - o.h; g.fillStyle = '#7a2bd6'; g.fillRect(o.x, y, o.w, o.h); g.fillStyle = '#fff'; g.fillRect(o.x + 6, y + 6, 6, 6); }
        });
        else obs.forEach(o => { g.fillStyle = o.c; g.fillRect(o.x, o.y, o.w, o.h); g.fillStyle = '#0003'; g.fillRect(o.x, o.y + o.h - 6, o.w, 6); g.fillStyle = '#fff6'; g.fillRect(o.x + 4, o.y + 4, 6, 6); });
        coins.forEach(c => coin(c.x, c.y));
        drawGuy(g, P.x, P.y, s, game === 'run' ? P.ground : keys.left || keys.right, t, dead);
        txt.forEach(x => { g.fillStyle = `rgba(0,0,0,${Math.min(1, x.t)})`; g.font = 'bold 26px "Lilita One",system-ui'; g.textAlign = 'center'; g.fillText(x.s, x.x, x.y); });
      }
    }
    function frame(ts) {
      if (!running) return;
      const dt = Math.min(.033, (ts - (last || ts)) / 1000); last = ts;
      if (W) update(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }

    const kd = e => {
      if (demo || e.target.closest && e.target.closest('input,textarea,select')) return;
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); if (!e.repeat) jump(); }
      if (dead && e.key === 'Enter') jump();
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); keys.left = true; }
      if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); keys.right = true; }
    };
    const ku = e => { if (demo) return; if (['ArrowLeft', 'a', 'A'].includes(e.key)) keys.left = false; if (['ArrowRight', 'd', 'D'].includes(e.key)) keys.right = false; };
    const pd = e => {
      if (demo) return;
      e.preventDefault();
      if (dead) { jump(); return; }
      if (game === 'run') { jump(); return; }
      const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width;
      if (game === 'dodge') { if (fx < .5) keys.left = true; else keys.right = true; return; }
      if (fx < .33) keys.left = true; else if (fx > .67) keys.right = true; else jump();
    };
    const pu = () => { if (!demo) keys.left = keys.right = false; };
    if (!demo) {
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
      cv.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu); window.addEventListener('pointercancel', pu);
    }

    fit(); reset();
    if (opts.still) { for (let i = 0; i < 90; i++) update(1 / 30); draw(); running = false; }
    else raf = requestAnimationFrame(frame);

    return {
      restart() { reset(); },
      stop() { running = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); window.removeEventListener('pointerup', pu); window.removeEventListener('pointercancel', pu); },
      pause(v) { if (v) { running = false; cancelAnimationFrame(raf); } else if (!running) { running = true; last = 0; raf = requestAnimationFrame(frame); } }
    };
  }

  window.OofyGame = { mount, SKINS, store, drawGuy, skin };
})();
