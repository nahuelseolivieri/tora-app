// Estado de WARSET PR: perfil, rutinas, sesiones, PRs e historial.
// Persistencia local (localStorage). Todo se guarda; la UI muestra solo lo último.
import {
  uid, todayISO, perfOf, roundWarmup,
} from './util.js';
import { PRESET_GROUPS, templateFromPreset, defaultRest, defaultPlan } from './templates.js';
import { getExercise, MUSCLE_GROUPS } from './exercises.js';

const KEY = 'warset_pr_v1';
const REST_OPTIONS = [60, 120, 180];

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function defaultState() {
  return {
    version: 2,
    onboarded: true,
    profile: {
      unit: 'kg',
      sound: true,
      vibration: true,
      sessionHelpSeen: false,
    },
    templates: [],
    sessions: [],
    prs: {},
    activeSession: null,
  };
}

function normalizeTemplateExercise(te) {
  const exId = te.exerciseId;
  const isMain = Boolean(te.isMain);
  const plan = defaultPlan(exId, isMain);
  const rest = REST_OPTIONS.includes(Number(te.rest)) ? Number(te.rest) : defaultRest(exId, isMain);
  return {
    ...te,
    isMain,
    rest,
    sets: clampInt(te.sets, 1, 10, plan.sets),
    reps: clampInt(te.reps, 1, 50, plan.reps),
  };
}

function cleanTechniques(set) {
  const raw = Array.isArray(set.techniques)
    ? set.techniques
    : set.technique ? [set.technique] : [];
  return raw.filter(Boolean).map((t) => ({ ...t }));
}

function normalizeActiveSet(s) {
  const type = ['work', 'warmup50', 'warmup80'].includes(s.type) ? s.type : 'work';
  return {
    ...s,
    id: s.id || uid(),
    type,
    toFailure: Boolean(s.toFailure),
    weightKg: s.weightKg == null || s.weightKg === '' ? null : Number(s.weightKg),
    reps: s.reps == null || s.reps === '' ? null : Number(s.reps),
    done: Boolean(s.done),
    techniques: cleanTechniques(s),
  };
}

function normalizeActiveSession(a) {
  if (!a || typeof a !== 'object') return null;
  const exercises = (Array.isArray(a.exercises) ? a.exercises : []).map((ex) => {
    let sets = (Array.isArray(ex.sets) ? ex.sets : []).map(normalizeActiveSet);
    const workCount = sets.filter((s) => s.type === 'work').length;
    const targetSets = ex.targetSets != null
      ? clampInt(ex.targetSets, 1, 10, Math.max(1, workCount))
      : Math.max(1, workCount || 1);
    const targetReps = ex.targetReps != null ? clampInt(ex.targetReps, 1, 50, 10) : null;
    if (!sets.length) {
      sets = [{
        id: uid(),
        type: 'work',
        toFailure: false,
        weightKg: null,
        reps: targetReps,
        done: false,
        techniques: [],
      }];
    }
    const isMain = Boolean(ex.isMain);
    return {
      ...ex,
      isMain,
      rest: REST_OPTIONS.includes(Number(ex.rest)) ? Number(ex.rest) : defaultRest(ex.exerciseId, isMain),
      targetSets,
      targetReps,
      sets,
    };
  });
  return {
    ...a,
    id: a.id || uid(),
    templateId: a.templateId || null,
    templateName: a.templateName || 'Entrenamiento',
    date: a.date || todayISO(),
    startedAt: a.startedAt || Date.now(),
    exercises,
  };
}

function buildState(parsed) {
  const base = defaultState();
  const source = parsed && typeof parsed === 'object' ? parsed : {};
  const templates = (Array.isArray(source.templates) ? source.templates : []).map((t) => ({
    ...t,
    exercises: (Array.isArray(t.exercises) ? t.exercises : []).map(normalizeTemplateExercise),
  }));
  const sessions = (Array.isArray(source.sessions) ? source.sessions : []).map((s) => ({
    ...s,
    exercises: (Array.isArray(s.exercises) ? s.exercises : []).map((e) => ({
      ...e,
      isMain: Boolean(e.isMain),
      sets: Array.isArray(e.sets) ? e.sets : [],
    })),
  }));
  const st = {
    ...base,
    ...source,
    version: 2,
    onboarded: true,
    profile: { ...base.profile, ...(source.profile || {}) },
    templates,
    sessions,
    prs: source.prs && typeof source.prs === 'object' ? source.prs : {},
    activeSession: normalizeActiveSession(source.activeSession),
  };
  return st;
}

