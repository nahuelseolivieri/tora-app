// ENTRENAMIENTO: pantalla de sesión guiada (una serie activa por vez)
import {
  getState, getUnit, getActiveSession, addSet, removeSet, setSetField, toggleDone,
  toggleFailure, setTechnique, clearTechnique, finalizeActiveSession, discardActiveSession,
  getLastMark, getPR, bestWorkSet, findActiveExercise, setActiveRest, updateProfile,
} from '../store.js';
import { getExercise, exName, MUSCLE_ES } from '../exercises.js';
import {
  ICON, exMediaHtml, toast, confirmDialog, verdictChip, fmtBest, openOverlay, closeOverlay,
} from '../ui.js';
import {
  fmtWeight, parseInputNumber, toDisplayWeight, toKg, roundWeight,
  formatDate, relativeDays, esc, plural,
} from '../util.js';
import { startRest, stopTimer } from '../timer.js';
import { go, refresh } from '../nav.js';

// Borrador para los mini-formularios de técnica (rest-pause / drop set)
let draft = null; // { exId, setId, type }
// Ejercicios completados que el usuario abrió para revisar/editar
const expandedDone = new Set();
// Última sesión dibujada, para limpiar estado de UI al cambiar de entrenamiento
let lastSessionRendered = null;

function weightAttr(kg, unit) {
  if (kg == null) return '';
  return fmtWeight(kg, unit, false);
}

function techniquesOf(s) {
  if (Array.isArray(s.techniques)) return s.techniques;
  return s.technique ? [s.technique] : [];
}

function workSetsOf(exState) {
  return exState.sets.filter((s) => s.type === 'work');
}

function warmupSetsOf(exState) {
  return exState.sets.filter((s) => s.type !== 'work');
}

function isComplete(exState) {
  const work = workSetsOf(exState);
  return work.length > 0 && work.every((s) => s.done);
}

function activeWorkSetOf(exState) {
  return workSetsOf(exState).find((s) => !s.done) || null;
}

function warmupLabel(type) {
  return type === 'warmup50' ? 'CALENTAMIENTO 50 %' : 'CALENTAMIENTO 80 %';
}

function draftFormHtml(s, unit) {
  if (draft.type === 'rest_pause') {
    return `<div class="draft-form" data-draft-form>
      <span class="draft-title">REST-PAUSE · pausa y reps extra</span>
      <label class="num-field sm"><input type="text" inputmode="numeric" data-draft="restSec" value="15" aria-label="Segundos de pausa" autocomplete="off"><span>s</span></label>
      <label class="num-field sm"><input type="text" inputmode="numeric" data-draft="reps" value="" placeholder="reps" aria-label="Reps extra" autocomplete="off"><span>reps</span></label>
      <button type="button" class="mini-btn on" data-tech-ok="${s.id}">OK</button>
      <button type="button" class="mini-btn" data-tech-cancel="1" aria-label="Cancelar">✕</button>
    </div>`;
  }
  const baseW = Number(s.weightKg) || 0;
  const dropKg = baseW > 0 ? roundWeight(baseW * 0.8, unit) : 0;
  return `<div class="draft-form" data-draft-form>
    <span class="draft-title">DROP SET · bajar el peso y seguir</span>
    <label class="num-field sm"><input type="text" inputmode="decimal" data-draft="weightKg" value="${dropKg > 0 ? weightAttr(dropKg, unit) : ''}" placeholder="0" aria-label="Peso del drop set" autocomplete="off"><span>${unit}</span></label>
    <label class="num-field sm"><input type="text" inputmode="numeric" data-draft="reps" value="" placeholder="reps" aria-label="Reps del drop set" autocomplete="off"><span>reps</span></label>
    <button type="button" class="mini-btn on" data-tech-ok="${s.id}">OK</button>
    <button type="button" class="mini-btn" data-tech-cancel="1" aria-label="Cancelar">✕</button>
  </div>`;
}

