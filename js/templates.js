// Plantillas clásicas precargadas (editables una vez agregadas)
// Cada ejercicio: [id, esMain?]
import { uid } from './util.js';

export const ISOLATION_IDS = new Set([
  'Barbell_Curl', 'EZ-Bar_Curl', 'Dumbbell_Bicep_Curl', 'Dumbbell_Alternate_Bicep_Curl',
  'Hammer_Curls', 'Preacher_Curl', 'Concentration_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment',
  'Incline_Dumbbell_Curl', 'EZ-Bar_Skullcrusher', 'Lying_Triceps_Press',
  'Triceps_Pushdown_-_Rope_Attachment', 'Triceps_Pushdown', 'Cable_Rope_Overhead_Triceps_Extension',
  'Tricep_Dumbbell_Kickback', 'Face_Pull', 'Side_Lateral_Raise', 'Front_Dumbbell_Raise',
  'Reverse_Flyes', 'Cable_Rear_Delt_Fly', 'Leg_Extensions', 'Lying_Leg_Curls', 'Seated_Leg_Curl',
  'Standing_Calf_Raises', 'Seated_Calf_Raise', 'Crunches', 'Plank', 'Hanging_Leg_Raise',
  'Cable_Crunch', 'Russian_Twist', 'Leg_Pull-In', 'Side_Bridge', 'Decline_Crunch', 'Air_Bike',
  'Dumbbell_Flyes', 'Cable_Crossover', 'Low_Cable_Crossover', 'Butterfly',
  'Bent-Arm_Dumbbell_Pullover', 'Straight-Arm_Pulldown', 'Dumbbell_Shrug', 'Barbell_Shrug',
  'Bench_Dips', 'Upright_Barbell_Row', 'Triceps_Pushdown_-_V-Bar_Attachment',
]);

export function defaultRest(exId, isMain) {
  if (isMain) return 180;
  return ISOLATION_IDS.has(exId) ? 60 : 120;
}

// Plan sugerido: series y reps objetivo. Todo editable después.
export function defaultPlan(exId, isMain) {
  const sets = 3;
  const reps = isMain ? 8 : ISOLATION_IDS.has(exId) ? 12 : 10;
  return { sets, reps };
}

const TORSO = [
  ['Barbell_Bench_Press_-_Medium_Grip', true],
  ['Bent_Over_Barbell_Row'],
  ['Standing_Military_Press'],
  ['Wide-Grip_Lat_Pulldown'],
  ['Dumbbell_Flyes'],
  ['Barbell_Curl'],
  ['Triceps_Pushdown_-_Rope_Attachment'],
];

const PIERNAS = [
  ['Barbell_Squat', true],
  ['Romanian_Deadlift'],
  ['Leg_Press'],
  ['Leg_Extensions'],
  ['Lying_Leg_Curls'],
  ['Standing_Calf_Raises'],
  ['Dumbbell_Lunges'],
];

export const PRESET_GROUPS = [
  {
    key: 'full_body',
    title: 'FULL BODY',
    subtitle: '1 día',
    blurb: 'Cuerpo completo, ideal para ir 3 veces por semana. Siempre la misma rutina. Ejercicio principal: sentadilla.',
    templates: [
      {
        key: 'full_body',
        name: 'Full Body',
        exercises: [
          ['Barbell_Squat', true],
          ['Barbell_Bench_Press_-_Medium_Grip'],
          ['Bent_Over_Barbell_Row'],
          ['Standing_Military_Press'],
          ['Barbell_Curl'],
          ['Triceps_Pushdown_-_Rope_Attachment'],
        ],
      },
    ],
  },
  {
    key: 'torso_pierna',
    title: 'TORSO / PIERNA',
    subtitle: '2 días',
    blurb: 'La división clásica. Día 1: Torso. Día 2: Piernas. Alternás entre las dos. Ejercicios principales: press de banca y sentadilla.',
    templates: [
      { key: 'torso_pierna_torso', name: 'Torso', exercises: TORSO },
      { key: 'torso_pierna_piernas', name: 'Piernas', exercises: PIERNAS },
    ],
  },
  {
    key: 'ppl',
    title: 'PUSH / PULL / LEGS',
    subtitle: '3 días',
    blurb: 'Día 1: Empuje. Día 2: Tirón. Día 3: Piernas. Son 3 rutinas separadas: hacés una por día y rotás. Ejercicios principales: press de banca, remo con barra y sentadilla.',
    templates: [
      {
        key: 'ppl_push',
        name: 'Push — Empuje',
        exercises: [
          ['Barbell_Bench_Press_-_Medium_Grip', true],
          ['Seated_Dumbbell_Press'],
          ['Dumbbell_Flyes'],
          ['Side_Lateral_Raise'],
          ['Triceps_Pushdown_-_Rope_Attachment'],
          ['EZ-Bar_Skullcrusher'],
        ],
      },
      {
        key: 'ppl_pull',
        name: 'Pull — Tirón',
        exercises: [
          ['Bent_Over_Barbell_Row', true],
          ['Pullups'],
          ['Wide-Grip_Lat_Pulldown'],
          ['Seated_Cable_Rows'],
          ['Barbell_Curl'],
          ['Hammer_Curls'],
          ['Face_Pull'],
        ],
      },
      { key: 'ppl_piernas', name: 'Piernas', exercises: PIERNAS },
    ],
  },
  {
    key: 'arnold',
    title: 'ARNOLD SPLIT',
    subtitle: '3 días',
    blurb: 'Día 1: Pecho y Espalda. Día 2: Hombros y Brazos. Día 3: Piernas. Son 3 rutinas separadas, hacés una por día y rotás.',
    templates: [
      {
        key: 'arnold_pecho_espalda',
        name: 'Pecho y Espalda',
        exercises: [
          ['Barbell_Bench_Press_-_Medium_Grip', true],
          ['Dumbbell_Flyes'],
          ['Bent-Arm_Dumbbell_Pullover'],
          ['Pullups'],
          ['Bent_Over_Barbell_Row'],
          ['Wide-Grip_Lat_Pulldown'],
        ],
      },
      {
        key: 'arnold_hombros_brazos',
        name: 'Hombros y Brazos',
        exercises: [
          ['Standing_Military_Press', true],
          ['Side_Lateral_Raise'],
          ['Reverse_Flyes'],
          ['Barbell_Curl'],
          ['Dumbbell_Alternate_Bicep_Curl'],
          ['EZ-Bar_Skullcrusher'],
          ['Triceps_Pushdown_-_Rope_Attachment'],
        ],
      },
      {
        key: 'arnold_piernas',
        name: 'Piernas',
        exercises: [
          ['Barbell_Squat', true],
          ['Romanian_Deadlift'],
          ['Leg_Press'],
          ['Leg_Extensions'],
          ['Lying_Leg_Curls'],
          ['Standing_Calf_Raises'],
        ],
      },
    ],
  },
];

export function templateFromPreset(tpl, groupKey) {
  return {
    id: uid(),
    name: tpl.name,
    presetKey: tpl.key,
    presetGroup: groupKey,
    createdAt: Date.now(),
    exercises: tpl.exercises.map(([exerciseId, isMain]) => {
      const plan = defaultPlan(exerciseId, Boolean(isMain));
      return {
        exerciseId,
        isMain: Boolean(isMain),
        rest: defaultRest(exerciseId, Boolean(isMain)),
        sets: plan.sets,
        reps: plan.reps,
      };
    }),
  };
}
