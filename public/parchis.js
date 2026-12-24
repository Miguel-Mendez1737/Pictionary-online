// ─── Formas de las fichas (las usa el tablero y el selector del lobby) ───
// Cada una mide más o menos lo mismo (radio ~0,4) y va en el color del jugador.
window.parchisPieceSVG = function parchisPieceSVG(style, hex) {
  const sh = 'filter="url(#pc-shadow)"';
  switch (style) {
    case 'bola': return `<circle cy="-.53" r=".09" fill="none" stroke="#c9a227" stroke-width=".05"/><rect x="-.13" y="-.48" width=".26" height=".13" rx=".03" fill="#d4af37"/><circle r=".38" fill="${hex}" stroke="#d4af37" stroke-width=".05" ${sh}/><path d="M-.36 .04 Q0 .16 .36 .04" fill="none" stroke="rgba(255,255,255,.75)" stroke-width=".07"/><circle cx="-.13" cy="-.15" r=".1" fill="rgba(255,255,255,.6)"/>`;
    case 'regalo': return `<rect x="-.34" y="-.22" width=".68" height=".56" rx=".06" fill="${hex}" stroke="#fff" stroke-width=".04" ${sh}/><rect x="-.4" y="-.34" width=".8" height=".17" rx=".05" fill="${hex}" stroke="#fff" stroke-width=".04"/><rect x="-.065" y="-.34" width=".13" height=".68" fill="#ffd84d"/><path d="M0 -.34 C-.28 -.62 -.4 -.34 0 -.34 C.28 -.62 .4 -.34 0 -.34" fill="none" stroke="#ffd84d" stroke-width=".08"/>`;
    case 'gorro': return `<path d="M-.4 .2 Q-.2 -.42 .22 -.44 Q.46 -.3 .42 -.06 L.3 .2 Z" fill="${hex}" ${sh}/><circle cx=".42" cy="-.06" r=".11" fill="#fff" stroke="#c9ccd6" stroke-width=".03"/><rect x="-.46" y=".12" width=".9" height=".2" rx=".1" fill="#fff" stroke="#c9ccd6" stroke-width=".03"/>`;
    case 'arbol': return `<path d="M0 -.5 L.28 -.1 L.16 -.1 L.38 .22 L-.38 .22 L-.16 -.1 L-.28 -.1 Z" fill="${hex}" stroke="#fff" stroke-width=".045" stroke-linejoin="round" ${sh}/><rect x="-.07" y=".22" width=".14" height=".14" fill="#8d5524"/><circle cy="-.52" r=".08" fill="#ffd84d" stroke="#c9a227" stroke-width=".02"/><g fill="#fff"><circle cx="-.1" cy="0" r=".04"/><circle cx=".12" cy=".12" r=".04"/><circle cx=".04" cy="-.2" r=".04"/></g>`;
    case 'baston': return `<g ${sh}><path d="M.12 .42 L.12 -.18 Q.12 -.44 -.1 -.44 Q-.3 -.44 -.3 -.24" stroke="rgba(0,0,0,.25)" stroke-width=".26" fill="none" stroke-linecap="round"/><path d="M.12 .42 L.12 -.18 Q.12 -.44 -.1 -.44 Q-.3 -.44 -.3 -.24" stroke="#fff" stroke-width=".2" fill="none" stroke-linecap="round"/><path d="M.12 .42 L.12 -.18 Q.12 -.44 -.1 -.44 Q-.3 -.44 -.3 -.24" stroke="${hex}" stroke-width=".2" fill="none" stroke-linecap="round" stroke-dasharray=".1 .1"/></g>`;
    case 'media': return `<path d="M-.16 -.4 L.18 -.4 L.18 .08 L.36 .22 Q.42 .4 .24 .42 L-.06 .42 Q-.22 .4 -.2 .22 Z" fill="${hex}" stroke="#fff" stroke-width=".04" ${sh}/><rect x="-.22" y="-.48" width=".46" height=".17" rx=".06" fill="#fff" stroke="#c9ccd6" stroke-width=".03"/><circle cx=".2" cy=".3" r=".05" fill="#fff" opacity=".8"/>`;
    case 'copo': return `<circle r=".4" fill="${hex}" stroke="#fff" stroke-width=".05" ${sh}/><g stroke="#fff" stroke-width=".06" stroke-linecap="round"><path d="M0 -.26 V.26 M-.22 -.13 L.22 .13 M-.22 .13 L.22 -.13"/></g>`;
    default: return `<circle r=".38" fill="${hex}" stroke="#fff" stroke-width=".08" ${sh}/><circle r=".17" cy="-.06" fill="rgba(255,255,255,.45)"/>`;
  }
};

