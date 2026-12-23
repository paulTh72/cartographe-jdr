/**
 * canvas.util
 * Images hors écran, gardées dans la mémoire ordinaire plutôt que dans celle de la puce graphique.
 *
 * Un navigateur range d'habitude ces images dans la puce graphique. Un téléphone qui manque de place, ou dont la puce
 * redémarre, les vide sans prévenir : la carte s'affichait alors sans mer ni terres, avec des lieux manquants.
 */

/** Le terrain ne va pas dans la puce graphique d'un écran tactile (téléphone, tablette) : elle a trop peu de mémoire. */
export const TERRAIN_STAYS_IN_MEMORY = matchMedia('(pointer: coarse)').matches;

/** Une image hors écran. `staysInMemory` : elle ne va jamais dans la puce graphique. */
function createCanvas(staysInMemory: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  // le premier getContext décide pour toute la vie de l'image : les suivants rendent le même contexte
  canvas.getContext('2d', { willReadFrequently: staysInMemory });
  return canvas;
}

/** Une image dessinée une fois, puis recopiée sur la carte (icône, motif, calque) : elle ne peut pas être vidée. */
export const createMemoryCanvas = (): HTMLCanvasElement => createCanvas(true);

/**
 * Une image de la taille du terrain, jusqu'à 4096 pixels de côté. Sur un ordinateur elle reste dans la puce graphique,
 * où le pinceau est plus rapide ; `redrawAfterGraphicsLoss` la repeint si elle est vidée.
 */
export const createTerrainCanvas = (): HTMLCanvasElement => createCanvas(TERRAIN_STAYS_IN_MEMORY);