function techLinesHtml(s, exId, unit) {
  return techniquesOf(s).map((tech) => {
    if (tech.type === 'rest_pause') {
      return `<div class="tech-line">
        <span class="tech-tag">REST-PAUSE</span>
        <span>+${tech.reps} reps <em>· pausa ${tech.restSec}s</em></span>
        <button type="button" class="tech-x" data-clear-tech="${s.id}" data-tech-type="rest_pause" data-ex="${exId}" aria-label="Quitar rest-pause">✕</button>
      </div>`;
    }
    if (tech.type === 'drop_set') {
      return `<div class="tech-line">
        <span class="tech-tag">DROP SET</span>
        <span>${esc(fmtBest({ weightKg: tech.weightKg, reps: tech.reps }, unit))}</span>
        <button type="button" class="tech-x" data-clear-tech="${s.id}" data-tech-type="drop_set" data-ex="${exId}" aria-label="Quitar drop set">✕</button>
      </div>`;
    }
    return '';
  }).join('');
}

function doneTagsHtml(s, unit) {
  const tags = [];
  if (s.toFailure) tags.push('<span class="chip chip-red">AL FALLO</span>');
  for (const tech of techniquesOf(s)) {
    if (tech.type === 'rest_pause') tags.push(`<span class="chip chip-gold">REST-PAUSE +${tech.reps}</span>`);
    if (tech.type === 'drop_set') tags.push(`<span class="chip chip-gold">DROP ${esc(fmtBest(tech, unit))}</span>`);
  }
  return tags.length ? `<div class="set-done-tags">${tags.join('')}</div>` : '';
}

function doneWorkRowHtml({ s, exId, workNo, unit }) {
  return `<div class="set-row set-done" data-set="${s.id}">
    <div class="set-done-main">
      <span class="set-done-check" aria-hidden="true">${ICON.check}</span>
      <span class="set-done-name">SERIE ${workNo}</span>
      <strong class="set-done-value">${esc(fmtBest(s, unit))}</strong>
      <button type="button" class="text-btn" data-edit-set="${s.id}" data-ex="${exId}" aria-label="Editar serie ${workNo}">EDITAR</button>
    </div>
    ${doneTagsHtml(s, unit)}
  </div>`;
}

function warmupDoneRowHtml({ s, exId, unit }) {
  return `<div class="warmup-row done" data-set="${s.id}">
    <span class="warmup-row-name">${warmupLabel(s.type)}</span>
    <strong>${esc(fmtBest(s, unit))}</strong>
    <button type="button" class="text-btn" data-edit-set="${s.id}" data-ex="${exId}">EDITAR</button>
    <button type="button" class="del-mini" data-del="${s.id}" data-ex="${exId}" aria-label="Quitar calentamiento">✕</button>
  </div>`;
}

function warmupEditRowHtml({ s, exId, unit }) {
  return `<div class="set-row warmup-row editing" data-set="${s.id}">
    <div class="set-top">
      <span class="set-name">${warmupLabel(s.type)}</span>
      <span class="set-target">No cuenta para tu resultado</span>
    </div>
    <div class="set-inputs">
      <label class="num-field">
        <input type="text" inputmode="decimal" autocomplete="off" data-field="weightKg" data-ex="${exId}" data-set="${s.id}" value="${esc(weightAttr(s.weightKg, unit))}" placeholder="0" aria-label="Peso del calentamiento en ${unit}">
        <span>${unit}</span>
      </label>
      <span class="times">×</span>
      <label class="num-field">
        <input type="text" inputmode="numeric" autocomplete="off" data-field="reps" data-ex="${exId}" data-set="${s.id}" value="${s.reps ?? ''}" placeholder="reps" aria-label="Repeticiones del calentamiento">
        <span>reps</span>
      </label>
      <button type="button" class="check-btn" data-done="${s.id}" data-ex="${exId}" aria-label="Marcar calentamiento hecho">${ICON.check}</button>
      <button type="button" class="del-btn" data-del="${s.id}" data-ex="${exId}" aria-label="Quitar calentamiento">✕</button>
    </div>
  </div>`;
}

