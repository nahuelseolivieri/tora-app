// Pantalla de bienvenida / onboarding simplificado: unidad + cómo arrancar
import {
  getState, updateProfile, completeOnboarding, addPresetGroup, createTemplate,
} from '../store.js';
import { PRESET_GROUPS } from '../templates.js';
import { esc } from '../util.js';
import { go } from '../nav.js';
import { logoMark, toast } from '../ui.js';
import { startTemplate } from '../session-actions.js';

export function render(root) {
  const st = getState();
  const p = st.profile || {};
  let unit = p.unit === 'lb' ? 'lb' : 'kg';
  const selected = new Set();

  root.innerHTML = `
  <section class="page onboarding-page">
    <div class="onboard-hero">
      <div class="onboard-halftone" aria-hidden="true"></div>
      <div class="onboard-logo">
        <img src="brand/tora-logo-cream.png" class="tora-hero-logo" alt="TORA" height="72" decoding="async">
      </div>
      <p class="onboard-sub">Registrá tus rutinas, seguí tus series y superá tus marcas.</p>
      <p class="onboard-desc">Sin cuentas · Sin anuncios · Offline</p>
    </div>

    <div class="card ob-card">
      <div class="card-kicker">UNIDAD DE PESO</div>
      <div class="ob-unit-row">
        <span class="ob-unit-copy">¿Cómo anotás los pesos?</span>
        <div class="seg" id="ob-unit">
          <button type="button" class="seg-btn ${unit === 'kg' ? 'on' : ''}" data-unit="kg" aria-pressed="${unit === 'kg'}">KG</button>
          <button type="button" class="seg-btn ${unit === 'lb' ? 'on' : ''}" data-unit="lb" aria-pressed="${unit === 'lb'}">LB</button>
        </div>
      </div>
      <p class="field-note">Lo podés cambiar después en Ajustes.</p>
    </div>

    <div class="section-head">
      <span class="section-kicker">CÓMO FUNCIONA</span>
      <h2 class="section-title">TUS RUTINAS = TUS DÍAS</h2>
      <p class="section-sub">Cada rutina es <strong>un día de entrenamiento</strong>. Si elegís Push/Pull/Legs, tenés 3 rutinas: una para cada día. Cuando llegás al gym, vas a <strong>RUTINAS</strong> y elegís cuál hacés hoy.</p>
    </div>
    <div class="section-head" style="margin-top:0">
      <span class="section-kicker">PARA EMPEZAR</span>
      <h2 class="section-title">ELEGÍ CÓMO ARRANCAR</h2>
      <p class="section-sub">Desde cero armás la tuya. Las plantillas clásicas son un punto de partida editable.</p>
    </div>

    <div class="preset-choices" id="ob-presets">
      <button type="button" class="choice-card selected" data-zero="1" aria-pressed="true">
        <span class="choice-check"></span>
        <span class="choice-body">
          <strong>DE CERO</strong>
          <small>Armamos tu primera rutina paso a paso, con los ejercicios que vos elijas.</small>
        </span>
      </button>
      ${PRESET_GROUPS.map((g) => `
        <button type="button" class="choice-card" data-group="${g.key}" aria-pressed="false">
          <span class="choice-check"></span>
          <span class="choice-body">
            <strong>${esc(g.title)} <em>· ${esc(g.subtitle)}</em></strong>
            <small>${esc(g.blurb)}</small>
          </span>
        </button>`).join('')}
    </div>

    <button type="button" class="btn btn-red btn-xl btn-block" id="ob-go">ARMAR MI RUTINA</button>
    <p class="ob-foot">Tus datos quedan solo en este teléfono.</p>
  </section>`;

  const page = root.querySelector('.onboarding-page');
  const presetsEl = page.querySelector('#ob-presets');
  const goBtn = page.querySelector('#ob-go');

  function refreshCta() {
    if (selected.size === 0) {
      goBtn.textContent = 'ARMAR MI RUTINA';
      return;
    }
    if (selected.size === 1) {
      const group = PRESET_GROUPS.find((g) => g.key === [...selected][0]);
      if (group && group.templates.length === 1) {
        goBtn.textContent = `EMPEZAR CON ${group.title}`;
        return;
      }
    }
    goBtn.textContent = 'GUARDAR Y ELEGIR RUTINA';
  }

  page.querySelector('#ob-unit').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-unit]');
    if (!btn) return;
    const next = btn.dataset.unit === 'lb' ? 'lb' : 'kg';
    if (next === unit) return;
    unit = next;
    updateProfile({ unit });
    page.querySelectorAll('#ob-unit [data-unit]').forEach((b) => {
      const on = b.dataset.unit === unit;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });

  presetsEl.addEventListener('click', (ev) => {
    const card = ev.target.closest('.choice-card');
    if (!card) return;
    if (card.dataset.zero) {
      selected.clear();
    } else {
      const key = card.dataset.group;
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
    }
    presetsEl.querySelectorAll('.choice-card').forEach((c) => {
      const isZero = Boolean(c.dataset.zero);
      const on = isZero ? selected.size === 0 : selected.has(c.dataset.group);
      c.classList.toggle('selected', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    refreshCta();
  });

  goBtn.addEventListener('click', () => {
    updateProfile({ unit });

    if (selected.size === 0) {
      // Va a la vista de programa donde el usuario le pone nombre y agrega días
      completeOnboarding();
      const key = `prog-${Date.now()}`;
      go(`#/program/${encodeURIComponent(key)}`);
      return;
    }

    for (const key of selected) addPresetGroup(key);

    if (selected.size === 1) {
      const group = PRESET_GROUPS.find((g) => g.key === [...selected][0]);
      if (group && group.templates.length === 1) {
        const key = group.templates[0].key;
        const tpl = getState().templates.find((x) => x.presetKey === key);
        if (tpl) {
          completeOnboarding();
          toast(`Rutina lista: ${tpl.name}.`);
          startTemplate(tpl.id);
          return;
        }
      }
    }

    completeOnboarding();
    toast('Rutinas listas. Elegí cuál entrenar hoy.');
    go('#/home');
  });
}
