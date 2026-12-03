// ─── 👀 Pilo: pantalla del juego ────────────────────────────────────────────
// Dos cartas redondas: la del centro y la tuya. Toca el dibujo que tienen en
// común; el primero en acertar se lleva la carta. Si fallas, 2 s bloqueado.
window.PiloGame = function PiloGame(ctx) {
  'use strict';
  const { $, el, avatarEl, socket, state, toast, vibrate, sfx, speech, announce, gameOverCard } = ctx;
  const ui = { lockUntil: 0, lockTimer: 0, clock: 0, lastKey: null };

  // Posiciones: 1 en el centro y 7 alrededor (en % del círculo).
  const SLOTS = [[50, 50]].concat(Array.from({ length: 7 }, (_, k) => {
    const a = (k / 7) * Math.PI * 2 - Math.PI / 2;
    return [50 + Math.cos(a) * 31, 50 + Math.sin(a) * 31];
  }));
  // Números "aleatorios" fijos para cada carta (no cambian al redibujar).
  const rand = (seed) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };

  function drawCard(box, card, tappable, highlight) {
    box.innerHTML = '';
    if (!card) return;
    const order = card.s.map((sym, k) => ({ sym, r: rand(card.id * 31 + k) })).sort((a, b) => a.r - b.r);
    order.forEach(({ sym }, k) => {
      const [x, y] = SLOTS[k];
      const seed = card.id * 97 + sym.i;
      const size = 1.7 + rand(seed) * 1.3;           // rem
      const rot = Math.round(rand(seed + 7) * 360);
      const b = el(tappable ? 'button' : 'span', `pilo-sym${highlight === sym.e ? ' hit' : ''}`, sym.e);
      b.style.left = `${x}%`;
      b.style.top = `${y}%`;
      b.style.fontSize = `${size}rem`;
      b.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;
      if (tappable) {
        b.type = 'button';
        b.addEventListener('click', () => {
          if (Date.now() < ui.lockUntil) return;
          vibrate(10);
          socket.emit('pilo:tap', { symbol: sym.i });
        });
      }
      box.append(b);
    });
  }

  function setLock(ms) {
    ui.lockUntil = Date.now() + ms;
    const mine = $('#pilo-mine');
    mine.classList.add('locked');
    clearTimeout(ui.lockTimer);
    ui.lockTimer = setTimeout(() => mine.classList.remove('locked'), ms);
  }

  socket.on('pilo:wrong', (e) => {
    setLock(e.until || 2000);
    vibrate([80, 40, 80]);
    sfx.beep(180, 0.2, 'sawtooth', 0.05);
    toast('❌ ¡Ese no era! 2 segundos sin tocar.', 'warn');
  });
  socket.on('pilo:event', (e) => {
    if (e.kind === 'win') {
      if (e.id === state.me) { sfx.beep(880, 0.12, 'triangle', 0.06); vibrate(40); }
      else sfx.beep(440, 0.06, 'triangle', 0.03);
    }
    if (e.kind === 'over') {
      announce(null, `🏆 ${e.text}`);
      sfx.win();
      speech.say(e.text);
    }
  });

  function render(room) {
    const overlay = $('#pilo-overlay');
    if (room.phase === 'gameOver') {
      clearInterval(ui.clock);
      overlay.innerHTML = '';
      if (room.ranking) overlay.append(gameOverCard(room));
      overlay.classList.remove('hidden');
      return;
    }
    overlay.classList.add('hidden');
    const p = room.pilo;
    if (!p) return;
    const playerOf = (id) => room.players.find((x) => x.id === id) || null;
    const nameOf = (id) => (id === state.me ? 'Tú' : (playerOf(id) ? playerOf(id).name : 'Salió'));
    $('#pilo-sub').textContent = `Carta ${p.round} · quedan ${p.pile} en el montón`;

    // Marcador
    const rivals = $('#pilo-rivals');
    rivals.innerHTML = '';
    [...p.seats].sort((a, b) => b.won - a.won).forEach((s) => {
      const pl = playerOf(s.id);
      const li = el('li', `rival${p.lastWin && p.lastWin.id === s.id ? ' active' : ''}${s.id === state.me ? ' me' : ''}${pl && !pl.connected ? ' offline' : ''}`);
      li.append(avatarEl(pl ? pl.avatar : null, 'sm'), el('span', 'rival-name', nameOf(s.id)), el('span', 'rival-count', `🃏 ${s.won}`));
      rivals.append(li);
    });

    // Estado
    const status = $('#pilo-status');
    status.innerHTML = '';
    let text;
    clearInterval(ui.clock);
    if (p.stage === 'ready') {
      const end = Date.now() + p.timeLeft;
      const span = el('span', 'cartas-status-text');
      const tick = () => { span.textContent = `⏳ ¡Prepárate! Empieza en ${Math.max(1, Math.ceil((end - Date.now()) / 1000))}…`; };
      tick();
      ui.clock = setInterval(tick, 250);
      status.append(span);
    } else {
      if (p.stage === 'play') text = p.mine ? '👀 ¡Busca el dibujo que se repite y tócalo en TU carta!' : 'Estás mirando esta partida.';
      else if (p.stage === 'won' && p.lastWin) text = `✅ ${nameOf(p.lastWin.id)} ${p.lastWin.id === state.me ? 'encontraste' : 'encontró'} ${p.lastWin.symbol}`;
      else if (p.stage === 'over') text = '🏆 ¡Se acabó el montón!';
      status.append(el('span', 'cartas-status-text', text || ''));
    }

    const hit = p.stage === 'won' && p.lastWin ? p.lastWin.symbol : null;
    const center = $('#pilo-center');
    center.classList.toggle('hidden-card', p.stage === 'ready' || !p.center);
    drawCard(center, p.stage === 'ready' ? null : p.center, false, hit);
    if (p.stage === 'ready') center.innerHTML = '<span class="pilo-q">?</span>';
    const mineBox = $('#pilo-mine');
    drawCard(mineBox, p.mine, p.stage === 'play', hit);
    if (p.lockMs > 0 && Date.now() >= ui.lockUntil) setLock(p.lockMs);
    const key = `${p.round}-${p.stage}`;
    if (p.stage === 'play' && ui.lastKey !== key) sfx.beep(660, 0.05, 'triangle', 0.03);
    ui.lastKey = key;
  }

  return { render };
};
