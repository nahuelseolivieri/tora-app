// RÉCORD: último entrenamiento, PRs, balance explicado, historial y marcas
import {
  getState, getUnit, getRecord, getAllPRs, getLastThree, getPR, getExerciseHistory,
  sessionVolume,
} from '../store.js';
import { exName, getExercise, MUSCLE_ES } from '../exercises.js';
import {
  ICON, verdictChip, deltaChips, fmtBest,
} from '../ui.js';
import { formatDate, relativeDays, esc, plural, fmtDuration, fmtWeight } from '../util.js';
import { mascotHtml } from '../brand.js';

export function render(root) {
  const st = getState();
  const unit = getUnit();
  const rec = getRecord();
  const prs = getAllPRs();
  const sessions = [...st.sessions].sort((a, b) => {
    if ((b.finishedAt || 0) !== (a.finishedAt || 0)) return (b.finishedAt || 0) - (a.finishedAt || 0);
    return (b.date || '').localeCompare(a.date || '');
  });

  if (!sessions.length) {
    root.innerHTML = `
    <section class="page record-page">
      <div class="page-head">
        <span class="card-kicker">TU HISTORIAL</span>
        <h1 class="page-title">RÉCORD</h1>
      </div>
      <div class="card empty-card">
        ${mascotHtml('empty', { size: 100, cls: 'mascot-center' })}
        <div class="empty-stamp">SIN ENTRENAMIENTOS</div>
        <h2>TODAVÍA NO HAY NADA</h2>
        <p>Terminá tu primer entrenamiento y acá vas a ver tus PR, tu balance y tus marcas.</p>
        <a class="btn btn-red btn-xl btn-block" href="#/home">IR AL INICIO</a>
      </div>
    </section>`;
    return;
  }

  const latest = sessions[0];
  const restAll = sessions.slice(1);
  const restVisible = restAll.slice(0, 9);
  const restHidden = restAll.slice(9);
  const latestMain = latest.exercises.find((e) => e.isMain);
  const latestHasBest = latestMain && latestMain.best;
  const latestDur = latest.finishedAt && latest.startedAt
    ? fmtDuration(latest.finishedAt - latest.startedAt)
    : null;
  const latestVol = sessionVolume(latest);

  // Ejercicios con historial, ordenados por aparición más reciente
  const exIds = [];
  for (const s of sessions) {
    for (const e of s.exercises || []) {
      if (e.best && !exIds.includes(e.exerciseId)) exIds.push(e.exerciseId);
    }
  }

  const prRow = (pr) => `<div class="card belt-row">
    <span class="belt-ico">${ICON.trophy}</span>
    <div class="belt-info">
      <strong>${esc(exName(pr.exerciseId))}</strong>
      <small>${esc(fmtBest(pr, unit))} · ${formatDate(pr.date)}</small>
    </div>
  </div>`;

  const topPrs = prs.slice(0, 5);
  const extraPrs = prs.slice(5);

  const marksHtml = exIds.map((exId) => {
    const marks = getLastThree(exId);
    if (!marks.length) return '';
    const pr = getPR(exId);
    const ex = getExercise(exId);
    const last = marks[0];
    const lastWork = (last.sets || []).filter((s) => s.type === 'work');
    const warmCount = (last.sets || []).filter((s) => s.type !== 'work').length;
    const history = getExerciseHistory(exId).slice(0, 5).reverse();
    const maxPerf = Math.max(...history.map((m) => m.best.perf || 0), 0);
    const spark = history.length >= 2 && maxPerf > 0
      ? `<span class="mark-spark" aria-hidden="true">${history.map((m, i) => {
        const pct = Math.max(24, Math.min(100, Math.round(((m.best.perf || 0) / maxPerf) * 100)));
        return `<span class="spark-bar ${i === history.length - 1 ? 'is-last' : ''}" style="height:${pct}%"></span>`;
      }).join('')}</span>`
      : '';

    const lastSetsHtml = lastWork.length ? `<div class="mark-sets">
      <span class="mark-sets-k">SERIES DE LA ÚLTIMA${warmCount ? ` (+${warmCount} APROX)` : ''}</span>
      ${lastWork.map((s, i) => {
        const techs = Array.isArray(s.techniques) ? s.techniques : s.technique ? [s.technique] : [];
        const extras = [];
        if (s.toFailure) extras.push('FALLO');
        for (const t of techs) {
          if (t.type === 'rest_pause') extras.push(`RP +${t.reps}`);
          else if (t.type === 'drop_set') extras.push(`DS ${fmtBest(t, unit)}`);
        }
        return `<span class="mark-set"><em>${i + 1}</em> ${esc(fmtBest(s, unit))}${extras.length ? ` <small>${esc(extras.join(' · '))}</small>` : ''}</span>`;
      }).join('')}
    </div>` : '';

    return `<details class="card mark-details">
      <summary>
        <div class="mark-summary-info">
          <strong>${esc(exName(exId))}</strong>
          <small>${esc(ex ? (ex.primary || []).map((m) => MUSCLE_ES[m] || m).join(' · ') : '')}</small>
        </div>
        <div class="mark-summary-right">
          <span class="mark-last">${esc(fmtBest(last.best, unit))}</span>
          <div class="mark-summary-bottom">
            ${spark}
            ${verdictChip(last.verdict, { small: true })}
          </div>
        </div>
      </summary>
      <div class="mark-body">
        ${marks.map((m, i) => `<div class="mark-row">
          <div class="mark-when">
            <span class="mark-n">${i === 0 ? 'ÚLTIMA' : i === 1 ? 'ANTERIOR' : 'PREVIA'}</span>
            <small>${formatDate(m.date)} · ${esc(m.templateName)}</small>
          </div>
          <div class="mark-value">
            <strong>${esc(fmtBest(m.best, unit))}</strong>
            <div class="mark-flags">${verdictChip(m.verdict, { small: true })} ${deltaChips(m, unit)}</div>
          </div>
        </div>`).join('')}
        ${lastSetsHtml}
        ${pr ? `<div class="mark-pr"><span class="pr-badge">PR</span> ${esc(fmtBest(pr, unit))} <span class="muted">· ${formatDate(pr.date)}</span></div>` : ''}
        <div class="mark-note">Se muestran las últimas 3 marcas. Las anteriores quedan guardadas solo en tu respaldo.</div>
      </div>
    </details>`;
  }).join('');

  const fightRow = (s) => {
    const mainE = s.exercises.find((e) => e.isMain);
    const hasBest = mainE && mainE.best;
    const v = mainE ? mainE.verdict : null;
    const dur = s.finishedAt && s.startedAt ? fmtDuration(s.finishedAt - s.startedAt) : null;
    return `<a class="card fight-row" href="#/summary/${s.id}">
      <div class="fight-date">${formatDate(s.date)}${dur ? ` · ${esc(dur)}` : ''}</div>
      <div class="fight-info">
        <strong>${esc(s.templateName)}</strong>
        <small>${mainE ? esc(exName(mainE.exerciseId)) : 'Sin ejercicio principal'}${hasBest ? ` · ${esc(fmtBest(mainE.best, unit))}` : ''}</small>
      </div>
      ${hasBest ? `<div class="fight-result">${verdictChip(v, { small: true })}</div>` : ''}
    </a>`;
  };

  root.innerHTML = `
  <section class="page record-page">
    <div class="page-head">
      <span class="card-kicker">TU HISTORIAL</span>
      <h1 class="page-title">RÉCORD</h1>
    </div>

    <a class="card latest-card" href="#/summary/${latest.id}">
      <div class="latest-top">
        <span class="latest-kicker">ÚLTIMO ENTRENAMIENTO</span>
        <span class="latest-date">${relativeDays(latest.date)} · ${formatDate(latest.date)}</span>
      </div>
      <h2>${esc(latest.templateName)}</h2>
      ${latestMain ? `<div class="latest-main"><span class="k">PRINCIPAL</span> <strong>${esc(exName(latestMain.exerciseId))}</strong>${latestHasBest ? ` <span class="latest-mark">· ${esc(fmtBest(latestMain.best, unit))}</span>` : ''}</div>` : ''}
      ${latestDur || latestVol.totalKg > 0 ? `<div class="latest-stats">${latestDur ? `<span>${ICON.clock} ${esc(latestDur)}</span>` : ''}${latestVol.totalKg > 0 ? `<span>${ICON.dumbbell} ${fmtWeight(latestVol.totalKg, unit)}</span>` : ''}</div>` : ''}
      <div class="latest-foot">
        ${latestHasBest ? verdictChip(latestMain.verdict) : ''}
        <span class="latest-link">VER RESULTADO ${ICON.chevron}</span>
      </div>
    </a>

    <div class="section-head">
      <h2 class="section-title">TUS PR</h2>
      <span class="section-sub">Tu mejor marca histórica por ejercicio</span>
    </div>
    ${prs.length ? `<div class="belt-list">${topPrs.map(prRow).join('')}</div>
      ${extraPrs.length ? `<details class="card more-prs">
        <summary>VER TODOS LOS PR <span>${prs.length}</span></summary>
        <div class="belt-list more-prs-list">${extraPrs.map(prRow).join('')}</div>
      </details>` : ''}`
      : '<div class="card empty-card small"><p>Todavía no hay PR. Terminá un entrenamiento con al menos una serie hecha.</p></div>'}

    <section class="card fight-record">
      <div class="fight-record-kicker">BALANCE · ${rec.compared} DE ${rec.total} ${plural(rec.total, 'ENTRENAMIENTO CUENTA', 'ENTRENAMIENTOS CUENTAN')}</div>
      <div class="fight-record-nums">
        <div class="fr-cell win"><strong>${rec.wins}</strong><span>↑ MEJORASTE</span></div>
        <div class="fr-cell draw"><strong>${rec.draws}</strong><span>= IGUALASTE</span></div>
        <div class="fr-cell loss"><strong>${rec.losses}</strong><span>↓ BAJASTE</span></div>
      </div>
      <div class="fight-record-foot">Solo cuentan los entrenamientos con una marca anterior en el ejercicio principal. La primera marca es el punto de partida y no suma al balance.</div>
    </section>

    ${restVisible.length ? `
      <div class="section-head">
        <h2 class="section-title">ENTRENAMIENTOS ANTERIORES</h2>
        <span class="section-sub">Tocá uno para ver el resultado</span>
      </div>
      <div class="fight-list">
        ${restVisible.map(fightRow).join('')}
        ${restHidden.length ? `
        <details class="fight-list-more">
          <summary class="btn btn-ghost btn-block btn-sm">VER TODOS · ${restHidden.length} MÁS ${ICON.down}</summary>
          <div class="fight-list-hidden">
            ${restHidden.map(fightRow).join('')}
          </div>
        </details>` : ''}
      </div>` : ''}

    <div class="section-head">
      <h2 class="section-title">MARCAS POR EJERCICIO</h2>
      <span class="section-sub">Tocá un ejercicio para ver sus últimas 3 marcas</span>
    </div>
    <div class="marks-list">
      ${marksHtml}
    </div>
  </section>`;
}