function moreOptionsHtml({ exId, s, unit }) {
  const techs = techniquesOf(s);
  const isDraft = draft && draft.setId === s.id && draft.exId === exId;
  const open = Boolean(isDraft || techs.length > 0 || s.toFailure);
  const hasRP = techs.some((t) => t.type === 'rest_pause');
  const hasDS = techs.some((t) => t.type === 'drop_set');
  return `<details class="more-box" ${open ? 'open' : ''}>
    <summary>MÁS OPCIONES</summary>
    <div class="more-body">
      <p class="more-note">Al fallo, rest-pause y drop set son extras para anotar. No cambian tu resultado.</p>
      <div class="more-chips">
        <button type="button" class="chip-btn ${s.toFailure ? 'on' : ''}" data-fail="${s.id}" data-ex="${exId}">${s.toFailure ? '✓ AL FALLO' : '+ AL FALLO'}</button>
        ${!hasRP && !isDraft ? `<button type="button" class="chip-btn" data-tech="rest_pause" data-set="${s.id}" data-ex="${exId}">+ REST-PAUSE</button>` : ''}
        ${!hasDS && !isDraft ? `<button type="button" class="chip-btn" data-tech="drop_set" data-set="${s.id}" data-ex="${exId}">+ DROP SET</button>` : ''}
        <button type="button" class="chip-btn chip-danger" data-del="${s.id}" data-ex="${exId}">QUITAR SERIE</button>
      </div>
      ${techLinesHtml(s, exId, unit)}
      ${isDraft ? draftFormHtml(s, unit) : ''}
    </div>
  </details>`;
}

function activeSetHtml({ s, exId, exState, unit, workNo, last }) {
  const targetSets = Number(exState.targetSets) || 0;
  const targetReps = Number(exState.targetReps) || 0;
  const isExtra = targetSets > 0 && workNo > targetSets;
  const label = targetSets && !isExtra
    ? `SERIE ${workNo} DE ${targetSets}`
    : isExtra ? `SERIE ${workNo} · EXTRA` : `SERIE ${workNo}`;
  return `<div class="set-row set-active" data-set="${s.id}">
    <div class="set-top">
      <span class="set-name">${label}</span>
      ${targetReps ? `<span class="set-target">OBJETIVO ${targetReps} REPS</span>` : ''}
    </div>
    ${last ? `<div class="set-prev-hint"><span class="set-prev-k">ÚLTIMA VEZ</span><strong class="set-prev-val">${esc(fmtBest(last.best, unit))}</strong></div>` : ''}
    <div class="stepper-row">
      <span class="stepper-label">PESO (${unit.toUpperCase()})</span>
      <div class="stepper">
        <button type="button" class="step-btn" data-step="weightKg" data-dir="-1" data-ex="${exId}" data-set="${s.id}" aria-label="Restar peso">−</button>
        <label class="num-field big">
          <input type="text" inputmode="decimal" autocomplete="off" data-field="weightKg" data-ex="${exId}" data-set="${s.id}" value="${esc(weightAttr(s.weightKg, unit))}" placeholder="0" aria-label="Peso en ${unit}">
          <span>${unit}</span>
        </label>
        <button type="button" class="step-btn" data-step="weightKg" data-dir="1" data-ex="${exId}" data-set="${s.id}" aria-label="Sumar peso">+</button>
      </div>
    </div>
    <div class="stepper-row">
      <span class="stepper-label">REPS</span>
      <div class="stepper">
        <button type="button" class="step-btn" data-step="reps" data-dir="-1" data-ex="${exId}" data-set="${s.id}" aria-label="Restar repetición">−</button>
        <label class="num-field big">
          <input type="text" inputmode="numeric" autocomplete="off" data-field="reps" data-ex="${exId}" data-set="${s.id}" value="${s.reps ?? ''}" placeholder="0" aria-label="Repeticiones">
          <span>reps</span>
        </label>
        <button type="button" class="step-btn" data-step="reps" data-dir="1" data-ex="${exId}" data-set="${s.id}" aria-label="Sumar repetición">+</button>
      </div>
    </div>
    <button type="button" class="btn btn-red btn-xl btn-block btn-set-done" data-done="${s.id}" data-ex="${exId}">${ICON.check} SERIE HECHA</button>
    ${moreOptionsHtml({ exId, s, unit })}
  </div>`;
}

