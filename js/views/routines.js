// Rutinas: lista de rutinas + plantillas clásicas + detalle editable con panel simple
import {
  getState, getTemplate, getTemplateLast, createTemplate, renameTemplate, deleteTemplate,
  addExerciseToTemplate, removeExerciseFromTemplate, setMainExercise, setExerciseRest,
  updateTemplateExercisePlan, moveExercise, addPresetGroup, hasPresetGroup,
  exportTemplate, importTemplate, save as saveStore, renameGroup, addDayToProgram,
} from '../store.js';
import { PRESET_GROUPS } from '../templates.js';
import {
  getExercise, exName, exMuscleLabel, exImgUrl, musclesOfExercises,
} from '../exercises.js';
import {
  ICON, toast, confirmDialog, openOverlay, closeOverlay,
} from '../ui.js';
import { startTemplate } from '../session-actions.js';
import { openExercisePicker } from '../picker.js';
import { relativeDays, esc, plural, downloadText } from '../util.js';
import { go, refresh } from '../nav.js';

export function renderList(root) {
  const st = getState();
  const templates = st.templates;

  // Agrupar templates por presetGroup
  const groups = {};
  const ungrouped = [];
  for (const t of templates) {
    if (t.presetGroup) {
      if (!groups[t.presetGroup]) groups[t.presetGroup] = [];
      groups[t.presetGroup].push(t);
    } else {
      ungrouped.push(t);
    }
  }

  // Helper: un día dentro de un programa
  function dayRowHtml(t, dayNo) {
    const main = t.exercises.find((e) => e.isMain);
    const last = getTemplateLast(t.id);
    return `<div class="day-row">
      <span class="day-label">DÍA ${dayNo}</span>
      <span class="day-info">
        <span class="day-name">${esc(t.name)}</span>
        <span class="day-main">${main ? esc(exName(main.exerciseId)) : 'Sin ejercicio principal'}${last ? ` · ${relativeDays(last.date)}` : ''}</span>
      </span>
      <div style="display:flex;gap:6px;flex:none">
        <a class="btn btn-ghost btn-sm" href="#/routine/${t.id}">EDITAR</a>
        <button type="button" class="btn btn-red btn-sm" data-start="${t.id}">ENTRENAR</button>
        <button type="button" class="icon-btn sm danger" data-delete-routine="${t.id}" aria-label="Borrar este día">${ICON.trash}</button>
      </div>
    </div>`;
  }

  // Helper: rutina suelta
  function routineCardHtml(t) {
    const main = t.exercises.find((e) => e.isMain);
    const last = getTemplateLast(t.id);
    const labels = musclesOfExercises(t.exercises.map((e) => e.exerciseId)).slice(0, 5);
    return `<article class="card routine-card">
      <div class="routine-top">
        <h2 class="routine-name">${esc(t.name)}</h2>
        <button type="button" class="icon-btn sm danger" data-delete-routine="${t.id}" aria-label="Borrar rutina">${ICON.trash}</button>
      </div>
      <div class="chips">${labels.map((m) => `<span class="chip chip-muscle">${esc(m)}</span>`).join('')}</div>
      <div class="routine-main"><span class="k">PRINCIPAL</span> <strong>${main ? esc(exName(main.exerciseId)) : 'SIN EJERCICIO PRINCIPAL'}</strong></div>
      <div class="routine-meta">${t.exercises.length} ${plural(t.exercises.length, 'ejercicio', 'ejercicios')} · ${last ? `última vez ${relativeDays(last.date)}` : 'primera vez'}</div>
      <div class="routine-actions">
        ${t.exercises.length
          ? `<a class="btn btn-ghost btn-sm" href="#/routine/${t.id}">VER / EDITAR</a>
             <button type="button" class="btn btn-red btn-sm" data-start="${t.id}">ENTRENAR</button>`
          : `<a class="btn btn-red btn-sm" href="#/routine/${t.id}">ARMAR RUTINA</a>`}
      </div>
    </article>`;
  }

  // Renderizar programas agrupados
  const programsHtml = Object.entries(groups).map(([groupKey, days]) => {
    const presetInfo = PRESET_GROUPS.find((g) => g.key === groupKey);
    const title = presetInfo ? presetInfo.title : groupKey;
    const subtitle = `${days.length} ${days.length === 1 ? 'DÍA' : 'DÍAS'}`;
    return `<div class="card program-card">
      <div class="program-header">
        <div>
          <h2 class="program-title"><a href="#/program/${encodeURIComponent(groupKey)}" style="color:inherit;text-decoration:none">${esc(title)}</a></h2>
          <span class="program-subtitle">${esc(subtitle)}</span>
        </div>
      </div>
      <div class="program-days">
        ${days.map((t, i) => dayRowHtml(t, i + 1)).join('')}
      </div>
    </div>`;
  }).join('');

  const hasGroups = Object.keys(groups).length > 0;

  root.innerHTML = `
  <section class="page routines-page">
    <div class="page-head">
      <span class="card-kicker">TUS RUTINAS</span>
      <h1 class="page-title">RUTINAS</h1>
    </div>

    ${templates.length === 0 ? `<div class="card empty-card small">
      <h2>TODAVÍA NO HAY RUTINAS</h2>
      <p>Creá una desde cero o sumá una plantilla clásica de abajo.</p>
    </div>` : ''}

    ${programsHtml}

    ${ungrouped.length ? `
      ${hasGroups ? `<div class="section-head"><h2 class="section-title">RUTINAS SUELTAS</h2></div>` : ''}
      <div class="routine-list">
        ${ungrouped.map((t) => routineCardHtml(t)).join('')}
      </div>` : ''}

    <div class="routine-import-row">
      <button type="button" class="btn btn-red btn-block btn-xl" data-act="new-program">+ NUEVO PROGRAMA</button>
      <button type="button" class="btn btn-ghost btn-block btn-sm" data-act="new">+ RUTINA SUELTA (sin días)</button>
      <button type="button" class="btn btn-ghost btn-block btn-sm" data-act="import">${ICON.upload} IMPORTAR RUTINA</button>
      <input type="file" id="import-routine-file" accept="application/json,.json" hidden>
    </div>

    <div class="section-head">
      <span class="section-kicker">PARA ARRANCAR RÁPIDO</span>
      <h2 class="section-title">PLANTILLAS CLÁSICAS</h2>
      <p class="section-sub">Se agregan como copias editables: cambiás el principal, las series, el descanso o los ejercicios.</p>
    </div>

    <div class="preset-list">
      ${PRESET_GROUPS.map((g) => {
        const added = hasPresetGroup(g.key);
        return `<article class="card preset-card ${added ? 'is-added' : ''}">
          <div class="preset-head">
            <div>
              <h3 class="preset-title">${esc(g.title)}</h3>
              <span class="preset-sub">${esc(g.subtitle)}</span>
            </div>
            ${added ? '<span class="stamp stamp-gold stamp-tiny">AGREGADA</span>' : ''}
          </div>
          <p class="preset-blurb">${esc(g.blurb)}</p>
          <div class="preset-days">${g.templates.map((t) => `<span class="chip">${esc(t.name)}</span>`).join('')}</div>
          <button type="button" class="btn ${added ? 'btn-ghost' : 'btn-red'} btn-sm btn-block" data-preset="${g.key}" ${added ? 'disabled' : ''}>
            ${added ? '✓ YA ESTÁ EN TUS RUTINAS' : 'AGREGAR A MIS RUTINAS'}
          </button>
        </article>`;
      }).join('')}
    </div>
  </section>`;

  const page = root.querySelector('.routines-page');
  page.addEventListener('click', async (ev) => {
    const startBtn = ev.target.closest('[data-start]');
    if (startBtn) {
      startTemplate(startBtn.dataset.start);
      return;
    }
    const presetBtn = ev.target.closest('[data-preset]');
    if (presetBtn) {
      const key = presetBtn.dataset.preset;
      const added = addPresetGroup(key);
      if (added.length) {
        const group = PRESET_GROUPS.find((g) => g.key === key);
        toast(`${group ? group.title : 'Plantilla'} agregada a tus rutinas.`);
        refresh();
      }
      return;
    }
    // Borrar rutina directamente desde la lista
    const deleteBtn = ev.target.closest('[data-delete-routine]');
    if (deleteBtn) {
      const id = deleteBtn.dataset.deleteRoutine;
      const tDel = getTemplate(id);
      if (!tDel) return;
      const ok = await confirmDialog({
        title: '¿BORRAR?',
        message: `Se elimina "${tDel.name}". El historial de entrenamientos no se toca.`,
        confirmText: 'BORRAR',
        stamp: '✕',
      });
      if (ok) { deleteTemplate(id); toast('Rutina borrada.'); refresh(); }
      return;
    }

    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'new') {
      const t = createTemplate('MI RUTINA');
      go(`#/routine/${t.id}`);
    } else if (act === 'new-program') {
      // Crear un key único y llevar directo al programa — el nombre se edita ahí
      const key = `prog-${Date.now()}`;
      go(`#/program/${encodeURIComponent(key)}`);
    } else if (act === 'import') {
      page.querySelector('#import-routine-file').click();
    }
  });

  const fileEl = page.querySelector('#import-routine-file');
  fileEl.addEventListener('change', async () => {
    const file = fileEl.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const obj = JSON.parse(text);
      const res = importTemplate(obj);
      if (!res.ok) {
        toast(res.error || 'No se pudo importar la rutina.');
        return;
      }
      toast(`Rutina "${res.template.name}" importada.`);
      refresh();
    } catch (err) {
      toast('El archivo no es válido.');
    }
    fileEl.value = '';
  });
}