let state = defaultState();

function saveState() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    console.error('WARSET: no se pudo guardar', err);
  }
}

function recomputeDerivedState() {
  const chronological = state.sessions
    .map((s, index) => ({ s, index }))
    .sort((a, b) => {
      const fa = a.s.finishedAt || a.s.startedAt || 0;
      const fb = b.s.finishedAt || b.s.startedAt || 0;
      if (fa !== fb) return fa - fb;
      const d = String(a.s.date || '').localeCompare(String(b.s.date || ''));
      return d !== 0 ? d : a.index - b.index;
    });

  const prs = {};
  const lastByEx = new Map();

  for (const { s } of chronological) {
    for (const entry of s.exercises || []) {
      const computed = bestWorkSet(entry.sets);
      const fallbackBest = entry.best && Number.isFinite(Number(entry.best.perf))
        ? {
          weightKg: Number(entry.best.weightKg) || 0,
          reps: Number(entry.best.reps) || 0,
          perf: Number(entry.best.perf) || 0,
        }
        : null;
      const best = computed || fallbackBest;

      if (!best) {
        entry.best = null;
        entry.verdict = null;
        entry.deltaWeightKg = null;
        entry.deltaReps = null;
        entry.ratio = null;
        entry.prev = null;
        entry.prevDate = null;
        entry.isPR = false;
        entry.hadPrevPR = Boolean(prs[entry.exerciseId]);
        continue;
      }

      const prevMark = lastByEx.get(entry.exerciseId) || null;
      const prev = prevMark?.best || null;
      let verdict = 'first';
      let deltaWeightKg = null;
      let deltaReps = null;
      let ratio = null;

      if (prev) {
        ratio = prev.perf > 0 ? best.perf / prev.perf : 1;
        if (best.perf > prev.perf * 1.02) verdict = 'win';
        else if (best.perf < prev.perf * 0.98) verdict = 'loss';
        else verdict = 'draw';
        deltaWeightKg = best.weightKg - prev.weightKg;
        deltaReps = best.reps - prev.reps;
      }

      const oldPR = prs[entry.exerciseId] || null;
      const isPR = !oldPR || best.perf > oldPR.perf;
      if (isPR) {
        prs[entry.exerciseId] = {
          weightKg: best.weightKg,
          reps: best.reps,
          perf: best.perf,
          date: s.date,
          sessionId: s.id,
        };
      }

      entry.best = { weightKg: best.weightKg, reps: best.reps, perf: best.perf };
      entry.verdict = verdict;
      entry.deltaWeightKg = deltaWeightKg;
      entry.deltaReps = deltaReps;
      entry.ratio = ratio;
      entry.prev = prev ? { ...prev } : null;
      entry.prevDate = prevMark?.date || null;
      entry.isPR = isPR;
      entry.hadPrevPR = Boolean(oldPR);

      lastByEx.set(entry.exerciseId, { best: entry.best, date: s.date, sessionId: s.id });
    }

    const mainEntry = (s.exercises || []).find((e) => e.isMain);
    s.mainVerdict = mainEntry && ['win', 'draw', 'loss'].includes(mainEntry.verdict)
      ? mainEntry.verdict
      : null;
  }

  state.prs = prs;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    state = buildState(parsed);
    recomputeDerivedState();
  } catch (err) {
    console.warn('WARSET: estado corrupto, se reinicia', err);
    state = defaultState();
  }
  return state;
}

export { saveState as save };

export function getState() {
  return state;
}

export function getUnit() {
  return state.profile.unit === 'lb' ? 'lb' : 'kg';
}

// ---------- Perfil / onboarding / backup ----------
export function updateProfile(patch) {
  state.profile = { ...state.profile, ...patch };
  saveState();
}

export function completeOnboarding() {
  state.onboarded = true;
  saveState();
}

