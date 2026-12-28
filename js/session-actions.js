// Acciones compartidas para empezar un entrenamiento
import { getActiveSession, startSession, discardActiveSession, getTemplate } from './store.js';
import { confirmDialog, toast } from './ui.js';
import { go } from './nav.js';
import { stopTimer } from './timer.js';

export async function startTemplate(templateId) {
  const t = getTemplate(templateId);
  if (!t) return;
  if (!t.exercises.length) {
    toast('La rutina está vacía. Agregá ejercicios primero.');
    go(`#/routine/${t.id}`);
    return;
  }
  if (getActiveSession()) {
    const ok = await confirmDialog({
      title: 'ENTRENAMIENTO EN CURSO',
      message: `Ya tenés un entrenamiento sin terminar. Si arrancás "${t.name}" se descarta el actual.`,
      confirmText: 'DESCARTAR Y EMPEZAR',
      cancelText: 'SEGUIR EL ACTUAL',
      stamp: '⚠',
    });
    if (!ok) return;
    discardActiveSession();
    stopTimer();
  }
  const res = startSession(templateId);
  if (res.error) {
    toast(res.error);
    return;
  }
  go('#/session');
}
