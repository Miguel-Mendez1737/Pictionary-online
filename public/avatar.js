/* ═══════════════════════════════════════════════════════════════════════════
   Avatares: galería de 24 personajes 3D (public/avatars/p1.jpg … p24.jpg).
   1-12 son hombres y 13-24 mujeres. El avatar guardado es { g, pic }.
   Las imágenes nuevas se agregan AL FINAL para no cambiar las ya elegidas
   (y hay que subir el límite "pic" de AVATAR_LIMITS en server.js).
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const NAMES = [
    'Perilla', 'Sonrisa', 'Rizos y lentes', 'Barbudo', 'Rubio', 'Don Canas',
    'Pelo largo', 'Gorra roja', 'Rastas', 'Cresta', 'Santa', 'Vaquero',
    'Ondas', 'Afro', 'Corte recto', 'Pelirroja', 'Trenza', 'Doña Canas',
    'Morado', 'Trencitas', 'Moños rosa', 'Navideña', 'Audífonos', 'Cachucha'
  ];
  const COUNT = NAMES.length;

  // Accesorios de hincha: colores de cada equipo, sin escudos ni logos.
  const FANS = ['Sin accesorio', 'Gorra Cali', 'Pasamontañas América', 'Gorro Nacional', 'Gorro Barcelona', 'Sombrero Madrid'];
  // Ojos de cada personaje (izquierdo x,y y derecho x,y en % de la imagen):
  // con ellos se ubica, escala e inclina el accesorio.
  const EYES = [
    [45, 40, 64, 44], [46, 33, 66, 38], [40, 45, 59, 41], [48, 28, 66, 31], [46, 34, 64, 38], [37, 36, 56, 31],
    [51, 40, 68, 45], [48, 32, 67, 37], [48, 33, 67, 39], [47, 40, 66, 44], [48, 38, 66, 41], [48, 39, 66, 44],
    [45, 37, 63, 43], [42, 38, 61, 42], [38, 44, 56, 38], [52, 36, 71, 41], [36, 39, 55, 33], [46, 37, 65, 37],
    [45, 36, 63, 42], [45, 32, 65, 38], [36, 41, 58, 35], [50, 37, 66, 43], [48, 36, 66, 42], [54, 35, 74, 41]
  ];

  // Dibujos en unidades de "distancia entre ojos", con el 0,0 entre los dos ojos.
  const ball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#222" stroke-width=".04"/><path d="M${x} ${y - r * 0.45} l${r * 0.43} ${r * 0.31} l${-r * 0.17} ${r * 0.5} h${-r * 0.52} l${-r * 0.17} ${-r * 0.5} z" fill="#222"/>`;
  const shade = (d) => `<path d="${d}" fill="url(#UIDg)"/>`;
  function beanie(a, b) {
    const dome = 'M-1.55 -.75 C-1.6 -2.75 1.45 -2.75 1.4 -.75 Z';
    let stripes = '';
    for (let x = -1.6; x < 1.5; x += 0.62) stripes += `<rect x="${x}" y="-2.6" width=".31" height="2" fill="${b}"/>`;
    return `<circle cx="-.08" cy="-2.3" r=".3" fill="${b}"/><clipPath id="UIDc"><path d="${dome}"/></clipPath>`
      + `<path d="${dome}" fill="${a}"/><g clip-path="url(#UIDc)">${stripes}</g>${shade(dome)}`
      + `<path d="M-1.62 -1 Q-.08 -1.42 1.47 -1 L1.5 -.58 Q-.08 -1.02 -1.65 -.58 Z" fill="${a}" stroke="#fff" stroke-width=".07"/>`;
  }
  const DRAW = [
    () => '',
    () => { // gorra verde y blanca
      const dome = 'M-1.55 -.72 C-1.6 -2.5 1.4 -2.55 1.35 -.72 Q-.1 -1.1 -1.55 -.72 Z';
      return `<path d="${dome}" fill="#12853f"/><path d="M-.55 -.95 C-.55 -2.05 .95 -2.15 1.0 -.9 Q.2 -1.05 -.55 -.95 Z" fill="#fff"/>${shade(dome)}`
        + ball(0.22, -1.45, 0.3) + '<circle cx="-.1" cy="-2.06" r=".12" fill="#fff"/>'
        + '<path d="M-.7 -.92 Q.6 -1.3 1.45 -.82 Q2.2 -.5 1.75 -.34 Q.6 -.8 -.7 -.92 Z" fill="#0c6530" stroke="#fff" stroke-width=".06"/>';
    },
    () => { // pasamontañas rojo: solo se ven los ojos
      const out = 'M-.1 -2.15 C1.25 -2.15 1.65 -1 1.55 .2 C1.5 1.2 1.2 1.8 .8 2.1 Q.75 2.7 1.3 3.1 Q0 3.55 -1.45 3.1 Q-.95 2.7 -1.05 2.2 C-1.55 1.8 -1.7 1 -1.7 .1 C-1.75 -1.15 -1.35 -2.15 -.1 -2.15 Z';
      const hole = 'M-.95 -.42 Q.05 -.62 1.05 -.42 Q1.38 0 1.02 .36 Q.05 .58 -.92 .36 Q-1.28 0 -.95 -.42 Z';
      return `<path d="${out} ${hole}" fill="#d50f25" fill-rule="evenodd"/><path d="${out} ${hole}" fill="url(#UIDg)" fill-rule="evenodd"/>`
        + `<path d="${hole}" fill="none" stroke="#fff" stroke-width=".09"/><path d="M-1.55 -.95 Q-.1 -1.35 1.45 -.95" fill="none" stroke="#fff" stroke-width=".11"/>`;
    },
    () => beanie('#0a8f4a', '#ffffff'),
    () => beanie('#a50044', '#004d98'),
    () => { // sombrero blanco con dorado
      const top = 'M-1.2 -.95 C-1.2 -2.65 1.05 -2.65 1.05 -.95 Z';
      return `<ellipse cx="-.08" cy="-.9" rx="2.05" ry=".42" fill="#f4f4f6" stroke="#d4a72c" stroke-width=".09"/>`
        + `<path d="${top}" fill="#fff"/>${shade(top)}<path d="M-1.18 -1.3 Q-.08 -1.55 1.03 -1.3 L1.05 -.95 Q-.08 -1.2 -1.2 -.95 Z" fill="#d4a72c"/>`
        + ball(-0.08, -1.75, 0.27);
    }
  ];

  let uid = 0;
  function fanLayer(pic, fan) {
    if (!fan) return '';
    const [x1, y1, x2, y2] = EYES[pic - 1];
    const d = Math.hypot(x2 - x1, y2 - y1);
    const deg = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const id = `fan${(uid++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    return `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>`
      + `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${deg.toFixed(1)}) scale(${d.toFixed(2)}) translate(0 ${fan === 2 ? 0 : 0.14})">${DRAW[fan]().replaceAll('UID', id)}</g>`;
  }
  const sexOf = (pic) => (pic > 12 ? 'm' : 'h');

  // Normaliza cualquier valor. Los avatares dibujados de antes reciben un
  // personaje del mismo sexo (siempre el mismo para la misma persona).
  function normalize(a) {
    const src = a && typeof a === 'object' ? a : {};
    let pic = parseInt(src.pic, 10);
    if (!(pic >= 1 && pic <= COUNT)) {
      const n = (parseInt(src.hair, 10) || 0) + (parseInt(src.skin, 10) || 0);
      pic = (src.g === 'm' ? 13 : 1) + (Math.abs(n) % 12);
    }
    const fan = parseInt(src.fan, 10);
    return { g: sexOf(pic), pic, fan: fan >= 1 && fan < FANS.length ? fan : 0 };
  }

  const random = () => normalize({ pic: 1 + Math.floor(Math.random() * COUNT) });

  function render(input) {
    const { pic, fan } = normalize(input);
    return `<svg class="av-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><image href="/avatars/p${pic}.jpg" width="100" height="100"/>${fanLayer(pic, fan)}</svg>`;
  }

  window.Avatar = { NAMES, FANS, normalize, random, render };
})();
