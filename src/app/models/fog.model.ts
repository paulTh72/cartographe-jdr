/**
 * fog.model
 * Le brouillard d'une carte : il cache la carte aux joueurs, et le MJ le lève au fil de la partie. Il n'efface rien.
 * Ce qui est levé est noté dans une grille plus fine que les cases, enregistrée en longueurs de suites.
 */

/** Les aspects, dans l'ordre du panneau. Ces valeurs sont enregistrées dans les cartes : ne jamais les changer. */
export const FOG_LOOKS = {
  brume: 'Mer de brume',
  volutes: 'Volutes gravées',
  nuit: 'Nuit étoilée',
} as const;

/** Un des trois aspects. */
export type FogLook = keyof typeof FOG_LOOKS;

/** L'aspect du brouillard qu'on vient de poser. */
export const DEFAULT_FOG_LOOK: FogLook = 'brume';

/** Côté d'un point de la grille, en unités de carte : plus petit, le bord suit mieux le pinceau mais pèse plus lourd. */
export const FOG_GRID_STEP = 4;

/** Façon de lever le brouillard. */
export type FogGesture = 'brush' | 'zone' | 'place' | 'road';

/** Le brouillard d'une carte. */
export interface MapFog {
  look: FogLook;
  /** Un point par `FOG_GRID_STEP` unités, ligne par ligne : 1 si le brouillard y est levé, 0 s'il cache la carte. */
  lifted: Uint8Array;
}

/** Ce qu'il faut savoir d'une carte pour connaître la taille de sa grille. */
interface MapSize {
  w: number;
  h: number;
  cs: number;
}

/** `look` est-il l'un des trois aspects ? */
export const isFogLook = (look: unknown): look is FogLook => typeof look === 'string' && Object.hasOwn(FOG_LOOKS, look);

/** Nombre de colonnes et de lignes de la grille d'une carte. */
export const fogGridSize = ({ w, h, cs }: MapSize) => ({
  columns: Math.ceil((w * cs) / FOG_GRID_STEP),
  rows: Math.ceil((h * cs) / FOG_GRID_STEP),
});

/** Un brouillard qui couvre toute la carte. */
export function fullFog(size: MapSize, look: FogLook = DEFAULT_FOG_LOOK): MapFog {
  const { columns, rows } = fogGridSize(size);
  return { look, lifted: new Uint8Array(columns * rows) };
}

/** Le brouillard à enregistrer : les longueurs des suites de points, cachés puis levés, en alternance (base 36). */
export function fogToPlain({ look, lifted }: MapFog) {
  const runs: string[] = [];
  let state = 0,
    start = 0;
  for (let i = 0; i <= lifted.length; i++) {
    if (i < lifted.length && lifted[i] === state) continue;
    runs.push((i - start).toString(36));
    start = i;
    state = 1 - state;
  }
  return { look, lifted: runs.join(' ') };
}

/** Relit un brouillard enregistré ; `undefined` s'il n'y en a pas, tout caché s'il ne correspond pas à la carte. */
export function readFog(plain: unknown, size: MapSize): MapFog | undefined {
  if (!plain || typeof plain !== 'object') return undefined;
  const { look, lifted } = plain as { look?: unknown; lifted?: unknown },
    fog = fullFog(size, isFogLook(look) ? look : DEFAULT_FOG_LOOK);
  if (typeof lifted !== 'string') return fog;
  const lengths = lifted.split(' ').map((length) => parseInt(length, 36));
  // une grille abîmée ne doit rien montrer aux joueurs : tout reste caché
  if (lengths.some((length) => !(length >= 0)) || lengths.reduce((a, b) => a + b, 0) !== fog.lifted.length) return fog;
  let position = 0;
  lengths.forEach((length, i) => {
    fog.lifted.fill(i % 2, position, position + length);
    position += length;
  });
  return fog;
}
