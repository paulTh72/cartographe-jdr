/**
 * worn-paper-tones
 * Couleurs du papier qui a vécu, propres à chaque style de carte : la tache de thé d'une aquarelle
 * n'a pas la teinte de celle d'un parchemin de pirate, et la brigandine reste dans les gris.
 */

/** Une couleur sans opacité, en rouge, vert, bleu (0 à 255). */
export type PaperColor = [number, number, number];

/** Les tons d'un papier usé : du plus foncé (bord roussi) au plus clair (pli frotté). */
export interface WornPaperTones {
  /** Taches d'eau ou de thé, et leur bord plus foncé. */
  stain: PaperColor;
  /** Piqûres de rouille (petits points roux du vieux papier). */
  foxing: PaperColor;
  /** Côté à l'ombre d'un pli, et fibres foncées du grain. */
  shadow: PaperColor;
  /** Côté éclairé d'un pli, papier frotté, fibres claires. */
  light: PaperColor;
  /** Bord roussi et rongé de la feuille. */
  edge: PaperColor;
  /** Dos du papier, qu'on voit sur un coin corné. */
  back: PaperColor;
  /** Encre d'un pâté renversé sur la carte. */
  ink: PaperColor;
}

const WARM_TONES: WornPaperTones = {
  stain: [146, 102, 48],
  foxing: [150, 86, 38],
  shadow: [96, 70, 40],
  light: [255, 248, 228],
  edge: [104, 66, 28],
  back: [243, 231, 200],
  ink: [34, 30, 48],
};

const TONES_BY_STYLE: Record<string, WornPaperTones> = {
  aquarelle: WARM_TONES,
  brigandine: {
    stain: [112, 108, 100],
    foxing: [118, 104, 90],
    shadow: [70, 70, 70],
    light: [255, 255, 255],
    edge: [64, 62, 58],
    back: [244, 244, 242],
    ink: [20, 20, 22],
  },
  dnd_encre: {
    stain: [128, 96, 52],
    foxing: [138, 80, 36],
    shadow: [80, 62, 40],
    light: [255, 246, 222],
    edge: [88, 60, 30],
    back: [236, 224, 191],
    ink: [28, 22, 18],
  },
  dnd_atlas: {
    stain: [122, 86, 40],
    foxing: [140, 78, 30],
    shadow: [84, 60, 32],
    light: [255, 244, 214],
    edge: [92, 56, 22],
    back: [239, 220, 174],
    ink: [30, 24, 20],
  },
  pirate: {
    stain: [118, 74, 28],
    foxing: [134, 70, 24],
    shadow: [78, 50, 22],
    light: [255, 240, 204],
    edge: [80, 44, 14],
    back: [234, 215, 164],
    ink: [26, 18, 12],
  },
};

/** Tons du papier usé pour le style de carte `styleId` (ceux de l'aquarelle pour un style inconnu). */
export function wornPaperTonesFor(styleId: string): WornPaperTones {
  return TONES_BY_STYLE[styleId] || WARM_TONES;
}

/** Écrit `color` avec l'opacité `alpha`, pour un `fillStyle` ou un arrêt de dégradé. */
export function paperRgba(color: PaperColor, alpha: number): string {
  return `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
}
