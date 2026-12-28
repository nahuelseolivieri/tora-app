// RESULTADO: resumen después de finalizar (una frase clara + detalle opcional)
import {
  getState, getSession, getUnit, reopenSession, deleteSession, sessionVolume, setSessionNotes,
} from '../store.js';
import { exName, getExercise, MUSCLE_ES } from '../exercises.js';
import {
  ICON, verdictLabel, verdictIcon, verdictChip, deltaChips, fmtBest, muscleChipsHtml,
  toast, confirmDialog,
} from '../ui.js';
import { fmtWeight, formatDate, esc, plural, fmtDuration, fmtNum } from '../util.js';
import { go } from '../nav.js';
import { mascotHtml } from '../brand.js';

function sentenceFor(v) {
  if (v === 'win') return 'HOY LEVANTASTE MÁS QUE TU ÚLTIMA VEZ';
  if (v === 'draw') return 'MISMO RENDIMIENTO QUE TU ÚLTIMA VEZ';
  if (v === 'loss') return 'HOY HICISTE UN POCO MENOS QUE TU ÚLTIMA VEZ';
  if (v === 'first') return 'PRIMERA VEZ QUE REGISTRÁS ESTE EJERCICIO. ESTE ES TU PUNTO DE PARTIDA.';
  return 'HOY NO MARCASTE EL EJERCICIO PRINCIPAL. LA PRÓXIMA VA CON TODO.';
}

function verdictWordHtml(v) {
  return `<div class="verdict-word v-word-${v || 'none'}"><span class="verdict-mark" aria-hidden="true">${verdictIcon(v)}</span>${verdictLabel(v)}</div>`;
}

// Extras que no cuentan para el resultado pero quedan anotados: fallo, rest-pause, drop set
function extrasHtml(entry, unit) {
  const sets = (entry.sets || []).filter((s) => s.type === 'work');
  const fail = sets.filter((s) => s.toFailure).length;
  const rp = [];
  const ds = [];
  for (const s of sets) {
    const techs = Array.isArray(s.techniques) ? s.techniques : s.technique ? [s.technique] : [];
    for (const t of techs) {
      if (t.type === 'rest_pause') rp.push(t.reps);
      if (t.type === 'drop_set') ds.push(t);
    }
  }
  const chips = [];
  if (fail) chips.push(`<span class="chip chip-red">${fail} AL FALLO</span>`);
  if (rp.length) chips.push(`<span class="chip chip-gold">REST-PAUSE +${rp.join('/+')}</span>`);
  if (ds.length) chips.push(`<span class="chip chip-gold">DROP ${ds.map((t) => esc(fmtBest(t, unit))).join(' · ')}</span>`);
  return chips.length ? `<div class="chips extras-chips">${chips.join('')}</div>` : '';
}

function othersHtml(others, unit) {
  if (!others.length) return '';
  return `<details class="card summary-others-fold">
    <summary>
      <div class="summary-others-info">
        <strong>OTROS EJERCICIOS DE HOY</strong>
        <small>${others.length} ${plural(others.length, 'ejercicio', 'ejercicios')} · tocá para ver</small>
      </div>
      <span class="summary-fold-chev" aria-hidden="true">${ICON.down}</span>
    </summary>
    <div class="summary-others">
      ${others.map((e) => {
        const ex = getExercise(e.exerciseId);
        const muscles = (ex?.primary || []).map((m) => MUSCLE_ES[m] || m).join(' · ');
        return `<div class="summary-row v-border-${e.verdict || 'first'}">
          <div class="summary-row-main">
            <div class="summary-row-name">
              <strong>${esc(exName(e.exerciseId))}</strong>
              <small>${muscles ? `${esc(muscles)} · ` : ''}${esc(fmtBest(e.best, unit))}${e.prev ? ` · antes ${esc(fmtBest(e.prev, unit))}` : ''}</small>
            </div>
            <div class="summary-row-right">
              ${verdictChip(e.verdict, { small: true })}
              ${e.isPR ? `<span class="pr-badge" title="Récord personal">PR</span>` : ''}
            </div>
          </div>
          <div class="summary-row-deltas">${deltaChips(e, unit)}</div>
          ${extrasHtml(e, unit)}
        </div>`;
      }).join('')}
    </div>
  </details>`;
}

