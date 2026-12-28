// Biblioteca de ejercicios (free-exercise-db, CC0) + traducciones de apoyo
import { norm } from './util.js';

const REMOTE_BASE = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/';

export const EX = { list: [], byId: new Map(), loaded: false };

export const MUSCLE_ES = {
  abdominals: 'Abdominales',
  abductors: 'Abductores',
  adductors: 'Aductores',
  biceps: 'Bíceps',
  calves: 'Gemelos',
  chest: 'Pecho',
  forearms: 'Antebrazos',
  glutes: 'Glúteos',
  hamstrings: 'Femorales',
  lats: 'Dorsales',
  'lower back': 'Lumbares',
  'middle back': 'Espalda media',
  neck: 'Cuello',
  quadriceps: 'Cuádriceps',
  shoulders: 'Hombros',
  traps: 'Trapecios',
  triceps: 'Tríceps',
};

export const EQUIP_ES = {
  bands: 'Bandas elásticas',
  barbell: 'Barra',
  'body only': 'Peso corporal',
  cable: 'Polea',
  dumbbell: 'Mancuernas',
  'exercise ball': 'Pelota suiza',
  'e-z curl bar': 'Barra Z',
  'foam roll': 'Foam roller',
  kettlebells: 'Pesas rusas',
  machine: 'Máquina',
  'medicine ball': 'Balón medicinal',
  other: 'Otro',
};

export const LEVEL_ES = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  expert: 'Avanzado',
};

// Grupos para filtros y estado de músculos en Inicio
export const MUSCLE_GROUPS = [
  { key: 'chest', label: 'Pecho', muscles: ['chest'] },
  { key: 'back', label: 'Espalda', muscles: ['lats', 'middle back', 'lower back', 'traps'] },
  { key: 'shoulders', label: 'Hombros', muscles: ['shoulders'] },
  { key: 'biceps', label: 'Bíceps', muscles: ['biceps'] },
  { key: 'triceps', label: 'Tríceps', muscles: ['triceps'] },
  { key: 'legs', label: 'Piernas', muscles: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'] },
  { key: 'core', label: 'Core', muscles: ['abdominals'] },
];

export async function loadExercises() {
  if (EX.loaded) return EX;
  const res = await fetch('data/exercises.json');
  if (!res.ok) throw new Error('No se pudo cargar la biblioteca de ejercicios');
  const arr = await res.json();
  EX.list = arr;
  EX.byId = new Map(arr.map((e) => [e.id, e]));
  EX.loaded = true;
  return EX;
}

export function getExercise(id) {
  return EX.byId.get(id) || null;
}

export function exName(idOrEx) {
  const ex = typeof idOrEx === 'string' ? getExercise(idOrEx) : idOrEx;
  if (!ex) return 'Ejercicio';
  return ex.es || ex.name;
}

export function exMuscleLabels(ex) {
  if (!ex) return [];
  return (ex.primary || []).map((m) => MUSCLE_ES[m] || m);
}

export function exMuscleLabel(ex) {
  return exMuscleLabels(ex).join(' · ');
}

export function exEquipmentLabel(ex) {
  if (!ex) return '';
  return EQUIP_ES[ex.equipment] || ex.equipment || '';
}

export function exImgUrl(exOrId, idx = 0) {
  const ex = typeof exOrId === 'string' ? getExercise(exOrId) : exOrId;
  if (!ex) return null;
  if (ex.curated) return `data/img/${ex.id}/${idx}.jpg`;
  const rel = ex.images && ex.images[idx];
  if (!rel) return null;
  return REMOTE_BASE + rel;
}

export function isCurated(idOrEx) {
  const ex = typeof idOrEx === 'string' ? getExercise(idOrEx) : idOrEx;
  return Boolean(ex && ex.curated);
}

// Grupos musculares (claves de MUSCLE_GROUPS) que trabaja un ejercicio
export function exGroups(ex) {
  if (!ex) return [];
  const primary = ex.primary || [];
  return MUSCLE_GROUPS.filter((g) => primary.some((m) => g.muscles.includes(m))).map((g) => g.key);
}

// Busca por nombre en español o inglés, sin acentos
export function searchExercises(query, groupKey = 'all') {
  const q = norm(query || '').trim();
  let list = EX.list.filter((e) => e.category !== 'stretching' && e.category !== 'cardio');
  if (groupKey && groupKey !== 'all') {
    const g = MUSCLE_GROUPS.find((x) => x.key === groupKey);
    if (g) list = list.filter((e) => (e.primary || []).some((m) => g.muscles.includes(m)));
  }
  if (q) {
    // Varias palabras: todas tienen que aparecer (en español o en inglés), sin importar el orden
    const tokens = q.split(/\s+/).filter(Boolean);
    list = list.filter((e) => {
      const hay = `${norm(exName(e))} ${norm(e.name)}`;
      return tokens.every((t) => hay.includes(t));
    });
  }
  // Curados primero (alfabético por nombre en español), luego el resto por nombre original
  list.sort((a, b) => {
    if (a.curated !== b.curated) return a.curated ? -1 : 1;
    return norm(exName(a)).localeCompare(norm(exName(b)));
  });
  return list;
}

// Todos los músculos primarios de una lista de ejercicios, en etiquetas español únicas
export function musclesOfExercises(exerciseIds) {
  const set = new Set();
  for (const id of exerciseIds) {
    const ex = getExercise(id);
    if (!ex) continue;
    for (const m of ex.primary || []) set.add(MUSCLE_ES[m] || m);
  }
  return [...set];
}
