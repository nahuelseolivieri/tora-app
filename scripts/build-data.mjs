// Genera data/exercises.json y descarga las imágenes de los ejercicios curados.
// Uso: node scripts/build-data.mjs
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURATED } from './curated.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CDN = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main';
const LOCAL_SRC = 'C:/Users/Nahuel/AppData/Local/Temp/opencode/war/exercises.json';

async function loadSource() {
  if (existsSync(LOCAL_SRC)) {
    return JSON.parse(await readFile(LOCAL_SRC, 'utf8'));
  }
  const res = await fetch(`${CDN}/dist/exercises.json`);
  if (!res.ok) throw new Error(`No se pudo descargar el JSON base: ${res.status}`);
  return res.json();
}

const source = await loadSource();
const byId = new Map(source.map((e) => [e.id, e]));
const missing = Object.keys(CURATED).filter((id) => !byId.has(id));
if (missing.length) {
  console.error('IDs curados inexistentes:', missing);
  process.exit(1);
}

const compact = source.map((e) => ({
  id: e.id,
  name: e.name,
  es: CURATED[e.id] || null,
  primary: e.primaryMuscles || [],
  secondary: e.secondaryMuscles || [],
  equipment: e.equipment || 'other',
  level: e.level || 'beginner',
  category: e.category || 'strength',
  images: e.images || [],
  curated: Boolean(CURATED[e.id]),
}));

await mkdir(path.join(ROOT, 'data'), { recursive: true });
await writeFile(path.join(ROOT, 'data', 'exercises.json'), JSON.stringify(compact), 'utf8');
console.log(`data/exercises.json escrito: ${compact.length} ejercicios, ${Object.keys(CURATED).length} curados.`);

// Descargar imágenes de curados (0.jpg y 1.jpg) en data/img/<id>/
let downloaded = 0;
let skipped = 0;
let failed = 0;
const ids = Object.keys(CURATED);
const queue = [...ids];

async function worker() {
  while (queue.length) {
    const id = queue.shift();
    const dir = path.join(ROOT, 'data', 'img', id);
    await mkdir(dir, { recursive: true });
    for (const n of ['0.jpg', '1.jpg']) {
      const dest = path.join(dir, n);
      if (existsSync(dest) && (await stat(dest)).size > 1000) {
        skipped++;
        continue;
      }
      const url = `${CDN}/exercises/${id}/${n}`;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const buf = Buffer.from(await res.arrayBuffer());
        await writeFile(dest, buf);
        downloaded++;
      } catch (err) {
        failed++;
        console.error(`FALLO ${id}/${n}: ${err.message}`);
      }
    }
  }
}

await Promise.all(Array.from({ length: 8 }, () => worker()));
console.log(`Imágenes: ${downloaded} descargadas, ${skipped} ya existían, ${failed} fallaron.`);
if (failed) process.exitCode = 1;
