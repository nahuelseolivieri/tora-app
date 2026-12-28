// Guía de TORA: qué es cada sección de la app
import { mascotHtml } from '../brand.js';
import { ICON } from '../ui.js';
import { go } from '../nav.js';

export function render(root) {
  root.innerHTML = `
  <section class="page help-page">
    <div class="page-head">
      <span class="card-kicker">BIENVENIDO</span>
      <h1 class="page-title">¿QUÉ ES TORA?</h1>
      <p class="page-sub">Una app para registrar tus entrenamientos, seguir tu progreso y saber si cada vez que vas al gym mejorás o no.</p>
    </div>

    <div class="help-mascot-row" aria-hidden="true">
      ${mascotHtml('ready', { size: 80 })}
    </div>

    <div class="help-sections">

      <div class="card help-section-card">
        <div class="help-section-icon">${ICON.bolt}</div>
        <div class="help-section-body">
          <h2 class="help-section-title">INICIO</h2>
          <p class="help-section-text">Tu pantalla principal. Te muestra la rutina del día y un botón para arrancar. Cuando terminás, te dice si mejoraste, igualaste o bajaste respecto a tu última vez.</p>
        </div>
      </div>

      <div class="card help-section-card">
        <div class="help-section-icon">${ICON.dumbbell}</div>
        <div class="help-section-body">
          <h2 class="help-section-title">RUTINAS</h2>
          <p class="help-section-text">Acá creás tus programas. Un programa tiene días: por ejemplo Push/Pull/Legs tiene 3 días. Cada día tiene sus ejercicios, series y repeticiones. Cuando llegás al gym elegís qué día hacés hoy.</p>
        </div>
      </div>

      <div class="card help-section-card">
        <div class="help-section-icon">${ICON.trophy}</div>
        <div class="help-section-body">
          <h2 class="help-section-title">RÉCORD</h2>
          <p class="help-section-text">Tu historial completo. Ves cuántas veces mejoraste, igualaste o bajaste. También tus marcas personales (PR) por ejercicio y la evolución a lo largo del tiempo.</p>
        </div>
      </div>

      <div class="card help-section-card">
        <div class="help-section-icon">${ICON.sliders}</div>
        <div class="help-section-body">
          <h2 class="help-section-title">AJUSTES</h2>
          <p class="help-section-text">Cambiá la unidad de peso (kg o lb), activá o desactivá el sonido, y hacé backup de tus datos para no perder tu historial.</p>
        </div>
      </div>

      <div class="card help-section-card">
        <div class="help-section-icon">${ICON.help}</div>
        <div class="help-section-body">
          <h2 class="help-section-title">CÓMO FUNCIONA</h2>
          <ol class="help-steps-mini">
            <li>Creá tu programa con sus días y ejercicios en <strong>RUTINAS</strong>.</li>
            <li>Cuando vayas al gym, elegís el día desde <strong>INICIO</strong> y arrancás.</li>
            <li>Registrás cada serie: peso y repeticiones. La app las guarda todas.</li>
            <li>Al terminar ves si <strong>MEJORASTE</strong>, igualaste o bajaste en el ejercicio principal.</li>
            <li>Con el tiempo en <strong>RÉCORD</strong> ves tu progreso real.</li>
          </ol>
        </div>
      </div>

    </div>

    <div class="help-cta">
      <button type="button" class="btn btn-red btn-xl btn-block" data-act="go-routines">IR A RUTINAS</button>
    </div>
  </section>`;

  root.querySelector('[data-act="go-routines"]').addEventListener('click', () => {
    go('#/routines');
  });
}