export function renderDetail(root, templateId) {
  const t = getTemplate(templateId);
  if (!t) {
    root.innerHTML = `<section class="page"><div class="card empty-card"><h2>RUTINA NO ENCONTRADA</h2><button type="button" class="btn btn-red btn-block" data-act="back">VOLVER A RUTINAS</button></div></section>`;
    root.querySelector('[data-act="back"]').addEventListener('click', () => go('#/routines'));
    return;
  }

  const exs = t.exercises;
  const labels = musclesOfExercises(exs.map((e) => e.exerciseId));

  function exRow(te) {
    const ex = getExercise(te.exerciseId);
    const img = ex ? exImgUrl(ex, 0) : null;
    const meta = [ex ? exMuscleLabel(ex) : '', `${te.sets}×${te.reps}`, `Descanso ${te.rest} s`].filter(Boolean).join(' · ');
    return `<button type="button" class="card ex-row ${te.isMain ? 'is-main' : ''}" data-open-ex="${te.exerciseId}" aria-label="Editar ${esc(exName(te.exerciseId))}">
      <span class="ex-row-thumb">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.classList.add('thumb-failed');this.remove()">` : `<span class="thumb-fallback">${ICON.dumbbell}</span>`}
      </span>
      <span class="ex-row-info">
        <span class="ex-row-name">${esc(exName(te.exerciseId))}</span>
        <span class="ex-row-muscles">${esc(meta)}</span>
        ${te.isMain ? '<span class="stamp stamp-red stamp-tiny">PRINCIPAL</span>' : ''}
      </span>
      <span class="ex-row-chev" aria-hidden="true">${ICON.chevron}</span>
    </button>`;
  }

  // Si el día pertenece a un programa, el backlink vuelve al programa
  const backHref = t.presetGroup ? `#/program/${encodeURIComponent(t.presetGroup)}` : '#/routines';
  const backLabel = t.presetGroup ? 'PROGRAMA' : 'RUTINAS';

  root.innerHTML = `
  <section class="page routine-detail-page">
    <a class="backlink" href="${backHref}">${ICON.back} ${backLabel}</a>
    <div class="detail-head">
      <span class="card-kicker">${exs.length ? `RUTINA · ${exs.length} ${plural(exs.length, 'EJERCICIO', 'EJERCICIOS')}` : 'ARMÁ TU RUTINA'}</span>
      <input class="routine-name-input" id="routine-name" type="text" maxlength="40" value="${esc(t.name)}" placeholder="Ej: Full Body" aria-label="Nombre de la rutina" autocomplete="off">
      <div class="detail-edit-hint">Tocá el nombre para cambiarlo</div>
      ${labels.length ? `<div class="chips">${labels.slice(0, 8).map((m) => `<span class="chip chip-muscle">${esc(m)}</span>`).join('')}</div>` : ''}
    </div>

    ${exs.length ? `
      <div class="routine-ex-list">
        ${exs.map((te) => exRow(te)).join('')}
      </div>
      <button type="button" class="btn btn-red btn-xl btn-block" data-start="${t.id}">EMPEZAR ESTA RUTINA</button>
      <button type="button" class="btn btn-ghost btn-block detail-add-btn" data-act="add">+ AGREGAR EJERCICIO</button>
      <div class="detail-tip">Tocá un ejercicio para cambiar si es <strong>principal</strong>, las <strong>series</strong>, las <strong>repeticiones</strong>, el <strong>descanso</strong> o el orden.</div>
    ` : `
      <div class="card builder-guide">
        <span class="card-kicker">PASO 1</span>
        <h2>PONÉLE NOMBRE</h2>
        <p>Tocá el nombre de arriba y escribí uno. Por ejemplo: "Full Body", "Piernas" o "Día 1".</p>
        <div class="guide-sep" aria-hidden="true"></div>
        <span class="card-kicker">PASO 2</span>
        <h2>AGREGÁ TU PRIMER EJERCICIO</h2>
        <p>Elegí el ejercicio más importante de la rutina. Va a quedar como principal y lo podés cambiar cuando quieras.</p>
        <button type="button" class="btn btn-red btn-xl btn-block" data-act="add">+ AGREGAR MI PRIMER EJERCICIO</button>
      </div>
    `}

    <button type="button" class="btn btn-ghost btn-block btn-sm" data-act="share">${ICON.share} COMPARTIR RUTINA</button>
    <button type="button" class="btn btn-danger-ghost btn-block btn-sm" data-act="delete">${ICON.trash} BORRAR RUTINA</button>
  </section>`;

  const page = root.querySelector('.routine-detail-page');

  const nameInput = page.querySelector('#routine-name');
  nameInput.addEventListener('change', () => {
    renameTemplate(t.id, nameInput.value);
    if (!nameInput.value.trim()) nameInput.value = 'SIN NOMBRE';
  });

  function openAddPicker() {
    openExercisePicker({
      addedIds: t.exercises.map((e) => e.exerciseId),
      onAdd: (chosen) => {
        let added = 0;
        for (const ex of chosen) {
          const res = addExerciseToTemplate(t.id, ex.id);
          if (res.ok) added += 1;
        }
        if (added) toast(`${added} ${plural(added, 'ejercicio agregado', 'ejercicios agregados')}.`);
        refresh();
      },
    });
  }

  function openExerciseSheet(exId) {
    function showSheet() {
      const te = t.exercises.find((e) => e.exerciseId === exId);
      if (!te) { closeOverlay(); refresh(); return; }
      const ex = getExercise(exId);
      const idx = t.exercises.findIndex((e) => e.exerciseId === exId);
      const muscles = ex ? exMuscleLabel(ex) : '';
      openOverlay(
        `<div class="modal card ex-sheet" role="dialog" aria-modal="true" aria-label="Editar ejercicio">
          <div class="sheet-head">
            <div>
              <span class="card-kicker">${esc(muscles)}</span>
              <h3 class="sheet-title">${esc(exName(exId))}</h3>
            </div>
            <button type="button" class="icon-btn" data-overlay-close aria-label="Cerrar">${ICON.x}</button>
          </div>
          <div class="sheet-section">
            <span class="sheet-label">EJERCICIO PRINCIPAL</span>
            <p class="sheet-note">Es el que la app mide en cada entrenamiento para decirte si mejoraste.</p>
            <button type="button" class="btn ${te.isMain ? 'btn-ghost' : 'btn-red'} btn-block" data-sheet-main ${te.isMain ? 'disabled' : ''}>${te.isMain ? '★ ES EL PRINCIPAL' : 'HACER PRINCIPAL'}</button>
          </div>
          <div class="sheet-section">
            <span class="sheet-label">OBJETIVO POR SERIE</span>
            <div class="plan-editor">
              <div class="plan-part">
                <span class="plan-part-label">SERIES</span>
                <div class="stepper sm">
                  <button type="button" class="step-btn" data-sheet-step="sets" data-dir="-1" aria-label="Restar serie" ${te.sets <= 1 ? 'disabled' : ''}>−</button>
                  <strong class="plan-val">${te.sets}</strong>
                  <button type="button" class="step-btn" data-sheet-step="sets" data-dir="1" aria-label="Sumar serie" ${te.sets >= 10 ? 'disabled' : ''}>+</button>
                </div>
              </div>
              <span class="plan-x" aria-hidden="true">×</span>
              <div class="plan-part">
                <span class="plan-part-label">REPS</span>
                <div class="stepper sm">
                  <button type="button" class="step-btn" data-sheet-step="reps" data-dir="-1" aria-label="Restar repetición" ${te.reps <= 1 ? 'disabled' : ''}>−</button>
                  <strong class="plan-val">${te.reps}</strong>
                  <button type="button" class="step-btn" data-sheet-step="reps" data-dir="1" aria-label="Sumar repetición" ${te.reps >= 50 ? 'disabled' : ''}>+</button>
                </div>
              </div>
            </div>
            <p class="sheet-note">La sesión arranca con esa cantidad de series. Después podés agregar o quitar más.</p>
          </div>
          <div class="sheet-section">
            <span class="sheet-label">DESCANSO ENTRE SERIES</span>
            <div class="seg rest-options-sheet" data-sheet-rest>
              ${[60, 120, 180].map((n) => `<button type="button" class="seg-btn ${te.rest === n ? 'on' : ''}" data-sheet-rest-val="${n}">${n} s</button>`).join('')}
            </div>
          </div>
          <div class="sheet-section">
            <span class="sheet-label">ORDEN</span>
            <div class="sheet-move">
              <button type="button" class="btn btn-ghost btn-sm" data-sheet-move="up" ${idx === 0 ? 'disabled' : ''}>↑ SUBIR</button>
              <button type="button" class="btn btn-ghost btn-sm" data-sheet-move="down" ${idx === t.exercises.length - 1 ? 'disabled' : ''}>↓ BAJAR</button>
            </div>
          </div>
          <button type="button" class="btn btn-danger-ghost btn-block btn-sm" data-sheet-remove>${ICON.trash} QUITAR DE LA RUTINA</button>
        </div>`,
        { onDismiss: () => refresh() }
      );

      const sheet = document.getElementById('overlay').querySelector('.ex-sheet');
      sheet.addEventListener('click', (ev) => {
        const mainBtn = ev.target.closest('[data-sheet-main]');
        if (mainBtn) { setMainExercise(t.id, exId); closeOverlay(); refresh(); return; }
        const stepBtn = ev.target.closest('[data-sheet-step]');
        if (stepBtn) {
          const field = stepBtn.dataset.sheetStep;
          const dir = Number(stepBtn.dataset.dir) || 0;
          const cur = t.exercises.find((e) => e.exerciseId === exId);
          if (!cur) return;
          updateTemplateExercisePlan(t.id, exId, { [field]: (field === 'sets' ? cur.sets : cur.reps) + dir });
          showSheet();
          return;
        }
        const restBtn = ev.target.closest('[data-sheet-rest-val]');
        if (restBtn) { setExerciseRest(t.id, exId, Number(restBtn.dataset.sheetRestVal)); showSheet(); return; }
        const moveBtn = ev.target.closest('[data-sheet-move]');
        if (moveBtn) { moveExercise(t.id, exId, moveBtn.dataset.sheetMove === 'up' ? -1 : 1); closeOverlay(); refresh(); return; }
        const removeBtn = ev.target.closest('[data-sheet-remove]');
        if (removeBtn) { removeExerciseFromTemplate(t.id, exId); closeOverlay(); toast('Ejercicio quitado de la rutina.'); refresh(); }
      });
    }
    showSheet();
  }

  page.addEventListener('click', async (ev) => {
    const startBtn = ev.target.closest('[data-start]');
    if (startBtn) { startTemplate(startBtn.dataset.start); return; }
    const openBtn = ev.target.closest('[data-open-ex]');
    if (openBtn) { openExerciseSheet(openBtn.dataset.openEx); return; }
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'add') {
      openAddPicker();
    } else if (act === 'share') {
      const json = exportTemplate(t.id);
      if (!json) return;
      const filename = `tora-rutina-${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.json`;
      if (navigator.share) {
        try {
          const file = new File([json], filename, { type: 'application/json' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `Rutina TORA: ${t.name}`, text: `Te comparto mi rutina de TORA: ${t.name}` });
            return;
          }
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }
      downloadText(filename, json);
      toast('Rutina exportada. Mandá el archivo a tu amigo.');
    } else if (act === 'delete') {
      const ok = await confirmDialog({
        title: '¿BORRAR RUTINA?',
        message: `Se elimina "${t.name}" de tus rutinas. Tu historial de entrenamientos no se toca.`,
        confirmText: 'BORRAR',
        stamp: '✕',
      });
      if (ok) { deleteTemplate(t.id); toast('Rutina borrada.'); go('#/routines'); }
    }
  });
}