function exCardHtml({ exState, unit }) {
  const exId = exState.exerciseId;
  const ex = getExercise(exId);
  const last = getLastMark(exId);
  const pr = getPR(exId);
  const main = Boolean(exState.isMain);
  const name = exName(exId);
  const muscles = (ex?.primary || []).map((m) => MUSCLE_ES[m] || m);
  const workSets = workSetsOf(exState);
  const warmups = warmupSetsOf(exState);
  const doneBest = bestWorkSet(workSets);
  const completed = isComplete(exState);
  const expanded = expandedDone.has(exId);

  if (completed && !expanded) {
    return `<article class="card ex-card ex-completed ${main ? 'ex-main' : ''}">
      <button type="button" class="ex-done-summary" data-expand-ex="${exId}" aria-label="Ver y editar ${esc(name)}">
        <span class="ex-done-check" aria-hidden="true">${ICON.check}</span>
        <span class="ex-done-info">
          <strong>${esc(name)}</strong>
          <small>${main ? 'PRINCIPAL · ' : ''}${workSets.length} ${plural(workSets.length, 'serie hecha', 'series hechas')} · Mejor: ${esc(fmtBest(doneBest, unit))}</small>
        </span>
        <span class="ex-done-edit">EDITAR</span>
      </button>
    </article>`;
  }

  let workNo = 0;
  let activeShown = false;
  const rows = workSets.map((s) => {
    workNo += 1;
    if (s.done) {
      return doneWorkRowHtml({ s, exId, workNo, unit });
    }
    if (!activeShown) {
      activeShown = true;
      return activeSetHtml({ s, exId, exState, unit, workNo, last });
    }
    return '';
  }).join('');

  const warmupRows = warmups.map((s) => (
    s.done ? warmupDoneRowHtml({ s, exId, unit }) : warmupEditRowHtml({ s, exId, unit })
  )).join('');
  const warmupDoneCount = warmups.filter((s) => s.done).length;

  return `<article class="card ex-card ${main ? 'ex-main' : ''} ${completed ? 'ex-completed-expanded' : ''}">
    <div class="ex-card-head">
      <div class="ex-card-tags">
        ${main ? '<span class="stamp stamp-red">PRINCIPAL</span>' : ''}
        ${exState.targetSets && exState.targetReps ? `<span class="ex-plan">OBJETIVO ${exState.targetSets}×${exState.targetReps}</span>` : ''}
      </div>
      <div class="ex-card-tools">
        <button type="button" class="rest-tag" data-rest-pick="${exId}" aria-label="Cambiar descanso, actual ${exState.rest} segundos">${ICON.clock}<span>DESCANSO ${exState.rest}s</span></button>
        ${completed ? `<button type="button" class="icon-btn sm" data-collapse-ex="${exId}" aria-label="Cerrar ejercicio">${ICON.up}</button>` : ''}
      </div>
    </div>
    ${exMediaHtml(ex, { main, eager: main })}
    <div class="ex-card-title">
      <h2>${esc(name)}</h2>
      <div class="chips">${muscles.map((m) => `<span class="chip chip-muscle">${esc(m)}</span>`).join('')}</div>
    </div>
    <div class="last-mark">
      ${last ? `
        <div class="last-line"><span class="k">ÚLTIMA VEZ</span> <strong>${esc(fmtBest(last.best, unit))}</strong> <span class="muted">· ${esc(relativeDays(last.date))} (${formatDate(last.date)})</span></div>
        <div class="last-result">${verdictChip(last.verdict, { small: true })}</div>
      ` : `<div class="last-line"><span class="k">PRIMERA VEZ</span> <span>Sin registro previo. Lo que hagas hoy es tu punto de partida.</span></div>`}
      ${pr ? `<div class="pr-line"><span class="pr-badge">PR</span> ${esc(fmtBest(pr, unit))} <span class="muted">· ${formatDate(pr.date)}</span></div>` : ''}
    </div>
    <div class="sets" data-sets="${exId}">
      ${rows || `<p class="no-sets">Todavía no hay series. Agregá una para empezar.</p>`}
    </div>
    <div class="add-set-row">
      ${!activeShown ? `<button type="button" class="chip-btn chip-btn-red" data-add="work" data-ex="${exId}">+ ${workSets.length ? 'AGREGAR SERIE EXTRA' : 'AGREGAR SERIE DE TRABAJO'}</button>` : ''}
      ${!workSets.some((s) => s.done) ? `<button type="button" class="chip-btn chip-skip" data-skip-ex="${exId}">SALTEAR EJERCICIO</button>` : ''}
      <details class="warmup-box" ${warmups.length ? 'open' : ''}>
        <summary>CALENTAMIENTO (OPCIONAL)${warmups.length ? ` · ${warmupDoneCount}/${warmups.length}` : ''}</summary>
        <p class="warmup-note">Las aproximaciones no cuentan para tu resultado ni para las series de trabajo.</p>
        ${warmupRows}
        <div class="warmup-add">
          <button type="button" class="chip-btn" data-add="warmup50" data-ex="${exId}" aria-label="Agregar calentamiento al 50 por ciento">+ APROX. 50 %</button>
          <button type="button" class="chip-btn" data-add="warmup80" data-ex="${exId}" aria-label="Agregar calentamiento al 80 por ciento">+ APROX. 80 %</button>
        </div>
      </details>
    </div>
  </article>`;
}

