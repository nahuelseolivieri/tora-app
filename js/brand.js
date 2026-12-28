// js/brand.js — Mascota TORA para vistas específicas
// Usa los PNGs de brand/ copiados del kit.

const MASCOT_ALTS = {
  ready: '',   // decorativa — tigre listo para pelear
  rest: '',    // decorativa — tigre descansando
  pr: '',      // decorativa — tigre celebrando PR (dorado)
  complete: '', // decorativa — tigre de victoria
  empty: '',   // decorativa — tigre aburrido
  sleep: '',   // decorativa — tigre durmiendo
};

const MASCOT_SRCS = {
  ready:    'brand/tora-ready.png',
  rest:     'brand/tora-rest.png',
  pr:       'brand/tora-pr.png',
  complete: 'brand/tora-complete.png',
  empty:    'brand/tora-empty.png',
  sleep:    'brand/tora-sleep.png',
};

/**
 * Devuelve el HTML de la mascota TORA para una vista.
 * @param {'ready'|'rest'|'pr'|'complete'|'empty'|'sleep'} type
 * @param {{ size?: number, cls?: string }} options
 */
export function mascotHtml(type, { size = 120, cls = '' } = {}) {
  const src = MASCOT_SRCS[type];
  if (!src) return '';
  return `<img src="${src}" width="${size}" height="${size}" alt="${MASCOT_ALTS[type]}" class="tora-mascot${cls ? ` ${cls}` : ''}" aria-hidden="true" decoding="async" loading="lazy">`;
}
