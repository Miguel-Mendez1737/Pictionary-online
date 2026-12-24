/* ═══════════════════════════════════════════════════════════════════════════
   Avatares: galería de 24 personajes 3D (public/avatars/p1.jpg … p24.jpg).
   1-12 son hombres y 13-24 mujeres. El avatar guardado es { g, pic, fan, cloth }.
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

  // Accesorios de hincha: cada uno es una foto del personaje con la prenda puesta
  // (colores e iniciales del equipo, sin escudos). El 0 es sin accesorio; los nuevos se agregan AL FINAL.
  const FANS = ['Sin accesorio', 'Gorra Cali', 'Gorro Cali', 'Sombrero Cali', 'Pasamontañas Cali',
    'Gorra Nacional', 'Gorro Nacional', 'Sombrero Nacional', 'Pasamontañas Nacional'];
  const FAN_FILES = ['', 'cali/gorra', 'cali/gorro', 'cali/sombrero', 'cali/pasa',
    'nacional/gorra', 'nacional/gorro', 'nacional/sombrero', 'nacional/pasa'];
  // Ropa: una capa transparente con la prenda que se pone sobre la foto. El 0 es la del personaje.
  const CLOTHES = ['Original', 'Camiseta', 'Camisa / Blusa', 'Esqueleto'];
  const CLOTH_FILES = ['', 'camiseta', 'camisa', 'esqueleto'];
  const photo = (pic, fan) => (fan ? `/avatars/${FAN_FILES[fan]}-p${pic}.jpg` : `/avatars/p${pic}.jpg`);
  // Las fotos de Nacional tienen otro encuadre y otra ropa de fondo: usan sus propias capas (-n).
  function layer(pic, fan, cloth) {
    if (FAN_FILES[fan].startsWith('nacional/')) return `/avatars/ropa/${CLOTH_FILES[cloth] || 'original'}-n-p${pic}.webp`;
    return cloth ? `/avatars/ropa/${CLOTH_FILES[cloth]}-p${pic}.webp` : '';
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
    const cloth = parseInt(src.cloth, 10);
    return { g: sexOf(pic), pic, fan: fan >= 1 && fan < FANS.length ? fan : 0,
      cloth: cloth >= 1 && cloth < CLOTHES.length ? cloth : 0 };
  }

  const random = () => normalize({ pic: 1 + Math.floor(Math.random() * COUNT) });

  function render(input) {
    const { pic, fan, cloth } = normalize(input);
    const top = layer(pic, fan, cloth);
    return `<svg class="av-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><image href="${photo(pic, fan)}" width="100" height="100"/>${top ? `<image href="${top}" width="100" height="100"/>` : ''}</svg>`;
  }

  window.Avatar = { NAMES, FANS, CLOTHES, normalize, random, render };
})();