function nextLabelFor(session, exId) {
  const ex = findActiveExercise(session, exId);
  if (!ex) return '';
  const unit = getUnit();
  const work = workSetsOf(ex);
  const nextIdx = work.findIndex((s) => !s.done);
  if (nextIdx >= 0) {
    const next = work[nextIdx];
    const no = nextIdx + 1;
    const target = Number(ex.targetSets) && no <= Number(ex.targetSets) ? ` DE ${ex.targetSets}` : ' · EXTRA';
    let val = '';
    if (next.reps != null) {
      if (Number(next.weightKg) > 0) val = ` · ${fmtWeight(next.weightKg, unit)} × ${next.reps}`;
      else if (next.weightKg != null) val = ` · ${next.reps} reps`;
    }
    return `PRÓXIMO: SERIE ${no}${target}${val}`;
  }
  const idx = session.exercises.findIndex((e) => e.exerciseId === exId);
  const order = idx >= 0
    ? [...session.exercises.slice(idx + 1), ...session.exercises.slice(0, idx)]
    : session.exercises;
  const nextEx = order.find((e) => workSetsOf(e).some((s) => !s.done));
  if (nextEx) return `SIGUIENTE: ${exName(nextEx.exerciseId).toUpperCase()}`;
  return 'ÚLTIMA SERIE DEL ENTRENAMIENTO';
}

function openRestPicker(exId) {
  const sessionNow = getActiveSession();
  const ex = findActiveExercise(sessionNow, exId);
  if (!ex) return;
  const options = [60, 120, 180];
  openOverlay(
    `<div class="modal card rest-modal" role="dialog" aria-modal="true" aria-label="Cambiar descanso">
      <div class="modal-stamp">${ICON.clock}</div>
      <h3 class="modal-title">DESCANSO</h3>
      <p class="modal-msg">¿Cuánto querés descansar entre series de <strong>${esc(exName(exId))}</strong>?</p>
      <div class="rest-options">
        ${options.map((n) => `<button type="button" class="rest-opt ${Number(ex.rest) === n ? 'on' : ''}" data-pick-rest="${n}">
          <strong>${n === 60 ? '1:00' : n === 120 ? '2:00' : '3:00'}</strong>
          <small>${n} s</small>
        </button>`).join('')}
      </div>
      <button type="button" class="btn btn-ghost btn-block" data-overlay-close>CANCELAR</button>
    </div>`
  );
  const overlay = document.getElementById('overlay');
  overlay.querySelectorAll('[data-pick-rest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sNow = getActiveSession();
      const value = Number(btn.dataset.pickRest);
      if (setActiveRest(sNow, exId, value)) {
        closeOverlay();
        toast(`Descanso: ${value} s.`);
        refresh();
      }
    });
  });
}

