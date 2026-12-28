// Componentes de UI compartidos: iconos, overlay, toasts, diálogos y snippets.
import { esc, fmtWeight, fmtWeightDelta, fmtRepsDelta } from './util.js';
import { getExercise, exImgUrl, MUSCLE_ES } from './exercises.js';

export const ICON = {
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 2 4 13.5h6.2L9 22l9.7-12h-6.4l.2-8z"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 7v10M4 9v6M17 7v10M20 9v6M7 12h10"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 3M17 6h3a3 3 0 0 1-3 3"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h9M19 6h1M4 12h3M13 12h7M4 18h7M17 18h3"/><circle cx="16" cy="6" r="2.2"/><circle cx="10" cy="12" r="2.2"/><circle cx="14" cy="18" r="2.2"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5 10-11"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.2 2c.6 3.1-1.4 4.6-2.6 6.4-1 1.5-1.5 2.8-1.5 4.2 0 1.1.5 2 1.2 2.6-.3-2 .6-3.6 2.2-4.9-.1 2 1 3.1 1.9 4.2.7.8 1.1 1.6 1.1 2.6 1.7-1.1 2.7-3 2.7-5.2C18.2 6.5 15.6 3.6 13.2 2zM8 12.5c-2 1.2-3.2 3-3.2 5.2 0 2.6 2.1 4.3 4.6 4.3h5.2c2.5 0 4.4-1.8 4.4-4.3 0-.4 0-.8-.1-1.2-1.2 2.2-3.4 3.4-5.9 3.4h-1.8c-2.2 0-3.9-1.6-3.9-3.6 0-1.4.2-2.6.7-3.8z"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>',
  upload: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l11-11-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.7 2.7 0 1 1 4.2 2.2c-1 .7-1.7 1.2-1.7 2.5"/><circle cx="12" cy="17.4" r="0.8" fill="currentColor" stroke="none"/></svg>',
  minus: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 12h14"/></svg>',
};

// Ícono del tigre solo (topbar pequeño / onboarding grande)
export function logoMark(size = 34) {
  const w = Math.round(size * 750 / 597);
  return `<img class="tora-icon" src="brand/tora-icon-cream.png" width="${w}" height="${size}" alt="" aria-hidden="true" decoding="async">`;
}

// Wordmark horizontal TORA (logo tigre + letras, cream)
export function wordmarkHtml() {
  return `<img class="tora-topbar-logo" src="brand/tora-logo-cream.png" height="26" alt="TORA" decoding="async">`;
}

// ---------- Overlay / modales ----------
const overlayEl = () => document.getElementById('overlay');
let dismissCb = null;

export function openOverlay(html, { onDismiss = null } = {}) {
  const el = overlayEl();
  if (!el) return;
  el.innerHTML = html;
  el.classList.remove('hidden');
  document.body.classList.add('overlay-open');
  dismissCb = onDismiss;
}

export function closeOverlay() {
  const el = overlayEl();
  if (!el) return;
  el.classList.add('hidden');
  el.innerHTML = '';
  document.body.classList.remove('overlay-open');
  dismissCb = null;
}

export function dismissOverlay() {
  const cb = dismissCb;
  closeOverlay();
  if (cb) cb();
}

export function initOverlay() {
  const el = overlayEl();
  if (!el) return;
  el.addEventListener('click', (ev) => {
    if (ev.target === el || ev.target.closest('[data-overlay-close]')) {
      dismissOverlay();
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !el.classList.contains('hidden')) dismissOverlay();
  });
}

export function confirmDialog({
  title,
  message = '',
  confirmText = 'CONFIRMAR',
  cancelText = 'CANCELAR',
  stamp = '⚠',
  danger = true,
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    openOverlay(
      `<div class="modal card ${danger ? 'modal-danger' : ''}" role="dialog" aria-modal="true">
        <div class="modal-stamp">${stamp}</div>
        <h3 class="modal-title">${esc(title)}</h3>
        ${message ? `<p class="modal-msg">${esc(message)}</p>` : ''}
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" data-modal="cancel">${esc(cancelText)}</button>
          <button class="btn ${danger ? 'btn-red' : 'btn-red'}" type="button" data-modal="ok">${esc(confirmText)}</button>
        </div>
      </div>`,
      { onDismiss: () => done(false) }
    );
    const el = overlayEl();
    el.querySelector('[data-modal="ok"]').addEventListener('click', () => {
      closeOverlay();
      done(true);
    });
    el.querySelector('[data-modal="cancel"]').addEventListener('click', () => {
      closeOverlay();
      done(false);
    });
  });
}