export function resetAll() {
  state = defaultState();
  try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
  saveState();
}

export function exportData() {
  return JSON.stringify(state, null, 2);
}

export function importData(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.templates) || !Array.isArray(obj.sessions)) {
    return { ok: false, error: 'El archivo no parece un backup de WARSET PR.' };
  }
  state = buildState(obj);
  recomputeDerivedState();
  saveState();
  return { ok: true };
}

// ---------- Plantillas ----------
export function getTemplate(id) {
  return state.templates.find((t) => t.id === id) || null;
}

export function hasPresetGroup(groupKey) {
  const group = PRESET_GROUPS.find((g) => g.key === groupKey);
  if (!group) return false;
  return group.templates.every((t) => state.templates.some((x) => x.presetKey === t.key));
}

export function addPresetGroup(groupKey) {
  const group = PRESET_GROUPS.find((g) => g.key === groupKey);
  if (!group) return [];
  const added = [];
  for (const tpl of group.templates) {
    if (state.templates.some((x) => x.presetKey === tpl.key)) continue;
    const t = templateFromPreset(tpl, groupKey);
    state.templates.push(t);
    added.push(t);
  }
  saveState();
  return added;
}

export function createTemplate(name = 'NUEVA RUTINA') {
  const t = {
    id: uid(),
    name,
    presetKey: null,
    presetGroup: null,
    createdAt: Date.now(),
    exercises: [],
  };
  state.templates.push(t);
  saveState();
  return t;
}

export function renameTemplate(id, name) {
  const t = getTemplate(id);
  if (!t) return;
  const clean = String(name || '').trim().slice(0, 40);
  t.name = clean || 'SIN NOMBRE';
  saveState();
}

export function deleteTemplate(id) {
  state.templates = state.templates.filter((t) => t.id !== id);
  saveState();
}

export function addExerciseToTemplate(templateId, exerciseId) {
  const t = getTemplate(templateId);
  if (!t) return { ok: false };
  if (t.exercises.some((e) => e.exerciseId === exerciseId)) return { ok: false, error: 'Ese ejercicio ya está en la rutina.' };
  const hasMain = t.exercises.some((e) => e.isMain);
  const isMain = !hasMain;
  const plan = defaultPlan(exerciseId, isMain);
  t.exercises.push({
    exerciseId,
    isMain,
    rest: defaultRest(exerciseId, isMain),
    sets: plan.sets,
    reps: plan.reps,
  });
  saveState();
  return { ok: true };
}

export function removeExerciseFromTemplate(templateId, exerciseId) {
  const t = getTemplate(templateId);
  if (!t) return;
  const wasMain = t.exercises.find((e) => e.exerciseId === exerciseId)?.isMain;
  t.exercises = t.exercises.filter((e) => e.exerciseId !== exerciseId);
  if (wasMain && t.exercises.length && !t.exercises.some((e) => e.isMain)) {
    t.exercises[0].isMain = true;
    t.exercises[0].rest = 180;
  }
  saveState();
}

export function setMainExercise(templateId, exerciseId) {
  const t = getTemplate(templateId);
  if (!t) return;
  for (const e of t.exercises) {
    const isMain = e.exerciseId === exerciseId;
    if (isMain && !e.isMain) {
      e.isMain = true;
      e.rest = 180;
    } else {
      e.isMain = false;
    }
  }
  saveState();
}

export function setExerciseRest(templateId, exerciseId, rest) {
  const t = getTemplate(templateId);
  if (!t) return;
  const e = t.exercises.find((x) => x.exerciseId === exerciseId);
  if (!e) return;
  if (!REST_OPTIONS.includes(Number(rest))) return;
  e.rest = Number(rest);
  saveState();
}

export function updateTemplateExercisePlan(templateId, exerciseId, patch = {}) {
  const t = getTemplate(templateId);
  if (!t) return null;
  const e = t.exercises.find((x) => x.exerciseId === exerciseId);
  if (!e) return null;
  if (patch.sets != null) e.sets = clampInt(patch.sets, 1, 10, e.sets || 3);
  if (patch.reps != null) e.reps = clampInt(patch.reps, 1, 50, e.reps || 10);
  saveState();
  return e;
}

