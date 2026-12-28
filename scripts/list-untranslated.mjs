import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ex = JSON.parse(readFileSync(join(ROOT, 'data', 'exercises.json'), 'utf8'));
const noEs = ex.filter(e => !e.es).map(e => e.name).sort();
console.log(`Sin traducción: ${noEs.length}\n`);
noEs.slice(0, 100).forEach(n => console.log(n));
