/**
 * tab-announcements
 * Messages entre les onglets ouverts sur l'application : « telle carte est enregistrée », « telle carte est supprimée ».
 */

/** Ce qu'un onglet annonce aux autres. */
export type TabAnnouncement = { type: 'saved'; ids: string[] } | { type: 'deleted'; id: string };

// absent des vieux navigateurs : les onglets ne se tiennent plus à jour, mais ne s'écrasent toujours pas
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('cartographe.maps');

/** Annonce aux autres onglets les cartes que celui-ci vient d'enregistrer. */
export function announceSavedMaps(ids: string[]) {
  channel?.postMessage({ type: 'saved', ids } satisfies TabAnnouncement);
}

/** Annonce aux autres onglets qu'une carte est supprimée. */
export function announceDeletedMap(id: string) {
  channel?.postMessage({ type: 'deleted', id } satisfies TabAnnouncement);
}

/** Appelle `react` à chaque annonce d'un autre onglet. */
export function listenToOtherTabs(react: (announcement: TabAnnouncement) => void) {
  channel?.addEventListener('message', (event: MessageEvent<TabAnnouncement>) => react(event.data));
}
