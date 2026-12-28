// AJUSTES: unidad, sonido, ayuda, instalar, compartir, respaldo y borrado
import {
  getState, getUnit, updateProfile, exportData, importData, resetAll,
} from '../store.js';
import { ICON, toast, confirmDialog, openOverlay } from '../ui.js';
import { stopTimer } from '../timer.js';
import { go } from '../nav.js';
import { downloadText, todayISO } from '../util.js';

function openHelpSheet() {
  openOverlay(
    `<div class="modal card help-modal" role="dialog" aria-modal="true" aria-label="Cómo funciona WARSET PR">
      <div class="modal-stamp">?</div>
      <h3 class="modal-title">CÓMO FUNCIONA</h3>
      <ol class="help-steps">
        <li><strong>ELEGÍ UNA RUTINA</strong><span>Cada rutina tiene un ejercicio principal. Es el que la app mide para decirte si mejoraste.</span></li>
        <li><strong>CARGÁ PESO Y REPS</strong><span>Vas a ver una sola serie activa por ejercicio. Ajustá el peso y las repeticiones con − / + o escribiendo.</span></li>
        <li><strong>TOCÁ SERIE HECHA</strong><span>La serie se guarda y arranca el descanso. La siguiente aparece lista con el mismo peso.</span></li>
        <li><strong>CALENTAMIENTO Y EXTRAS</strong><span>Las aproximaciones no cuentan para el resultado. Al fallo, rest-pause y drop set se anotan aparte en “Más opciones”.</span></li>
        <li><strong>RESULTADO</strong><span>Se compara tu mejor serie de hoy con tu última marca del principal: si subís más del 2 % es MEJORASTE; si bajás más del 2 % es BAJASTE; si queda en el medio, IGUALASTE. La primera vez es tu PRIMERA MARCA.</span></li>
        <li><strong>PR</strong><span>PR es tu récord personal: tu mejor marca histórica en un ejercicio.</span></li>
      </ol>
      <button type="button" class="btn btn-red btn-xl btn-block" data-overlay-close>ENTENDIDO</button>
    </div>`
  );
}

