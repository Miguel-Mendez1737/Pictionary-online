'use strict';

// ─── 🀄 Rummi (Rummikub) ────────────────────────────────────────────────────
// De 2 a 4 jugadores. 106 fichas: del 1 al 13 en 4 colores (dos de cada una) y
// 2 comodines. Cada jugador empieza con 14. En tu turno bajas escaleras (números
// seguidos del mismo color) o grupos (el mismo número en colores distintos) de 3
// o más fichas, y puedes reacomodar lo que ya está en la mesa, siempre que al
// terminar todo quede bien armado. La primera bajada debe sumar 30 puntos (si
// la regla está activa) y solo con fichas propias. Si no bajas nada, robas una.
// Gana quien se quede sin fichas: suma los puntos que les quedaron a los demás.

const RULES = require('../public/rummi-rules');

const SPEED = Number(process.env.GAME_SPEED) > 0 ? Number(process.env.GAME_SPEED) : 1;
const MAX_SEATS = 4;
const HAND = 14;
const TIME_OPTIONS = [60, 120, 180];
const OPEN_OPTIONS = [0, 30];
const AWAY_MS = 5000 / SPEED;
const END_MS = 4500 / SPEED;

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function newDeck() {
  const deck = [];
  let k = 0;
  for (let copy = 0; copy < 2; copy++) {
    for (const c of RULES.COLORS) for (let n = 1; n <= 13; n++) deck.push({ id: `r${k++}`, n, c, j: false });
  }
  deck.push({ id: `r${k++}`, n: 0, c: 'comodin', j: true }, { id: `r${k++}`, n: 0, c: 'comodin', j: true });
  return deck;
}

