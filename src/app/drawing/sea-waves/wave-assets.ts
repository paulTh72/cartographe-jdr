/**
 * wave-assets
 * Les grandes vagues de la carte du monde, comme éléments à poser : gravées ou peintes, elles prennent
 * la couleur de la mer sous elles. On les pose à la main : la génération d'un monde n'en met aucune.
 */
import { drawEngravedWave, drawScrollWave, drawTwinWaves } from './engraved-waves.js';
import { drawPaintedWave, drawPaintedWaveGroup } from './painted-waves.js';
import { WaveTones, waveTonesAt } from './wave-tones.js';
import type { MapItem } from '../../models/map.model.js';

/** Les dessins sont faits petits ; ils sont agrandis d'autant pour être à la taille d'une île. */
const WAVE_DRAWING_SCALE = 2;
/** Rayon de l'élément (sélection, place de l'étiquette), en unités de carte. */
const WAVE_RADIUS = 60;

type WaveDrawing = (c: CanvasRenderingContext2D, tones: WaveTones) => void;

/** Un élément « vague » qui dessine `drawing` aux couleurs de la mer sous lui. */
function waveAsset(name: string, drawing: WaveDrawing) {
  return {
    n: name,
    r: WAVE_RADIUS,
    /** Toujours dessinée à la taille choisie, sans taille minimale à l'écran (voir `iconScale`). */
    keepsChosenSize: true,
    d(c: CanvasRenderingContext2D, item: Partial<MapItem>) {
      const tones = waveTonesAt(item.x, item.y);
      c.save();
      c.scale(WAVE_DRAWING_SCALE, WAVE_DRAWING_SCALE);
      drawing(c, tones);
      c.restore();
    },
  };
}

/** Les types de vagues ; leurs clés sont enregistrées dans les cartes et ne changent plus. */
export const WAVE_ASSETS = {
  vague: waveAsset('Vague gravée', drawEngravedWave),
  vaguevolutes: waveAsset('Vague à volutes', drawScrollWave),
  deuxvagues: waveAsset('Deux vagues', drawTwinWaves),
  vaguespeintes: waveAsset('Vagues peintes', drawPaintedWaveGroup),
  vaguepeinte: waveAsset('Vague peinte', drawPaintedWave),
};

/** Clés des types de vagues, dans l'ordre du panneau. */
export const WAVE_KEYS = Object.keys(WAVE_ASSETS);
