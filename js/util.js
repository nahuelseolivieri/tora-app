// Utilidades generales de WARSET PR

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export const KG_PER_LB = 0.45359237;

export function todayISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function daysSince(iso) {
  const date = parseISODate(iso);
  if (!date) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today - date) / 86400000);
  return Math.max(0, diff);
}

export function relativeDays(iso) {
  const d = daysSince(iso);
  if (d == null) return '';
  if (d === 0) return 'hoy';
  if (d === 1) return 'ayer';
  return `hace ${d} días`;
}

export function daysAgoISO(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return todayISO(d);
}

// ---------- Unidades ----------
export function toDisplayWeight(kg, unit = 'kg') {
  if (kg == null || Number.isNaN(Number(kg))) return null;
  const v = Number(kg);
  return unit === 'lb' ? v / KG_PER_LB : v;
}

export function toKg(value, unit = 'kg') {
  if (value == null || Number.isNaN(Number(value))) return null;
  return unit === 'lb' ? Number(value) * KG_PER_LB : Number(value);
}

export function fmtWeight(kg, unit = 'kg', withUnit = true) {
  if (kg == null || Number.isNaN(Number(kg))) return '—';
  const v = toDisplayWeight(kg, unit);
  const decimals = unit === 'lb' ? 1 : 2;
  let s = v.toFixed(decimals);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  s = s.replace('.', ',');
  return withUnit ? `${s} ${unit}` : s;
}

export function fmtNum(v, decimals = 1) {
  if (v == null || Number.isNaN(Number(v))) return '—';
  let s = Number(v).toFixed(decimals);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('.', ',');
}

export function fmtSigned(v, decimals = 1) {
  if (v == null || Number.isNaN(Number(v))) return '';
  const n = Number(v);
  if (Math.abs(n) < 0.0001) return '0';
  const s = fmtNum(Math.abs(n), decimals);
  return (n > 0 ? '+' : '−') + s;
}

// Muestra un delta de peso (en kg) en la unidad activa, ej: "+2,5 kg" o "−5 kg"
export function fmtWeightDelta(deltaKg, unit = 'kg') {
  if (deltaKg == null) return '';
  const v = toDisplayWeight(deltaKg, unit);
  const s = fmtSigned(v, unit === 'lb' ? 1 : 2);
  if (s === '0') return `0 ${unit}`;
  return `${s} ${unit}`;
}

export function fmtRepsDelta(deltaReps) {
  if (deltaReps == null) return '';
  const s = fmtSigned(deltaReps, 0);
  if (s === '0') return '0 reps';
  return `${s} ${Math.abs(deltaReps) === 1 ? 'rep' : 'reps'}`;
}

// ---------- Números / inputs ----------
export function parseInputNumber(str) {
  if (str == null) return null;
  const clean = String(str).trim().replace(',', '.');
  if (clean === '') return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

export function normalizeDecimalInput(str) {
  // deja solo dígitos, coma/punto
  return String(str).replace(',', '.').replace(/[^\d.]/g, '');
}

export function roundTo(value, step) {
  if (!step) return value;
  return Math.round(value / step) * step;
}

export function roundWeight(weightKg, unit = 'kg') {
  const step = unit === 'lb' ? 5 * KG_PER_LB : 2.5; // discos: 2,5 kg / 5 lb
  return roundTo(weightKg, step);
}

export function roundWarmup(weightKg, unit = 'kg') {
  const step = unit === 'lb' ? 2.5 * KG_PER_LB : 1.25;
  return roundTo(weightKg, step);
}

export function stepFor(unit = 'kg') {
  return unit === 'lb' ? 5 * KG_PER_LB : 2.5;
}

// ---------- Rendimiento ----------
// 1RM estimado (Epley simplificado): peso * (1 + reps/30)
export function e1rm(weightKg, reps) {
  const w = Number(weightKg) || 0;
    const r = Number(reps) || 0;
  return w * (1 + r / 30);
}

// Puntuación comparable: si hay peso, fuerza estimada; si es peso corporal (0), reps.
export function perfOf(weightKg, reps) {
  const w = Number(weightKg) || 0;
  const r = Number(reps) || 0;
  return w > 0 ? e1rm(w, r) : r;
}

// ---------- Texto ----------
export function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function plural(n, one, many) {
  return n === 1 ? one : many;
}

// Formatea una duración en milisegundos como "52 min", "1 h 10 min", etc.
export function fmtDuration(ms) {
  if (!ms || ms <= 0) return null;
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 1) return '< 1 min';
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export function downloadText(filename, text, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
