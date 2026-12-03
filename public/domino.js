// ─── 🁫 Dominó: pantalla del juego ──────────────────────────────────────────
// Cada quien ve solo sus fichas. Las que se pueden poner se resaltan; si una
// ficha sirve en las dos puntas, se elige en cuál ponerla.
window.DominoGame = function DominoGame(ctx) {
  'use strict';
  const { $, el, avatarEl, socket, state, toast, vibrate, sfx, speech, announce, gameOverCard } = ctx;

  const ui = { clock: 0, deadline: 0, lastPlayId: -1, lastTurnKey: null, pending: null, lastRound: 0 };

  // Puntos de cada mitad (cuadrícula de 3×3).
  const SPOTS = {
    0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
    6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]]
  };
  const half = (n, ox, oy) => SPOTS[n].map(([c, r]) => `<circle cx="${ox + 0.22 + c * 0.28}" cy="${oy + 0.22 + r * 0.28}" r=".085"/>`).join('');

  // Ficha en SVG. vertical: una mitad arriba y la otra abajo (los dobles en la mesa, y la mano).
  function tileSVG(a, b, vertical) {
    const w = vertical ? 1 : 2;
    const hgt = vertical ? 2 : 1;
    const divider = vertical ? '<line x1=".12" y1="1" x2=".88" y2="1"/>' : '<line x1="1" y1=".12" x2="1" y2=".88"/>';
    const second = vertical ? half(b, 0, 1) : half(b, 1, 0);
    return `<svg class="dtile${vertical ? ' v' : ''}" viewBox="-.04 -.04 ${w + 0.08} ${hgt + 0.08}" aria-label="Ficha ${a} y ${b}">`
      + `<rect x="0" y="0" width="${w}" height="${hgt}" rx=".14" class="dt-body"/>`
      + `<g class="dt-line">${divider}</g><g class="dt-pips">${half(a, 0, 0)}${second}</g></svg>`;
  }

  // ─── Botones ───
  $('#domino-draw-btn').addEventListener('click', () => { vibrate(10); socket.emit('domino:draw'); });
  $('#domino-pass').addEventListener('click', () => { vibrate(10); socket.emit('domino:pass'); });
  const sidesBox = $('#domino-sides');
  const chooseSide = (side) => {
    if (!ui.pending) return;
    vibrate(15);
    socket.emit('domino:play', { tile: ui.pending, side });
    ui.pending = null;
    sidesBox.hidden = true;
  };
  $('#domino-left').addEventListener('click', () => chooseSide('left'));
  $('#domino-right').addEventListener('click', () => chooseSide('right'));

  socket.on('domino:event', (e) => {
    if (e.kind === 'domino') { toast(`🎉 ¡Dominó! ${e.text}`, 'success'); sfx.beep(880, 0.15, 'triangle', 0.06); vibrate([60, 40, 60]); }
    if (e.kind === 'tranque') { toast(`🔒 ¡Tranque! ${e.text}`, 'warn'); sfx.beep(220, 0.2, 'sawtooth', 0.05); }
    if (e.kind === 'win') {
      const mine = (e.ids || []).includes(state.me);
      const pl = state.room && state.room.players.find((x) => (e.ids || []).includes(x.id));
      announce(pl ? pl.avatar : null, mine ? '🏆 ¡Ganaste!' : `🏆 ${e.text}`);
      sfx.win();
      speech.say(mine ? '¡Ganaste!' : e.text);
    }
  });

  function render(room) {
    const overlay = $('#domino-overlay');
    if (room.phase === 'gameOver') {
      clearInterval(ui.clock);
      overlay.innerHTML = '';
      if (room.ranking) overlay.append(gameOverCard(room));
      overlay.classList.remove('hidden');
      return;
    }
    const d = room.domino;
    if (!d) return;
    const playerOf = (id) => room.players.find((x) => x.id === id) || null;
    const nameOf = (id) => (id === state.me ? 'Tú' : (playerOf(id) ? playerOf(id).name : 'Salió'));
    const myTurn = d.turnId === state.me && d.stage === 'play';
    const seated = Boolean(d.hand);

    // Puntaje (por pareja o por jugador)
    const score = d.pairs
      ? `Pareja 1: ${d.teamScores[0]} · Pareja 2: ${d.teamScores[1]}`
      : d.seats.map((s, i) => `${nameOf(s.id)} ${d.teamScores[i]}`).join(' · ');
    $('#domino-sub').textContent = `Mano ${d.round}${d.target ? ` · a ${d.target}` : ''} · ${score}`;

    // Rivales: avatar, fichas que les quedan y de quién es el turno
    const rivals = $('#domino-rivals');
    rivals.innerHTML = '';
    d.seats.forEach((s, i) => {
      const pl = playerOf(s.id);
      const li = el('li', `rival${i === d.turn && d.stage === 'play' ? ' active' : ''}${s.gone ? ' gone' : ''}${s.id === state.me ? ' me' : ''}${pl && !pl.connected ? ' offline' : ''}`);
      li.append(avatarEl(pl ? pl.avatar : null, 'sm'), el('span', 'rival-name', nameOf(s.id)));
      li.append(el('span', `rival-count${s.count === 1 ? ' one' : ''}`, `🁫 ${s.count}`));
      if (d.pairs) li.append(el('span', 'rival-call', s.team === 0 ? '①' : '②'));
      rivals.append(li);
    });

    // Mesa: la fila de fichas y las dos puntas
    const ends = $('#domino-ends');
    ends.innerHTML = '';
    if (d.line.length) {
      ends.append(el('span', 'dend', `⬅ ${d.left}`), el('span', 'muted small', `Pozo: ${d.pile}`), el('span', 'dend', `${d.right} ➡`));
    } else {
      ends.append(el('span', 'muted small', d.stage === 'play' ? 'La mesa está vacía: la primera ficha abre el juego.' : ''));
    }
    const line = $('#domino-line');
    line.innerHTML = '';
    d.line.forEach((t, k) => {
      const span = el('span', `dpiece${t.l === t.r ? ' double' : ''}`);
      span.innerHTML = tileSVG(t.l, t.r, t.l === t.r);
      if (d.playId !== ui.lastPlayId && (k === 0 || k === d.line.length - 1)) span.classList.add('fresh');
      line.append(span);
    });
    if (d.playId !== ui.lastPlayId && d.line.length) sfx.beep(520, 0.05, 'triangle', 0.04);
    ui.lastPlayId = d.playId;

    // Estado del turno
    const status = $('#domino-status');
    status.innerHTML = '';
    const cur = playerOf(d.turnId);
    if (cur && d.stage === 'play') status.append(avatarEl(cur.avatar, 'xs'));
    let text;
    if (d.stage === 'round' && d.result) {
      const r = d.result;
      text = r.label ? `${r.reason === 'domino' ? '🎉 ¡Dominó!' : '🔒 ¡Tranque!'} ${r.label} suma ${r.points} puntos. Siguiente mano en un momento…`
        : '🔒 ¡Tranque con empate! Nadie suma. Siguiente mano en un momento…';
    } else if (d.stage === 'over') text = '🏆 ¡Partida terminada!';
    else if (myTurn) {
      text = d.moves.length ? '👉 ¡Tu turno! Toca una ficha resaltada.'
        : d.canDraw ? (d.drawOnce ? '👉 No tienes ficha que sirva: roba una del pozo (si no sirve, pasas).' : '👉 No tienes ficha que sirva: roba del pozo.') : '👉 No tienes ficha que sirva: pasa.';
    } else text = `Turno de ${cur ? cur.name : 'Jugador'}…`;
    status.append(el('span', 'cartas-status-text', text));
    const clockEl = el('span', 'parchis-clock');
    status.append(clockEl);
    ui.deadline = Date.now() + d.timeLeft;
    clearInterval(ui.clock);
    const tick = () => { clockEl.textContent = d.stage === 'play' ? `⏱️ ${Math.ceil(Math.max(0, ui.deadline - Date.now()) / 1000)}` : ''; };
    tick();
    ui.clock = setInterval(tick, 500);
    const turnKey = `${d.round}-${d.turn}-${d.playId}`;
    if (myTurn && ui.lastTurnKey !== turnKey) { vibrate([50, 40, 50]); sfx.beep(784, 0.1, 'triangle', 0.05); }
    ui.lastTurnKey = turnKey;

    // Botones
    $('#domino-draw-btn').hidden = !d.canDraw;
    $('#domino-pass').hidden = !d.canPass;
    if (!myTurn) { ui.pending = null; sidesBox.hidden = true; }

    // Mi mano
    const hand = $('#domino-hand');
    hand.innerHTML = '';
    if (seated) {
      const moves = new Map(d.moves.map((m) => [m.id, m.sides]));
      d.hand.forEach((t) => {
        const b = el('button', 'dhand');
        b.type = 'button';
        b.innerHTML = tileSVG(t.a, t.b, true);
        const sides = moves.get(t.id);
        b.classList.toggle('playable', Boolean(sides));
        b.classList.toggle('dim', myTurn && !sides);
        b.classList.toggle('chosen', ui.pending === t.id);
        b.addEventListener('click', () => {
          if (!sides) { if (myTurn) toast(`Esa ficha no sirve: las puntas son ${d.left} y ${d.right}.`, 'warn'); return; }
          if (sides.length === 2 && d.left !== d.right) {
            // Sirve en las dos puntas: que elija dónde.
            ui.pending = t.id;
            $('#domino-left').textContent = `⬅ Izquierda (${d.left})`;
            $('#domino-right').textContent = `Derecha (${d.right}) ➡`;
            sidesBox.hidden = false;
            hand.querySelectorAll('.dhand').forEach((x) => x.classList.toggle('chosen', x === b));
            return;
          }
          vibrate(15);
          socket.emit('domino:play', { tile: t.id, side: sides[0] });
        });
        hand.append(b);
      });
    }

    // Resultado de la mano: fichas que le quedaron a cada uno
    if (d.stage === 'round' && d.result && ui.lastRound !== d.round) {
      ui.lastRound = d.round;
      const card = el('div', 'overlay-card domino-result');
      const r = d.result;
      card.append(el('h2', null, r.label ? `${r.reason === 'domino' ? '🎉 ¡Dominó!' : '🔒 ¡Tranque!'} ${r.label}` : '🔒 ¡Tranque con empate!'));
      if (r.label) card.append(el('p', 'muted', `Suma ${r.points} puntos (las fichas que les quedaron a los rivales).`));
      const list = el('ul', 'domino-hands');
      r.hands.forEach((hnd) => {
        const li = el('li');
        li.append(el('strong', null, `${nameOf(d.seats[hnd.seat].id)}: ${hnd.pips} pts`));
        const tiles = el('span', 'dh-tiles');
        tiles.innerHTML = hnd.tiles.map((t) => tileSVG(t.a, t.b, false)).join('') || '—';
        li.append(tiles);
        list.append(li);
      });
      card.append(list);
      overlay.innerHTML = '';
      overlay.append(card);
      overlay.classList.remove('hidden');
    } else if (d.stage === 'play') {
      overlay.classList.add('hidden');
    }

    const log = $('#domino-log');
    log.innerHTML = '';
    d.log.slice(-4).reverse().forEach((t, i) => log.append(el('li', i === 0 ? 'latest' : null, t)));
  }

  return { render };
};