export function moveExercise(templateId, exerciseId, dir) {
  const t = getTemplate(templateId);
  if (!t) return;
  const idx = t.exercises.findIndex((e) => e.exerciseId === exerciseId);
  if (idx < 0) return;
  const target = idx + dir;
  if (target < 0 || target >= t.exercises.length) return;
  const [item] = t.exercises.splice(idx, 1);
  t.exercises.splice(target, 0, item);
  saveState();
}

// ---------- Historial y marcas ----------
export function bestWorkSet(sets) {
  let best = null;
  for (const s of sets || []) {
    if (s.type !== 'work' || s.done === false) continue;
    const reps = Number(s.reps) || 0;
    if (reps <= 0) continue;
    const weightKg = Number(s.weightKg) || 0;
    const perf = perfOf(weightKg, reps);
    if (
      !best ||
      perf > best.perf ||
      (perf === best.perf && (weightKg > best.weightKg || (weightKg === best.weightKg && reps > best.reps)))
    ) {
      best = { weightKg, reps, perf };
    }
  }
  return best;
}

export function hasAnyCompletedWork(sets) {
  return Boolean(bestWorkSet(sets));
}

// Calcula el volumen total (tonelaje) de una sesión finalizada.
// Devuelve { totalKg, bodyweightReps } separando ejercicios con y sin barra.
export function sessionVolume(session) {
  let totalKg = 0;
  let bodyweightReps = 0;
  for (const ex of session?.exercises || []) {
    for (const s of ex.sets || []) {
      if (s.type !== 'work' || !s.done) continue;
      const reps = Number(s.reps) || 0;
      const weightKg = Number(s.weightKg) || 0;
      if (reps <= 0) continue;
      if (weightKg > 0) {
        totalKg += weightKg * reps;
      } else {
        bodyweightReps += reps;
      }
    }
  }
  return { totalKg, bodyweightReps };
}

// Historial completo por ejercicio, ordenado del más reciente al más viejo
export function getExerciseHistory(exId) {
  const out = [];
  for (const s of state.sessions) {
    const entry = (s.exercises || []).find((e) => e.exerciseId === exId);
    if (!entry) continue;
    const best = bestWorkSet(entry.sets) || entry.best;
    if (!best) continue;
    out.push({
      sessionId: s.id,
      date: s.date,
      finishedAt: s.finishedAt || 0,
      templateName: s.templateName,
      templateId: s.templateId,
      best,
      verdict: entry.verdict || null,
      deltaWeightKg: entry.deltaWeightKg ?? null,
      deltaReps: entry.deltaReps ?? null,
      isPR: Boolean(entry.isPR),
      sets: entry.sets || [],
    });
  }
  out.sort((a, b) => {
    if ((b.finishedAt || 0) !== (a.finishedAt || 0)) return (b.finishedAt || 0) - (a.finishedAt || 0);
    return b.date < a.date ? -1 : b.date > a.date ? 1 : 0;
  });
  return out;
}

export function getLastMark(exId) {
  return getExerciseHistory(exId)[0] || null;
}

export function getLastThree(exId) {
  return getExerciseHistory(exId).slice(0, 3);
}

export function getPR(exId) {
  return state.prs[exId] || null;
}

export function getAllPRs() {
  return Object.entries(state.prs)
    .map(([exerciseId, pr]) => ({ exerciseId, ...pr }))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

export function getSession(id) {
  return state.sessions.find((s) => s.id === id) || null;
}

// Ejercicios usados recientemente (primero historial, luego rutinas)
export function getRecentExerciseIds(limit = 8) {
  const seen = [];
  const push = (id) => {
    if (id && !seen.includes(id)) seen.push(id);
  };
  const sessions = [...state.sessions].sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
  for (const s of sessions) {
    for (const e of s.exercises || []) {
      if (e.best) push(e.exerciseId);
    }
  }
  for (const t of state.templates) {
    for (const e of t.exercises || []) push(e.exerciseId);
  }
  return seen.slice(0, limit);
}

// Balance del ejercicio principal: mejoraste / igualaste / bajaste
export function getRecord() {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const s of state.sessions) {
    if (s.mainVerdict === 'win') wins++;
    else if (s.mainVerdict === 'draw') draws++;
    else if (s.mainVerdict === 'loss') losses++;
  }
  return {
    wins,
    draws,
    losses,
    compared: wins + draws + losses,
    total: state.sessions.length,
  };
}