export function renderProgram(root, groupKey) {
  const st = getState();
  const days = st.templates
    .filter((t) => t.presetGroup === groupKey)
    .sort((a, b) => (a.groupOrder || 0) - (b.groupOrder || 0));
  const presetInfo = PRESET_GROUPS.find((g) => g.key === groupKey);
  const isPreset = Boolean(presetInfo);
  // Si el key es un slug temporal (prog-...), mostrar vacío con placeholder
  const isTempKey = groupKey.startsWith('prog-');
  const programName = presetInfo ? presetInfo.title : (isTempKey ? '' : groupKey);

  function dayCardHtml(t, dayNo) {
    const main = t.exercises.find((e) => e.isMain);
    const last = getTemplateLast(t.id);
    const labels = musclesOfExercises(t.exercises.map((e) => e.exerciseId)).slice(0, 4);
    return `<div class="card day-card">
      <div class="day-card-head">
        <span class="day-label">DÍA ${dayNo}</span>
        <div>
          <input class="day-name-input" data-day-name="${t.id}" type="text" maxlength="40" value="${esc(t.name)}" placeholder="Nombre del día" autocomplete="off">
        </div>
        <button type="button" class="icon-btn sm danger" data-delete-day="${t.id}" aria-label="Borrar este día">${ICON.trash}</button>
      </div>
      ${labels.length ? `<div class="chips" style="margin:6px 0 4px">${labels.map((m) => `<span class="chip chip-muscle">${esc(m)}</span>`).join('')}</div>` : ''}
      <div class="day-card-meta">${t.exercises.length ? `${t.exercises.length} ejercicios${main ? ` · <span class="k">PRINCIPAL</span> ${esc(exName(main.exerciseId))}` : ''}` : '<span style="color:var(--muted)">Sin ejercicios</span>'}${last ? ` · ${relativeDays(last.date)}` : ''}</div>
      <div class="routine-actions">
        <a class="btn btn-ghost btn-sm" href="#/routine/${t.id}">${ICON.edit} EDITAR DÍA</a>
        <button type="button" class="btn btn-red btn-sm" data-start="${t.id}">ENTRENAR</button>
      </div>
    </div>`;
  }

  root.innerHTML = `
  <section class="page program-detail-page">
    <a class="backlink" href="#/routines">${ICON.back} RUTINAS</a>
    <div class="page-head">
      <span class="card-kicker">PROGRAMA · ${days.length} ${days.length === 1 ? 'DÍA' : 'DÍAS'}</span>
      ${isPreset
        ? `<h1 class="page-title">${esc(programName)}</h1>`
        : `<input class="routine-name-input" id="program-name" type="text" maxlength="40" value="${esc(programName)}" placeholder="Escribí el nombre del programa..." autocomplete="off">
           <div class="detail-edit-hint">${isTempKey ? 'Escribí el nombre de tu programa arriba' : 'Tocá para cambiar el nombre del programa'}</div>`
      }
    </div>

    <div class="program-days-list">
      ${days.length
        ? days.map((t, i) => dayCardHtml(t, i + 1)).join('')
        : `<div class="card empty-card small"><p>Este programa no tiene días todavía. Tocá "+ AGREGAR DÍA" para empezar.</p></div>`
      }
    </div>

    <button type="button" class="btn btn-red btn-block btn-xl" data-act="add-day">+ AGREGAR DÍA</button>
  </section>`;

  const page = root.querySelector('.program-detail-page');

  // Editar nombre del programa (solo para programas custom, no presets)
  if (!isPreset) {
    const nameInput = page.querySelector('#program-name');
    if (nameInput) {
      nameInput.addEventListener('change', () => {
        const newKey = nameInput.value.trim() || groupKey;
        if (newKey !== groupKey) {
          renameGroup(groupKey, newKey);
          history.replaceState(null, '', `#/program/${encodeURIComponent(newKey)}`);
        }
      });
    }
  }

  // Renombrar días al cambiar el input
  page.addEventListener('change', (ev) => {
    const dayNameInput = ev.target.closest('[data-day-name]');
    if (dayNameInput) {
      renameTemplate(dayNameInput.dataset.dayName, dayNameInput.value);
    }
  });

  page.addEventListener('click', async (ev) => {
    const startBtn = ev.target.closest('[data-start]');
    if (startBtn) { startTemplate(startBtn.dataset.start); return; }

    const delBtn = ev.target.closest('[data-delete-day]');
    if (delBtn) {
      const id = delBtn.dataset.deleteDay;
      const tDel = getTemplate(id);
      if (!tDel) return;
      const ok = await confirmDialog({
        title: '¿BORRAR DÍA?',
        message: `Se elimina "${tDel.name}" del programa. El historial de entrenamientos no se toca.`,
        confirmText: 'BORRAR',
        stamp: '✕',
      });
      if (ok) { deleteTemplate(id); toast('Día borrado.'); refresh(); }
      return;
    }

    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'add-day') {
      const dayNo = days.length + 1;
      const newDay = addDayToProgram(groupKey, `${programName} — Día ${dayNo}`);
      toast(`Día ${dayNo} creado. Editalo para agregar ejercicios.`);
      go(`#/routine/${newDay.id}`);
    }
  });
}
