// Selector de ejercicios (overlay) con búsqueda, filtros y selección múltiple
import {
  EX, MUSCLE_GROUPS, exName, exMuscleLabel, exEquipmentLabel, exImgUrl, searchExercises,
} from './exercises.js';
import { getRecentExerciseIds } from './store.js';
import { openOverlay, closeOverlay, ICON, toast } from './ui.js';
import { esc, plural } from './util.js';

export function openExercisePicker({ addedIds = [], onAdd = null, onPick = null } = {}) {
  const added = new Set(addedIds);
  const selected = new Set();
  let query = '';
  let group = 'all';

  openOverlay(
    `<div class="picker" role="dialog" aria-modal="true" aria-label="Agregar ejercicio">
      <div class="picker-head">
        <div class="picker-top">
          <span class="card-kicker">BIBLIOTECA DE EJERCICIOS</span>
          <button type="button" class="icon-btn" data-overlay-close aria-label="Cerrar">${ICON.x}</button>
        </div>
        <h2 class="picker-title">AGREGAR EJERCICIO</h2>
        <div class="search-box">
          ${ICON.search}
          <input id="pk-q" type="search" placeholder="Buscar: press, sentadilla, curl..." autocomplete="off" enterkeyhint="search" aria-label="Buscar ejercicio">
        </div>
        <div class="chip-row" id="pk-filters" role="tablist"></div>
      </div>
      <div class="picker-list" id="pk-list"></div>
      <div class="picker-foot">
        <button type="button" class="btn btn-red btn-block btn-xl" id="pk-add" disabled>ELEGÍ UN EJERCICIO</button>
      </div>
    </div>`
  );

  const root = document.getElementById('overlay');
  const listEl = root.querySelector('#pk-list');
  const filtersEl = root.querySelector('#pk-filters');
  const qEl = root.querySelector('#pk-q');
  const addBtn = root.querySelector('#pk-add');

  function refreshFooter() {
    const count = selected.size;
    addBtn.disabled = count === 0;
    addBtn.textContent = count === 0
      ? 'ELEGÍ UN EJERCICIO'
      : `AGREGAR ${count} ${plural(count, 'EJERCICIO', 'EJERCICIOS')}`;
  }

  function rowHtml(ex, { selectable = true } = {}) {
    const isAdded = added.has(ex.id);
    const isSel = selected.has(ex.id);
    const img = exImgUrl(ex, 0);
    const muscle = exMuscleLabel(ex);
    const equip = exEquipmentLabel(ex);
    const sub = [muscle, equip].filter(Boolean).join(' · ');
    return `<button type="button" class="pick-row ${isAdded ? 'added' : ''} ${isSel ? 'selected' : ''}" data-pick="${esc(ex.id)}" ${isAdded ? 'aria-disabled="true"' : ''} aria-pressed="${isSel ? 'true' : 'false'}" ${selectable ? '' : 'tabindex="-1"'}>
      <span class="pick-thumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.classList.add('thumb-failed');this.remove()">` : `<span class="pick-thumb-fallback">${ICON.dumbbell}</span>`}</span>
      <span class="pick-info">
        <strong>${esc(exName(ex))}</strong>
        <small>${esc(sub)}</small>
      </span>
      <span class="pick-add">${isAdded ? '✓' : isSel ? '✓' : '+'}</span>
    </button>`;
  }

  function sectionHtml(title, items) {
    if (!items.length) return '';
    return `<div class="pick-section">${esc(title)}</div>${items.map((ex) => rowHtml(ex)).join('')}`;
  }

  function renderList() {
    const q = query.trim();
    const browsing = !q && group === 'all';

    if (browsing) {
      const recentIds = getRecentExerciseIds(8).filter((id) => EX.byId.has(id));
      const recent = recentIds.map((id) => EX.byId.get(id));
      const recentSet = new Set(recentIds);
      // Sin búsqueda activa: solo mostramos curados (con nombre en español y foto offline)
      const results = searchExercises('', 'all');
      const curated = results.filter((ex) => ex.curated && !recentSet.has(ex.id));
      const intro = recent.length ? '' : '<div class="picker-hint">Tocá uno o varios ejercicios y después AGREGAR.</div>';
      listEl.innerHTML =
        intro +
        sectionHtml('RECIENTES O DE TUS RUTINAS', recent) +
        sectionHtml(`EJERCICIOS (${curated.length} con foto y nombre en español)`, curated) +
        '<div class="picker-hint">¿No encontrás el tuyo? Escribí el nombre para buscar en la biblioteca completa.</div>';
      return;
    }

    const results = searchExercises(q, group);
    const limit = 80;
    const shown = results.slice(0, limit);
    if (!shown.length) {
      listEl.innerHTML = '<div class="empty-inline">No encontramos ese ejercicio. Probá con otro nombre o elegí otro músculo.</div>';
      return;
    }
    listEl.innerHTML =
      shown.map((ex) => rowHtml(ex)).join('') +
      (results.length > limit
        ? '<div class="empty-inline">Hay más ejercicios: escribí para afinar la búsqueda.</div>'
        : '');
  }

  function renderFilters() {
    const groups = [{ key: 'all', label: 'TODOS' }, ...MUSCLE_GROUPS.map((g) => ({ key: g.key, label: g.label.toUpperCase() }))];
    filtersEl.innerHTML = groups
      .map((g) => `<button type="button" class="chip-btn ${g.key === group ? 'on' : ''}" data-group="${g.key}" role="tab" aria-selected="${g.key === group}">${esc(g.label)}</button>`)
      .join('');
  }

  function syncRows() {
    listEl.querySelectorAll('[data-pick]').forEach((row) => {
      const id = row.dataset.pick;
      if (added.has(id)) return;
      const on = selected.has(id);
      row.classList.toggle('selected', on);
      row.setAttribute('aria-pressed', on ? 'true' : 'false');
      const badge = row.querySelector('.pick-add');
      if (badge) badge.textContent = on ? '✓' : '+';
    });
    refreshFooter();
  }

  renderFilters();
  renderList();
  refreshFooter();

  qEl.addEventListener('input', () => {
    query = qEl.value;
    renderList();
  });

  filtersEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-group]');
    if (!btn) return;
    group = btn.dataset.group;
    renderFilters();
    renderList();
  });

  listEl.addEventListener('click', (ev) => {
    const row = ev.target.closest('[data-pick]');
    if (!row) return;
    const id = row.dataset.pick;
    if (added.has(id)) {
      toast('Ese ejercicio ya está en la rutina.');
      return;
    }
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
    syncRows();
  });

  addBtn.addEventListener('click', () => {
    const chosen = [...selected].map((id) => EX.byId.get(id)).filter(Boolean);
    if (!chosen.length) return;
    closeOverlay();
    if (onAdd) onAdd(chosen);
    else if (onPick) onPick(chosen[0]);
  });
}