export function getMuscleStatus() {
  const res = MUSCLE_GROUPS.map((g) => ({ key: g.key, label: g.label, muscles: g.muscles, date: null }));
  const sessions = [...state.sessions].sort((a, b) => (b.finishedAt || 0) - (a.finishedAt || 0));
  for (const s of sessions) {
    for (const entry of s.exercises || []) {
      if (!entry.best && !bestWorkSet(entry.sets)) continue;
      const ex = getExercise(entry.exerciseId);
      if (!ex) continue;
      const primary = ex.primary || [];
      for (const g of res) {
        if (g.date) continue;
        if (primary.some((m) => g.muscles.includes(m))) g.date = s.date;
      }
    }
  }
  return res;
}

// ---------- Sugerencia de rutina ----------
export function getTemplateLast(templateId) {
  let latest = null;
  for (const s of state.sessions) {
    if (s.templateId !== templateId) continue;
    if (!latest || (s.finishedAt || 0) > (latest.finishedAt || 0)) latest = s;
  }
  return latest;
}

export function getSuggestedTemplates() {
  const list = state.templates.map((t) => ({ template: t, last: getTemplateLast(t.id) }));
  list.sort((a, b) => {
    if (!a.last && !b.last) return 0;
    if (!a.last) return -1;
    if (!b.last) return 1;
    return (a.last.finishedAt || 0) - (b.last.finishedAt || 0);
  });
  return list;
}

// ---------- Sesión activa ----------
export function getActiveSession() {
  return state.activeSession;
}

export function startSession(templateId, { force = false } = {}) {
  const t = getTemplate(templateId);
  if (!t) return { error: 'No existe la rutina.' };
  if (!t.exercises.length) return { error: 'La rutina no tiene ejercicios.' };
  if (state.activeSession && !force) return { error: 'active' };

  const exercises = t.exercises.map((te) => {
    const last = getLastMark(te.exerciseId);
    const prev = last?.best || null;
    const targetSets = clampInt(te.sets, 1, 10, defaultPlan(te.exerciseId, te.isMain).sets);
    const targetReps = clampInt(te.reps, 1, 50, defaultPlan(te.exerciseId, te.isMain).reps);
    const workSets = [];
    for (let i = 0; i < targetSets; i += 1) {
      workSets.push({
        id: uid(),
        type: 'work',
        toFailure: false,
        weightKg: i === 0 && prev ? prev.weightKg : null,
        reps: i === 0 ? (prev ? prev.reps : targetReps) : null,
        done: false,
        techniques: [],
      });
    }
    return {
      exerciseId: te.exerciseId,
      isMain: Boolean(te.isMain),
      rest: REST_OPTIONS.includes(Number(te.rest)) ? Number(te.rest) : defaultRest(te.exerciseId, te.isMain),
      targetSets,
      targetReps,
      sets: workSets,
    };
  });

  state.activeSession = {
    id: uid(),
    templateId: t.id,
    templateName: t.name,
    date: todayISO(),
    startedAt: Date.now(),
    exercises,
  };
  saveState();
  return { session: state.activeSession };
}

export function findActiveExercise(session, exId) {
  return (session?.exercises || []).find((e) => e.exerciseId === exId) || null;
}

function referenceWeight(session, exId) {
  const ex = findActiveExercise(session, exId);
  if (ex) {
    let w = 0;
    for (const s of ex.sets) {
      if (s.type === 'work' && Number(s.weightKg) > w) w = Number(s.weightKg);
    }
    if (w > 0) return w;
  }
  const last = getLastMark(exId);
  if (last?.best?.weightKg > 0) return last.best.weightKg;
  return 0;
}

