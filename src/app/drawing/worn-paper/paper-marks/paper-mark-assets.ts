/**
 * paper-mark-assets
 * Les marques du papier qui a vécu, comme éléments à poser (rubrique « Usure du papier ») : taches,
 * vin, encre, cire, brûlure, doigts, moisissure, trous de vers, sang et trous de punaise. On les déplace,
 * les tourne et les supprime comme la rose des vents. Elles ne sont pas dessinées avec les autres
 * éléments mais avec le papier (voir worn-paper), par-dessus les noms et le cadre, sous les plis.
 */
import { activeMapStyle } from '../../../core/render-style.js';
import type { MapItem } from '../../../models/map.model.js';
import { drawFoxingCluster, drawStain, STAIN_VARIANT_COUNT } from '../paper-stains.js';
import { wornPaperTonesFor, type WornPaperTones } from '../worn-paper-tones.js';
import { drawBurn, drawFingerprint, drawMold, drawPinhole, drawWormholes } from './damage-marks.js';
import { drawBloodDrops, drawInkBlot, drawWaxDrops, drawWineRing } from './spill-marks.js';

/** Types de marques, enregistrés dans les cartes. Ces valeurs ne se renomment jamais. */
export const WATER_STAIN = 'usure_tache';
export const FOXING = 'usure_rouille';
export const WINE_RING = 'usure_vin';
export const INK_BLOT = 'usure_encre';
export const WAX_DROPS = 'usure_cire';
export const BURN = 'usure_brulure';
export const FINGERPRINT = 'usure_doigt';
export const MOLD = 'usure_moisissure';
export const WORMHOLES = 'usure_vers';
export const BLOOD_DROPS = 'usure_sang';
export const PINHOLE = 'usure_punaise';

/** Rayon d'une tache d'eau de taille 1, en unités de carte. */
const WATER_STAIN_RADIUS = 60;
/** Le tirage `v` de l'élément (entre 0 et 1) devient la graine de son dessin : sa forme reste la même. */
const SEED_RANGE = 65536;

type MarkDrawing = (context: CanvasRenderingContext2D, tones: WornPaperTones, seed: number, variant: number) => void;

/** Un élément « marque » de rayon `radius` (pour le sélectionner), dessiné par `drawing` aux couleurs du style. */
function markAsset(name: string, radius: number, drawing: MarkDrawing) {
  return {
    n: name,
    r: radius,
    d(context: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const random = item.v ?? 0.5;
      drawing(context, wornPaperTonesFor(activeMapStyle.current.id), Math.floor(random * SEED_RANGE), random);
    },
  };
}

/** Les marques ; leurs clés sont enregistrées dans les cartes. */
export const PAPER_MARK_ASSETS = {
  [WATER_STAIN]: markAsset('Tache d’eau', WATER_STAIN_RADIUS, (context, tones, seed, variant) =>
    drawStain(
      context,
      Math.floor(variant * STAIN_VARIANT_COUNT),
      0,
      0,
      WATER_STAIN_RADIUS,
      0,
      seed % 2 === 0,
      tones.stain,
    ),
  ),
  [FOXING]: markAsset('Piqûres de rouille', 34, (context, tones, seed) =>
    drawFoxingCluster(context, 0, 0, 1, tones.foxing, seed),
  ),
  [WINE_RING]: markAsset('Verre de vin', 50, (context, _tones, seed) => drawWineRing(context, seed)),
  [INK_BLOT]: markAsset('Pâté d’encre', 30, (context, tones, seed) => drawInkBlot(context, tones, seed)),
  [WAX_DROPS]: markAsset('Cire de bougie', 24, (context, _tones, seed) => drawWaxDrops(context, seed)),
  [BURN]: markAsset('Brûlure de bougie', 16, (context, tones, seed) => drawBurn(context, tones, seed)),
  [FINGERPRINT]: markAsset('Trace de doigt', 16, (context, tones, seed) => drawFingerprint(context, tones, seed)),
  [MOLD]: markAsset('Moisissure', 40, (context, _tones, seed) => drawMold(context, seed)),
  [WORMHOLES]: markAsset('Trous de vers', 24, (context, tones, seed) => drawWormholes(context, tones, seed)),
  [BLOOD_DROPS]: markAsset('Gouttes de sang', 24, (context, _tones, seed) => drawBloodDrops(context, seed)),
  [PINHOLE]: markAsset('Trou de punaise', 6, (context, tones, seed) => drawPinhole(context, tones, seed)),
};

/** Clés des marques, dans l'ordre du panneau. */
export const PAPER_MARK_KEYS = Object.keys(PAPER_MARK_ASSETS);

/** L'élément de type `type` est-il une marque du papier ? */
export function isPaperMark(type: string): boolean {
  return type in PAPER_MARK_ASSETS;
}

/** Dessine les marques posées sur la carte, chacune à sa place, tournée et agrandie comme l'élément. */
export function drawPaperMarks(context: CanvasRenderingContext2D, items: MapItem[]) {
  for (const item of items) {
    if (!isPaperMark(item.t)) continue;
    context.save();
    context.translate(item.x, item.y);
    context.rotate(item.r || 0);
    context.scale(item.s || 1, item.s || 1);
    PAPER_MARK_ASSETS[item.t].d(context, item);
    context.restore();
  }
}
