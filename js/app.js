// WARSET PR — arranque, ruteo y chrome de la app
import { loadExercises } from './exercises.js';
import { loadState, getState } from './store.js';
import { initOverlay, closeOverlay, wordmarkHtml, ICON } from './ui.js';
import { initTimer, keepAwake, releaseAwake } from './timer.js';
import * as onboarding from './views/onboarding.js';
import * as home from './views/home.js';
import * as routines from './views/routines.js';
import * as session from './views/session.js';
import * as summary from './views/summary.js';
import * as record from './views/record.js';
import * as settings from './views/settings.js';
import * as help from './views/help.js';

const NAV_ITEMS = [
  { hash: '#/home', key: 'home', label: 'INICIO', icon: 'bolt' },
  { hash: '#/routines', key: 'routines', label: 'RUTINAS', icon: 'dumbbell' },
  { hash: '#/record', key: 'record', label: 'RÉCORD', icon: 'trophy' },
  { hash: '#/settings', key: 'settings', label: 'AJUSTES', icon: 'sliders' },
  { hash: '#/help', key: 'help', label: 'TORA', icon: 'help' },
];

const view = () => document.getElementById('view');
const topbar = () => document.getElementById('topbar');
const nav = () => document.getElementById('bottomnav');

function buildChrome() {
  topbar().innerHTML = `<a class="topbar-brand" href="#/home" aria-label="TORA, ir al inicio">${wordmarkHtml()}</a>
    <span class="topbar-tag">UN SET A LA MUERTE</span>`;
  nav().innerHTML = NAV_ITEMS.map(
    (item) => `<a class="nav-item" href="${item.hash}" data-nav="${item.key}">${ICON[item.icon]}<span>${item.label}</span></a>`
  ).join('');
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/');
  const name = parts[0] || 'home';
  const param = decodeURIComponent(parts.slice(1).join('/') || '');
  return { name, param };
}

function setActiveNav(key) {
  nav().querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === key);
  });
}

function renderRoute(fromHashChange = false) {
  const st = getState();
  const root = view();
  const tb = topbar();
  const nv = nav();
  // Si cambió la ruta con un modal abierto (atrás/adelante), no dejarlo colgado
  closeOverlay();

  if (!st.onboarded) {
    tb.classList.add('hidden');
    nv.classList.add('hidden');
    document.body.classList.remove('in-session');
    onboarding.render(root);
    releaseAwake();
    if (fromHashChange) window.scrollTo(0, 0);
    return;
  }

  let { name, param } = parseRoute();

  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    history.replaceState(null, '', '#/home');
    name = 'home';
    param = '';
  }

  if (name === 'session' && !st.activeSession) {
    history.replaceState(null, '', '#/home');
    name = 'home';
    param = '';
  }
  if (name === 'summary' && !st.sessions.some((s) => s.id === param)) {
    history.replaceState(null, '', '#/record');
    name = 'record';
    param = '';
  }
  if (!['home', 'routines', 'routine', 'program', 'session', 'summary', 'record', 'settings', 'help'].includes(name)) {
    history.replaceState(null, '', '#/home');
    name = 'home';
    param = '';
  }

  const isSession = name === 'session';
  tb.classList.toggle('hidden', isSession);
  nv.classList.toggle('hidden', isSession);
  document.body.classList.toggle('in-session', isSession);

  let navKey = 'home';
  if (name === 'routines' || name === 'routine' || name === 'program') navKey = 'routines';
  else if (name === 'record' || name === 'summary') navKey = 'record';
  else if (name === 'settings') navKey = 'settings';
  else if (name === 'help') navKey = 'help';
  else if (name === 'session') navKey = '';
  setActiveNav(navKey);

  switch (name) {
    case 'home': home.render(root); break;
    case 'routines': routines.renderList(root); break;
    case 'routine': routines.renderDetail(root, param); break;
    case 'program': routines.renderProgram(root, param); break;
    case 'session': session.render(root); break;
    case 'summary': summary.render(root, param); break;
    case 'record': record.render(root); break;
    case 'settings': settings.render(root); break;
    case 'help': help.render(root); break;
    default: home.render(root);
  }

  if (isSession) keepAwake();
  else releaseAwake();

  if (fromHashChange) window.scrollTo(0, 0);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('WARSET: service worker no registrado', err);
    });
  }
}

window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  window.__warInstallPrompt = ev;
  window.dispatchEvent(new Event('war:install'));
});

async function boot() {
  try {
    // Pedir almacenamiento persistente para que el navegador no borre tus marcas
    try {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) { /* noop */ }

    await loadExercises();
    loadState();
    initOverlay();
    initTimer();
    buildChrome();

    window.addEventListener('hashchange', () => renderRoute(true));
    window.addEventListener('war:refresh', () => renderRoute(false));

    renderRoute(true);

    if (document.readyState === 'complete') registerServiceWorker();
    else window.addEventListener('load', registerServiceWorker);
  } catch (err) {
    console.error('WARSET: error de arranque', err);
    const root = view();
    if (root) {
      root.innerHTML = `<section class="page"><div class="card empty-card"><h2>NO SE PUDO CARGAR</h2><p>Revisá tu conexión la primera vez (la biblioteca se descarga una sola vez) y volvé a intentar.</p><p class="field-note">${String(err && err.message ? err.message : err)}</p></div></section>`;
    }
  }
}

boot();
