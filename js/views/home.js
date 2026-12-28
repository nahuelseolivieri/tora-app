// Inicio: acción primero (entrenar), historial y zonas solo cuando ya hay datos
import {
  getState, getActiveSession, getSuggestedTemplates, getMuscleStatus, getRecord, getAllPRs,
  createTemplate, discardActiveSession,
} from '../store.js';
import { getExercise, exName, MUSCLE_ES } from '../exercises.js';
import { ICON, toast, confirmDialog } from '../ui.js';
import { mascotHtml } from '../brand.js';
import { relativeDays, daysSince, formatDate, esc } from '../util.js';
import { startTemplate } from '../session-actions.js';
import { stopTimer } from '../timer.js';
import { go, refresh } from '../nav.js';

export function render(root) {
  const st = getState();
  const active = getActiveSession();
  const suggestions = getSuggestedTemplates();
  const muscles = getMuscleStatus();
  const rec = getRecord();
  const belts = getAllPRs().length;
  const hasHistory = st.sessions.length > 0;

  let mainHtml = '';

  if (active) {
    const totalWork = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.type === 'work').length, 0);
    const doneWork = active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.type === 'work' && s.done).length, 0);
    const d = daysSince(active.date);
    const isToday = d === 0;
    const title = isToday
      ? 'ENTRENAMIENTO EN CURSO'
      : d === 1 ? 'ENTRENAMIENTO DE AYER SIN TERMINAR' : `ENTRENAMIENTO DE HACE ${d} DÍAS SIN TERMINAR`;
    mainHtml = `
      <section class="card resume-card">
        <div class="resume-top">
          <span class="stamp ${isToday ? 'stamp-red' : 'stamp-gold'}">${title}</span>
          ${isToday ? '<span class="live-dot" aria-hidden="true"></span>' : ''}
        </div>
        <h2 class="resume-title">${esc(active.templateName)}</h2>
        <div class="resume-meta">${formatDate(active.date)} · ${doneWork}/${totalWork} series de trabajo hechas</div>
        <button type="button" class="btn btn-red btn-xl btn-block" data-act="resume">CONTINUAR ENTRENAMIENTO</button>
        ${!isToday ? '<button type="button" class="btn btn-danger-ghost btn-block btn-sm resume-discard" data-act="discard-active">DESCARTAR ENTRENAMIENTO VIEJO</button>' : ''}
      </section>`;
  } else if (suggestions.length) {
    const { template, last } = suggestions[0];
    const mainEx = template.exercises.find((e) => e.isMain);
    const muscleLabels = [
      ...new Set(template.exercises.flatMap((e) => getExercise(e.exerciseId)?.primary || [])),
    ].slice(0, 6);
    mainHtml = `
      <section class="card hero-card">
        <div class="hero-halftone" aria-hidden="true"></div>
        <div class="hero-head">
          <span class="card-kicker">RUTINA SUGERIDA</span>
          <span class="hero-when">${last ? `ÚLTIMA VEZ · ${relativeDays(last.date).toUpperCase()}` : 'PRIMERA VEZ'}</span>
        </div>
        <h1 class="hero-title">${esc(template.name)}</h1>
        <div class="chips">${muscleLabels.map((m) => `<span class="chip chip-muscle">${esc(MUSCLE_ES[m] || m)}</span>`).join('')}</div>
        <div class="main-line">
          <div class="main-line-row">
            <span class="stamp stamp-red">PRINCIPAL</span>
            <span class="main-ex">${mainEx ? esc(exName(mainEx.exerciseId)) : 'SIN EJERCICIO PRINCIPAL'}</span>
          </div>
          <p class="main-hint">Es el ejercicio que define si mejoraste.</p>
        </div>
        <div class="hero-mascot" aria-hidden="true">${mascotHtml('ready', { size: 96 })}</div>
        <button type="button" class="btn btn-red btn-xl btn-block btn-fight" data-start="${template.id}">
          EMPEZAR RUTINA <span class="btn-icon">${ICON.bolt}</span>
        </button>
      </section>`;
  } else {
    mainHtml = `
      <section class="card empty-card">
        ${mascotHtml('empty', { size: 100, cls: 'mascot-center' })}
        <div class="empty-stamp">SIN RUTINAS</div>
        <h2>ARMÁ TU PRIMERA RUTINA</h2>
        <p>Elegí los ejercicios que hacés en el gym. La app te guía paso a paso.</p>
        <button type="button" class="btn btn-red btn-xl btn-block" data-act="new-routine">CREAR MI PRIMERA RUTINA</button>
        <a class="btn btn-ghost btn-block home-templates-link" href="#/routines">VER PLANTILLAS CLÁSICAS</a>
      </section>`;
  }

  const others = !active && suggestions.length > 1 ? suggestions.slice(1) : [];

  root.innerHTML = `
  <section class="page home-page">
    <div class="page-head">
      <span class="card-kicker">TU ENTRENAMIENTO</span>
      <h1 class="page-title">ELEGÍ TU RUTINA</h1>
    </div>

    ${mainHtml}

    ${others.length ? `
      <div class="section-head section-head-row">
        <h2 class="section-title">OTRAS RUTINAS</h2>
        <span class="section-sub">Cambiá de rutina cuando quieras</span>
      </div>
      <div class="h-scroll">
        ${others.map(({ template, last }) => {
          const m = template.exercises.find((e) => e.isMain);
          return `<article class="card mini-routine">
            <span class="mini-routine-when">${last ? `ÚLTIMA VEZ · ${relativeDays(last.date).toUpperCase()}` : 'PRIMERA VEZ'}</span>
            <h3>${esc(template.name)}</h3>
            <div class="mini-routine-main"><span class="k">PRINCIPAL</span><strong>${m ? esc(exName(m.exerciseId)) : '—'}</strong></div>
            <button type="button" class="btn btn-red btn-sm btn-block" data-start="${template.id}">ENTRENAR</button>
          </article>`;
        }).join('')}
      </div>` : ''}

    ${hasHistory ? `
      <details class="card home-zones">
        <summary>
          <div class="home-zones-info">
            <strong>ESTADO POR ZONA MUSCULAR</strong>
            <small>Hace cuánto que no entrenás cada zona</small>
          </div>
          <span class="home-zones-chev" aria-hidden="true">${ICON.down}</span>
        </summary>
        <div class="muscle-status" role="list">
          ${muscles.map((g) => {
            const d = g.date ? daysSince(g.date) : null;
            const status = d == null ? 'SIN ENTRENAR' : d === 0 ? 'HOY' : d === 1 ? 'AYER' : `HACE ${d} DÍAS`;
            const cls = d == null ? 'late' : d >= 6 ? 'late' : d <= 2 ? 'fresh' : 'mid';
            return `<div class="muscle-cell ${cls}" role="listitem">
              <span class="muscle-name">${esc(g.label)}</span>
              <span class="muscle-when">${status}</span>
            </div>`;
          }).join('')}
        </div>
      </details>

      ${rec.compared > 0 ? `
        <a class="card record-strip" href="#/record" aria-label="Ver tu récord">
          <div class="record-strip-title">TU <span>RÉCORD</span></div>
          <div class="record-strip-nums">
            <div class="rec-cell win"><strong>${rec.wins}</strong><span>↑ MEJORASTE</span></div>
            <div class="rec-cell draw"><strong>${rec.draws}</strong><span>= IGUALASTE</span></div>
            <div class="rec-cell loss"><strong>${rec.losses}</strong><span>↓ BAJASTE</span></div>
            <div class="rec-cell belts"><strong>${belts}</strong><span>★ PR</span></div>
          </div>
        </a>` : ''}
    ` : `<p class="home-start-note">Cuando termines tu primer entrenamiento, acá vas a ver tu récord, tus PR y el estado de cada zona del cuerpo.</p>`}
  </section>`;

  const page = root.querySelector('.home-page');
  page.addEventListener('click', async (ev) => {
    const startBtn = ev.target.closest('[data-start]');
    if (startBtn) {
      startTemplate(startBtn.dataset.start);
      return;
    }
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'resume') {
      go('#/session');
    } else if (act === 'discard-active') {
      const sessionNow = getActiveSession();
      if (!sessionNow) return;
      const ok = await confirmDialog({
        title: '¿DESCARTAR ENTRENAMIENTO?',
        message: `Se descarta el entrenamiento de "${sessionNow.templateName}" del ${formatDate(sessionNow.date)}. Las series cargadas no quedan en tu historial.`,
        confirmText: 'DESCARTAR',
        cancelText: 'VOLVER',
        stamp: '✕',
      });
      if (ok) {
        discardActiveSession();
        stopTimer();
        toast('Entrenamiento descartado.');
        refresh();
      }
    } else if (act === 'new-routine') {
      // Va a la vista de programa donde el usuario le pone nombre y agrega días
      const key = `prog-${Date.now()}`;
      go(`#/program/${encodeURIComponent(key)}`);
    } else if (act === 'go-routines') {
      go('#/routines');
    }
  });
}
