'use strict';

// ─── 🁫 Dominó ───────────────────────────────────────────────────────────────
// De 2 a 4 jugadores con el dominó doble seis (28 fichas, 7 por jugador).
// En tu turno pones una ficha que coincida con una de las dos puntas de la
// mesa. Si no tienes, robas del pozo (si la regla está activa y queda pozo) o
// pasas. Gana la mano quien se quede sin fichas ("¡Dominó!"); si nadie puede
// jugar, la mesa está "trancada" y gana quien tenga menos puntos en la mano.
// El ganador de la mano suma los puntos de las fichas de los demás.
// Con 4 jugadores se puede jugar en parejas (los que se sientan enfrente).

const SPEED = Number(process.env.GAME_SPEED) > 0 ? Number(process.env.GAME_SPEED) : 1;
const MAX_SEATS = 4;
const TARGETS = [0, 50, 100, 150, 200]; // 0 = una sola mano
const TURN_MS = 30000 / SPEED;
const AWAY_MS = 4000 / SPEED;
const ROUND_PAUSE_MS = 7000 / SPEED;    // se muestra el resultado de la mano
const END_MS = 4500 / SPEED;

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Juego de fichas doble seis (28).
function newSet(max) {
  const set = [];
  for (let a = 0; a <= max; a++) for (let b = a; b <= max; b++) set.push({ id: `d${a}${b}`, a, b });
  return set;
}
const pips = (t) => t.a + t.b;
const handPips = (hand) => hand.reduce((s, t) => s + pips(t), 0);
const HAND = 7;

