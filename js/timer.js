// Timer de descanso: 60/120/180, campana, vibración y wake lock.
import { getState } from './store.js';
import { esc } from './util.js';

const bar = () => document.getElementById('timerbar');

let active = false;
let finished = false;
let endAt = 0;
let intervalId = null;
let hideTimeoutId = null;
let audioCtx = null;
let wakeLock = null;
let nextLabel = '';

function fmtClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function ensureAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch (e) {
    return null;
  }
}

function strike(ctx, when, freq) {
  const t0 = ctx.currentTime + when;
  const partials = [
    { mult: 1, gain: 0.34 },
    { mult: 2.01, gain: 0.16 },
    { mult: 2.76, gain: 0.09 },
    { mult: 4.1, gain: 0.05 },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * p.mult;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(p.gain, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 1.25);
  }
}

export function playBell() {
  const ctx = ensureAudio();
  if (!ctx) return;
  // Tres campanazos de campana de box
  strike(ctx, 0, 980);
  strike(ctx, 0.28, 980);
  strike(ctx, 0.56, 980);
}

function vibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) { /* noop */ }
}

function setBodyVisible(visible) {
  if (document.body) document.body.classList.toggle('timer-visible', visible);
}

function render() {
  const el = bar();
  if (!el) return;
  if (!active && !finished) {
    el.className = 'timerbar hidden';
    el.innerHTML = '';
    setBodyVisible(false);
    return;
  }
  setBodyVisible(true);
  el.classList.remove('hidden');

  if (finished) {
    el.className = 'timerbar timerbar-done';
    el.innerHTML = `
      <div class="timer-main">
        <div class="timer-done-text">
          <span class="timer-kicker">DESCANSO TERMINADO</span>
          <strong>¡A LA SERIE!</strong>
        </div>
        <button class="timer-btn timer-big" data-timer="dismiss" type="button">A LA SERIE</button>
      </div>
      ${nextLabel ? `<div class="timer-next">${esc(nextLabel)}</div>` : ''}
    `;
    return;
  }

  el.className = 'timerbar';
  el.innerHTML = `
    <div class="timer-main">
      <div class="timer-info">
        <span class="timer-kicker">DESCANSO</span>
        <strong class="timer-clock">${fmtClock(endAt - Date.now())}</strong>
      </div>
      <div class="timer-actions">
        <button class="timer-btn" data-timer="minus" type="button" aria-label="Restar 15 segundos">−15</button>
        <button class="timer-btn" data-timer="plus" type="button" aria-label="Sumar 15 segundos">+15</button>
        <button class="timer-btn timer-skip" data-timer="skip" type="button">SALTAR</button>
      </div>
    </div>
    ${nextLabel ? `<div class="timer-next">${esc(nextLabel)}</div>` : ''}
  `;
}

export function startRest(seconds, { next = '' } = {}) {
  clearInterval(intervalId);
  clearTimeout(hideTimeoutId);
  finished = false;
  active = true;
  nextLabel = String(next || '');
  endAt = Date.now() + Math.max(1, Number(seconds) || 60) * 1000;
  ensureAudio();
  render();
  intervalId = setInterval(tick, 200);
}

function tick() {
  if (!active) return;
  if (Date.now() >= endAt) {
    finishRest();
  } else {
    render();
  }
}

function finishRest() {
  clearInterval(intervalId);
  intervalId = null;
  active = false;
  finished = true;
  render();
  const st = getState();
  if (st.profile.sound !== false) playBell();
  if (st.profile.vibration !== false) vibrate([220, 90, 220, 90, 420]);
  clearTimeout(hideTimeoutId);
  hideTimeoutId = setTimeout(() => {
    if (finished) {
      finished = false;
      nextLabel = '';
      render();
    }
  }, 8000);
}

export function adjustRest(deltaSec) {
  if (!active) return;
  endAt += deltaSec * 1000;
  if (endAt <= Date.now()) {
    finishRest();
  } else {
    render();
  }
}

export function stopTimer() {
  clearInterval(intervalId);
  clearTimeout(hideTimeoutId);
  intervalId = null;
  active = false;
  finished = false;
  nextLabel = '';
  render();
}

// ---------- Wake lock ----------
export async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { /* noop */ }
}

export async function releaseAwake() {
  try {
    if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch (e) { /* noop */ }
}

// Delegación de botones del timer (se inicializa una vez en app.js)
export function initTimer() {
  const el = bar();
  if (!el) return;
  el.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-timer]');
    if (!btn) return;
    const act = btn.dataset.timer;
    if (act === 'minus') adjustRest(-15);
    else if (act === 'plus') adjustRest(15);
    else if (act === 'skip' || act === 'dismiss') {
      stopTimer();
    }
  });
}