export function addSet(session, exId, type = 'work') {
  const ex = findActiveExercise(session, exId);
  if (!ex) return null;
  let set;
  if (type === 'warmup50' || type === 'warmup80') {
    const pct = type === 'warmup50' ? 0.5 : 0.8;
    const ref = referenceWeight(session, exId);
    const weightKg = ref > 0 ? roundWarmup(ref * pct, getUnit()) : null;
    set = {
      id: uid(),
      type,
      toFailure: false,
      weightKg,
      reps: type === 'warmup50' ? 8 : 5,
      done: false,
      techniques: [],
    };
  } else {
    let weightKg = null;
    let reps = null;
    const workSets = ex.sets.filter((s) => s.type === 'work');
    if (workSets.length) {
      const lastSet = workSets[workSets.length - 1];
      weightKg = lastSet.weightKg;
      reps = lastSet.reps;
    } else {
      const last = getLastMark(exId);
      if (last?.best) {
        weightKg = last.best.weightKg;
        reps = last.best.reps;
      }
    }
    set = { id: uid(), type: 'work', toFailure: false, weightKg, reps, done: false, techniques: [] };
  }
  ex.sets.push(set);
  saveState();
  return set;
}

export function removeSet(session, exId, setId) {
  const ex = findActiveExercise(session, exId);
  if (!ex) return;
  ex.sets = ex.sets.filter((s) => s.id !== setId);
  saveState();
}

export function setSetField(session, exId, setId, field, value) {
  const ex = findActiveExercise(session, exId);
  const set = ex?.sets.find((s) => s.id === setId);
  if (!set) return;
  if (field === 'weightKg' || field === 'reps') {
    set[field] = value == null || Number.isNaN(Number(value)) ? null : Number(value);
    saveState();
  }
}

export function setActiveRest(session, exId, rest) {
  if (!REST_OPTIONS.includes(Number(rest))) return false;
  const ex = findActiveExercise(session, exId);
  if (!ex) return false;
  ex.rest = Number(rest);
  // Si la sesión viene de una rutina, también guardamos el cambio para la próxima.
  const t = session.templateId ? getTemplate(session.templateId) : null;
  const te = t?.exercises.find((x) => x.exerciseId === exId);
  if (te) te.rest = Number(rest);
  saveState();
  return true;
}

export function toggleDone(session, exId, setId) {
  const ex = findActiveExercise(session, exId);
  const set = ex?.sets.find((s) => s.id === setId);
  if (!ex || !set) return { ok: false };
  if (!set.done) {
    if (!(Number(set.reps) > 0)) return { ok: false, error: 'Cargá las repeticiones antes de marcar la serie.' };
    set.done = true;
    let filledNextId = null;
    if (set.type === 'work') {
      const work = ex.sets.filter((s) => s.type === 'work');
      const idx = work.findIndex((s) => s.id === set.id);
      const next = work.slice(idx + 1).find((s) => !s.done);
      if (next) {
        if (next.weightKg == null || next.weightKg === '') next.weightKg = set.weightKg;
        if (next.reps == null || next.reps === '' || Number(next.reps) === 0) next.reps = set.reps;
        filledNextId = next.id;
      }
    }
    saveState();
    return {
      ok: true,
      justDone: true,
      startRest: set.type === 'work',
      rest: ex.rest || 120,
      set: { ...set },
      filledNextId,
    };
  }
  set.done = false;
  saveState();
  return { ok: true, justDone: false };
}

export function toggleFailure(session, exId, setId) {
  const ex = findActiveExercise(session, exId);
  const set = ex?.sets.find((s) => s.id === setId);
  if (!set || set.type !== 'work') return;
  set.toFailure = !set.toFailure;
  saveState();
}

export function setTechnique(session, exId, setId, technique) {
  const ex = findActiveExercise(session, exId);
  const set = ex?.sets.find((s) => s.id === setId);
  if (!set || set.type !== 'work') return;
  if (!Array.isArray(set.techniques)) set.techniques = cleanTechniques(set);
  delete set.technique;
  const idx = set.techniques.findIndex((t) => t.type === technique.type);
  if (idx >= 0) set.techniques[idx] = technique;
  else set.techniques.push(technique);
  saveState();
}