// ─── 🎲 Parchís / Parqués: tablero SVG, dados y fichas ──────────────────────
// Hasta 4 jugadores: tablero clásico (4 brazos de 3×8 alrededor del cielo).
// De 5 a 10: un brazo por jugador alrededor de un cielo con tantos lados como
// jugadores. Las posiciones se calculan igual para todos: cada brazo sale del
// centro en su propio ángulo.
window.ParchisGame = function ParchisGame(ctx) {
  'use strict';
  const { $, el, avatarEl, socket, state, toast, vibrate, sfx, speech, announce, gameOverCard } = ctx;

  const NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_COLORS = ['#f5b700', '#2f6fdf', '#e03131', '#2f9e44', '#f76707', '#7048e8', '#e64980', '#0c8599', '#8d5524', '#495057'];
  let ARM_COLORS = DEFAULT_COLORS; // color de cada brazo (el que eligió quien juega ahí)
  const ARM = 17;
  const board = $('#parchis-board');
  const diceBox = $('#parchis-die');
  const ui = { builtFor: 0, pieces: new Map(), rollId: 0, rolling: false, rollTimer: 0, clock: 0, deadline: 0, lastTurnKey: null, selDie: 0, layer: null };
  let G = null; // geometría del tablero actual

  const svg = (tag, attrs = {}) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const mix = (hex, t) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * t));
    return `rgb(${c.join(',')})`;
  };
  const add = (...vs) => vs.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const mul = (v, k) => [v[0] * k, v[1] * k];
  const pts = (list) => list.map((p) => p.map((n) => n.toFixed(3)).join(',')).join(' ');

  // ─── Geometría (4 a 10 brazos) ───
  function geometry(arms) {
    const track = arms * ARM;
    const ap = 1.5 / Math.tan(Math.PI / arms);        // distancia del centro al borde del cielo
    const half = Math.PI / arms;
    const homeDist = ap + 6.2;
    const homeR = Math.min(2.4, homeDist * Math.sin(half) - 1.75);
    const reach = Math.max(Math.hypot(ap + 8, 1.5), homeDist + homeR + 0.3) + 0.3;
    const size = arms === 4 ? 19 : Math.ceil(reach * 2 * 10) / 10;
    const C = [size / 2, size / 2];
    const angle = (a) => -Math.PI / 2 + (a * 2 * Math.PI) / arms;
    const u = (a) => [Math.cos(angle(a)), Math.sin(angle(a))];   // hacia afuera del brazo
    const v = (a) => [-Math.sin(angle(a)), Math.cos(angle(a))];  // a lo ancho del brazo
    // Casilla del brazo a: k = 0 (junto al cielo) … 7 (punta); s = -1, 0, 1 (columna)
    const cell = (a, k, s) => add(C, mul(u(a), ap + 0.5 + k), mul(v(a), s));
    const exitOf = (arm) => (arm * ARM + 13) % track;
    const entryOf = (arm) => arm * ARM + 8;
    const safe = new Set();
    for (let a = 0; a < arms; a++) { safe.add(entryOf(a)); safe.add(exitOf(a)); safe.add((entryOf(a) + 12) % track); }

    function trackCenter(abs) {
      const a = Math.floor(abs / ARM);
      const j = abs % ARM;
      return j < 8 ? cell(a, j, -1) : j === 8 ? cell(a, 7, 0) : cell(a, 16 - j, 1);
    }
    // Casa (cárcel) del brazo a: entre su brazo y el siguiente.
    function home(a) {
      const b = (a + 1) % arms;
      const corner = add(C, mul(u(a), ap), mul(v(a), 1.5));
      if (arms === 4) {
        const center = add(corner, mul(u(a), 4), mul(u(b), 4));
        return { center, poly: [corner, add(corner, mul(u(a), 8)), add(corner, mul(u(a), 8), mul(u(b), 8)), add(corner, mul(u(b), 8))], r: 2.9, spot: 1.2, ua: u(a), ub: u(b) };
      }
      const w = [Math.cos(angle(a) + half), Math.sin(angle(a) + half)];
      return { center: add(C, mul(w, homeDist)), r: homeR, spot: Math.min(1.05, homeR * 0.5), angle: angle(a) + half };
    }
    const homes = Array.from({ length: arms }, (_, a) => home(a));
    return {
      arms, track, size, C, ap, u, v, cell, safe, exitOf, homes, trackCenter,
      lastTrack: track - 5,
      goal: track + 3,
      corridorCenter: (a, k) => cell(a, 7 - k, 0),          // k = 1 … 7
      goalSpot: (a, i) => add(C, mul(u(a), ap * 0.55), mul(v(a), (i - 1.5) * 0.42)),
      homeSpot: (a, i) => {
        const h = homes[a];
        if (h.poly) {
          const da = i % 2 ? h.spot : -h.spot;
          const db = i < 2 ? -h.spot : h.spot;
          return add(h.center, mul(h.ua, -db), mul(h.ub, da));
        }
        const phi = h.angle + Math.PI / 4 + (i * Math.PI) / 2;
        return add(h.center, [Math.cos(phi) * h.spot, Math.sin(phi) * h.spot]);
      }
    };
  }

  // Posición de una ficha. lane = pasillo por el que sube (el propio o uno robado).
  function pieceCenter(arm, steps, i, lane) {
    if (steps === -1) return G.homeSpot(arm, i);
    // Detrás de su salida (por la pata de perro): -2 = 1 casilla antes, -3 = 2…
    if (steps < -1) return G.trackCenter((((G.exitOf(arm) + steps + 1) % G.track) + G.track) % G.track);
    if (steps >= G.goal) return G.goalSpot(lane === null || lane === undefined ? arm : lane, i);
    if (steps > G.lastTrack) return G.corridorCenter(lane === null || lane === undefined ? arm : lane, steps - G.lastTrack);
    return G.trackCenter((G.exitOf(arm) + steps) % G.track);
  }

  const square = (center, a, fill) => {
    const hu = mul(G.u(a), 0.5);
    const hv = mul(G.v(a), 0.5);
    return svg('polygon', {
      points: pts([add(center, hu, hv), add(center, hu, mul(hv, -1)), add(center, mul(hu, -1), mul(hv, -1)), add(center, mul(hu, -1), hv)]),
      fill, stroke: '#cbbfa6', 'stroke-width': 0.04
    });
  };

  // ─── Tablero fijo (se dibuja cuando cambia la cantidad de brazos) ───
  function buildBoard(arms) {
    G = geometry(arms);
    board.setAttribute('viewBox', `0 0 ${G.size} ${G.size}`);
    board.innerHTML = '';
    const defs = svg('defs');
    defs.innerHTML = '<filter id="pc-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy=".08" stdDeviation=".06" flood-opacity=".45"/></filter>';
    board.append(defs);
    const XMAS = document.documentElement.classList.contains('navidad');
    board.append(svg('rect', { x: 0, y: 0, width: G.size, height: G.size, rx: 0.6, fill: XMAS ? '#f2f8f4' : '#fffaf0' }));
    if (XMAS) {
      // 🎄 Borde de bastón de caramelo y copos de nieve de fondo.
      board.append(svg('rect', { x: 0.12, y: 0.12, width: G.size - 0.24, height: G.size - 0.24, rx: 0.5, fill: 'none', stroke: '#d62f2f', 'stroke-width': 0.22, 'stroke-dasharray': '.45 .45' }));
      board.append(svg('rect', { x: 0.12, y: 0.12, width: G.size - 0.24, height: G.size - 0.24, rx: 0.5, fill: 'none', stroke: '#fff', 'stroke-width': 0.22, 'stroke-dasharray': '.45 .45', 'stroke-dashoffset': 0.45 }));
      for (let k = 0; k < 26; k++) {
        const flake = svg('text', { x: ((k * 7.3) % G.size) + 0.4, y: ((k * 4.9) % G.size) + 0.6, 'font-size': 0.5 + (k % 3) * 0.2, fill: '#9cc7e8', opacity: 0.35, 'text-anchor': 'middle' });
        flake.textContent = '❄';
        board.append(flake);
      }
    }

    // Cárceles
    G.homes.forEach((h, a) => {
      if (h.poly) {
        const shrink = h.poly.map((p) => add(h.center, mul(add(p, mul(h.center, -1)), 0.86)));
        board.append(svg('polygon', { points: pts(shrink), fill: ARM_COLORS[a], 'stroke-linejoin': 'round', stroke: ARM_COLORS[a], 'stroke-width': 0.6 }));
        board.append(svg('circle', { cx: h.center[0], cy: h.center[1], r: h.r, fill: '#fff', opacity: 0.92 }));
      } else {
        board.append(svg('circle', { cx: h.center[0], cy: h.center[1], r: h.r + 0.25, fill: ARM_COLORS[a] }));
        board.append(svg('circle', { cx: h.center[0], cy: h.center[1], r: h.r - 0.3, fill: '#fff', opacity: 0.92 }));
      }
      if (XMAS) { // figura navideña de fondo (muñeco de nieve, jengibre, Papá Noel, reno, duende…)
        // Hasta 10 cárceles, cada una con una figura distinta.
        const FIGURES = ['☃️', 'jengibre', '🎅', '🦌', '🧝', '🤶', '🔔', '🧦', 'baston', '🎁'];
        const kind = FIGURES[a % FIGURES.length];
        const [cx, cy] = h.center;
        const sz = h.r * 1.15;
        if (kind === 'baston') {
          // 🍭 Bastón de caramelo (dibujado: no existe como emoji)
          const cane = svg('g', { transform: `translate(${cx} ${cy}) scale(${sz / 2.2})`, opacity: 0.45 });
          const d = 'M.25 .95 L.25 -.45 Q.25 -.9 -.1 -.9 Q-.45 -.9 -.45 -.55';
          cane.innerHTML = `<path d="${d}" stroke="#fff" stroke-width=".3" fill="none" stroke-linecap="round"/>`
            + `<path d="${d}" stroke="#d62f2f" stroke-width=".3" fill="none" stroke-linecap="round" stroke-dasharray=".16 .16"/>`;
          board.append(cane);
        } else if (kind === 'jengibre') {
          // 🍪 Muñeco de jengibre (dibujado: no existe como emoji)
          const gb = svg('g', { transform: `translate(${cx} ${cy}) scale(${sz / 2.2})`, opacity: 0.42 });
          gb.innerHTML = '<circle cx="0" cy="-.62" r=".38" fill="#b86b2d"/>'
            + '<path d="M-.3 -.3 L.3 -.3 L.62 -.08 Q.74 .04 .62 .14 L.32 .02 L.32 .34 L.56 .86 Q.6 1 .44 1.02 L.16 .62 L0 .62 L-.16 .62 L-.44 1.02 Q-.6 1 -.56 .86 L-.32 .34 L-.32 .02 L-.62 .14 Q-.74 .04 -.62 -.08 Z" fill="#b86b2d"/>'
            + '<g fill="#fff"><circle cx="-.13" cy="-.68" r=".05"/><circle cx=".13" cy="-.68" r=".05"/><circle cx="0" cy="-.06" r=".06"/><circle cx="0" cy=".14" r=".06"/><circle cx="0" cy=".34" r=".06"/></g>'
            + '<path d="M-.15 -.5 Q0 -.38 .15 -.5" stroke="#fff" stroke-width=".05" fill="none"/>'
            + '<path d="M.42 -.2 l.08 .08 l-.08 .08 M-.42 -.2 l-.08 .08 l.08 .08" stroke="#fff" stroke-width=".05" fill="none"/>';
          board.append(gb);
        } else {
          const fig = svg('text', { x: cx, y: cy + sz * 0.36, 'font-size': sz, 'text-anchor': 'middle', opacity: 0.42 });
          fig.textContent = kind;
          board.append(fig);
        }
      }
      if (XMAS) { // corona de navidad en cada cárcel
        board.append(svg('circle', { cx: h.center[0], cy: h.center[1], r: h.r - 0.45, fill: 'none', stroke: '#2f8a4e', 'stroke-width': 0.28, 'stroke-dasharray': '.18 .1' }));
        const bow = svg('text', { x: h.center[0], y: h.center[1] + h.r - 0.2, 'font-size': 0.75, 'text-anchor': 'middle' });
        bow.textContent = '🎀';
        board.append(bow);
      }
    });

    // Circuito
    for (let abs = 0; abs < G.track; abs++) {
      const c = G.trackCenter(abs);
      const a = Math.floor(abs / ARM);
      const exitArm = Array.from({ length: arms }, (_, i) => i).find((i) => G.exitOf(i) === abs);
      const fill = exitArm !== undefined ? mix(ARM_COLORS[exitArm], 0.45) : G.safe.has(abs) ? '#e9ecef' : '#ffffff';
      board.append(square(c, a, fill));
      if (G.safe.has(abs)) {
        const star = svg('text', { x: c[0], y: c[1] + 0.2, 'font-size': 0.55, 'text-anchor': 'middle', opacity: XMAS ? 0.95 : 0.55 });
        star.textContent = XMAS ? '🌟' : '⭐';
        board.append(star);
      }
    }

    // Pasillos hacia el cielo
    for (let a = 0; a < arms; a++) {
      for (let k = 1; k <= 7; k++) board.append(square(G.corridorCenter(a, k), a, mix(ARM_COLORS[a], 0.25)));
    }

    // Cielo: un triángulo por color
    for (let a = 0; a < arms; a++) {
      const tri = [G.C, add(G.C, mul(G.u(a), G.ap), mul(G.v(a), -1.5)), add(G.C, mul(G.u(a), G.ap), mul(G.v(a), 1.5))];
      board.append(svg('polygon', { points: pts(tri), fill: ARM_COLORS[a], stroke: '#fff', 'stroke-width': 0.06 }));
    }
    const XMAS_GOAL = document.documentElement.classList.contains('navidad');
    if (XMAS_GOAL) {
      // 🎅 Cielo navideño: noche estrellada con Papá Noel en su trineo y los renos.
      const [cx, cy] = G.C;
      const r = Math.min(G.ap * 0.82, 1.6);
      const sky = svg('g', { transform: `translate(${cx} ${cy}) scale(${r / 1.3})` });
      sky.innerHTML = '<circle r="1.3" fill="#16264a" stroke="#d4af37" stroke-width=".07"/>'
        + '<circle cx=".62" cy="-.68" r=".26" fill="#fff6d6"/><circle cx=".72" cy="-.74" r=".22" fill="#16264a"/>'
        + '<g fill="#fff"><circle cx="-.7" cy="-.6" r=".035"/><circle cx="-.2" cy="-.95" r=".03"/><circle cx=".2" cy="-.5" r=".03"/><circle cx="-.95" cy=".1" r=".03"/><circle cx=".9" cy=".2" r=".035"/><circle cx="-.4" cy=".85" r=".03"/><circle cx=".45" cy=".9" r=".03"/></g>'
        + '<path d="M-1.05 .5 Q0 .15 1.05 -.05" stroke="#fff" stroke-width=".03" fill="none" stroke-dasharray=".06 .08" opacity=".6"/>'
        + '<text x="-.55" y=".38" font-size=".5" text-anchor="middle">🦌</text>'
        + '<text x="-.05" y=".26" font-size=".5" text-anchor="middle">🦌</text>'
        + '<text x=".58" y=".22" font-size=".62" text-anchor="middle">🛷</text>'
        + '<text x=".58" y="-.02" font-size=".46" text-anchor="middle">🎅</text>'
        + '<path d="M-.3 .2 Q-.05 .05 .3 .05" stroke="#d4af37" stroke-width=".025" fill="none"/>';
      board.append(sky);
    } else {
      const goal = svg('text', { x: G.C[0], y: G.C[1] + 0.35, 'font-size': 0.9, 'text-anchor': 'middle' });
      goal.textContent = '☁️';
      board.append(goal);
    }

    ui.layer = svg('g', { class: 'pc-layer' });
    board.append(ui.layer);
    // El tablero se dibuja en espejo para que las fichas avancen en contra de
    // las manecillas del reloj, como en el juego de mesa.
    const mirror = svg('g', { transform: `translate(${G.size} 0) scale(-1 1)` });
    [...board.childNodes].filter((n) => n.nodeName !== 'defs').forEach((n) => mirror.append(n));
    board.append(mirror);
    ui.pieces = new Map();
    ui.builtFor = arms;
  }

  // ─── Jugadas del dado elegido ───
  // Con 2 dados se elige primero el dado (tocándolo) y después la ficha.
  function movesFor(p) {
    if (p.stage === 'crown') return p.legal;
    if (p.stage === 'bonus') return p.legal;
    // die 2 = robar cielo con la suma de los dos dados: siempre se puede tocar.
    const dice = [...new Set(p.legal.map((m) => m.die).filter((d) => d !== 2))];
    if (!dice.includes(ui.selDie)) ui.selDie = dice.length ? dice[0] : 0;
    return p.legal.filter((m) => m.die === ui.selDie || m.die === 2);
  }

  // ─── Fichas ───
  function eaten(g, [x, y], [ex, ey], seat) {
    const boom = svg('g', { class: 'pc-boom' });
    ['#ffca3a', '#ff595e', '#ffffff', seat.color.hex, '#ffca3a', '#ff595e', '#ffffff', seat.color.hex].forEach((c, k) => {
      const dot = svg('circle', { r: 0.2, fill: c, cx: x, cy: y });
      boom.append(dot);
      const a = (k / 8) * Math.PI * 2;
      dot.animate([{ transform: 'translate(0, 0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 1.3}px, ${Math.sin(a) * 1.3}px)`, opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
    });
    ui.layer.append(boom, g);
    setTimeout(() => boom.remove(), 700);
    sfx.noise(0.45, 0.22, 220);
    if (seat.id === state.me) vibrate([120, 60, 180]);
    g.style.transition = 'none';
    const anim = g.animate([
      { transform: `translate(${x}px, ${y}px) scale(1) rotate(0deg)` },
      { transform: `translate(${(x + ex) / 2}px, ${(y + ey) / 2 - 2}px) scale(1.7) rotate(360deg)` },
      { transform: `translate(${ex}px, ${ey}px) scale(1) rotate(720deg)` }
    ], { duration: 900, easing: 'ease-in-out' });
    g._anim = anim;
    anim.onfinish = anim.oncancel = () => { if (g._anim === anim) { g._anim = null; g.style.transition = ''; } };
  }

  // La ficha avanza (o retrocede) saltando casilla por casilla.
  function hop(g, seat, i, from, to, end) {
    if (g._anim) g._anim.cancel();
    if (from === -1 || !g.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 💥 La comieron: explosión donde estaba y vuela girando a la cárcel.
    if (to === -1) return eaten(g, pieceCenter(seat.arm, from, i, seat.lanes[i]), end, seat);
    // Índice continuo: -2 es la casilla justo antes de la salida (0).
    const idx = (s) => (s < -1 ? s + 1 : s);
    const a = idx(from);
    const b = idx(Math.min(to, G.goal));
    const n = Math.abs(b - a);
    if (n < 1 || n > 14) return;
    const at = ([x, y], s = 1) => `translate(${x}px, ${y}px) scale(${s})`;
    let last = pieceCenter(seat.arm, from, i, seat.lanes[i]);
    const frames = [{ transform: at(last) }];
    for (let k = 1; k <= n; k++) {
      const q = a + Math.sign(b - a) * k;
      const next = k === n ? end : pieceCenter(seat.arm, q < 0 ? q - 1 : q, i, seat.lanes[i]);
      frames.push({ transform: at([(last[0] + next[0]) / 2, (last[1] + next[1]) / 2 - 0.55], 1.25) }, { transform: at(next) });
      last = next;
    }
    g.style.transition = 'none';
    ui.layer.append(g);
    const ms = Math.min(1800, n * 190);
    for (let k = 1; k <= n; k++) sfx.noise(0.04, 0.14, 2600, (k * ms) / n / 1000);
    const anim = g.animate(frames, { duration: ms, easing: 'linear' });
    g._anim = anim;
    anim.onfinish = anim.oncancel = () => { if (g._anim === anim) { g._anim = null; g.style.transition = ''; } };
  }

  function renderPieces(p, myTurn) {
    const seen = new Set();
    // posición -> jugada que acepta el servidor (se prefiere robar cielo si se puede)
    const legalAt = new Map();
    if (myTurn && ['move', 'bonus', 'crown'].includes(p.stage)) {
      movesFor(p).forEach((m) => {
        const seat = p.seats.find((s) => s.id === state.me);
        const lane = seat ? seat.lanes[m.piece] : null;
        const key = `${m.from}|${lane}`;
        const prev = legalAt.get(key);
        if (!prev || m.kind === 'steal') legalAt.set(key, m);
      });
    }

    // Fichas apiladas en la misma casilla se separan un poco.
    const stacks = new Map();
    const posOf = new Map();
    p.seats.forEach((seat, si) => {
      if (seat.gone) return;
      seat.pieces.forEach((steps, i) => {
        const [x, y] = pieceCenter(seat.arm, steps, i, seat.lanes[i]);
        posOf.set(`${si}-${i}`, [x, y]);
        if (steps === -1 || steps >= G.goal) return;
        const key = `${x.toFixed(2)},${y.toFixed(2)}`;
        if (!stacks.has(key)) stacks.set(key, []);
        stacks.get(key).push(`${si}-${i}`);
      });
    });

    p.seats.forEach((seat, si) => {
      if (seat.gone) return;
      seat.pieces.forEach((steps, i) => {
        const id = `${si}-${i}`;
        seen.add(id);
        let [x, y] = posOf.get(id);
        const stack = stacks.get(`${x.toFixed(2)},${y.toFixed(2)}`);
        if (stack && stack.length > 1) {
          const k = stack.indexOf(id);
          if (stack.length === 2) x += k ? 0.2 : -0.2;
          else { x += (k % 2 ? 0.22 : -0.22); y += (k < 2 ? -0.22 : 0.22) + (k >= 4 ? 0.2 : 0); }
        }
        let g = ui.pieces.get(id);
        if (!g) {
          g = svg('g', { class: 'pc' });
          g.append(svg('circle', { class: 'pc-ring', r: 0.62 }));
          const shape = svg('g', { class: 'pc-shape' });
          shape.innerHTML = window.parchisPieceSVG(seat.style, seat.color.hex);
          // Canto (la misma forma más oscura, un poco más abajo) y sombra en el piso.
          const side = svg('g', { class: 'pc-side' });
          side.innerHTML = shape.innerHTML.replace(/pc-body/g, 'pc-edge');
          g.append(svg('ellipse', { class: 'pc-floor', cx: 0.08, cy: 0.42, rx: 0.42, ry: 0.17 }), side, shape, svg('circle', { class: 'pc-hit', r: 0.6, fill: 'transparent' }));
          g.addEventListener('click', () => {
            if (!g.classList.contains('can-move') || !g._move) return;
            const m = g._move;
            vibrate(12);
            sfx.beep(660, 0.06, 'triangle', 0.05);
            socket.emit('parchis:move', { piece: m.piece, die: m.die, kind: m.kind });
          });
          ui.layer.append(g);
          ui.pieces.set(id, g);
        }
        const prev = g._steps;
        g._steps = steps;
        if (prev !== undefined && prev !== steps) hop(g, seat, i, prev, steps, [x, y]);
        g.style.transform = `translate(${x}px, ${y}px)`;
        g.classList.toggle('small', steps >= G.goal);
        const mine = seat.id === state.me;
        const m = mine ? legalAt.get(`${steps}|${seat.lanes[i]}`) : null;
        g.classList.toggle('can-move', Boolean(m));
        g.classList.toggle('steal', Boolean(m && m.kind === 'steal'));
        g._move = m || null;
      });
    });
    for (const [id, g] of ui.pieces) {
      if (!seen.has(id)) { g.remove(); ui.pieces.delete(id); }
    }
    ui.layer.querySelectorAll('.pc.can-move').forEach((g) => ui.layer.append(g));
  }

  // ─── Dados ───
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  function face(n) {
    const f = el('span', 'die-face');
    for (let c = 1; c <= 9; c++) {
      const dot = el('i');
      if (n && PIPS[n].includes(c)) dot.className = 'on';
      f.append(dot);
    }
    return f;
  }

  // 🎲 Cubo 3D: las 6 caras; data-v gira el cubo para dejar ese número al frente.
  function cube(n) {
    const scene = el('span', 'die-scene');
    const tilt = el('span', 'die-tilt');
    const c = el('span', 'die-cube');
    c.dataset.v = n || 1;
    for (let v = 1; v <= 6; v++) {
      const f = face(v);
      f.classList.add(`f${v}`);
      c.append(f);
    }
    tilt.append(c);
    scene.append(tilt);
    if (!n) scene.append(el('b', 'die-q', '?'));
    return scene;
  }

  // values: lo que muestra cada dado; opts.canRoll / opts.pick (índices elegibles)
  function drawDice(values, opts = {}) {
    diceBox.innerHTML = '';
    values.forEach((n, i) => {
      const b = el('button', 'die');
      b.type = 'button';
      b.append(cube(n));
      if (opts.canRoll) {
        b.classList.add('ready');
        b.setAttribute('aria-label', 'Tirar los dados');
        b.addEventListener('click', () => {
          diceBox.querySelectorAll('.die').forEach((d) => { d.disabled = true; d.classList.remove('ready'); });
          vibrate(15);
          socket.emit('parchis:roll');
        });
      } else if (opts.pick && opts.pick.has(i)) {
        b.classList.add('pickable');
        if (opts.selected === i) b.classList.add('selected');
        b.setAttribute('aria-label', `Usar el dado de ${n}`);
      } else {
        b.disabled = true;
        if (opts.used && opts.used.has(i)) b.classList.add('used');
      }
      diceBox.append(b);
    });
  }

  function animateRoll(final, done) {
    ui.rolling = true;
    let n = 0;
    clearInterval(ui.rollTimer);
    // Los cubos aparecen rodando y al final caen en el número que salió.
    drawDice(final);
    for (let i = 0; i < 6; i++) sfx.noise(0.035, 0.12, 1800 + Math.random() * 1800, i * 0.11);
    diceBox.querySelectorAll('.die').forEach((d) => d.classList.add('rolling'));
    ui.rollTimer = setInterval(() => {
      if (++n >= 9) {
        clearInterval(ui.rollTimer);
        ui.rolling = false;
        if (final.length === 2 ? final[0] === final[1] : final[0] === 6) sfx.beep(990, 0.12, 'triangle', 0.06);
        done();
      }
    }, 90);
  }

  // ─── 🌬️ Soplar: cualquiera lo toca y el servidor revisa si es cierto ───
  const soplarBtn = $('#parchis-soplar');
  soplarBtn.addEventListener('click', () => {
    if (soplarBtn.disabled) return;
    soplarBtn.disabled = true;
    vibrate(20);
    sfx.beep(520, 0.15, 'sawtooth', 0.04);
    socket.emit('parchis:soplar');
    setTimeout(() => { soplarBtn.disabled = false; }, 2500);
  });
  socket.on('parchis:soplar', ({ ok, text }) => toast(`🌬️ ${text}`, ok ? 'success' : 'warn'));

  // ─── Eventos ───
  // 🎆 Fuegos artificiales sobre el tablero (cuando el ganador corona su última ficha).
  function fireworks(mainColor, ms = 6000) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = board.parentElement;
    const cv = document.createElement('canvas');
    cv.className = 'fireworks';
    wrap.append(cv);
    const ctx2 = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const box = board.getBoundingClientRect();
    const wrapBox = wrap.getBoundingClientRect();
    cv.style.left = `${box.left - wrapBox.left}px`;
    cv.style.top = `${box.top - wrapBox.top}px`;
    cv.style.width = `${box.width}px`;
    cv.style.height = `${box.height}px`;
    cv.width = box.width * dpr; cv.height = box.height * dpr;
    // Varios colores: el del ganador y muchos más.
    const palette = [mainColor, '#ffd84d', '#ff4d4d', '#ff9f1c', '#4dd68a', '#3bc9db', '#4d8bff', '#b36bff', '#ff5fa2', '#ffffff'];
    const rockets = [];
    const sparks = [];
    const start = performance.now();
    let lastLaunch = 0;
    const launch = () => {
      const x = (0.15 + Math.random() * 0.7) * cv.width;
      // Velocidad justa para llegar a la altura donde explota (gravedad 0,12 por cuadro).
      const top = (0.12 + Math.random() * 0.35) * cv.height;
      const vy = -Math.sqrt(2 * 0.12 * dpr * (cv.height - top) * 1.08);
      rockets.push({ x, y: cv.height, vx: (Math.random() - 0.5) * 1.6 * dpr, vy, top, color: palette[Math.floor(Math.random() * palette.length)] });
    };
    const explode = (r) => {
      const n = 60 + Math.floor(Math.random() * 30);
      // Unas explosiones son de un color, otras de dos y otras de muchos colores.
      const kind = Math.random();
      const second = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n;
        const sp = (1.5 + Math.random() * 3) * dpr;
        const color = kind < 0.35 ? r.color
          : kind < 0.7 ? (i % 2 ? r.color : second)
          : palette[Math.floor(Math.random() * palette.length)];
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color });
      }
      sfx.beep(120 + Math.random() * 80, 0.12, 'square', 0.03);
    };
    const frame = (now) => {
      const t = now - start;
      if (t < ms - 1200 && now - lastLaunch > 380) { launch(); if (Math.random() < 0.5) launch(); lastLaunch = now; }
      // Estela: lo dibujado se va borrando de a poco (el fondo oscuro lo pone el CSS).
      ctx2.globalCompositeOperation = 'destination-out';
      ctx2.fillStyle = 'rgba(0,0,0,.22)';
      ctx2.fillRect(0, 0, cv.width, cv.height);
      ctx2.globalCompositeOperation = 'source-over';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx; r.y += r.vy; r.vy += 0.12 * dpr;
        ctx2.fillStyle = r.color;
        ctx2.beginPath(); ctx2.arc(r.x, r.y, 2.4 * dpr, 0, Math.PI * 2); ctx2.fill();
        if (r.y <= r.top || r.vy >= 0) { explode(r); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.06 * dpr; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        ctx2.globalAlpha = Math.max(0, p.life);
        ctx2.fillStyle = p.color;
        ctx2.beginPath(); ctx2.arc(p.x, p.y, 2.2 * dpr, 0, Math.PI * 2); ctx2.fill();
      }
      ctx2.globalAlpha = 1;
      if (t > ms - 900) cv.classList.add('fading');
      if (t < ms || sparks.length || rockets.length) requestAnimationFrame(frame);
      else cv.remove();
    };
    requestAnimationFrame(frame);
  }

  socket.on('parchis:event', (e) => {
    if (e.kind === 'capture') { vibrate([60, 40, 60]); sfx.beep(220, 0.2, 'sawtooth', 0.05); toast(`🍽️ ${e.text}`, 'warn'); }
    if (e.kind === 'goal') { sfx.beep(880, 0.12, 'triangle', 0.06); toast(`👑 ${e.text}`, 'success'); }
    if (e.kind === 'win') {
      const pl = state.room && state.room.players.find((x) => x.id === e.id);
      announce(pl ? pl.avatar : null, e.id === state.me ? '🏆 ¡Ganaste!' : `🏆 ${e.text}`);
      sfx.win();
      // Solo cuando ganó coronando su última ficha (no si ganó porque los demás salieron).
      const seat = state.room && state.room.parchis && state.room.parchis.seats.find((x) => x.id === e.id);
      if (e.crowned !== false) setTimeout(() => fireworks(seat ? seat.color.hex : '#ffd84d'), 600);
      speech.say(e.id === state.me ? '¡Ganaste!' : e.text);
    }
  });

  function stageText(p, name, me, moves) {
    const two = p.dice === 2;
    const shown = (p.roll || []).join(' y ');
    if (p.stage === 'over') return '🏆 ¡Partida terminada!';
    if (!me) {
      if (p.stage === 'roll') return `Turno de ${name}: va a tirar ${two ? 'los dados' : 'el dado'}…`;
      if (p.stage === 'crown') return `👑 ${name} sacó tres seguidos y elige qué ficha coronar…`;
      if (p.stage === 'bonus') return `${name} usa su premio de ${p.bonusAmount} casillas…`;
      if (p.stage === 'wait') return `${name} sacó ${shown}.`;
      if (p.legal.some((m) => m.kind === 'back')) return `🐾 ¡Pata de perro! ${name} está retrocediendo…`;
      return `${name} está moviendo (${shown})…`;
    }
    if (p.stage === 'roll') return `👉 ¡Te toca! Toca ${two ? 'los dados' : 'el dado'} para tirar.`;
    if (p.stage === 'crown') return '👑 ¡Tres seguidos! Toca la ficha que quieres coronar.';
    if (p.stage === 'bonus') return moves.length > 1 ? `🎁 Premio: elige una ficha para avanzar ${p.bonusAmount}.` : `🎁 Premio: avanzas ${p.bonusAmount}…`;
    if (p.stage === 'move' && p.legal.some((m) => m.kind === 'back')) {
      const crown = p.legal.some((m) => m.kind === 'back' && m.from <= 0 && m.to > G.lastTrack - 6) ? ' ☁️ ¡Una ficha puede llegar a la entrada de su cielo!' : '';
      if (p.pending.length === 2) return `🐾 ¡Pata de perro! Toca un dado (2 o 1) y la ficha que retrocede: repártelo en dos fichas o usa los dos con la misma.${crown}`;
      return p.legal.length > 1 ? `🐾 ¡Pata de perro! Toca la ficha que retrocede ${p.pending[0]}.${crown}` : `🐾 ¡Pata de perro! Tu ficha retrocede ${p.pending[0]}…`;
    }
    if (p.stage === 'move' && p.sumOnly) {
      const sum = (p.pending[0] || 0) + (p.pending[1] || 0);
      const steal = moves.some((m) => m.kind === 'steal') ? ' 🌩️ ¡Puedes robar el cielo!' : '';
      const jail = p.legal.some((m) => m.kind === 'release') ? ' o toca la cárcel para sacar fichas' : '';
      return `🎯 Una sola ficha en juego: mueves la suma de corrido (${sum})${jail}.${steal}`;
    }
    if (p.stage === 'move' && p.oneDie) {
      return p.legal.length ? '🏁 ¡Última ficha a 6 o menos! Usas un solo dado (el otro se bloquea): toca el dado y luego tu ficha.' : '🏁 Última ficha: ningún dado te alcanza exacto.';
    }
    if (p.stage === 'move') {
      const steal = moves.some((m) => m.kind === 'steal') ? ' 🌩️ ¡Puedes robar el cielo!' : '';
      if (p.legal.some((m) => m.kind === 'release') && p.pending.length === 2) {
        return `🔓 Sacaste pares (${shown}): toca una ficha de la cárcel para sacarlas, o mueve un ${p.pending[0]} con una ficha y el otro con otra.${steal}`;
      }
      if (two && p.pending.length === 2 && p.pending[0] !== p.pending[1]) return `👉 Sacaste ${shown}: toca un dado y luego la ficha.${steal}`;
      const amount = p.pending[ui.selDie] ?? p.pending[0];
      return p.legal.length > 1 ? `👉 Mueve ${amount}: toca la ficha.${steal}` : `Moviendo ${amount}…`;
    }
    return `Sacaste ${shown}.`;
  }

  function renderRules(p) {
    const box = $('#parchis-game-rules');
    const info = state.parchisInfo;
    if (!box || !info) return;
    const key = p.rules.join(',');
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    const list = box.querySelector('ul');
    list.innerHTML = '';
    info.rules.filter((r) => p.rules.includes(r.id)).forEach((r) => {
      const li = el('li');
      li.append(el('strong', null, r.label), el('span', 'muted small', ` · ${r.desc}`));
      list.append(li);
    });
    box.querySelector('summary').textContent = `📋 Reglas de esta partida (${p.dice === 2 ? '2 dados' : '1 dado'} · ${p.pieceCount} fichas)`;
  }

  function render(room) {
    const overlay = $('#parchis-overlay');
    if (room.phase === 'gameOver') {
      overlay.innerHTML = '';
      if (room.ranking) overlay.append(gameOverCard(room));
      overlay.classList.remove('hidden');
      return;
    }
    overlay.classList.add('hidden');
    const p = room.parchis;
    if (!p) return;
    const boardKey = `${p.arms || 4}|${(p.armColors || []).join()}`;
    if (ui.builtKey !== boardKey) {
      ARM_COLORS = p.armColors && p.armColors.length ? p.armColors : DEFAULT_COLORS;
      buildBoard(p.arms || 4);
      ui.builtKey = boardKey;
    }

    const playerOf = (id) => room.players.find((x) => x.id === id) || null;
    const cur = p.seats[p.turn];
    const curPlayer = cur && playerOf(cur.id);
    const myTurn = cur && cur.id === state.me && p.stage !== 'over';
    const mySeat = p.seats.find((s) => s.id === state.me);
    $('#parchis-title').textContent = p.dice === 2 ? '🎲🎲 Parchís' : '🎲 Parchís';
    $('#parchis-sub').textContent = mySeat ? `Juegas con ${mySeat.color.name.toLowerCase()}` : '👀 Estás mirando la partida';
    const moves = myTurn ? movesFor(p) : [];

    // Turno actual
    const turn = $('#parchis-turn');
    turn.innerHTML = '';
    turn.parentElement.style.setProperty('--seat', cur ? cur.color.hex : '#999');
    if (curPlayer) turn.append(avatarEl(curPlayer.avatar, 'sm'));
    const txt = el('div', 'parchis-turn-text');
    const name = curPlayer ? curPlayer.name : 'Jugador';
    txt.append(
      el('strong', null, cur ? (myTurn ? 'Tu turno' : `${name} · ${cur.color.name}`) : ''),
      el('span', 'small', stageText(p, name, myTurn, moves))
    );
    turn.append(txt);
    ui.clockEl = el('span', 'parchis-clock');
    turn.append(ui.clockEl);
    ui.deadline = Date.now() + p.timeLeft;
    clearInterval(ui.clock);
    const tickClock = () => {
      const s = Math.ceil(Math.max(0, ui.deadline - Date.now()) / 1000);
      const waiting = p.stage === 'roll' || p.stage === 'crown' || ((p.stage === 'move' || p.stage === 'bonus') && p.legal.length > 1);
      ui.clockEl.textContent = waiting ? `⏱️ ${s}` : '';
    };
    tickClock();
    ui.clock = setInterval(tickClock, 500);

    const turnKey = `${p.turn}-${p.rollId}-${p.stage}`;
    if (myTurn && p.stage === 'roll' && ui.lastTurnKey !== turnKey) { vibrate([50, 40, 50]); sfx.beep(784, 0.1, 'triangle', 0.05); }
    ui.lastTurnKey = turnKey;

    // Dados: se animan con cada tirada nueva; después se eligen y se mueven las fichas.
    diceBox.style.setProperty('--seat', cur ? cur.color.hex : '#999');
    // Con la última ficha a 6 o menos del cielo solo aparece un dado.
    const count = p.oneDie ? 1 : (p.dice || 1);
    const showDice = () => {
      if (p.stage === 'roll') return drawDice(Array(count).fill(null), { canRoll: myTurn });
      const values = p.roll && p.roll.length ? p.roll : Array(count).fill(null);
      // Qué dados quedan sin usar (índices de la tirada que siguen en "pending").
      // unused: índice del dado en pantalla -> índice en "pending" (el orden puede ser distinto).
      const taken = new Set();
      const unused = new Map();
      values.forEach((v, i) => {
        const k = p.pending.findIndex((x, j) => x === v && !taken.has(j));
        if (k !== -1) { unused.set(i, k); taken.add(k); }
      });
      const used = new Set(values.map((_v, i) => i).filter((i) => !unused.has(i)));
      const pick = new Set();
      let selected = null;
      if (myTurn && p.stage === 'move') {
        const usable = new Set(p.legal.map((m) => m.die));
        for (const [i, k] of unused) {
          if (usable.has(k)) pick.add(i);
          if (k === ui.selDie && selected === null) selected = i;
        }
        // Si los dos dados tienen el mismo valor no hace falta elegir.
        if (pick.size === 2 && p.pending[0] === p.pending[1]) pick.clear();
      }
      // Un clic en el dado elige su índice en "pending".
      drawDice(values, { pick, selected, used });
      // 🔒 Dado bloqueado por la regla de la última ficha
      if (p.blocked || p.oneDie) {
        diceBox.querySelectorAll('.die').forEach((b, i) => {
          if (used.has(i) && p.blocked && !pick.has(i)) b.classList.add('locked');
        });
      }
      diceBox.querySelectorAll('.die.pickable').forEach((b, n) => {
        const i = [...pick][n];
        b.onclick = () => { ui.selDie = unused.get(i); vibrate(8); render(state.room); };
      });
      // ¿Con cuál dado mueves primero? (solo cuando hay dos dados distintos para elegir)
      if (pick.size === 2) {
        const chosen = values[selected];
        diceBox.append(el('span', 'dice-hint', `Mueves primero con el ${chosen} · toca el otro dado para cambiar`));
      }
    };
    const piecesNow = () => renderPieces(p, myTurn);
    if (p.rollId !== ui.rollId && p.roll && p.roll.length) {
      ui.rollId = p.rollId;
      ui.selDie = 0;
      animateRoll(p.roll, () => { showDice(); piecesNow(); });
    } else {
      if (!ui.rolling) showDice();
      piecesNow();
    }
    ui.rollId = p.rollId;

    // Historial
    const log = $('#parchis-log');
    log.innerHTML = '';
    p.log.slice(-4).reverse().forEach((t, i) => log.append(el('li', i === 0 ? 'latest' : null, t)));
    renderRules(p);
    soplarBtn.hidden = !p.rules.includes('soplar') || p.stage === 'over';

    // Jugadores: color, fichas coronadas y puntos
    const list = $('#parchis-players');
    list.innerHTML = '';
    p.seats.forEach((s, i) => {
      const pl = playerOf(s.id);
      const li = el('li', `seat${i === p.turn && p.stage !== 'over' ? ' active' : ''}${s.gone ? ' gone' : ''}${pl && !pl.connected ? ' offline' : ''}`);
      li.style.setProperty('--seat', s.color.hex);
      const done = s.pieces.filter((x) => x >= G.goal).length;
      li.append(el('span', 'seat-dot'), avatarEl(pl ? pl.avatar : null, 'xs'),
        el('span', 'seat-name', `${pl ? pl.name : 'Salió'}${s.id === state.me ? ' (tú)' : ''}`),
        el('span', 'seat-goal', `👑 ${done}/${s.pieces.length}`),
        el('span', 'seat-pts', `${pl ? pl.score : 0} pts`));
      const add = ctx.addFriendButton && ctx.addFriendButton(pl);
      if (add) li.append(add);
      list.append(li);
    });
    const watchers = room.players.filter((x) => !p.seats.some((s) => s.id === x.id));
    if (watchers.length) list.append(el('li', 'muted small', `👀 Mirando: ${watchers.map((w) => w.name).join(', ')}`));
  }

  return { render };
};
