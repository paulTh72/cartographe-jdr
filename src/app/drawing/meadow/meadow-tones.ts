/**
 * meadow-tones
 * Teinte d'une prairie (style DnD peint) selon son humidité : sec → vert-jaune → verdoyant.
 */
import { hexToRgb } from '../../core/utils/color.util.js';

/** Les trois tons d'une prairie, en rouge, vert, bleu. */
export type MeadowTones = { dry: number[]; mid: number[]; lush: number[] };

/** Ce qu'il faut pour peindre les prairies d'une carte : humidité de chaque case et tons du style. */
export type MeadowColoring = { wetness: Float32Array; tones: MeadowTones };

/** Lit les tons des prairies d'un style ({ dry, mid, lush } en couleurs CSS). */
export function readMeadowTones(styleMeadow: { dry: string; mid: string; lush: string }): MeadowTones {
  return { dry: hexToRgb(styleMeadow.dry), mid: hexToRgb(styleMeadow.mid), lush: hexToRgb(styleMeadow.lush) };
}

/** Couleur d'une prairie d'humidité donnée (0 sec … 1 verdoyant), en passant par le vert-jaune. */
export function mixMeadowTone(tones: MeadowTones, wetness: number) {
  const [from, to, share] =
    wetness < 0.5 ? [tones.dry, tones.mid, wetness * 2] : [tones.mid, tones.lush, (wetness - 0.5) * 2];
  return from.map((channel, k) => channel + (to[k] - channel) * share);
}
