// ─── 🀄 Rummi: reglas de las combinaciones (las usan el servidor y el celular) ───
// Ficha: { id, n (1-13), c ('rojo' | 'azul' | 'negro' | 'naranja'), j (comodín) }.
// Una combinación es válida si tiene 3 o más fichas y es:
//   · escalera: números seguidos del mismo color (los comodines llenan huecos), o
//   · grupo: el mismo número en colores distintos (3 o 4 fichas).
// check() devuelve { ok, kind, value, order } — value suma los puntos (el comodín
// vale el número que reemplaza) y order es el orden en que se muestran las fichas.
(function (root) {
  'use strict';
  const COLORS = ['rojo', 'azul', 'negro', 'naranja'];
  const JOKER_VALUE = 30; // lo que "pesa" un comodín que se queda en la mano

  function asRun(tiles) {
    const jokers = tiles.filter((t) => t.j);
    const nums = tiles.filter((t) => !t.j);
    if (!nums.length) return null;
    const color = nums[0].c;
    if (nums.some((t) => t.c !== color)) return null;
    const sorted = [...nums].sort((a, b) => a.n - b.n);
    for (let i = 1; i < sorted.length; i++) if (sorted[i].n === sorted[i - 1].n) return null;
    const lo = sorted[0].n;
    const hi = sorted[sorted.length - 1].n;
    const gaps = hi - lo + 1 - sorted.length;
    if (gaps > jokers.length) return null;
    let extra = jokers.length - gaps;
    // Los comodines que sobran van arriba (o abajo si ya se llegó al 13).
    let top = hi;
    let bottom = lo;
    while (extra > 0 && top < 13) { top++; extra--; }
    while (extra > 0 && bottom > 1) { bottom--; extra--; }
    if (extra > 0) return null;
    const order = [];
    let value = 0;
    const jq = [...jokers];
    for (let n = bottom; n <= top; n++) {
      const real = sorted.find((t) => t.n === n);
      order.push(real ? real.id : jq.shift().id);
      value += n;
    }
    return { ok: true, kind: 'escalera', value, order };
  }

  function asGroup(tiles) {
    if (tiles.length > 4) return null;
    const nums = tiles.filter((t) => !t.j);
    if (!nums.length) return null;
    const n = nums[0].n;
    if (nums.some((t) => t.n !== n)) return null;
    if (new Set(nums.map((t) => t.c)).size !== nums.length) return null;
    const order = [...nums].sort((a, b) => COLORS.indexOf(a.c) - COLORS.indexOf(b.c)).map((t) => t.id)
      .concat(tiles.filter((t) => t.j).map((t) => t.id));
    return { ok: true, kind: 'grupo', value: n * tiles.length, order };
  }

  function check(tiles) {
    if (!tiles || tiles.length < 3) return { ok: false, kind: null, value: 0, order: (tiles || []).map((t) => t.id) };
    // Si sirve como las dos cosas (p. ej. con comodines), se elige la que más vale.
    const run = asRun(tiles);
    const group = asGroup(tiles);
    const best = [run, group].filter(Boolean).sort((a, b) => b.value - a.value)[0];
    return best || { ok: false, kind: null, value: 0, order: tiles.map((t) => t.id) };
  }

  const handValue = (tiles) => tiles.reduce((s, t) => s + (t.j ? JOKER_VALUE : t.n), 0);

  const api = { COLORS, JOKER_VALUE, check, handValue };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RummiRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