export function render(root) {
  const st = getState();
  const p = st.profile;
  const unit = getUnit();

  root.innerHTML = `
  <section class="page settings-page">
    <div class="page-head">
      <span class="card-kicker">CONFIGURACIÓN</span>
      <h1 class="page-title">AJUSTES</h1>
    </div>

    <div class="card form-card">
      <div class="card-kicker">UNIDAD DE PESO</div>
      <div class="ob-unit-row">
        <span class="ob-unit-copy">Pesos en kilos o libras</span>
        <div class="seg" id="set-unit">
          <button type="button" class="seg-btn ${unit === 'kg' ? 'on' : ''}" data-unit="kg" aria-pressed="${unit === 'kg'}">KG</button>
          <button type="button" class="seg-btn ${unit === 'lb' ? 'on' : ''}" data-unit="lb" aria-pressed="${unit === 'lb'}">LB</button>
        </div>
      </div>
      <p class="field-note">Solo cambia cómo se muestran y cargan los pesos. Tus marcas quedan guardadas igual.</p>
    </div>

    <div class="card options-card">
      <div class="card-kicker">SONIDO Y VIBRACIÓN</div>
      <label class="toggle-row">
        <span>Campana al terminar el descanso</span>
        <input type="checkbox" class="switch" data-toggle="sound" ${p.sound !== false ? 'checked' : ''}>
      </label>
      <label class="toggle-row">
        <span>Vibrar al marcar y al terminar</span>
        <input type="checkbox" class="switch" data-toggle="vibration" ${p.vibration !== false ? 'checked' : ''}>
      </label>
    </div>

    <div class="card options-card">
      <div class="card-kicker">CÓMO FUNCIONA</div>
      <p class="field-note">Una guía corta: cómo registrar series, qué es el ejercicio principal y cómo se calcula el resultado.</p>
      <button type="button" class="btn btn-ghost btn-block options-btn" id="set-help">${ICON.help} ¿CÓMO FUNCIONA WARSET PR?</button>
    </div>

    <div class="card options-card" id="install-card" hidden>
      <div class="card-kicker">INSTALAR APP</div>
      <p class="field-note">Agregala a tu pantalla de inicio para abrirla como app y usarla sin internet.</p>
      <button type="button" class="btn btn-red btn-block options-btn" id="set-install">INSTALAR WARSET PR</button>
    </div>

    <div class="card options-card">
      <div class="card-kicker">COMPARTIR</div>
      <p class="field-note">Pasale la app a un amigo por WhatsApp o donde quieras. No hace falta que se registre.</p>
      <button type="button" class="btn btn-ghost btn-block options-btn" id="set-share">${ICON.share} COMPARTIR WARSET PR</button>
    </div>

    <div class="card options-card">
      <div class="card-kicker">RESPALDO</div>
      <p class="field-note">Exportá tus datos a un archivo para no perderlos si cambiás de teléfono. Todo queda en tu dispositivo.</p>
      <div class="backup-actions">
        <button type="button" class="btn btn-ghost btn-block" id="set-export">${ICON.download} EXPORTAR BACKUP</button>
        <button type="button" class="btn btn-ghost btn-block" id="set-import">${ICON.upload} IMPORTAR BACKUP</button>
        <input type="file" id="set-file" accept="application/json,.json" hidden>
      </div>
      <p class="field-note backup-reminder">Hacé un backup cada tanto: si cambiás de teléfono o borrás los datos del navegador, es la única forma de recuperar tus marcas.</p>
    </div>

    <div class="card options-card danger-zone">
      <div class="card-kicker">ZONA DE PELIGRO</div>
      <p class="field-note">Borra tus datos, rutinas, historial, PRs y cualquier entrenamiento en curso de este teléfono. No se puede deshacer.</p>
      <button type="button" class="btn btn-danger-ghost btn-block btn-sm" id="set-reset">${ICON.trash} BORRAR TODOS MIS DATOS</button>
    </div>

    <div class="app-foot">
      TORA · v1.3<br>
      Un set a la muerte. Tus datos no salen de este dispositivo.
    </div>
  </section>`;

  const page = root.querySelector('.settings-page');

  page.querySelector('#set-unit').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-unit]');
    if (!btn) return;
    const newUnit = btn.dataset.unit === 'lb' ? 'lb' : 'kg';
    if (newUnit === unit) return;
    updateProfile({ unit: newUnit });
    render(root);
    toast(`Unidad cambiada a ${newUnit.toUpperCase()}.`);
  });

  page.querySelectorAll('[data-toggle]').forEach((inp) => {
    inp.addEventListener('change', () => {
      updateProfile({ [inp.dataset.toggle]: inp.checked });
    });
  });

  page.querySelector('#set-help').addEventListener('click', openHelpSheet);

  page.querySelector('#set-share').addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}`;
    const data = {
      title: 'WARSET PR',
      text: 'WARSET PR — Un set a la muerte. El único rival sos vos de ayer.',
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${data.text}\n${url}`);
      toast('Link copiado. Pegalo en WhatsApp.');
    } catch (err) {
      toast(`Copiá este link: ${url}`);
    }
  });

  page.querySelector('#set-export').addEventListener('click', () => {
    downloadText(`warset-pr-backup-${todayISO()}.json`, exportData());
    toast('Backup exportado.');
  });

  const fileEl = page.querySelector('#set-file');
  page.querySelector('#set-import').addEventListener('click', () => fileEl.click());
  fileEl.addEventListener('change', async () => {
    const file = fileEl.files && fileEl.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const obj = JSON.parse(text);
      const ok = await confirmDialog({
        title: '¿IMPORTAR BACKUP?',
        message: 'Se reemplazan todos tus datos actuales por los del archivo.',
        confirmText: 'IMPORTAR',
        cancelText: 'CANCELAR',
        stamp: '↺',
        danger: false,
      });
      if (!ok) return;
      const res = importData(obj);
      if (!res.ok) {
        toast(res.error || 'No se pudo importar.');
        return;
      }
      stopTimer();
      toast('Backup importado.');
      go('#/home');
    } catch (err) {
      toast('El archivo no es un backup válido.');
    }
  });

  page.querySelector('#set-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: '¿BORRAR TODO?',
      message: 'Se borran tus datos, rutinas, historial, PRs y cualquier entrenamiento en curso. Esta acción no se puede deshacer.',
      confirmText: 'BORRAR TODO',
      cancelText: 'CANCELAR',
      stamp: '☠',
    });
    if (!ok) return;
    stopTimer();
    resetAll();
    go('#/home');
  });

  // Instalación PWA (si el navegador la ofrece)
  const installCard = page.querySelector('#install-card');
  const installBtn = page.querySelector('#set-install');
  function refreshInstall() {
    installCard.hidden = !window.__warInstallPrompt;
  }
  refreshInstall();
  window.addEventListener('war:install', refreshInstall, { once: true });
  installBtn.addEventListener('click', async () => {
    const prompt = window.__warInstallPrompt;
    if (!prompt) return;
    prompt.prompt();
    try { await prompt.userChoice; } catch (e) { /* noop */ }
    window.__warInstallPrompt = null;
    refreshInstall();
  });
}
