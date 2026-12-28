// scripts/translate-exercises.mjs
// Aplica traducciones: primero mapa exacto, luego sustitución por patrones.
// Uso: node scripts/translate-exercises.mjs
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EX_FILE = join(ROOT, 'data', 'exercises.json');
const TR_FILE = join(ROOT, 'data', 'translations.json');

const exercises = JSON.parse(readFileSync(EX_FILE, 'utf8'));
const exact = JSON.parse(readFileSync(TR_FILE, 'utf8'));

// Patrones de sustitución (orden importa: más específicos primero)
const PATTERNS = [
  // Equipamiento
  [/\bWith Bands?\b/gi, 'con bandas'],
  [/\bWith Chains\b/gi, 'con cadenas'],
  [/\bEZ[- ]Bar\b/gi, 'barra Z'],
  [/\bBarbell\b/gi, 'con barra'],
  [/\bDumbbells?\b/gi, 'con mancuernas'],
  [/\bKettlebells?\b/gi, 'con pesa rusa'],
  [/\bCable\b/gi, 'en polea'],
  [/\bMachine\b/gi, 'en máquina'],
  [/\bBands?\b/gi, 'con banda'],
  [/\bBodyweight\b/gi, 'peso corporal'],
  [/\bRope Attachment\b/gi, 'cuerda'],
  [/\bV[- ]Bar Attachment\b/gi, 'barra V'],
  // Movimientos compuestos (antes que palabras sueltas)
  [/\bBench Press\b/gi, 'press de banca'],
  [/\bHip Thrust\b/gi, 'hip thrust'],
  [/\bGlute Bridge\b/gi, 'puente de glúteos'],
  [/\bLat Pulldown\b/gi, 'jalón al pecho'],
  [/\bPull[- ]Down\b/gi, 'jalón'],
  [/\bUpright Row\b/gi, 'remo al cuello'],
  [/\bDeadlift\b/gi, 'peso muerto'],
  [/\bRomanian\b/gi, 'rumano'],
  [/\bPull[- ]Through\b/gi, 'pull-through'],
  [/\bPull[- ]Up\b/gi, 'dominadas'],
  [/\bPull[- ]Ups?\b/gi, 'dominadas'],
  [/\bPullups?\b/gi, 'dominadas'],
  [/\bChin[- ]Up\b/gi, 'dominadas supinas'],
  [/\bPush[- ]Up\b/gi, 'flexión'],
  [/\bPushups?\b/gi, 'flexiones'],
  [/\bPush Press\b/gi, 'push press'],
  [/\bHigh Pull\b/gi, 'jalón alto'],
  [/\bPower Clean\b/gi, 'cargada de potencia'],
  [/\bHang Clean\b/gi, 'cargada desde colgado'],
  [/\bHang Snatch\b/gi, 'arrancada desde colgado'],
  [/\bPower Snatch\b/gi, 'arrancada de potencia'],
  [/\bGood Morning\b/gi, 'buenos días'],
  [/\bHip Hinge\b/gi, 'bisagra de cadera'],
  [/\bFarmers? Walk\b/gi, 'caminata del granjero'],
  [/\bWalking Lunge\b/gi, 'estocadas caminando'],
  [/\bReverse Lunge\b/gi, 'estocada inversa'],
  [/\bLunge\b/gi, 'estocada'],
  [/\bLunges\b/gi, 'estocadas'],
  [/\bSquat\b/gi, 'sentadilla'],
  [/\bSquats\b/gi, 'sentadillas'],
  [/\bPress\b/gi, 'press'],
  [/\bRow\b/gi, 'remo'],
  [/\bRows\b/gi, 'remo'],
  [/\bCurls?\b/gi, 'curl'],
  [/\bExtensions?\b/gi, 'extensión'],
  [/\bRaises?\b/gi, 'elevación'],
  [/\bFlyes?\b/gi, 'apertura'],
  [/\bPushdown\b/gi, 'empuje en polea'],
  [/\bCrunches?\b/gi, 'crunch'],
  [/\bPlank\b/gi, 'plancha'],
  [/\bDips?\b/gi, 'fondos'],
  [/\bKickback\b/gi, 'patada'],
  [/\bShrugs?\b/gi, 'encogimiento de hombros'],
  [/\bPullover\b/gi, 'pull-over'],
  [/\bSkullcrusher\b/gi, 'rompecráneos'],
  [/\bSwing\b/gi, 'swing'],
  [/\bCrossover\b/gi, 'cruce de poleas'],
  [/\bWoodchop\b/gi, 'leñador'],
  [/\bCalf Raise\b/gi, 'elevación de talones'],
  [/\bCalves?\b/gi, 'pantorrillas'],
  [/\bHyperextension\b/gi, 'hiperextensión'],
  [/\bBack Extension\b/gi, 'extensión de espalda'],
  [/\bHip (Abduction|Adduction)\b/gi, (_, p) => p === 'Abduction' ? 'abducción de cadera' : 'aducción de cadera'],
  // Modificadores de posición/estilo
  [/\bAlternate\b/gi, 'alternado'],
  [/\bAlternating\b/gi, 'alternando'],
  [/\bIncline\b/gi, 'inclinado'],
  [/\bDecline\b/gi, 'declinado'],
  [/\bSeated\b/gi, 'sentado'],
  [/\bStanding\b/gi, 'de pie'],
  [/\bLying\b/gi, 'acostado'],
  [/\bOverhead\b/gi, 'por encima'],
  [/\bReverse\b/gi, 'inverso'],
  [/\bLateral\b/gi, 'lateral'],
  [/\bFront\b/gi, 'frontal'],
  [/\bRear\b/gi, 'posterior'],
  [/\bWide[- ]Grip\b/gi, 'agarre abierto'],
  [/\bClose[- ]Grip\b/gi, 'agarre cerrado'],
  [/\bNarrow[- ]Grip\b/gi, 'agarre estrecho'],
  [/\bOne[- ]Arm\b/gi, 'un brazo'],
  [/\bSingle[- ]Arm\b/gi, 'un brazo'],
  [/\bTwo[- ]Arm\b/gi, 'dos brazos'],
  [/\bBehind[- ]The[- ]Back\b/gi, 'por detrás'],
  [/\bBehind[- ]The[- ]Neck\b/gi, 'tras nuca'],
  [/\bMilitary\b/gi, 'militar'],
  [/\bHammer\b/gi, 'martillo'],
  [/\bPreacher\b/gi, 'predicador'],
  [/\bConcentration\b/gi, 'concentración'],
  [/\bBulgarian\b/gi, 'búlgaro'],
  [/\bNordic\b/gi, 'nórdico'],
  [/\bPendlay\b/gi, 'Pendlay'],
  [/\bPallof\b/gi, 'Pallof'],
  [/\bSumo\b/gi, 'sumo'],
  [/\bHigh\b/gi, 'alto'],
  [/\bLow\b/gi, 'bajo'],
  [/\bUpper\b/gi, 'superior'],
  [/\bLower\b/gi, 'inferior'],
  [/\bInner\b/gi, 'interno'],
  [/\bOuter\b/gi, 'externo'],
  [/\bWeighted\b/gi, 'con peso'],
  [/\bAssisted\b/gi, 'asistido'],
  [/\bResistance\b/gi, 'resistencia'],
  [/\bJumping\b/gi, 'con salto'],
  [/\bRunning\b/gi, 'corriendo'],
  [/\bWalking\b/gi, 'caminando'],
  [/\bClimbing\b/gi, 'escalando'],
  [/\bSwimming\b/gi, 'natación'],
  // Músculos
  [/\bBicep(s)?\b/gi, 'bíceps'],
  [/\bTricep(s)?\b/gi, 'tríceps'],
  [/\bChest\b/gi, 'pecho'],
  [/\bBack\b/gi, 'espalda'],
  [/\bShoulder(s)?\b/gi, 'hombros'],
  [/\bGlute(s)?\b/gi, 'glúteos'],
  [/\bHamstring(s)?\b/gi, 'femorales'],
  [/\bQuad(s|ricep[s]?)?\b/gi, 'cuádriceps'],
  [/\bAdductor(s)?\b/gi, 'aductores'],
  [/\bAbductor(s)?\b/gi, 'abductores'],
  [/\bAbdominal(s)?\b/gi, 'abdominales'],
  [/\bCore\b/gi, 'core'],
  [/\bNeck\b/gi, 'cuello'],
  [/\bWrist(s)?\b/gi, 'muñecas'],
  [/\bForearm(s)?\b/gi, 'antebrazos'],
  [/\bTrap(s|ezius)?\b/gi, 'trapecios'],
  [/\bLat(s|issimus)?\b/gi, 'dorsales'],
  [/\bDelt(s|oid)?\b/gi, 'deltoides'],
  [/\bPec(s|toral)?\b/gi, 'pectoral'],
  // Cardio / funcional
  [/\bJump(s|ing)?\b/gi, 'salto'],
  [/\bHop(s|ping)?\b/gi, 'salto'],
  [/\bBound(s)?\b/gi, 'salto'],
  [/\bSprint(s)?\b/gi, 'sprint'],
  [/\bJog(s|ging)?\b/gi, 'trote'],
  [/\bBurpee(s)?\b/gi, 'burpee'],
  [/\bMountain Climbers?\b/gi, 'escaladores'],
  [/\bHigh Knees?\b/gi, 'rodillas altas'],
  [/\bButt Kicks?\b/gi, 'talones al glúteo'],
  [/\bJump Rope\b/gi, 'saltar la cuerda'],
  // Limpiar conectores y preposiciones en inglés sobrantes
  [/\bWith\b/gi, 'con'],
  [/\bFrom\b/gi, 'desde'],
  [/\bAgainst\b/gi, 'contra'],
  [/\bAnd\b/gi, 'y'],
  [/\bThe\b/gi, ''],
  [/\bOn\b/gi, 'en'],
  [/\bAt\b/gi, 'en'],
  [/\bTo\b/gi, 'a'],
  [/\bIn\b/gi, 'en'],
  [/\bOf\b/gi, 'de'],
  [/\bBy\b/gi, 'con'],
  [/\bFor\b/gi, 'para'],
  [/\bUp\b/gi, 'arriba'],
  [/\bDown\b/gi, 'abajo'],
  [/\bOut\b/gi, ''],
  // Limpiar guiones y dashes sobrantes al final
  [/\s*-\s*$/g, ''],
  // Limpiar espacios múltiples
  [/\s{2,}/g, ' '],
];

