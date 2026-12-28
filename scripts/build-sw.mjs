// Genera sw-manifest.js con la lista de archivos a precachear y una versión.
// Uso: node scripts/build-sw.mjs
import { readdir, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const includeDirs = ['css', 'js', 'fonts', 'icons', 'data'];
const includeRoot = ['index.html', 'manifest.webmanifest'];
const excludeNames = new Set(['sw.js', 'sw-manifest.js']);
const excludeDirs = new Set(['data/original']);

async function walk(relDir) {
  const out = [];
  const abs = path.join(ROOT, relDir);
  let entries;
  try {
    entries = await readdir(abs, { withFileTypes: true });
  } catch (e) {
    return out;
  }
  for (const ent of entries) {
    const rel = path.posix.join(relDir, ent.name);
    if (ent.isDirectory()) {
      if (excludeDirs.has(rel)) continue;
      out.push(...(await walk(rel)));
    } else if (ent.isFile()) {
      const normalRel = rel.replaceAll('\\', '/');
      if (excludeNames.has(ent.name)) continue;
      if (normalRel.endsWith('.map')) continue;
      out.push(normalRel);
    }
  }
  return out;
}

const files = [];
for (const f of includeRoot) {
  try {
    await stat(path.join(ROOT, f));
    files.push(f);
  } catch (e) { /* noop */ }
}
for (const d of includeDirs) files.push(...(await walk(d)));
files.sort();

// Versión basada en rutas + tamaños + mtime
const hash = createHash('sha1');
for (const f of files) {
  const st = await stat(path.join(ROOT, f));
  hash.update(f + ':' + st.size + ':' + Math.round(st.mtimeMs));
}
const version = hash.digest('hex').slice(0, 10) + '-' + Date.now().toString(36);

const precache = files.map((f) => './' + f);
const totalBytes = (await Promise.all(files.map(async (f) => (await stat(path.join(ROOT, f))).size))).reduce((a, b) => a + b, 0);

const content = `// Generado por scripts/build-sw.mjs — no editar a mano
self.WAR_VERSION = ${JSON.stringify(version)};
self.WAR_PRECACHE = ${JSON.stringify(precache, null, 2)};
`;
await writeFile(path.join(ROOT, 'sw-manifest.js'), content, 'utf8');
console.log(`sw-manifest.js: ${precache.length} archivos, ${(totalBytes / 1024 / 1024).toFixed(2)} MB, versión ${version}`);
