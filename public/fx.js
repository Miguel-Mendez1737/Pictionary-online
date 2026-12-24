// ─── ✨ Efectos: sonidos, letreros, confeti, reparto, avatares y temporada ───
window.GameFX = function GameFX(ctx) {
  'use strict';
  const { $, el, socket, state, vibrate, sfx } = ctx;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ─── Sonidos ───
  const sound = {
    dice() { for (let i = 0; i < 7; i++) sfx.noise(0.035, 0.12, 1800 + Math.random() * 1800, i * 0.085 + Math.random() * 0.03); },
    clack(when = 0) { sfx.noise(0.04, 0.16, 2600, when); },
    deal(n = 7) { for (let i = 0; i < n; i++) sfx.noise(0.07, 0.07, 4200, i * 0.09); },
    boom() { sfx.noise(0.45, 0.22, 220); sfx.beep(110, 0.35, 'sawtooth', 0.06); },
    applause() { for (let i = 0; i < 110; i++) sfx.noise(0.03, 0.03 + Math.random() * 0.05, 1200 + Math.random() * 2200, Math.random() * 2.6); }
  };

  // ─── Letreros grandes ───
  const queue = [];
  let showing = false;
  function banner(text, color = '#ffd84d') {
    if (queue.length > 2) return;
    queue.push({ text, color });
    if (!showing) nextBanner();
  }
  function nextBanner() {
    const b = queue.shift();
    showing = Boolean(b);
    if (!b) return;
    const node = el('div', 'fx-banner', b.text);
    node.style.setProperty('--fx', b.color);
    document.body.append(node);
    setTimeout(() => { node.remove(); nextBanner(); }, 1400);
  }

  // ─── Confeti y fuegos artificiales (ganador, en todos los juegos) ───
  const COLORS = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#9b5de5', '#ff70a6', '#ffffff'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];
  function celebrate(ms = 6000) {
    sound.applause();
    if (calm() || $('.fx-confetti')) return;
    const cv = el('canvas', 'fx-confetti');
    const w = cv.width = window.innerWidth;
    const h = cv.height = window.innerHeight;
    document.body.append(cv);
    const g = cv.getContext('2d');
    const bits = Array.from({ length: 150 }, () => ({ x: rnd(0, w), y: rnd(-h, 0), vx: rnd(-1, 1), vy: rnd(2, 5), r: rnd(4, 9), a: rnd(0, 6), c: pick() }));
    let sparks = [];
    let nextBoom = 0;
    const start = performance.now();
    (function frame(now) {
      const t = now - start;
      g.clearRect(0, 0, w, h);
      if (t > nextBoom && t < ms - 1500) {
        nextBoom = t + 600;
        const x = rnd(w * 0.15, w * 0.85); const y = rnd(h * 0.12, h * 0.45); const c = pick();
        for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const v = rnd(2, 4.5); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c }); }
      }
      g.globalAlpha = 1;
      bits.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.a += 0.12;
        if (p.y > h && t < ms - 2000) p.y = -10;
        g.fillStyle = p.c;
        g.fillRect(p.x, p.y, p.r, p.r * Math.abs(Math.cos(p.a)) + 1);
      });
      sparks = sparks.filter((s) => s.life > 0);
      sparks.forEach((s) => {
        s.x += s.vx; s.y += s.vy; s.vy += 0.05; s.life -= 0.018;
        g.globalAlpha = Math.max(0, s.life);
        g.fillStyle = s.c;
        g.beginPath(); g.arc(s.x, s.y, 2.6, 0, 7); g.fill();
      });
      if (t < ms) requestAnimationFrame(frame); else cv.remove();
    })(start);
  }

  // ─── Avatares que celebran o se entristecen ───
  function mood(name, cls) {
    document.querySelectorAll('.seat').forEach((li) => {
      const n = li.querySelector('.seat-name');
      if (n && n.textContent.replace(' (tú)', '') === name) {
        li.classList.add(cls);
        setTimeout(() => li.classList.remove(cls), 2200);
      }
    });
  }

  // ─── Reparto animado al empezar cada partida o mano ───
  function deal(screen) {
    if (calm()) return;
    screen.classList.add('dealing');
    sound.deal();
    setTimeout(() => screen.classList.remove('dealing'), 1500);
  }

  let lastPhase = null;
  let lastHand = null;
  let lastTop = null;
  let lastRoll = null;
  socket.on('room:state', (room) => {
    const changed = room.phase !== lastPhase;
    const fall = $('.fx-season.navidad');
    if (fall) fall.classList.toggle('en-parchis', room.phase === 'parchis'); // el Parchís ya tiene su nieve
    if (changed && room.phase === 'gameOver' && lastPhase !== null) celebrate();
    const d = room.domino;
    const handKey = room.phase === 'domino' && d ? `domino ${($('#domino-sub').textContent.split('·')[0] || '').trim()}` : room.phase;
    if (handKey !== lastHand && lastPhase !== null && ['cartas', 'domino', 'rummi'].includes(room.phase)) deal($(`#screen-${room.phase}`));
    lastHand = handKey;

    // ONE: letrero con las cartas especiales
    const c = room.cartas;
    if (room.phase === 'cartas' && c && c.top) {
      if (lastTop !== null && c.playId !== lastTop) {
        const sym = ($('#cartas-top .uc-center') || {}).textContent || '';
        if (/^\+\d/.test(sym)) { banner(`¡${sym}!`, '#ff595e'); sound.boom(); }
        else if (sym === '🚫' || sym === '⊘') banner('🚫 ¡Salta!', '#ffca3a');
        else if (sym === '⇄' || sym === '🔄') banner('🔄 ¡Reversa!', '#8ac926');
        else sound.clack();
      }
      lastTop = c.playId;
    } else lastTop = null;

    // Parchís: letrero de pares
    const p = room.parchis;
    if (room.phase === 'parchis' && p && p.roll && p.roll.length) {
      if (lastRoll !== null && p.rollId !== lastRoll && p.roll.length === 2 && p.roll[0] === p.roll[1]) {
        setTimeout(() => banner(`🎲 ¡Par de ${p.roll[0]}!`), 850);
      }
      lastRoll = p.rollId;
    } else lastRoll = null;
    lastPhase = room.phase;
  });

  socket.on('cartas:event', (e) => {
    if (e.kind === 'call') banner('📣 ¡ONE!', '#ffca3a');
    if (e.kind === 'catch') banner('🚨 ¡Atrapado!', '#ff595e');
  });
  socket.on('domino:event', (e) => {
    if (e.kind === 'domino') banner('🎉 ¡Dominó!', '#8ac926');
    if (e.kind === 'tranque') banner('🔒 ¡Tranque!', '#ffca3a');
  });
  socket.on('basta:called', () => banner('✋ ¡BASTA!', '#ff595e'));
  socket.on('parchis:event', (e) => {
    if (e.kind === 'capture') {
      banner('💥 ¡Comida!', '#ff595e');
      const m = /^(?:¡)?(.+?) (?:se comió|sopló) a (.+?)!?$/.exec(e.text);
      if (m) { mood(m[1], 'happy'); mood(m[2], 'sad'); }
    }
    if (e.kind === 'goal') banner('👑 ¡Coronó!', '#ffd84d');
  });
  socket.on('guess:correct', () => banner('✅ ¡Correcto!', '#8ac926'));

  // ─── Temporada: Navidad, Año Nuevo y Halloween ───
  (function season() {
    const d = new Date();
    const m = d.getMonth(); const day = d.getDate();
    const root = document.documentElement;
    const forced = (/[?&]fiesta=(\w+)/.exec(location.search) || [])[1];
    const kind = forced
      || ((m === 11 && day >= 30) || (m === 0 && day <= 2) ? 'anonuevo'
        : root.classList.contains('navidad') ? 'navidad'
          : m === 9 && day >= 15 ? 'halloween' : null);
    if (!kind) return;
    root.classList.add(`fiesta-${kind}`);
    const box = el('div', `fx-season ${kind}`);
    box.setAttribute('aria-hidden', 'true');
    if (kind !== 'halloween') {
      const lights = el('div', 'fx-lights');
      for (let i = 0; i < 14; i++) lights.append(el('i'));
      box.append(lights);
    }
    const icons = { navidad: ['❄', '❄', '❄', '✦'], anonuevo: ['✨', '🎉', '✦', '🥂'], halloween: ['🎃', '👻', '🦇', '🕸️'] }[kind] || [];
    for (let i = 0; i < 12 && icons.length; i++) {
      const s = el('span', null, icons[i % icons.length]);
      s.style.left = `${(i * 8.3 + rnd(0, 5)).toFixed(1)}%`;
      s.style.animationDuration = `${rnd(11, 22).toFixed(1)}s`;
      s.style.animationDelay = `-${rnd(0, 18).toFixed(1)}s`;
      box.append(s);
    }
    document.body.append(box);
  })();

  return { sound, banner, celebrate, vibrate, state };
};