function showFirstSessionHelp() {
  if (getState().profile.sessionHelpSeen) return;
  const overlay = document.getElementById('overlay');
  if (!overlay || !overlay.classList.contains('hidden')) return;
  const markSeen = () => updateHelpSeen();
  openOverlay(
    `<div class="modal card help-modal" role="dialog" aria-modal="true" aria-label="Cómo usar WARSET PR">
      <div class="modal-stamp">?</div>
      <h3 class="modal-title">ASÍ SE USA</h3>
      <ol class="help-steps">
        <li><strong>CARGÁ PESO Y REPS</strong><span>En la serie que está activa. Si es tu primera vez, ya te dejamos las reps del objetivo.</span></li>
        <li><strong>TOCÁ SERIE HECHA</strong><span>La serie se guarda y arranca el descanso. La siguiente aparece lista con el mismo peso.</span></li>
        <li><strong>AL FINAL, MIRÁ TU RESULTADO</strong><span>Te decimos si mejoraste, igualaste o bajaste en el ejercicio principal.</span></li>
      </ol>
      <button type="button" class="btn btn-red btn-xl btn-block" id="session-help-ok">ENTENDIDO, A ENTRENAR</button>
      <p class="field-note">Lo podés volver a leer en Ajustes → ¿Cómo funciona?</p>
    </div>`,
    { onDismiss: markSeen }
  );
  document.getElementById('session-help-ok')?.addEventListener('click', () => {
    markSeen();
    closeOverlay();
  });
}

function updateHelpSeen() {
  if (getState().profile.sessionHelpSeen) return;
  updateProfile({ sessionHelpSeen: true });
}