function sessionStatsHtml(session, unit) {
  const durationMs = session.finishedAt && session.startedAt
    ? session.finishedAt - session.startedAt
    : null;
  const duration = durationMs ? fmtDuration(durationMs) : null;
  const vol = sessionVolume(session);
  const totalSets = session.exercises.reduce(
    (n, ex) => n + (ex.sets || []).filter((s) => s.type === 'work' && s.done).length,
    0,
  );

  const cells = [];
  if (duration) {
    cells.push(`<div class="stat-cell">
      <span class="stat-k">DURACIÓN</span>
      <strong>${esc(duration)}</strong>
    </div>`);
  }
  if (vol.totalKg > 0) {
    cells.push(`<div class="stat-cell">
      <span class="stat-k">VOLUMEN</span>
      <strong>${fmtWeight(vol.totalKg, unit)}</strong>
    </div>`);
  }
  if (totalSets > 0) {
    cells.push(`<div class="stat-cell">
      <span class="stat-k">SERIES</span>
      <strong>${totalSets}</strong>
    </div>`);
  }
  if (!cells.length) return '';
  return `<div class="session-stats">${cells.join('')}</div>`;
}

export function render(root, sessionId) {
  const session = getSession(sessionId);
  if (!session) {
    go('#/record');
    return;
  }
  const unit = getUnit();
  const st = getState();
  const mainEntry = session.exercises.find((e) => e.isMain) || null;
  const featured = mainEntry && mainEntry.best ? mainEntry : null;
  const others = session.exercises.filter((e) => e !== featured && e.best);
  const mainV = featured ? featured.verdict : null;

  // ¿Es el primer entrenamiento guardado del historial?
  const earliest = st.sessions.reduce((a, b) => {
    if (!a) return b;
    const ta = a.finishedAt || a.startedAt || 0;
    const tb = b.finishedAt || b.startedAt || 0;
    return ta <= tb ? a : b;
  }, null);
  const isFirstEver = Boolean(earliest && earliest.id === session.id);
  const initialCount = session.exercises.filter((e) => e.best && e.verdict === 'first').length;
  const firstBanner = isFirstEver && initialCount > 0
    ? `<div class="first-banner">
        <span class="first-banner-star" aria-hidden="true">★</span>
        <div>
          <strong>PRIMER ENTRENAMIENTO GUARDADO</strong>
          <small>${initialCount} ${plural(initialCount, 'marca inicial', 'marcas iniciales')}. Ya tenés tu punto de partida.</small>
        </div>
      </div>`
    : '';

  let heroHtml = '';
  if (featured) {
    const ex = getExercise(featured.exerciseId);
    heroHtml = `
      <section class="verdict-card v-${mainV}">
        <div class="verdict-speedlines" aria-hidden="true"></div>
        <div class="verdict-top">
          <span class="stamp stamp-red">PRINCIPAL</span>
          <span class="verdict-date">${formatDate(session.date)}</span>
        </div>
        <div class="verdict-ex">
          <h2>${esc(exName(featured.exerciseId))}</h2>
          <div class="chips">${muscleChipsHtml(ex)}</div>
        </div>
        ${verdictWordHtml(mainV)}
        <div class="verdict-sub">${sentenceFor(mainV)}</div>
        <div class="verdict-today">
          <span class="k">HOY</span>
          <strong>${esc(fmtBest(featured.best, unit))}</strong>
          ${featured.prev ? `<span class="verdict-vs">antes ${esc(fmtBest(featured.prev, unit))}</span>` : ''}
        </div>
        ${mainV !== 'first' ? '<p class="verdict-note">Se considera “igual” si la diferencia es menor al 2 %.</p>' : ''}
        ${extrasHtml(featured, unit)}
        ${featured.isPR ? `<div class="belt-stamp pr-with-mascot"><span class="belt-ico">${ICON.trophy}</span> ${featured.hadPrevPR ? 'NUEVO PR' : 'PR INICIAL'} · ${esc(fmtBest(featured.best, unit))}${mascotHtml('pr', { size: 48 })}</div>` : ''}
        <details class="verdict-details">
          <summary>VER DETALLE NUMÉRICO</summary>
          <div class="verdict-details-body">
            <div class="verdict-compare">
              <div class="cmp-block now">
                <span class="k">HOY</span>
                <strong>${esc(fmtBest(featured.best, unit))}</strong>
              </div>
              ${featured.prev ? `
              <div class="cmp-vs">VS</div>
              <div class="cmp-block prev">
                <span class="k">ÚLTIMA VEZ · ${formatDate(featured.prevDate)}</span>
                <strong>${esc(fmtBest(featured.prev, unit))}</strong>
              </div>` : ''}
            </div>
            ${featured.prev ? `<div class="verdict-deltas">${deltaChips(featured, unit)}</div>` : ''}
            ${featured.prev
              ? `<div class="verdict-e1rm">1RM estimado: <strong>${fmtWeight(featured.best.perf, unit)}</strong> vs ${fmtWeight(featured.prev.perf, unit)}</div>`
              : '<p class="verdict-e1rm">Sin marca anterior para comparar. Desde la próxima vez vas a ver cuánto subiste o bajaste.</p>'}
          </div>
        </details>
      </section>`;
  } else if (mainEntry) {
    heroHtml = `
      <section class="verdict-card v-first">
        <div class="verdict-speedlines" aria-hidden="true"></div>
        <div class="verdict-top">
          <span class="stamp stamp-red">PRINCIPAL</span>
          <span class="verdict-date">${formatDate(session.date)}</span>
        </div>
        <div class="verdict-ex"><h2>${esc(exName(mainEntry.exerciseId))}</h2></div>
        ${verdictWordHtml(null)}
        <div class="verdict-sub">${sentenceFor(null)}</div>
      </section>`;
  }

  root.innerHTML = `
  <section class="page summary-page">
    <div class="page-head">
      <span class="card-kicker">RESULTADO · ${esc(session.templateName)}</span>
      <h1 class="page-title">RESULTADO</h1>
    </div>

    ${firstBanner}
    ${sessionStatsHtml(session, unit)}
    <div class="summary-mascot" aria-hidden="true">${mascotHtml('complete', { size: 100 })}</div>
    ${heroHtml}
    ${othersHtml(others, unit)}

    <div class="summary-actions">
      <a class="btn btn-red btn-xl btn-block" href="#/home">VOLVER AL INICIO</a>
      <a class="btn btn-ghost btn-block" href="#/record">VER MI RÉCORD</a>
    </div>
    <div class="session-notes-wrap">
      <label class="session-notes-label" for="session-notes">NOTAS DEL ENTRENAMIENTO</label>
      <textarea class="session-notes-input" id="session-notes" placeholder="Cómo te sentiste, qué subiste, qué bajaste..." rows="3">${esc(session.notes || '')}</textarea>
    </div>
    <div class="summary-manage">
      <button type="button" class="btn btn-ghost btn-block btn-sm" data-act="edit">${ICON.edit} EDITAR ENTRENAMIENTO</button>
      <button type="button" class="btn btn-danger-ghost btn-block btn-sm" data-act="delete">${ICON.trash} BORRAR ENTRENAMIENTO</button>
    </div>
  </section>`;

  const page = root.querySelector('.summary-page');

  // Guardar notas al salir del campo
  const notesEl = page.querySelector('#session-notes');
  if (notesEl) {
    notesEl.addEventListener('change', () => {
      setSessionNotes(session.id, notesEl.value);
    });
    notesEl.addEventListener('blur', () => {
      setSessionNotes(session.id, notesEl.value);
    });
  }

  page.addEventListener('click', async (ev) => {
    const act = ev.target.closest('[data-act]')?.dataset.act;
    if (act === 'edit') {
      const ok = await confirmDialog({
        title: '¿EDITAR ENTRENAMIENTO?',
        message: 'Vuelve a quedar en curso para que corrijas las series. Si después lo descartás, se borra del historial.',
        confirmText: 'EDITAR',
        cancelText: 'CANCELAR',
        stamp: '✎',
        danger: false,
      });
      if (!ok) return;
      const res = reopenSession(session.id);
      if (res.error) {
        toast(res.error);
        return;
      }
      toast('Entrenamiento en curso. Corregilo y finalizalo de nuevo.');
      go('#/session');
    } else if (act === 'delete') {
      const ok = await confirmDialog({
        title: '¿BORRAR ENTRENAMIENTO?',
        message: 'Se elimina este entrenamiento de tu historial y se recalculan tus PRs y tu balance. No se puede deshacer.',
        confirmText: 'BORRAR',
        cancelText: 'CANCELAR',
        stamp: '✕',
      });
      if (!ok) return;
      const res = deleteSession(session.id);
      if (res.error) {
        toast(res.error);
        return;
      }
      toast('Entrenamiento borrado.');
      go('#/record');
    }
  });
}
