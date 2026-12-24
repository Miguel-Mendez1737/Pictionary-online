/* Pantalla de presentación en 3D que se abre al escoger un juego (CSS 3D). */
(() => {
  'use strict';

  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const item = (cls, i, style, inner = '') => `<div class="${cls}" style="--i:${i};${style || ''}">${inner}</div>`;
  const cube = (faces, i, style) => item('gi-cube', i, style, `<div class="gi-cube-body">${faces.map((f, n) => `<b class="f${n + 1}">${f}</b>`).join('')}</div>`);

  const SCENES = {
    garabato: {
      title: 'Garabato', tag: 'Dibuja y adivina',
      scene: () => '<svg class="gi-scribble" viewBox="0 0 300 160"><path d="M10 120 C50 10 90 10 100 80 S160 170 175 70 S230 10 240 90 S270 140 292 60"/></svg>'
        + ['🖌️', '✏️', '🎨', '🖍️', '🖊️'].map((e, i) => item('gi-orbit', i, '--n:5', e)).join('')
        + range(9).map((i) => item('gi-blob', i, `left:${(i * 37) % 92}%;top:${(i * 53) % 88}%;--c:hsl(${i * 40} 90% 62%)`)).join('')
    },
    basta: {
      title: '¡Basta!', tag: 'Nombre, apellido, ciudad…',
      scene: () => ['B', 'A', 'S', 'T', 'A'].map((l, i) => cube([l, 'Ñ', l, 'Z', l, 'Q'], i, `left:${8 + i * 18}%;top:${64 + (i % 2) * 7}%`)).join('')
        + item('gi-hand', 0, '', '✋')
        + range(8).map((i) => item('gi-rise', i, `left:${5 + i * 12}%`, 'ABCDEFGH'[i])).join('')
    },
    trivia: {
      title: 'Trivia', tag: '¿Cuánto sabes?',
      scene: () => item('gi-beam', 0) + item('gi-beam', 1)
        + `<div class="gi-ring">${range(8).map((i) => item('gi-ring-item', i, '', i % 2 ? '?' : '¿')).join('')}</div>`
        + ['A', 'B', 'C', 'D'].map((l, i) => item('gi-answer', i, '', l)).join('')
    },
    cartas: {
      title: 'ONE', tag: 'El de las cartas de colores',
      scene: () => [['7', '#e03131'], ['+2', '#1c7ed6'], ['⊘', '#f5b700'], ['+4', '#23243a'], ['⇄', '#2f9e44']]
        .map(([v, c], i) => item('gi-card', i, `--c:${c}`, `<span>${v}</span>`)).join('')
        + range(6).map((i) => item('gi-flycard', i, `left:${i * 18}%;--c:hsl(${i * 62} 80% 52%)`)).join('')
    },
    domino: {
      title: 'Dominó', tag: 'A trancar la mesa',
      scene: () => `<div class="gi-table">${range(8).map((i) => item('gi-domino', i, '', `<span>${'⚀⚁⚂⚃⚄⚅⚂⚄'[i]}</span><span>${'⚅⚃⚁⚀⚂⚄⚅⚀'[i]}</span>`)).join('')}</div>`
    },
    rummi: {
      title: 'Rummi', tag: 'Grupos y escaleras',
      scene: () => `<div class="gi-rack">${[['10', '#e03131'], ['11', '#e03131'], ['12', '#e03131'], ['13', '#e03131'], ['7', '#1c7ed6'], ['7', '#23243a'], ['7', '#37b24d']]
        .map(([v, c], i) => item('gi-tile', i, `--c:${c}`, v)).join('')}</div>`
        + range(7).map((i) => item('gi-rise gi-rise-tile', i, `left:${4 + i * 14}%`, String((i * 5) % 13 + 1))).join('')
    },
    parchis: {
      title: 'Parchís', tag: 'Saca par y a correr',
      scene: () => '<div class="gi-board"><i></i><i></i><i></i><i></i><em></em></div>'
        + ['#e03131', '#f5b700', '#2f9e44', '#1c7ed6'].map((c, i) => item('gi-pawn', i, `--c:${c}`)).join('')
        + cube(['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], 0, 'left:calc(50% - 30px);top:52%')
    }
  };

  let node = null;
  let timer = null;

  function close() {
    if (!node) return;
    clearTimeout(timer);
    const old = node;
    node = null;
    old.classList.add('out');
    setTimeout(() => old.remove(), 350);
  }

  function show(id) {
    const g = SCENES[id];
    if (!g) return;
    if (node) { node.remove(); node = null; clearTimeout(timer); }
    node = document.createElement('div');
    node.className = `game-intro gi-${id}`;
    node.setAttribute('role', 'dialog');
    node.setAttribute('aria-label', g.title);
    node.innerHTML = `<div class="gi-scene" aria-hidden="true">${g.scene()}</div>`
      + `<div class="gi-head"><h2 class="gi-title">${[...g.title].map((ch, i) => `<span style="--i:${i}" aria-hidden="true">${ch}</span>`).join('')}</h2><p class="gi-tag">${g.tag}</p></div>`
      + '<p class="gi-skip">Toca para continuar</p>';
    node.addEventListener('click', close);
    document.body.append(node);
    timer = setTimeout(close, 3800);
  }

  window.GameIntro = { show, close };
})();