module.exports = function createDomino(h) {
  const { io, syncRoom, systemMsg, endGame } = h;

  const defaults = () => ({ dominoPlayers: 0, dominoTarget: 100, dominoPairs: false, dominoDraw: true, dominoDrawOnce: true });
  function applySettings(room, s) {
    const n = Number(s.dominoPlayers);
    if (Number.isInteger(n) && (n === 0 || (n >= 2 && n <= MAX_SEATS))) room.settings.dominoPlayers = n;
    if (TARGETS.includes(Number(s.dominoTarget))) room.settings.dominoTarget = Number(s.dominoTarget);
    if (typeof s.dominoPairs === 'boolean') room.settings.dominoPairs = s.dominoPairs;
    if (typeof s.dominoDraw === 'boolean') room.settings.dominoDraw = s.dominoDraw;
    if (typeof s.dominoDrawOnce === 'boolean') room.settings.dominoDrawOnce = s.dominoDrawOnce;
  }

  const schedule = (room, ms, fn) => {
    clearTimeout(room.gameTimer);
    room.gameTimer = setTimeout(fn, ms);
  };
  const D = (room) => room.domino;
  const current = (room) => D(room).seats[D(room).turn];
  const nameOf = (room, seat) => room.players.get(seat.id)?.name || 'Jugador';
  const active = (room) => D(room).seats.filter((s) => !s.gone);
  // Equipo de un asiento: en parejas, 0 (asientos 0 y 2) o 1 (asientos 1 y 3); si no, el propio asiento.
  const teamOf = (room, seatIdx) => (D(room).pairs ? seatIdx % 2 : seatIdx);

  function log(room, text) {
    const d = D(room);
    d.log.push(text);
    if (d.log.length > 6) d.log.shift();
  }

  function start(room) {
    const wanted = room.settings.dominoPlayers || MAX_SEATS;
    const ids = shuffle(room.order.filter((id) => room.players.get(id)?.connected).slice(0, Math.min(wanted, MAX_SEATS)));
    const pairs = room.settings.dominoPairs && ids.length === 4;
    room.phase = 'domino';
    room.domino = {
      max: 6,
      pairs,
      target: room.settings.dominoTarget,
      drawRule: room.settings.dominoDraw,
      drawOnce: room.settings.dominoDrawOnce !== false, // robar una sola vez: si no sirve, pasa
      drew: false,
      seats: ids.map((id) => ({ id, hand: [], gone: false })),
      teamScores: pairs ? [0, 0] : ids.map(() => 0),
      round: 0,
      turn: 0,
      line: [],
      left: null,
      right: null,
      pile: [],
      passes: 0,
      stage: 'play',          // play | round | over
      result: null,           // resultado de la última mano
      lastWinner: null,
      deadline: 0,
      log: [],
      playId: 0
    };
    const who = pairs ? 'en parejas' : 'cada uno por su cuenta';
    const goal = room.domino.target ? `a ${room.domino.target} puntos` : 'a una sola mano';
    systemMsg(room, `🁫 ¡Comienza el Dominó! ${ids.length} jugadores ${who}, ${goal}.`, 'success');
    newRound(room);
  }

  function newRound(room) {
    const d = D(room);
    d.round++;
    d.line = [];
    d.left = null;
    d.right = null;
    d.passes = 0;
    d.result = null;
    d.stage = 'play';
    const seats = active(room);
    const deck = shuffle(newSet(d.max));
    seats.forEach((s) => { s.hand = deck.splice(0, HAND); });
    d.pile = deck;
    // Empieza quien ganó la mano anterior; en la primera, quien tenga el doble más alto.
    let starter = d.lastWinner !== null && !d.seats[d.lastWinner].gone ? d.lastWinner : -1;
    if (starter < 0) {
      let best = -1;
      d.seats.forEach((s, i) => {
        if (s.gone) return;
        s.hand.forEach((t) => { if (t.a === t.b && t.a > best) { best = t.a; starter = i; } });
      });
      if (starter < 0) starter = d.seats.findIndex((s) => !s.gone);
    }
    d.turn = starter;
    log(room, `🁫 Mano ${d.round}: empieza ${nameOf(room, d.seats[starter])}.`);
    beginTurn(room);
  }

  // ¿Dónde se puede poner esta ficha? -> ['left'] / ['right'] / ['left','right'] / []
  function sidesFor(room, t) {
    const d = D(room);
    if (!d.line.length) return ['left'];
    const out = [];
    if (t.a === d.left || t.b === d.left) out.push('left');
    if ((t.a === d.right || t.b === d.right) && !(d.left === d.right && out.length)) out.push('right');
    return out;
  }
  const playable = (room, seat) => seat.hand.filter((t) => sidesFor(room, t).length);

  function beginTurn(room) {
    const d = D(room);
    if (!d || room.phase !== 'domino') return;
    const seat = current(room);
    const player = room.players.get(seat.id);
    const wait = player && player.connected ? TURN_MS : AWAY_MS;
    d.drew = false;
    d.deadline = Date.now() + wait;
    syncRoom(room);
    schedule(room, wait, () => autoPlay(room));
  }

  function nextTurn(room) {
    const d = D(room);
    for (let k = 1; k <= d.seats.length; k++) {
      const i = (d.turn + k) % d.seats.length;
      if (!d.seats[i].gone) { d.turn = i; break; }
    }
    beginTurn(room);
  }

  function play(room, seat, tileId, side) {
    const d = D(room);
    const idx = seat.hand.findIndex((t) => t.id === tileId);
    if (idx < 0) return false;
    const t = seat.hand[idx];
    const sides = sidesFor(room, t);
    if (!sides.length) return false;
    const where = sides.includes(side) ? side : sides[0];
    seat.hand.splice(idx, 1);
    if (!d.line.length) {
      d.line.push({ id: t.id, l: t.a, r: t.b });
      d.left = t.a;
      d.right = t.b;
    } else if (where === 'left') {
      const l = t.b === d.left ? t.a : t.b; // el número que queda afuera
      d.line.unshift({ id: t.id, l, r: d.left });
      d.left = l;
    } else {
      const r = t.a === d.right ? t.b : t.a;
      d.line.push({ id: t.id, l: d.right, r });
      d.right = r;
    }
    d.passes = 0;
    d.playId++;
    log(room, `🁫 ${nameOf(room, seat)} puso el ${t.a}|${t.b}.`);
    if (!seat.hand.length) return endRound(room, d.seats.indexOf(seat), 'domino');
    nextTurn(room);
    return true;
  }

  // ¿Todavía puede robar? (con "robar una sola vez", solo una vez por turno)
  const mayDraw = (room) => { const d = D(room); return d.drawRule && d.pile.length > 0 && !(d.drawOnce && d.drew); };

  function drawTile(room, seat) {
    const d = D(room);
    if (!mayDraw(room) || playable(room, seat).length) return false;
    seat.hand.push(d.pile.pop());
    d.drew = true;
    const fits = playable(room, seat).length > 0;
    log(room, `🂠 ${nameOf(room, seat)} robó del pozo${!fits && d.drawOnce ? ' y no le sirvió: pasa.' : '.'}`);
    // Robar una sola vez: si la ficha no le sirve, pasa solo.
    if (!fits && d.drawOnce) return pass(room, seat);
    // Si ahora tiene jugada, sigue su turno; si no y aún hay pozo, puede volver a robar.
    syncRoom(room);
    return true;
  }

  function pass(room, seat) {
    const d = D(room);
    if (playable(room, seat).length) return false;
    if (mayDraw(room)) return false; // primero hay que robar
    // Solo es tranque si pasan todos sin que quede pozo para robar.
    d.passes = d.drawRule && d.pile.length ? 0 : d.passes + 1;
    if (!d.drew) log(room, `🙅 ${nameOf(room, seat)} pasó.`);
    if (d.passes >= active(room).length) return endRound(room, null, 'tranque');
    nextTurn(room);
    return true;
  }

  // Si el jugador no actúa a tiempo, la app juega por él: la ficha más pesada que pueda.
  function autoPlay(room) {
    const d = D(room);
    if (!d || room.phase !== 'domino' || d.stage !== 'play') return;
    const seat = current(room);
    const options = playable(room, seat).sort((x, z) => pips(z) - pips(x));
    if (options.length) return play(room, seat, options[0].id, sidesFor(room, options[0])[0]);
    while (mayDraw(room) && !playable(room, seat).length) { seat.hand.push(d.pile.pop()); d.drew = true; }
    const after = playable(room, seat).sort((x, z) => pips(z) - pips(x));
    if (after.length) return play(room, seat, after[0].id, sidesFor(room, after[0])[0]);
    pass(room, seat);
  }

  // Fin de la mano: por dominó (winnerIdx) o por tranque (gana quien tenga menos puntos).
  function endRound(room, winnerIdx, reason) {
    const d = D(room);
    clearTimeout(room.gameTimer);
    const seats = d.seats.map((s, i) => ({ s, i })).filter((x) => !x.s.gone);
    const teamPips = new Map();
    seats.forEach(({ s, i }) => teamPips.set(teamOf(room, i), (teamPips.get(teamOf(room, i)) || 0) + handPips(s.hand)));
    let winTeam;
    if (reason === 'domino') winTeam = teamOf(room, winnerIdx);
    else {
      const min = Math.min(...teamPips.values());
      const best = [...teamPips.entries()].filter(([, v]) => v === min);
      winTeam = best.length === 1 ? best[0][0] : null; // empate: nadie gana la mano
      if (winTeam !== null) winnerIdx = seats.find(({ i }) => teamOf(room, i) === winTeam).i;
    }
    let points = 0;
    if (winTeam !== null) {
      // El ganador se lleva los puntos de las fichas de los rivales.
      for (const [team, v] of teamPips) if (team !== winTeam) points += v;
      d.teamScores[winTeam] += points;
      seats.forEach(({ s, i }) => {
        if (teamOf(room, i) === winTeam) { const p = room.players.get(s.id); if (p) p.score += points; }
      });
      d.lastWinner = winnerIdx;
    }
    const winnerName = winnerIdx !== null && winnerIdx !== undefined ? nameOf(room, d.seats[winnerIdx]) : null;
    const partner = d.pairs && winnerIdx !== null && winnerIdx !== undefined ? d.seats[(winnerIdx + 2) % 4] : null;
    const label = winnerName ? (partner ? `${winnerName} y ${nameOf(room, partner)}` : winnerName) : null;
    d.result = {
      reason,
      winner: winnerIdx ?? null,
      label,
      points,
      hands: seats.map(({ s, i }) => ({ seat: i, tiles: s.hand.map((t) => ({ a: t.a, b: t.b })), pips: handPips(s.hand) }))
    };
    if (reason === 'domino') log(room, `🎉 ¡Dominó! ${label} gana la mano y suma ${points} puntos.`);
    else if (label) log(room, `🔒 ¡Tranque! ${label} tiene menos puntos y suma ${points}.`);
    else log(room, '🔒 ¡Tranque con empate! Nadie suma en esta mano.');
    io.to(room.code).emit('domino:event', { kind: reason, text: label ? `${label} +${points}` : 'Empate', id: winnerIdx !== null && winnerIdx !== undefined ? d.seats[winnerIdx].id : null });

    const best = Math.max(...d.teamScores);
    const over = !d.target || (best >= d.target);
    if (over && (d.target ? best > 0 : true)) return finish(room);
    d.stage = 'round';
    d.deadline = Date.now() + ROUND_PAUSE_MS;
    syncRoom(room);
    schedule(room, ROUND_PAUSE_MS, () => newRound(room));
  }

  function finish(room) {
    const d = D(room);
    d.stage = 'over';
    const best = Math.max(...d.teamScores);
    const winTeam = d.teamScores.indexOf(best);
    room.winnerIds = d.seats.filter((_s, i) => teamOf(room, i) === winTeam).map((s) => s.id);
    // Puestos: más puntos acumulados; si empatan, menos puntos en la mano.
    room.placeKey = Object.fromEntries(d.seats.map((s, i) => [s.id, -d.teamScores[teamOf(room, i)] * 1000 + handPips(s.hand || [])]));
    const names = d.seats.map((s, i) => ({ s, i })).filter(({ i }) => teamOf(room, i) === winTeam).map(({ s }) => nameOf(room, s));
    const label = names.join(' y ');
    systemMsg(room, `🏆 ¡${label} ${names.length > 1 ? 'ganaron' : 'ganó'} el Dominó!`, 'success');
    io.to(room.code).emit('domino:event', { kind: 'win', text: `¡${label} ${names.length > 1 ? 'ganaron' : 'ganó'}!`, ids: d.seats.filter((_s, i) => teamOf(room, i) === winTeam).map((s) => s.id) });
    syncRoom(room);
    schedule(room, END_MS + ROUND_PAUSE_MS / 2, () => {
      room.resultTitle = `🁫 ¡${label} ${names.length > 1 ? 'ganaron' : 'ganó'} el Dominó!`;
      endGame(room);
    });
  }

  // ─── Vista: cada quien ve solo sus fichas ───
  function view(room, playerId) {
    const d = D(room);
    if (!d) return null;
    const me = d.seats.find((s) => s.id === playerId);
    const myTurn = me && current(room) === me && d.stage === 'play';
    const moves = myTurn ? playable(room, me).map((t) => ({ id: t.id, sides: sidesFor(room, t) })) : [];
    return {
      max: d.max,
      pairs: d.pairs,
      target: d.target,
      drawRule: d.drawRule,
      round: d.round,
      stage: d.stage,
      turn: d.turn,
      turnId: current(room)?.id,
      seats: d.seats.map((s, i) => ({ id: s.id, count: s.hand.length, gone: s.gone, team: teamOf(room, i) })),
      teamScores: d.teamScores,
      line: d.line,
      left: d.left,
      right: d.right,
      pile: d.pile.length,
      hand: me ? me.hand.map((t) => ({ id: t.id, a: t.a, b: t.b })) : null,
      moves,
      canDraw: Boolean(myTurn && !moves.length && mayDraw(room)),
      canPass: Boolean(myTurn && !moves.length && !mayDraw(room)),
      drawOnce: d.drawOnce,
      result: d.result,
      timeLeft: Math.max(0, d.deadline - Date.now()),
      log: d.log,
      playId: d.playId
    };
  }

  // ─── Acciones ───
  const isTurn = (room, player) => D(room) && room.phase === 'domino' && D(room).stage === 'play' && current(room).id === player.id;
  function onPlay(room, player, data) {
    if (!isTurn(room, player)) return;
    const dd = data && typeof data === 'object' ? data : {};
    play(room, current(room), String(dd.tile || ''), dd.side === 'right' ? 'right' : 'left');
  }
  function onDraw(room, player) { if (isTurn(room, player)) drawTile(room, current(room)); }
  function onPass(room, player) { if (isTurn(room, player)) pass(room, current(room)); }

  function onDisconnect(room, playerId) {
    const d = D(room);
    if (!d || room.phase !== 'domino' || d.stage !== 'play' || current(room).id !== playerId) return;
    d.deadline = Date.now() + AWAY_MS;
    schedule(room, AWAY_MS, () => autoPlay(room));
  }

  // Alguien salió: sus fichas se van al pozo y el juego sigue sin él.
  function onLeave(room, playerId) {
    const d = D(room);
    if (!d || room.phase !== 'domino') return;
    const seat = d.seats.find((s) => s.id === playerId);
    if (!seat || seat.gone) return;
    seat.gone = true;
    d.pile.push(...seat.hand);
    seat.hand = [];
    if (active(room).length < 2 && d.stage !== 'over') return finish(room);
    if (current(room) === seat && d.stage === 'play') nextTurn(room);
    else syncRoom(room);
  }

  return {
    MAX_SEATS, TARGETS,
    defaults, applySettings, start, view, onPlay, onDraw, onPass, onDisconnect, onLeave
  };
};