function translateByPattern(name) {
  let result = name;
  for (const [pattern, replacement] of PATTERNS) {
    result = result.replace(pattern, replacement);
  }
  // Capitalizar primera letra
  result = result.trim();
  if (result.length > 0) result = result[0].toUpperCase() + result.slice(1);
  return result;
}

// Categorías que no vale la pena traducir (el picker las filtra)
const SKIP_CATEGORIES = new Set(['stretching', 'cardio', 'plyometrics', 'powerlifting', 'strongman', 'olympic weightlifting']);

let exactCount = 0;
let patternCount = 0;

for (const ex of exercises) {
  if (ex.es) continue; // Ya tiene traducción (curados + ronda anterior)

  // Mapa exacto primero
  if (exact[ex.name]) {
    ex.es = exact[ex.name];
    exactCount++;
    continue;
  }

  // Traducción por patrones (incluye todos los ejercicios)
  const translated = translateByPattern(ex.name);
  // Solo aplicar si cambió algo (si es igual al original, dejamos en inglés para no confundir)
  if (translated !== ex.name) {
    ex.es = translated;
    patternCount++;
  }
}

writeFileSync(EX_FILE, JSON.stringify(exercises, null, 2), 'utf8');
const remaining = exercises.filter((e) => !e.es).length;
console.log(`Exactos: ${exactCount} · Por patrones: ${patternCount}`);
console.log(`Total con español: ${exercises.filter((e) => e.es).length} de ${exercises.length}`);
console.log(`Sin traducción: ${remaining}`);