export function clearTechnique(session, exId, setId, type = null) {
  const ex = findActiveExercise(session, exId);
  const set = ex?.sets.find((s) => s.id === setId);
  if (!set || set.type !== 'work') return;
  if (!Array.isArray(set.techniques)) set.techniques = cleanTechniques(set);
  delete set.technique;
  if (type) set.techniques = set.techniques.filter((t) => t.type !== type);
  else set.techniques = [];
  saveState();
}

export function discardActiveSession() {
  state.activeSession = null;
  saveState();
}

// Cierra la sesión: reconstruye veredictos, PRs y la guarda en el historial.
export function finalizeActiveSession() {
  const a = state.activeSession;
  if (!a) return { error: 'No hay un entrenamiento en curso.' };
  const hasAny = a.exercises.some((ex) => bestWorkSet(ex.sets));
  if (!hasAny) return { error: 'Marcá al menos una serie de trabajo para finalizar.' };

  const now = Date.now();
  const record = {
    id: a.id,
    templateId: a.templateId,
    templateName: a.templateName,
    date: a.date,
    startedAt: a.startedAt,
    finishedAt: now,
    exercises: a.exercises.map((ex) => {
      const cleanSets = (ex.sets || [])
        .filter((s) => s.done && Number(s.reps) > 0)
        .map((s) => ({
          type: s.type,
          done: true,
          toFailure: Boolean(s.toFailure),
          weightKg: Number(s.weightKg) || 0,
          reps: Number(s.reps) || 0,
          techniques: cleanTechniques(s),
        }));
      return {
        exerciseId: ex.exerciseId,
        isMain: Boolean(ex.isMain),
        rest: REST_OPTIONS.includes(Number(ex.rest)) ? Number(ex.rest) : defaultRest(ex.exerciseId, ex.isMain),
        targetSets: clampInt(ex.targetSets, 1, 10, Math.max(1, (ex.sets || []).filter((s) => s.type === 'work').length)),
        targetReps: clampInt(ex.targetReps, 1, 50, defaultPlan(ex.exerciseId, ex.isMain).reps),
        sets: cleanSets,
      };
    }),
  };

  state.sessions.push(record);
  state.activeSession = null;
  recomputeDerivedState();
  saveState();
  const saved = state.sessions.find((s) => s.id === record.id) || record;
  return { session: saved };
}

// Vuelve a poner un entrenamiento guardado en curso para corregirlo.
export function reopenSession(sessionId) {
  if (state.activeSession) {
    return { error: 'Ya tenés un entrenamiento en curso. Terminalo o descartalo antes de editar otro.' };
  }
  const idx = state.sessions.findIndex((s) => s.id === sessionId);
  if (idx < 0) return { error: 'No se encontró el entrenamiento.' };
  const s = state.sessions[idx];
  const tpl = s.templateId ? getTemplate(s.templateId) : null;

  const exercises = (s.exercises || []).map((e) => {
    const te = tpl?.exercises.find((x) => x.exerciseId === e.exerciseId);
    const fallbackPlan = defaultPlan(e.exerciseId, e.isMain);
    const plan = {
      sets: clampInt(e.targetSets ?? te?.sets, 1, 10, fallbackPlan.sets),
      reps: clampInt(e.targetReps ?? te?.reps, 1, 50, fallbackPlan.reps),
    };
    const rest = REST_OPTIONS.includes(Number(e.rest))
      ? Number(e.rest)
      : REST_OPTIONS.includes(Number(te?.rest))
        ? Number(te.rest)
        : defaultRest(e.exerciseId, e.isMain);
    const sets = (e.sets || []).map((set) => ({
      id: uid(),
      type: set.type || 'work',
      toFailure: Boolean(set.toFailure),
      weightKg: set.weightKg == null ? null : Number(set.weightKg),
      reps: set.reps == null ? null : Number(set.reps),
      done: true,
      techniques: cleanTechniques(set),
    }));
    // Si se finalizó antes de tiempo, al reabrirlo recuperamos las series del plan que faltaban
    const workSets = sets.filter((x) => x.type === 'work');
    const lastWork = workSets[workSets.length - 1] || null;
    const prevBest = getLastMark(e.exerciseId)?.best || null;
    const fill = lastWork || prevBest;
    for (let i = workSets.length; i < plan.sets; i += 1) {
      sets.push({
        id: uid(),
        type: 'work',
        toFailure: false,
        weightKg: fill ? fill.weightKg : null,
        reps: fill ? fill.reps : plan.reps,
        done: false,
        techniques: [],
      });
    }
    return {
      exerciseId: e.exerciseId,
      isMain: Boolean(e.isMain),
      rest,
      targetSets: plan.sets,
      targetReps: plan.reps,
      sets,
    };
  });

  state.sessions.splice(idx, 1);
  recomputeDerivedState();
  state.activeSession = {
    id: s.id,
    templateId: s.templateId,
    templateName: s.templateName,
    date: s.date,
    startedAt: s.startedAt || Date.now(),
    reopened: true,
    exercises,
  };
  saveState();
  return { ok: true };
}

