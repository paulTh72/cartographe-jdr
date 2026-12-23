/**
 * closing-guard
 * Ne perd rien quand on ferme la page juste après une modification.
 */
import { saveLocal, savedDates, unsavedWork } from './map-saver.js';
import { writeJournal } from './unsaved-journal.js';

/** Met à l'abri les cartes pas encore enregistrées. Rend `false` si elles seraient perdues à la fermeture. */
function secureUnsavedWork(): boolean {
  const maps = unsavedWork();
  if (!maps.length) return true;
  const journalWritten = writeJournal(maps, savedDates);
  saveLocal();
  return journalWritten;
}

/** Surveille la fermeture de la page, et son passage en arrière-plan (sur téléphone, elle peut être tuée sans prévenir). */
export function guardClosing() {
  window.addEventListener('beforeunload', (event) => {
    // plus de place pour le journal : le navigateur demande confirmation avant de quitter
    if (!secureUnsavedWork()) event.preventDefault();
  });
  window.addEventListener('pagehide', secureUnsavedWork);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') secureUnsavedWork();
  });
}