export function render(root) {
  const session = getActiveSession();
  if (!session) {
    go('#/home');
    return;
  }
  if (lastSessionRendered !== session.id) {
    lastSessionRendered = session.id;
    expandedDone.clear();
    draft = null;
    // Si el entrenamiento se reabrió para editarlo, mostrarlo abierto
    if (session.reopened) {
      for (const ex of session.exercises) {
        if (isComplete(ex)) expandedDone.add(ex.exerciseId);
      }
    }
  }
  const unit = getUnit();
  const totalWork = session.exercises.reduce((n, e) => n + workSetsOf(e).length, 0);
  const doneWork = session.exercises.reduce((n, e) => n + workSetsOf(e).filter((s) => s.done).length, 0);

  root.innerHTML = `
  <section class="page session-page">
    <div class="session-head">
      <div>
        <span class="card-kicker">ENTRENAMIENTO EN CURSO · ${formatDate(session.date)}</span>
        <h1 class="page-title session-title">${esc(session.templateName)}</h1>
      </div>
      <button type="button" class="icon-btn" data-act="exit" aria-label="Volver al inicio (el entrenamiento sigue)">${ICON.back}</button>
    </div>
    <div class="session-progress">
      <div class="progress-top">
        <span class="progress-label">SERIES DE TRABAJO</span>
        <span class="progress-num">${doneWork}/${totalWork}</span>
      </div>
      <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${totalWork}" aria-valuenow="${doneWork}"><span style="width:${totalWork ? Math.round((doneWork / totalWork) * 100) : 0}%"></span></div>
    </div>

    <div class="ex-cards">
      ${session.exercises.map((exState) => exCardHtml({ exState, unit })).join('')}
    </div>

    <div class="session-footer">
      <button type="button" class="btn btn-red btn-xl btn-block btn-finish" data-act="finish">FINALIZAR ENTRENAMIENTO</button>
      <button type="button" class="btn btn-danger-ghost btn-block btn-sm" data-act="discard">DESCARTAR ENTRENAMIENTO</button>
    </div>
  </section>`;

  const page = root.querySelector('.session-page');

  // Inputs de peso/reps: actualizan estado sin re-renderizar (no se pierde el foco)
  page.addEventListener('input', (ev) => {
    const inp = ev.target.closest('input[data-field]');
    if (!inp) return;
    const sessionNow = getActiveSession();
    if (!sessionNow) return;
    const { field, ex, set } = inp.dataset;
    const raw = inp.value.trim();
    const parsed = raw === '' ? null : parseInputNumber(raw);
    if (field === 'weightKg') {
      setSetField(sessionNow, ex, set, 'weightKg', parsed == null ? null : toKg(parsed, unit));
    } else if (field === 'reps') {
      setSetField(sessionNow, ex, set, 'reps', parsed == null ? null : Math.max(0, Math.round(parsed)));
    }
  });

  page.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.matches('input')) {
      ev.preventDefault();
      ev.target.blur();
    }
  });

  page.addEventListener('click', async (ev) => {
    const sessionNow = getActiveSession();
    if (!sessionNow) return;

    // Steppers de peso y reps
    const stepBtn = ev.target.closest('[data-step]');
    if (stepBtn) {
      const { step, dir, ex, set } = stepBtn.dataset;
      const exNow = findActiveExercise(sessionNow, ex);
      const current = exNow?.sets.find((s) => s.id === set);
      if (!current) return;
      if (step === 'weightKg') {
        const shown = current.weightKg == null ? 0 : (toDisplayWeight(current.weightKg, unit) || 0);
        const stepVal = unit === 'lb' ? 5 : 2.5;
        const nextShown = Math.max(0, Math.round((shown + Number(dir) * stepVal) * 100) / 100);
        setSetField(sessionNow, ex, set, 'weightKg', toKg(nextShown, unit));
      } else if (step === 'reps') {
        const curReps = Number(current.reps) || 0;
        setSetField(sessionNow, ex, set, 'reps', Math.max(0, curReps + Number(dir)));
      }
      refresh();
      return;
    }

    // Marcar serie (trabajo o calentamiento)
    const doneBtn = ev.target.closest('[data-done]');
    if (doneBtn) {
      const exId = doneBtn.dataset.ex;
      const res = toggleDone(sessionNow, exId, doneBtn.dataset.done);
      if (!res.ok) {
        toast(res.error || 'No se pudo marcar.');
        return;
      }
      if (res.justDone) {
        try {
          if (getState().profile.vibration !== false && navigator.vibrate) navigator.vibrate(18);
        } catch (e) { /* noop */ }
        if (res.startRest) {
          const label = nextLabelFor(sessionNow, exId);
          startRest(res.rest, { next: label });
          expandedDone.delete(exId);
        }
      }
      refresh();
      return;
    }

    // Editar una serie ya hecha: vuelve a quedar activa
    const editBtn = ev.target.closest('[data-edit-set]');
    if (editBtn) {
      const exId = editBtn.dataset.ex;
      expandedDone.delete(exId);
      draft = null;
      toggleDone(sessionNow, exId, editBtn.dataset.editSet);
      refresh();
      return;
    }

    // Borrar serie / aproximación
    const delBtn = ev.target.closest('[data-del]');
    if (delBtn) {
      const exId = delBtn.dataset.ex;
      expandedDone.delete(exId);
      if (draft && draft.setId === delBtn.dataset.del) draft = null;
      removeSet(sessionNow, exId, delBtn.dataset.del);
      refresh();
      return;
    }

    // Abrir / cerrar ejercicio completado
    const expandBtn = ev.target.closest('[data-expand-ex]');
    if (expandBtn) {
      const exId = expandBtn.dataset.expandEx;
      if (expandedDone.has(exId)) expandedDone.delete(exId);
      else expandedDone.add(exId);
      refresh();
      return;
    }
    const collapseBtn = ev.target.closest('[data-collapse-ex]');
    if (collapseBtn) {
      expandedDone.delete(collapseBtn.dataset.collapseEx);
      refresh();
      return;
    }

    // Cambiar descanso del ejercicio
    const restBtn = ev.target.closest('[data-rest-pick]');
    if (restBtn) {
      openRestPicker(restBtn.dataset.restPick);
      return;
    }

    // Marcar / desmarcar al fallo
    const failBtn = ev.target.closest('[data-fail]');
    if (failBtn) {
      toggleFailure(sessionNow, failBtn.dataset.ex, failBtn.dataset.fail);
      refresh();
      return;
    }

    // Saltear ejercicio (colapsar sin series)
    const skipBtn = ev.target.closest('[data-skip-ex]');
    if (skipBtn) {
      expandedDone.add(skipBtn.dataset.skipEx);
      refresh();
      return;
    }

    // Agregar serie o aproximación
    const addBtn = ev.target.closest('[data-add]');
    if (addBtn) {
      const exId = addBtn.dataset.ex;
      expandedDone.delete(exId);
      addSet(sessionNow, exId, addBtn.dataset.add);
      refresh();
      return;
    }

    // Abrir mini-formulario de técnica
    const techBtn = ev.target.closest('[data-tech]');
    if (techBtn) {
      draft = { exId: techBtn.dataset.ex, setId: techBtn.dataset.set, type: techBtn.dataset.tech };
      refresh();
      return;
    }

    // Cancelar técnica
    if (ev.target.closest('[data-tech-cancel]')) {
      draft = null;
      refresh();
      return;
    }

    // Confirmar técnica
    const techOk = ev.target.closest('[data-tech-ok]');
    if (techOk && draft) {
      const setId = techOk.dataset.techOk;
      const row = page.querySelector(`.set-row[data-set="${CSS.escape(setId)}"]`);
      const getDraft = (name) => row?.querySelector(`[data-draft="${name}"]`)?.value.trim() ?? '';
      const reps = Math.round(parseInputNumber(getDraft('reps')) ?? 0);
      if (reps <= 0) {
        toast('Cargá las reps extra para confirmar.');
        return;
      }
      if (draft.type === 'rest_pause') {
        const restSec = Math.round(parseInputNumber(getDraft('restSec')) ?? 15) || 15;
        setTechnique(sessionNow, draft.exId, setId, {
          type: 'rest_pause',
          restSec: Math.min(120, Math.max(5, restSec)),
          reps,
        });
      } else {
        const w = parseInputNumber(getDraft('weightKg'));
        setTechnique(sessionNow, draft.exId, setId, {
          type: 'drop_set',
          weightKg: w == null ? 0 : Math.max(0, toKg(w, unit)),
          reps,
        });
      }
      draft = null;
      refresh();
      return;
    }

    // Quitar técnica
    const clearTech = ev.target.closest('[data-clear-tech]');
    if (clearTech) {
      clearTechnique(sessionNow, clearTech.dataset.ex, clearTech.dataset.clearTech, clearTech.dataset.techType || null);
      refresh();
      return;
    }

    // Acciones generales
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'exit') {
      go('#/home');
    } else if (act === 'finish') {
      const hasAny = sessionNow.exercises.some((ex) => bestWorkSet(ex.sets));
      if (!hasAny) {
        toast('Marcá al menos una serie de trabajo para finalizar.');
        return;
      }
      const pendingSets = sessionNow.exercises.reduce(
        (n, ex) => n + (ex.sets || []).filter((s) => s.type === 'work' && !s.done).length,
        0,
      );
      const untouched = sessionNow.exercises.filter((ex) => !bestWorkSet(ex.sets));
      if (pendingSets > 0 || untouched.length > 0) {
        const message = pendingSets > 0
          ? `Te ${pendingSets === 1 ? 'queda 1 serie de trabajo sin hacer' : `quedan ${pendingSets} series de trabajo sin hacer`}. Si finalizás ahora, tu resultado se calcula solo con las series que hiciste.`
          : untouched.length === 1
            ? 'Te queda 1 ejercicio sin series hechas. Si finalizás ahora, no va a quedar en tu resultado.'
            : `Te quedan ${untouched.length} ejercicios sin series hechas. Si finalizás ahora, no van a quedar en tu resultado.`;
        const ok = await confirmDialog({
          title: '¿FINALIZAR IGUAL?',
          message,
          confirmText: 'FINALIZAR IGUAL',
          cancelText: 'SEGUIR ENTRENANDO',
          stamp: '?',
        });
        if (!ok) return;
      }
      const res = finalizeActiveSession();
      if (res.error) {
        toast(res.error);
        return;
      }
      stopTimer();
      draft = null;
      expandedDone.clear();
      lastSessionRendered = null;
      go(`#/summary/${res.session.id}`);
    } else if (act === 'discard') {
      const ok = await confirmDialog({
        title: '¿DESCARTAR ENTRENAMIENTO?',
        message: 'Se pierden las series cargadas en este entrenamiento. No queda nada en tu historial.',
        confirmText: 'DESCARTAR',
        cancelText: 'SEGUIR ENTRENANDO',
        stamp: '✕',
      });
      if (ok) {
        discardActiveSession();
        stopTimer();
        draft = null;
        expandedDone.clear();
        lastSessionRendered = null;
        go('#/home');
      }
    }
  });

  showFirstSessionHelp();
}