// Borra un entrenamiento guardado y recalcula PRs y balance.
export function deleteSession(sessionId) {
  const idx = state.sessions.findIndex((s) => s.id === sessionId);
  if (idx < 0) return { error: 'No se encontró el entrenamiento.' };
  state.sessions.splice(idx, 1);
  recomputeDerivedState();
  saveState();
  return { ok: true };
}

// Renombra el grupo de un conjunto de templates (renombra el programa).
export function renameGroup(oldKey, newKey) {
  const clean = String(newKey || '').trim().slice(0, 40) || oldKey;
  for (const t of state.templates) {
    if (t.presetGroup === oldKey) t.presetGroup = clean;
  }
  saveState();
  return clean;
}

// Agrega un día vacío a un programa existente.
export function addDayToProgram(groupKey, dayName) {
  const existing = state.templates.filter((t) => t.presetGroup === groupKey);
  const order = existing.length;
  const t = {
    id: uid(),
    name: String(dayName || `Día ${order + 1}`).trim().slice(0, 40),
    presetKey: null,
    presetGroup: groupKey,
    groupOrder: order,
    createdAt: Date.now(),
    exercises: [],
  };
  state.templates.push(t);
  saveState();
  return t;
}

// ---------- Notas de entrenamiento ----------

// Guarda una nota de texto libre en un entrenamiento finalizado.
export function setSessionNotes(sessionId, notes) {
  const s = state.sessions.find((x) => x.id === sessionId);
  if (!s) return;
  s.notes = String(notes || '').trim().slice(0, 500);
  saveState();
}

// ---------- Exportar / importar rutina individual ----------

// Exporta una rutina como JSON para compartir con un amigo.
export function exportTemplate(id) {
  const t = getTemplate(id);
  if (!t) return null;
  return JSON.stringify({
    toraRoutine: true,
    version: 1,
    name: t.name,
    exercises: t.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      isMain: e.isMain,
      rest: e.rest,
      sets: e.sets,
      reps: e.reps,
    })),
  }, null, 2);
}

// Importa una rutina desde un JSON exportado con exportTemplate().
export function importTemplate(obj) {
  if (!obj || !obj.toraRoutine || !Array.isArray(obj.exercises)) {
    return { ok: false, error: 'El archivo no es una rutina de TORA.' };
  }
  const name = String(obj.name || 'RUTINA IMPORTADA').trim().slice(0, 40) || 'RUTINA IMPORTADA';
  const exercises = [];
  for (const e of obj.exercises) {
    if (!e.exerciseId || typeof e.exerciseId !== 'string') continue;
    exercises.push({
      exerciseId: e.exerciseId,
      isMain: Boolean(e.isMain),
      rest: [60, 120, 180].includes(Number(e.rest)) ? Number(e.rest) : 120,
      sets: clampInt(e.sets, 1, 10, 3),
      reps: clampInt(e.reps, 1, 50, 10),
    });
  }
  if (!exercises.length) {
    return { ok: false, error: 'La rutina no tiene ejercicios válidos.' };
  }
  if (!exercises.some((e) => e.isMain)) exercises[0].isMain = true;
  const t = {
    id: uid(),
    name,
    presetKey: null,
    presetGroup: null,
    createdAt: Date.now(),
    exercises,
  };
  state.templates.push(t);
  saveState();
  return { ok: true, template: t };
}

// Para pruebas / debug desde consola
export function _debugState() {
  return state;
}