module.exports = function createRummi(h) {
  const { io, syncRoom, systemMsg, endGame, emitTo } = h;

  const defaults = () => ({ rummiPlayers: 0, rummiOpen: 30, rummiTime: 120 });
  function applySettings(room, s) {
    const n = Number(s.rummiPlayers);
    if (Number.isInteger(n) && (n === 0 || (n >= 2 && n <= MAX_SEATS))) room.settings.rummiPlayers = n;
    if (OPEN_OPTIONS.includes(Number(s.rummiOpen))) room.settings.rummiOpen = Number(s.rummiOpen);
    if (TIME_OPTIONS.includes(Number(s.rummiTime))) room.settings.rummiTime = Number(s.rummiTime);
  }

  const schedule = (room, ms, fn) => {
    clearTimeout(room.gameTimer);
    room.gameTimer = setTimeout(fn, ms);
  };
  const R = (room) => room.rummi;
  const current = (room) => R(room).seats[R(room).turn];
  const nameOf = (room, seat) => room.players.get(seat.id)?.name || 'Jugador';
  const active = (room) => R(room).seats.filter((s) => !s.gone);
  const tile = (room, id) => R(room).tiles.get(id);

  function log(room, text) {
    const r = R(room);
    r.log.push(text);
    if (r.log.length > 6) r.log.shift();
  }

  function start(room) {
    const wanted = room.settings.rummiPlayers || MAX_SEATS;
    const ids = shuffle(room.order.filter((id) => room.players.get(id)?.connected).slice(0, Math.min(wanted, MAX_SEATS)));
    const deck = shuffle(newDeck());
    room.phase = 'rummi';
    room.rummi = {
      tiles: new Map(deck.map((t) => [t.id, t])),
      deck,
      seats: ids.map((id) => ({ id, hand: deck.splice(0, HAND).map((t) => t.id), opened: false, gone: false })),
      table: [],            // combinaciones en la mesa (listas de ids, ya ordenadas)
      turn: 0,
      openMin: room.settings.rummiOpen,
      turnMs: room.settings.rummiTime * 1000 / SPEED,
      stage: 'play',
      passes: 0,            // turnos seguidos sin bajar y sin pozo (para cerrar la partida)
      lastPlaced: [],
      deadline: 0,
      winner: null,
      log: [],
      playId: 0
    };
    const open = room.rummi.openMin ? `primera bajada de ${room.rummi.openMin} puntos` : 'sin mínimo para la primera bajada';
    systemMsg(room, `🀄 ¡Comienza el Rummi! ${ids.length} jugadores, 14 fichas cada uno, ${open}.`, 'success');
    beginTurn(room);
  }

  function beginTurn(room) {
    const r = R(room);
    if (!r || room.phase !== 'rummi') return;
    const seat = current(room);
    const player = room.players.get(seat.id);
    const wait = player && player.connected ? r.turnMs : AWAY_MS;
    r.deadline = Date.now() + wait;
    syncRoom(room);
    schedule(room, wait, () => draw(room, seat, true));
  }

  function nextTurn(room) {
    const r = R(room);
    for (let k = 1; k <= r.seats.length; k++) {
      const i = (r.turn + k) % r.seats.length;
      if (!r.seats[i].gone) { r.turn = i; break; }
    }
    beginTurn(room);
  }

  // Robar una ficha (o pasar si el pozo se acabó). timeout: se acabó el tiempo.
  function draw(room, seat, timeout = false) {
    const r = R(room);
    if (!r || r.stage !== 'play' || current(room) !== seat) return;
    if (r.deck.length) {
      seat.hand.push(r.deck.pop().id);
      r.passes = 0;
      log(room, timeout ? `⏱️ A ${nameOf(room, seat)} se le acabó el tiempo: roba una ficha.` : `🂠 ${nameOf(room, seat)} robó una ficha.`);
    } else {
      r.passes++;
      log(room, `🙅 ${nameOf(room, seat)} pasó (ya no hay pozo).`);
      if (r.passes >= active(room).length) return finish(room, null);
    }
    nextTurn(room);
  }

  // El jugador termina su turno con la mesa como la dejó.
  function submit(room, seat, sets) {
    const r = R(room);
    const fail = (text) => { emitTo(room, seat.id, 'rummi:msg', { ok: false, text }); return false; };
    if (!Array.isArray(sets) || sets.length > 60) return fail('Jugada inválida.');
    const before = new Set(r.table.flat());
    const hand = new Set(seat.hand);
    const seen = new Set();
    const clean = [];
    for (const set of sets) {
      if (!Array.isArray(set) || !set.length) continue;
      const ids = [];
      for (const raw of set) {
        const id = String(raw);
        if (seen.has(id) || !(before.has(id) || hand.has(id))) return fail('Hay una ficha repetida o que no es tuya.');
        seen.add(id);
        ids.push(id);
      }
      clean.push(ids);
    }
    for (const id of before) if (!seen.has(id)) return fail('Las fichas de la mesa no se pueden devolver a la mano.');
    const placed = [...seen].filter((id) => hand.has(id));
    if (!placed.length) return fail('No bajaste ninguna ficha: baja algo o roba del pozo.');
    const checked = clean.map((ids) => ({ ids, res: RULES.check(ids.map((id) => tile(room, id))) }));
    const bad = checked.find((x) => !x.res.ok);
    if (bad) return fail('Hay una combinación que no es válida: cada una debe ser escalera o grupo de 3 o más fichas.');
    if (!seat.opened) {
      // Primera bajada: la mesa de antes queda igual y lo nuevo es solo con fichas propias.
      const key = (ids) => [...ids].sort().join(',');
      const old = new Set(r.table.map(key));
      const fresh = checked.filter((x) => !old.has(key(x.ids)));
      if (fresh.some((x) => x.ids.some((id) => before.has(id)))) return fail('En tu primera bajada no puedes mover las fichas de la mesa: solo bajar las tuyas.');
      if (checked.length - fresh.length !== r.table.length) return fail('En tu primera bajada no puedes agregar fichas a los grupos que ya están en la mesa: arma grupos nuevos solo con tus fichas (luego, en los siguientes turnos, sí puedes).');
      const total = fresh.reduce((s, x) => s + x.res.value, 0);
      if (total < r.openMin) return fail(`Tu primera bajada suma ${total}: necesitas al menos ${r.openMin} puntos.`);
      seat.opened = true;
    }
    r.table = checked.map((x) => x.res.order);
    seat.hand = seat.hand.filter((id) => !seen.has(id));
    r.lastPlaced = placed;
    r.passes = 0;
    r.playId++;
    log(room, `🀄 ${nameOf(room, seat)} bajó ${placed.length} ${placed.length === 1 ? 'ficha' : 'fichas'}.`);
    emitTo(room, seat.id, 'rummi:msg', { ok: true, text: '✅ ¡Bien jugado!' });
    if (!seat.hand.length) return finish(room, seat);
    nextTurn(room);
    return true;
  }

  // Fin: gana quien se quedó sin fichas (o, si se acabó el pozo, quien tenga menos puntos).
  function finish(room, winnerSeat) {
    const r = R(room);
    clearTimeout(room.gameTimer);
    const value = (s) => RULES.handValue(s.hand.map((id) => tile(room, id)));
    let winner = winnerSeat;
    if (!winner) {
      const alive = active(room);
      const min = Math.min(...alive.map(value));
      const best = alive.filter((s) => value(s) === min);
      winner = best.length === 1 ? best[0] : null;
    }
    r.stage = 'over';
    room.winnerIds = winner ? [winner.id] : [];
    room.placeKey = Object.fromEntries(active(room).map((s) => [s.id, value(s)])); // menos puntos en la mano, mejor puesto
    let points = 0;
    if (winner) {
      points = active(room).filter((s) => s !== winner).reduce((sum, s) => sum + value(s), 0);
      const p = room.players.get(winner.id);
      if (p) p.score += points;
      r.winner = winner.id;
    }
    const name = winner ? nameOf(room, winner) : null;
    const text = name ? `¡${name} ganó el Rummi! (+${points} puntos)` : '¡Empate! Se acabó el pozo y nadie pudo bajar.';
    log(room, `🏆 ${text}`);
    systemMsg(room, `🏆 ${text}`, 'success');
    io.to(room.code).emit('rummi:event', { kind: 'win', text, id: winner ? winner.id : null });
    syncRoom(room);
    schedule(room, END_MS, () => {
      room.resultTitle = name ? `🀄 ¡${name} ganó el Rummi!` : '🀄 ¡Empate en el Rummi!';
      endGame(room);
    });
  }

  // ─── Vista: cada quien ve sus fichas y la mesa ───
  function view(room, playerId) {
    const r = R(room);
    if (!r) return null;
    const me = r.seats.find((s) => s.id === playerId);
    const t = (id) => { const x = tile(room, id); return { id: x.id, n: x.n, c: x.c, j: x.j }; };
    return {
      stage: r.stage,
      turn: r.turn,
      turnId: current(room)?.id,
      seats: r.seats.map((s) => ({ id: s.id, count: s.hand.length, opened: s.opened, gone: s.gone })),
      table: r.table.map((set) => set.map(t)),
      hand: me ? me.hand.map(t) : null,
      opened: me ? me.opened : false,
      openMin: r.openMin,
      deck: r.deck.length,
      lastPlaced: r.lastPlaced,
      timeLeft: Math.max(0, r.deadline - Date.now()),
      turnSeconds: Math.round(r.turnMs * SPEED / 1000),
      winner: r.winner,
      log: r.log,
      playId: r.playId
    };
  }

  // ─── Acciones ───
  const isTurn = (room, player) => R(room) && room.phase === 'rummi' && R(room).stage === 'play' && current(room).id === player.id;
  function onSubmit(room, player, data) {
    if (!isTurn(room, player)) return;
    submit(room, current(room), data && data.sets);
  }
  function onDraw(room, player) { if (isTurn(room, player)) draw(room, current(room)); }

  function onDisconnect(room, playerId) {
    const r = R(room);
    if (!r || room.phase !== 'rummi' || r.stage !== 'play' || current(room).id !== playerId) return;
    r.deadline = Date.now() + AWAY_MS;
    schedule(room, AWAY_MS, () => draw(room, current(room), true));
  }

  // Alguien salió: sus fichas vuelven al pozo.
  function onLeave(room, playerId) {
    const r = R(room);
    if (!r || room.phase !== 'rummi') return;
    const seat = r.seats.find((s) => s.id === playerId);
    if (!seat || seat.gone) return;
    seat.gone = true;
    r.deck.push(...seat.hand.map((id) => tile(room, id)));
    r.deck = shuffle(r.deck);
    seat.hand = [];
    if (active(room).length < 2 && r.stage !== 'over') return finish(room, active(room)[0] || null);
    if (current(room) === seat && r.stage === 'play') nextTurn(room);
    else syncRoom(room);
  }

  return {
    MAX_SEATS, TIME_OPTIONS, OPEN_OPTIONS,
    defaults, applySettings, start, view, onSubmit, onDraw, onDisconnect, onLeave
  };
};
