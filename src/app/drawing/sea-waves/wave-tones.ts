/**
 * wave-tones
 * Couleurs des grandes vagues, tirées de la mer sur laquelle elles sont posées : la vague reprend l'eau
 * qui l'entoure, un peu plus claire sur la crête et plus foncée dans le creux, pour ne pas faire tache.
 */
import { appState } from '../../core/state.js';
import { activeMapStyle, worldTerrainColor } from '../../core/render-style.js';
import { hexToRgb, lightnessOf } from '../../core/utils/color.util.js';
import { WORLD_TERRAINS } from '../../models/terrain.model.js';

/** Couleurs d'une vague. */
export interface WaveTones {
  /** Contour à la plume des vagues gravées. */
  ink: string;
  /** Hachures des vagues gravées. */
  hatch: string;
  /** Fond clair des vagues gravées. */
  engravedPaper: string;
  /** Crête et lèvre claires des vagues peintes. */
  light: string;
  /** Masse des vagues peintes. */
  wash: string;
  /** Creux et ombres des vagues peintes. */
  deep: string;
  /** Spirales et traits d'écume des vagues peintes. */
  foam: string;
  /** Pour un monstre dont la couleur est choisie : cette couleur (rouge, vert, bleu), et les tons de la mer sous lui. */
  chosen?: { body: number[]; sea: WaveTones };
}

/** Demi-largeur et demi-hauteur (unités de carte) de la zone de mer dont on prend la couleur moyenne. */
const SAMPLE_HALF_WIDTH = 60;
const SAMPLE_HALF_HEIGHT = 40;
/** On lit un pixel sur ce nombre, dans chaque sens : la moyenne n'a pas besoin de tous. */
const SAMPLE_STEP = 4;

/** Au-delà, on vide le cache : déplacer une vague à la main crée une entrée par position. */
const MAX_CACHED_TONES = 500;
/** Couleurs déjà calculées, par position de vague ; vidé quand le terrain est redessiné. */
const tonesCache = new Map<string, WaveTones>();

/** Oublie les couleurs calculées : la mer sous les vagues a pu changer. */
export function forgetWaveTones() {
  tonesCache.clear();
}

/** Couleurs d'une vague posée en (x, y), ou celles de la mer du style quand la vague n'est pas sur la carte (aperçus). */
export function waveTonesAt(x: number | undefined, y: number | undefined): WaveTones {
  const key = activeMapStyle.current.id + ':' + x + ':' + y;
  let tones = tonesCache.get(key);
  if (!tones) {
    const sea = x === undefined || y === undefined ? null : averageSeaColor(x, y);
    tones = tonesFromSea(sea || hexToRgb(worldTerrainColor('o', WORLD_TERRAINS.o.c)));
    if (tonesCache.size >= MAX_CACHED_TONES) tonesCache.clear();
    tonesCache.set(key, tones);
  }
  return tones;
}

/** Les tons d'un monstre de couleur choisie (« #rrggbb »), posé sur la mer `sea` ; il est gris sur la brigandine. */
export function monsterTonesFromColor(color: string, sea: WaveTones): WaveTones {
  const channels = hexToRgb(color),
    body = activeMapStyle.current.mono ? Array(3).fill(lightnessOf(channels)) : channels;
  return { ...tonesFromSea(body), chosen: { body, sea } };
}

/** Couleur moyenne du terrain déjà peint autour du point, ou null hors de la carte. */
function averageSeaColor(x: number, y: number): number[] | null {
  const canvas = appState.terrainCanvas,
    context = appState.terrainCtx,
    scale = appState.terrainScale,
    left = Math.max(0, Math.round((x - SAMPLE_HALF_WIDTH) * scale)),
    top = Math.max(0, Math.round((y - SAMPLE_HALF_HEIGHT) * scale)),
    width = Math.min(canvas.width, Math.round((x + SAMPLE_HALF_WIDTH) * scale)) - left,
    height = Math.min(canvas.height, Math.round((y + SAMPLE_HALF_HEIGHT) * scale)) - top;
  if (!context || width <= 0 || height <= 0) return null;
  const pixels = context.getImageData(left, top, width, height).data,
    sum = [0, 0, 0];
  let count = 0;
  for (let row = 0; row < height; row += SAMPLE_STEP)
    for (let column = 0; column < width; column += SAMPLE_STEP) {
      const index = (row * width + column) * 4;
      for (let channel = 0; channel < 3; channel++) sum[channel] += pixels[index + channel];
      count++;
    }
  return sum.map((total) => total / count);
}

/** Éclaircissement (positif, vers le blanc) ou assombrissement (négatif) de chaque ton, par rapport à la mer. */
const LIGHT_SHIFT = 0.22;
const WASH_SHIFT = -0.12;
const DEEP_SHIFT = -0.32;
const FOAM_SHIFT = 0.75;
const ENGRAVED_PAPER_SHIFT = 0.3;
const INK_SHIFT = -0.62;
const HATCH_SHIFT = -0.45;

/** Les tons d'une vague à partir de la couleur de la mer (rouge, vert, bleu). */
function tonesFromSea(sea: number[]): WaveTones {
  const shifted = (amount: number) =>
    sea.map((value) => (amount >= 0 ? value + (255 - value) * amount : value * (1 + amount)));
  // L'encre garde la moitié de la couleur du trait de côte du style : sur un parchemin jaune,
  // la mer seule assombrie tournerait au kaki.
  const coastInk = hexToRgb(activeMapStyle.current.coast.line[0]),
    withCoastInk = (rgb: number[]) => rgb.map((value, channel) => (value + coastInk[channel]) / 2);
  return {
    ink: rgba(withCoastInk(shifted(INK_SHIFT)), 0.95),
    hatch: rgba(withCoastInk(shifted(HATCH_SHIFT)), 0.75),
    engravedPaper: rgba(shifted(ENGRAVED_PAPER_SHIFT), 0.92),
    light: rgba(shifted(LIGHT_SHIFT), 0.92),
    wash: rgba(shifted(WASH_SHIFT), 0.9),
    deep: rgba(shifted(DEEP_SHIFT), 0.9),
    foam: rgba(shifted(FOAM_SHIFT), 0.95),
  };
}

function rgba(rgb: number[], alpha: number) {
  return 'rgba(' + rgb.map(Math.round).join(',') + ',' + alpha + ')';
}
