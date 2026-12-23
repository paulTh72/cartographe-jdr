/**
 * parchment-edges
 * Où se voit le parchemin, pour chacun des cinq bords : une opacité de 0 à 1 selon la profondeur du point dans les
 * terres inconnues (positive dedans, négative dehors, en unités de carte). Les couches se posent l'une sur l'autre.
 */
import type { UnknownLandsEdge } from '../../models/unknown-lands.model.js';
import { type PaperColor, type WornPaperTones, paperRgba } from '../worn-paper/worn-paper-tones.js';
import {
  blotchNoise,
  fineNoise,
  lipNoise,
  strokeReachNoise,
  tearNoise,
  thickHairNoise,
  thinHairNoise,
} from './edge-noise.js';

/** Profondeur au-delà de laquelle tout est couvert, et celle en deçà de laquelle rien ne l'est, quel que soit le bord. */
export const FULLY_COVERED_DEPTH = 26;
export const NEVER_COVERED_DEPTH = -34;

/** Profondeur en un point, et opacité d'une couche en ce point. */
export type DepthAt = (x: number, y: number) => number;
type OpacityAt = (depth: number, x: number, y: number) => number;

/** Une couche : sa matière (le parchemin, les lignes de visée ou une couleur) et son opacité en chaque point. */
export interface EdgeLayer {
  material: 'parchment' | 'surveyLines' | { color: string };
  opacityAt: OpacityAt;
}

/** Passage progressif de 0 (en `low`) à 1 (en `high`). */
function fadeBetween(low: number, high: number, position: number): number {
  const share = Math.max(0, Math.min(1, (position - low) / (high - low)));
  return share * share * (3 - 2 * share);
}

const mixPaper = (from: PaperColor, to: PaperColor, share: number) =>
  from.map((channel, i) => channel + (to[i] - channel) * share) as PaperColor;

/** Parchemin nu : le dessin s'efface en douceur, par nappes. */
const softFade: OpacityAt = (depth, x, y) =>
  fadeBetween(-10, 4, depth + (blotchNoise(x, y) - 0.5) * 16 + (fineNoise(x, y) - 0.5) * 6);

/** Tracés du cartographe : le même fondu, plus serré, pour rester derrière le pointillé. */
const shortFade: OpacityAt = (depth, x, y) =>
  fadeBetween(-6, 3, depth + (blotchNoise(x, y) - 0.5) * 7 + (fineNoise(x, y) - 0.5) * 5);

/** Peinture inachevée : des coups de pinceau de longueurs inégales, qui finissent à sec en poils séparés. */
const dryBrush: OpacityAt = (depth, x, y) => {
  const covered = fadeBetween(-28, 6, depth - (strokeReachNoise(x, y) - 0.5) * 24);
  if (!covered) return 0;
  const hair = thinHairNoise(x, y) * 0.6 + thickHairNoise(x, y) * 0.4;
  return fadeBetween(-0.06, 0.06, covered * 1.12 - hair - (fineNoise(x, y) - 0.5) * 0.12);
};

/** Profondeur corrigée par les dents de la déchirure. */
const tornDepth: OpacityAt = (depth, x, y) => depth + (tearNoise(x, y) - 0.5) * 11 + (fineNoise(x, y) - 0.5) * 1.6;
const tornSheet: OpacityAt = (depth, x, y) => fadeBetween(-0.35, 0.35, tornDepth(depth, x, y));
/** La tranche claire de la feuille déchirée dépasse un peu, plus ou moins selon l'endroit. */
const tornLip: OpacityAt = (depth, x, y) => tornSheet(depth + 0.7 + lipNoise(x, y) * 2.4, x, y);

/** Décalage de l'ombre de la feuille : la lumière vient d'en haut à gauche. */
const SHEET_SHADOW_OFFSET = 3;

/** Carte déchirée : la tranche claire, le parchemin dessous, et l'ombre de la feuille sur lui. */
function tornLayers(tones: WornPaperTones, depthAt: DepthAt): EdgeLayer[] {
  const shadowOnParchment: OpacityAt = (depth, x, y) => {
    const fromSheet = depthAt(x - SHEET_SHADOW_OFFSET, y - SHEET_SHADOW_OFFSET);
    return tornSheet(depth, x, y) * 0.5 * (1 - fadeBetween(-5, 6, fromSheet));
  };
  return [
    { material: { color: paperRgba(mixPaper(tones.back, [255, 255, 255], 0.72), 1) }, opacityAt: tornLip },
    { material: 'parchment', opacityAt: tornSheet },
    { material: { color: paperRgba(mixPaper(tones.edge, tones.shadow, 0.4), 1) }, opacityAt: shadowOnParchment },
  ];
}

/** Les couches du bord `edge`, de la première posée à la dernière. */
export function edgeLayers(edge: UnknownLandsEdge, tones: WornPaperTones, depthAt: DepthAt): EdgeLayer[] {
  switch (edge) {
    case 'pinceau':
      return [{ material: 'parchment', opacityAt: dryBrush }];
    case 'dechire':
      return tornLayers(tones, depthAt);
    case 'nuages':
      return [{ material: 'parchment', opacityAt: (depth) => fadeBetween(-1, 3, depth) }];
    case 'traces':
      return [
        { material: 'parchment', opacityAt: shortFade },
        { material: 'surveyLines', opacityAt: (depth) => fadeBetween(6, 12, depth) },
      ];
    default:
      return [{ material: 'parchment', opacityAt: softFade }];
  }
}