// ---------- Toast ----------
let toastTimer = null;
export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  el.classList.add('toast-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('toast-show');
    setTimeout(() => el.classList.add('hidden'), 260);
  }, 2600);
}

// ---------- Veredictos ----------
export function verdictLabel(v) {
  if (v === 'win') return 'MEJORASTE';
  if (v === 'draw') return 'IGUALASTE';
  if (v === 'loss') return 'BAJASTE';
  if (v === 'first') return 'PRIMERA MARCA';
  return 'SIN MARCA';
}

export function verdictIcon(v) {
  if (v === 'win') return '↑';
  if (v === 'loss') return '↓';
  if (v === 'draw') return '=';
  if (v === 'first') return '★';
  return '·';
}

export function verdictChip(v, { small = false } = {}) {
  if (!v) return '';
  return `<span class="v-chip v-${v} ${small ? 'v-small' : ''}"><span class="v-ico" aria-hidden="true">${verdictIcon(v)}</span>${verdictLabel(v)}</span>`;
}

export function fmtBest(best, unit = 'kg') {
  if (!best) return '—';
  if (Number(best.weightKg) > 0) return `${fmtWeight(best.weightKg, unit)} × ${best.reps}`;
  return `Peso corporal × ${best.reps}`;
}

export function deltaChips(entry, unit = 'kg') {
  if (!entry || entry.verdict === 'first' || entry.verdict == null) return '';
  const parts = [];
  if (entry.deltaWeightKg != null && Math.abs(entry.deltaWeightKg) > 0.0001) {
    const cls = entry.deltaWeightKg > 0 ? 'up' : 'down';
    parts.push(`<span class="delta ${cls}">${fmtWeightDelta(entry.deltaWeightKg, unit)}</span>`);
  }
  if (entry.deltaReps != null && entry.deltaReps !== 0) {
    const cls = entry.deltaReps > 0 ? 'up' : 'down';
    parts.push(`<span class="delta ${cls}">${fmtRepsDelta(entry.deltaReps)}</span>`);
  }
  if (!parts.length) return '<span class="delta flat">sin cambios</span>';
  return parts.join('');
}

// ---------- Imágenes de ejercicios ----------
export function exMediaHtml(exOrId, { main = false, eager = false } = {}) {
  const ex = typeof exOrId === 'string' ? getExercise(exOrId) : exOrId;
  const loading = eager ? 'eager' : 'lazy';
  const cell = (idx) => {
    const url = ex ? exImgUrl(ex, idx) : null;
    if (!url) {
      return `<figure class="ex-media-cell ex-media-empty"><div class="ex-media-fallback">${ICON.dumbbell}</div><figcaption>POS ${idx + 1}</figcaption></figure>`;
    }
    return `<figure class="ex-media-cell"><img src="${esc(url)}" alt="Posición ${idx + 1} de ${esc(ex ? (ex.es || ex.name) : 'ejercicio')}" loading="${loading}" decoding="async" onerror="this.closest('.ex-media-cell').classList.add('ex-media-empty'); this.remove();"><figcaption>POS ${idx + 1}</figcaption></figure>`;
  };
  return `<div class="ex-media ${main ? 'ex-media-main' : ''}">${cell(0)}${cell(1)}</div>`;
}

export function muscleChipsHtml(ex, { max = 3 } = {}) {
  if (!ex) return '';
  const labels = (ex.primary || []).slice(0, max);
  return labels
    .map((m) => `<span class="chip chip-muscle">${esc(MUSCLE_ES[m] || m)}</span>`)
    .join('');
}

export function stampHtml(text, cls = '') {
  return `<span class="stamp ${cls}">${esc(text)}</span>`;
}
