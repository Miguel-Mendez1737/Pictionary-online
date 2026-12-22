// ─── 🀄 Rummi: pantalla del juego ───────────────────────────────────────────
// En tu turno trabajas sobre una copia de la mesa: tocas una ficha (de tu mano
// o, después de tu primera bajada, de la mesa) y luego tocas el grupo donde la
// quieres poner, o "➕ Nuevo grupo". Cada grupo muestra si está bien armado.
// Al tocar "✅ Terminar turno" el servidor revisa todo; "↺ Deshacer" vuelve a
// como estaba la mesa al empezar tu turno.
window.RummiGame = function RummiGame(ctx) {
  'use strict';
  const { $, el, avatarEl, socket, state, toast, vibrate, sfx, speech, announce, gameOverCard } = ctx;
  const RULES = window.RummiRules;
  const COLOR_HEX = { rojo: '#d6336c', azul: '#1c7ed6', negro: '#212529', naranja: '#2b8a3e' };

  const ui = {
    clock: 0, deadline: 0, lastTurnKey: null, sortBy: 'color',
    work: null,      // { table: [[tile]], hand: [tile] } copia de trabajo en tu turno
    workKey: null,   // turno al que pertenece la copia
    sel: null,       // { from: 'table', set, id } ficha de la mesa elegida
    picks: [],       // fichas de tu mano elegidas (pueden ser varias)
    fromHand: new Set() // fichas que salieron de tu mano en este turno
  };

  function tileEl(t, cls = '') {
    const b = el('button', `rtile ${t.j ? 'joker' : ''} ${cls}`);
    b.type = 'button';
    b.style.setProperty('--tc', t.j ? '#7048e8' : COLOR_HEX[t.c]);
    b.textContent = t.j ? '☺' : String(t.n);
    b.setAttribute('aria-label', t.j ? 'Comodín' : `${t.n} ${t.c === 'naranja' ? 'verde' : t.c}`);
    return b;
  }

  const sortHand = (hand) => [...hand].sort((a, b) => {
    if (a.j !== b.j) return a.j ? 1 : -1;
    if (ui.sortBy === 'color') return RULES.COLORS.indexOf(a.c) - RULES.COLORS.indexOf(b.c) || a.n - b.n;
    return a.n - b.n || RULES.COLORS.indexOf(a.c) - RULES.COLORS.indexOf(b.c);
  });

  // ─── Acciones ───
  const resetWork = (r) => {
    ui.work = { table: r.table.map((s) => s.map((t) => ({ ...t }))), hand: r.hand.map((t) => ({ ...t })) };
    ui.sel = null;
    ui.picks = [];
    ui.fromHand = new Set();
  };
  // Quitar la ficha seleccionada de donde está y devolverla.
  function takeSelected() {
    const { sel, work } = ui;
    if (!sel) return null;
    let t;
    if (sel.from === 'hand') {
      const i = work.hand.findIndex((x) => x.id === sel.id);
      t = work.hand.splice(i, 1)[0];
      ui.fromHand.add(t.id);
    } else {
      const set = work.table[sel.set];
      const i = set.findIndex((x) => x.id === sel.id);
      t = set.splice(i, 1)[0];
    }
    work.table = work.table.filter((s) => s.length);
    ui.sel = null;
    return t;
  }
  function moveTo(setIndex) {
    // Varias fichas de la mano elegidas: van todas juntas al mismo grupo.
    if (ui.picks && ui.picks.length) {
      const moved = ui.picks.map((id) => {
        const i = ui.work.hand.findIndex((x) => x.id === id);
        return i >= 0 ? ui.work.hand.splice(i, 1)[0] : null;
      }).filter(Boolean);
      moved.forEach((t) => ui.fromHand.add(t.id));
      ui.picks = [];
      let target = setIndex === 'new' ? null : ui.work.table[setIndex];
      if (!target) { target = []; ui.work.table.push(target); }
      target.push(...moved);
      const res = RULES.check(target);
      if (res.ok) target.sort((a, b) => res.order.indexOf(a.id) - res.order.indexOf(b.id));
      vibrate(8);
      render(state.room);
      return;
    }
    if (!ui.sel) return;
    const fromSet = ui.sel.from === 'table' ? ui.work.table[ui.sel.set] : null;
    const target = setIndex === 'new' ? null : ui.work.table[setIndex];
    const t = takeSelected();
    if (!t) return;
    if (!target) ui.work.table.push([t]);
    else {
      target.push(t);
      // Mostrar el grupo en orden si ya quedó bien armado.
      const res = RULES.check(target);
      if (res.ok) target.sort((a, b) => res.order.indexOf(a.id) - res.order.indexOf(b.id));
    }
    if (fromSet && fromSet.length) {
      const res = RULES.check(fromSet);
      if (res.ok) fromSet.sort((a, b) => res.order.indexOf(a.id) - res.order.indexOf(b.id));
    }
    vibrate(8);
    render(state.room);
  }

  $('#rummi-undo').addEventListener('click', () => { if (state.room && state.room.rummi) { resetWork(state.room.rummi); vibrate(10); render(state.room); } });
  $('#rummi-draw').addEventListener('click', () => { vibrate(10); socket.emit('rummi:draw'); });
  $('#rummi-done').addEventListener('click', () => {
    if (!ui.work) return;
    vibrate(15);
    socket.emit('rummi:submit', { sets: ui.work.table.map((s) => s.map((t) => t.id)) });
  });
  $('#rummi-tohand').addEventListener('click', () => {
    if (!ui.sel || ui.sel.from !== 'table' || !ui.fromHand.has(ui.sel.id)) return;
    const t = takeSelected();
    ui.work.hand.push(t);
    ui.fromHand.delete(t.id);
    vibrate(8);
    render(state.room);
  });
  $('#rummi-sort').addEventListener('click', () => {
    ui.sortBy = ui.sortBy === 'color' ? 'number' : 'color';
    $('#rummi-sort').textContent = ui.sortBy === 'color' ? 'Ordenar: 🎨 color' : 'Ordenar: 🔢 número';
    render(state.room);
  });

  socket.on('rummi:msg', ({ ok, text }) => {
    toast(text, ok ? 'success' : 'warn');
    if (!ok) $('#rummi-hint').textContent = `⚠️ ${text}`; // que el motivo quede a la vista
    if (!ok) sfx.beep(220, 0.15, 'sawtooth', 0.04);
  });
  socket.on('rummi:event', (e) => {
    if (e.kind === 'win') {
      const pl = state.room && state.room.players.find((x) => x.id === e.id);
      announce(pl ? pl.avatar : null, e.id === state.me ? '🏆 ¡Ganaste!' : `🏆 ${e.text}`);
      sfx.win();
      speech.say(e.id === state.me ? '¡Ganaste!' : e.text);
    }
  });

  // La mesa siempre se ve completa: si no cabe, las fichas de la mesa se achican.
  function fitTable(box) {
    const landscape = window.matchMedia('(orientation: landscape) and (max-height: 600px)').matches;
    const hand = $('#rummi-hand');
    const maxH = landscape ? Math.max(120, window.innerHeight - (hand ? hand.offsetHeight : 0) - 30) : Math.max(160, window.innerHeight * 0.5);
    let tw = Math.min(34, Math.max(22, Math.floor(box.clientWidth / 11)));
    box.style.setProperty('--tw', `${tw}px`);
    while (box.scrollHeight > maxH && tw > 14) {
      tw -= 1;
      box.style.setProperty('--tw', `${tw}px`);
    }
  }
  window.addEventListener('resize', () => { const b = $('#rummi-table'); if (b && b.offsetParent) fitTable(b); });

  function render(room) {
    const overlay = $('#rummi-overlay');
    if (room.phase === 'gameOver') {
      clearInterval(ui.clock);
      overlay.innerHTML = '';
      if (room.ranking) overlay.append(gameOverCard(room));
      overlay.classList.remove('hidden');
      return;
    }
    overlay.classList.add('hidden');
    const r = room.rummi;
    if (!r) return;
    const playerOf = (id) => room.players.find((x) => x.id === id) || null;
    const myTurn = r.turnId === state.me && r.stage === 'play';
    const seated = Boolean(r.hand);

    // Copia de trabajo: se reinicia al empezar mi turno (o si la mesa cambió).
    const key = `${r.turn}-${r.playId}-${r.hand ? r.hand.length : 0}`;
    if (!myTurn) { ui.work = null; ui.sel = null; ui.picks = []; ui.workKey = null; }
    else if (ui.workKey !== key) { resetWork(r); ui.workKey = key; }
    const picking = myTurn && ui.picks && ui.picks.length > 0;
    const table = myTurn ? ui.work.table : r.table;
    const hand = myTurn ? ui.work.hand : (r.hand || []);

    $('#rummi-sub').textContent = `Pozo: ${r.deck} fichas${r.openMin ? ` · primera bajada: ${r.openMin} puntos` : ''}`;

    // Rivales
    const rivals = $('#rummi-rivals');
    rivals.innerHTML = '';
    r.seats.forEach((s, i) => {
      const pl = playerOf(s.id);
      const li = el('li', `rival${i === r.turn && r.stage === 'play' ? ' active' : ''}${s.gone ? ' gone' : ''}${s.id === state.me ? ' me' : ''}${pl && !pl.connected ? ' offline' : ''}`);
      li.append(avatarEl(pl ? pl.avatar : null, 'sm'), el('span', 'rival-name', s.id === state.me ? 'Tú' : (pl ? pl.name : 'Salió')));
      li.append(el('span', `rival-count${s.count === 1 ? ' one' : ''}`, `🀄 ${s.count}`));
      if (!s.opened) li.append(el('span', 'rival-call', '🔒'));
      rivals.append(li);
    });

    // Estado del turno
    const status = $('#rummi-status');
    status.innerHTML = '';
    const cur = playerOf(r.turnId);
    if (cur) status.append(avatarEl(cur.avatar, 'xs'));
    let text;
    if (r.stage === 'over') text = '🏆 ¡Partida terminada!';
    else if (myTurn) text = r.opened ? '👉 ¡Tu turno! Toca una ficha y luego dónde ponerla.' : `👉 ¡Tu turno! Baja tu primera jugada${r.openMin ? ` (mínimo ${r.openMin} puntos)` : ''} o roba.`;
    else text = `Turno de ${cur ? cur.name : 'Jugador'}… (está pensando)`;
    status.append(el('span', 'cartas-status-text', text));
    const clockEl = el('span', 'parchis-clock');
    status.append(clockEl);
    ui.deadline = Date.now() + r.timeLeft;
    clearInterval(ui.clock);
    const tick = () => {
      const left = ui.deadline - Date.now();
      clockEl.textContent = r.stage === 'play' ? `⏱️ ${Math.ceil(Math.max(0, left) / 1000)}` : '';
      // Si se acaba el tiempo con una jugada bien armada, se envía sola (no se pierde).
      if (myTurn && left < 1500 && ui.work && ui.fromHand.size && ui.autoSent !== ui.workKey
        && ui.work.table.every((s) => RULES.check(s).ok)) {
        ui.autoSent = ui.workKey;
        socket.emit('rummi:submit', { sets: ui.work.table.map((s) => s.map((t) => t.id)) });
      }
    };
    tick();
    ui.clock = setInterval(tick, 500);
    const turnKey = `${r.turn}-${r.playId}`;
    if (myTurn && ui.lastTurnKey !== turnKey) { vibrate([50, 40, 50]); sfx.beep(784, 0.1, 'triangle', 0.05); }
    ui.lastTurnKey = turnKey;

    // Mesa
    const tableBox = $('#rummi-table');
    tableBox.innerHTML = '';
    const canTouchTable = myTurn && r.opened;
    let newValue = 0;
    table.forEach((set, si) => {
      const res = RULES.check(set);
      const row = el('div', `rset ${res.ok ? 'ok' : 'bad'}`);
      if (myTurn && (ui.sel || picking)) row.classList.add('target');
      const tiles = el('div', 'rset-tiles');
      set.forEach((t) => {
        const fresh = !myTurn && r.lastPlaced.includes(t.id);
        const selected = ui.sel && ui.sel.id === t.id;
        const b = tileEl(t, `${fresh ? 'fresh' : ''} ${selected ? 'selected' : ''} ${ui.fromHand.has(t.id) ? 'mine' : ''}`);
        b.addEventListener('click', (e) => {
          if (!myTurn) return;
          e.stopPropagation();
          if (ui.sel && ui.sel.id === t.id) { ui.sel = null; render(room); return; }
          if (ui.sel || picking) { moveTo(si); return; }
          if (!canTouchTable && !ui.fromHand.has(t.id)) { toast('Después de tu primera bajada podrás mover las fichas de la mesa.', 'warn'); return; }
          ui.sel = { from: 'table', set: si, id: t.id };
          vibrate(6);
          render(room);
        });
        tiles.append(b);
      });
      row.append(tiles);
      row.append(el('span', 'rset-tag', set.length < 3 ? `Faltan ${3 - set.length}` : res.ok ? `✅ ${res.value}` : '❌ no vale'));
      row.addEventListener('click', () => { if (myTurn && (ui.sel || picking)) moveTo(si); });
      tableBox.append(row);
      if (myTurn && set.every((t) => ui.fromHand.has(t.id))) newValue += res.ok ? res.value : 0;
    });
    if (myTurn) {
      const add = el('button', `rset-new${ui.sel || picking ? ' target' : ''}`, picking
        ? `➕ Poner ${ui.picks.length === 1 ? 'la ficha' : `las ${ui.picks.length} fichas`} en un grupo nuevo`
        : ui.sel ? '➕ Poner aquí en un grupo nuevo' : '➕ Grupo nuevo (primero toca tus fichas)');
      add.type = 'button';
      add.addEventListener('click', () => moveTo('new'));
      tableBox.append(add);
    } else if (!table.length) {
      tableBox.append(el('p', 'muted small', 'La mesa está vacía.'));
    }
    fitTable(tableBox);
    requestAnimationFrame(() => fitTable(tableBox)); // otra vez cuando ya está tu mano dibujada

    // Botones
    const placed = myTurn ? [...ui.fromHand].length : 0;
    $('#rummi-undo').hidden = !myTurn;
    $('#rummi-draw').hidden = !myTurn || placed > 0;
    $('#rummi-draw').textContent = r.deck ? '🂠 Robar y pasar' : '🙅 Pasar (no hay pozo)';
    $('#rummi-done').hidden = !myTurn || placed === 0;
    $('#rummi-tohand').hidden = !(myTurn && ui.sel && ui.sel.from === 'table' && ui.fromHand.has(ui.sel.id));
    const allOk = myTurn && ui.work.table.every((s) => RULES.check(s).ok);
    $('#rummi-done').disabled = !allOk;
    $('#rummi-hint').textContent = !myTurn ? ''
      : picking ? `Elegiste ${ui.picks.length} ${ui.picks.length === 1 ? 'ficha' : 'fichas'}: toca «➕ Grupo nuevo» para ponerlas juntas, o toca un grupo de la mesa.`
      : !r.opened && r.openMin ? `Tu primera bajada suma ${newValue} de ${r.openMin} puntos.`
      : !allOk ? 'Hay grupos sin terminar (❌): arréglalos para poder terminar.' : placed ? '¡Todo bien armado! Toca ✅ Terminar turno.' : '';

    // Mi mano
    const handBox = $('#rummi-hand');
    handBox.innerHTML = '';
    if (seated) {
      sortHand(hand).forEach((t) => {
        const b = tileEl(t, (ui.picks || []).includes(t.id) ? 'selected' : '');
        b.addEventListener('click', () => {
          if (!myTurn) return;
          // Toca varias fichas de tu mano y luego "Grupo nuevo" (o un grupo de la mesa).
          ui.sel = null;
          ui.picks = (ui.picks || []).includes(t.id) ? ui.picks.filter((x) => x !== t.id) : [...(ui.picks || []), t.id];
          vibrate(6);
          render(room);
        });
        handBox.append(b);
      });
    }

    const log = $('#rummi-log');
    log.innerHTML = '';
    r.log.slice(-4).reverse().forEach((t, i) => log.append(el('li', i === 0 ? 'latest' : null, t)));
  }

  return { render };
};
