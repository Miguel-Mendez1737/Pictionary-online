'use strict';

// ─── 🪙 Monedas (de juego, no son dinero real) ──────────────────────────────
// Cada jugador empieza con 2000 monedas. Cada juego cuesta 100 de entrada; las
// entradas forman el bote y se lo reparten los tres primeros en proporción a su
// puesto (60 % · 30 % · 10 %; con 3 jugadores 70 % · 30 %; con 2, todo al
// ganador). Si nadie gana o la partida se cancela, se devuelven.
// Quien tiene cuenta guarda sus monedas en su cuenta; un invitado, en su
// celular (por su identificador), así no las pierde al volver a entrar.
// Si alguien se queda sin monedas para la entrada, recibe un rescate de 500.

const accounts = require('./accounts');

const START = 2000;
const ENTRY = 100;
const RESCUE = 500;
const STORE_KEY = 'wallet';

let coins = {};
let loaded = false;
let saveTimer = null;

accounts.loadExtra(STORE_KEY).then((saved) => {
  if (saved && typeof saved === 'object') coins = { ...saved, ...coins };
  loaded = true;
}).catch(() => { loaded = true; });

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { accounts.saveExtra(STORE_KEY, coins).catch(() => {}); }, 1500);
}
accounts.onShutdown(() => accounts.saveExtra(STORE_KEY, coins).catch(() => {}));

const keyOf = (player) => (player.username ? `u:${player.username}` : `g:${player.id}`);

function balance(player) {
  const k = keyOf(player);
  if (typeof coins[k] !== 'number') coins[k] = START;
  return coins[k];
}
function add(player, n) {
  const k = keyOf(player);
  coins[k] = balance(player) + n;
  save();
  return coins[k];
}

// Cobra la entrada a los que juegan. Devuelve { pot, paid: [id], rescued: [nombre] }.
function collect(players) {
  const paid = [];
  const rescued = [];
  for (const p of players) {
    if (balance(p) < ENTRY) { add(p, RESCUE); rescued.push(p.name); }
    add(p, -ENTRY);
    paid.push(p.id);
  }
  return { pot: paid.length * ENTRY, paid, rescued };
}

// Cómo se reparte el bote según cuántos jugaron (porcentaje para 1.º, 2.º y 3.º).
function shares(n) {
  if (n <= 2) return [100];
  if (n === 3) return [70, 30];
  return [60, 30, 10];
}

// ranked: grupos en orden de llegada, p. ej. [[id1], [id2, id3], [id4]] (empates juntos).
// Devuelve [{ id, amount, place }]. Los empatados se reparten los premios de los
// puestos que ocupan.
function split(pot, ranked, n) {
  const pct = shares(n);
  const out = [];
  let place = 0;
  for (const group of ranked) {
    if (place >= pct.length) break;
    const share = pct.slice(place, place + group.length).reduce((s, x) => s + x, 0);
    const each = Math.floor((pot * share) / 100 / group.length);
    group.forEach((id) => out.push({ id, amount: each, place: place + 1 }));
    place += group.length;
  }
  const given = out.reduce((s, x) => s + x.amount, 0);
  if (out.length) out[0].amount += pot - given; // lo que sobra por redondeo, al primero
  return out;
}

module.exports = { START, ENTRY, RESCUE, balance, add, collect, shares, split, isLoaded: () => loaded };
