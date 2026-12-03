'use strict';

// ─── 👀 Pilo (tipo Dobble / Spot it) ────────────────────────────────────────
// 57 cartas con 8 dibujos; entre dos cartas cualquiera hay exactamente UN dibujo
// en común. Cada jugador tiene su carta y en el centro hay un montón. El primero
// que toca el dibujo que su carta comparte con la del centro se la lleva (pasa a
// ser su carta nueva). Si te equivocas, quedas 2 s sin poder tocar. Cuando se
// acaba el montón gana quien tenga más cartas.

const SPEED = Number(process.env.GAME_SPEED) > 0 ? Number(process.env.GAME_SPEED) : 1;
const MAX_SEATS = 10;
const SYMBOLS = [...new Intl.Segmenter('es', { granularity: 'grapheme' })
  .segment('🍎🍌🍇🍉🍓🍒🍍🥕🌽🍄🌵🌻🌹🍀🌙⭐🔥💧⛄🐶🐱🐭🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🦆🦉🐢🐍🐙🦀🐟🐬🐳🦋🐞🚗🚀⚽🎸🎈🔑🎁⏰💡🎩🍕')].map((x) => x.segment);
const CARD_OPTIONS = [15, 25, 35, 0]; // cartas en el montón (0 = todas)
const READY_MS = 3000 / SPEED;
const NEXT_MS = 1500 / SPEED;     // se ve quién ganó la carta
const LOCK_MS = 2000;             // castigo por equivocarse
const END_MS = 4500 / SPEED;

// Plano proyectivo de orden 7: 57 cartas, 8 símbolos, cada par comparte uno.
function makeDeck() {
  const n = 7;
  const cards = [];
  for (let i = 0; i <= n; i++) {
    const card = [0];
    for (let j = 0; j < n; j++) card.push(1 + j + i * n);
    cards.push(card);
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < n; j++) {
      const card = [i];
      for (let k = 0; k < n; k++) card.push(n + 1 + n * k + ((i - 1) * k + j) % n);
      cards.push(card);
    }
  }
  return cards.map((c, id) => ({ id, s: c }));
}
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

module.exports = function createPilo(h) {
  const { io, syncRoom, systemMsg, endGame, emitTo } = h;

  const defaults = () => ({ piloCards: 25 });
  function applySettings(room, s) {
    if (CARD_OPTIONS.includes(Number(s.piloCards))) room.settings.piloCards = Number(s.piloCards);
  }
  const schedule = (room, ms, fn) => {
    clearTimeout(room.gameTimer);
    room.gameTimer = setTimeout(fn, ms);
  };
  const P = (room) => room.pilo;
  const nameOf = (room, id) => room.players.get(id)?.name || 'Jugador';

  function start(room) {
    const ids = shuffle(room.order.filter((id) => room.players.get(id)?.connected)).slice(0, MAX_SEATS);
    const deck = shuffle(makeDeck());
    const seats = ids.map((id) => ({ id, card: deck.pop(), won: 0, lockUntil: 0 }));
    const want = room.settings.piloCards || deck.length;
    room.phase = 'pilo';
    room.pilo = {
      seats,
      pile: deck.slice(0, Math.min(want, deck.length)),
      center: null,
      stage: 'ready',       // ready | play | won | over
      lastWin: null,        // { id, symbol }
      deadline: Date.now() + READY_MS,
      round: 0
    };
    systemMsg(room, `👀 ¡Comienza Pilo! ${seats.length} jugadores, ${room.pilo.pile.length} cartas. Encuentra el dibujo que tu carta comparte con la del centro.`, 'success');
    syncRoom(room);
    schedule(room, READY_MS, () => nextCard(room));
  }

  function nextCard(room) {
    const p = P(room);
    if (!p || room.phase !== 'pilo') return;
    if (!p.pile.length) return finish(room);
    p.center = p.pile.pop();
    p.stage = 'play';
    p.round++;
    p.lastWin = null;
    syncRoom(room);
  }

  function onTap(room, player, data) {
    const p = P(room);
    if (!p || room.phase !== 'pilo' || p.stage !== 'play') return;
    const seat = p.seats.find((s) => s.id === player.id);
    if (!seat) return;
    const now = Date.now();
    if (now < seat.lockUntil) return;
    const sym = Number(data && data.symbol);
    const ok = seat.card.s.includes(sym) && p.center.s.includes(sym);
    if (!ok) {
      seat.lockUntil = now + LOCK_MS;
      emitTo(room, seat.id, 'pilo:wrong', { until: LOCK_MS });
      return;
    }
    // ¡Acertó primero! Se lleva la carta del centro.
    seat.card = p.center;
    seat.won++;
    const pl = room.players.get(seat.id);
    if (pl) pl.score += 1;
    p.stage = 'won';
    p.lastWin = { id: seat.id, symbol: SYMBOLS[sym] };
    io.to(room.code).emit('pilo:event', { kind: 'win', id: seat.id, text: `${nameOf(room, seat.id)} encontró ${SYMBOLS[sym]}` });
    syncRoom(room);
    schedule(room, NEXT_MS, () => nextCard(room));
  }

  function finish(room) {
    const p = P(room);
    p.stage = 'over';
    const best = Math.max(...p.seats.map((s) => s.won));
    const winners = p.seats.filter((s) => s.won === best).map((s) => nameOf(room, s.id));
    const text = winners.length === 1 ? `¡${winners[0]} ganó Pilo con ${best} cartas!` : `¡Empate entre ${winners.join(' y ')} con ${best} cartas!`;
    systemMsg(room, `🏆 ${text}`, 'success');
    io.to(room.code).emit('pilo:event', { kind: 'over', text });
    syncRoom(room);
    schedule(room, END_MS, () => { room.resultTitle = `👀 ${text}`; endGame(room); });
  }

  function view(room, playerId) {
    const p = P(room);
    if (!p) return null;
    const me = p.seats.find((s) => s.id === playerId);
    const card = (c) => (c ? { id: c.id, s: c.s.map((i) => ({ i, e: SYMBOLS[i] })) } : null);
    return {
      stage: p.stage,
      round: p.round,
      pile: p.pile.length,
      center: card(p.center),
      mine: me ? card(me.card) : null,
      seats: p.seats.map((s) => ({ id: s.id, won: s.won })),
      lastWin: p.lastWin,
      lockMs: me ? Math.max(0, me.lockUntil - Date.now()) : 0,
      timeLeft: Math.max(0, p.deadline - Date.now())
    };
  }

  function onLeave(room, playerId) {
    const p = P(room);
    if (!p || room.phase !== 'pilo') return;
    p.seats = p.seats.filter((s) => s.id !== playerId);
    if (p.seats.length < 2 && p.stage !== 'over') return finish(room);
    syncRoom(room);
  }

  return { MAX_SEATS, CARD_OPTIONS, SYMBOLS, makeDeck, defaults, applySettings, start, view, onTap, onLeave };
};
