/**
 * style-filter
 * Couleurs du style appliquées à toute la carte dessinée : gris de Brigandine, et encre noire sur papier blanc
 * de DnD encre quand la carte a cette option.
 * À l'écran, c'est un filtre CSS ; dans une image exportée ou un aperçu, le même calcul est fait sur les pixels.
 */
import { activeMapStyle } from '../core/render-style.js';
import { currentMapLayout } from '../models/layout.model.js';
import { stylePixels } from './layout.drawing.js';

/** Éclaircit la carte avant le contraste : plus grand, plus de lavis du terrain disparaissent dans le blanc du papier. */
const WASH_REMOVAL = 1.2;
/** Contraste de l'encre noire : plus grand, plus de demi-teintes deviennent du blanc ou du noir. */
const INK_CONTRAST = 2.1;
/** Clarté du papier (1 = blanc pur), et part de teinte chaude qu'on lui rend. */
const PAPER_BRIGHTNESS = 0.97;
const PAPER_WARMTH = 0.12;
const BLACK_INK_FILTER = `grayscale(1) brightness(${WASH_REMOVAL}) contrast(${INK_CONTRAST}) brightness(${PAPER_BRIGHTNESS}) sepia(${PAPER_WARMTH})`;
/** Part du rouge, du vert et du bleu dans la clarté, celles du filtre CSS `grayscale`. */
const LIGHTNESS_SHARES = [0.2126, 0.7152, 0.0722];
/** Somme des parts de rouge, de vert et de bleu du filtre CSS `sepia` pour un gris. */
const SEPIA_GAINS = [1.351, 1.203, 0.937];
/** Hauteur des bandes de pixels traitées d'un coup : une grande image entière prendrait trop de mémoire. */
const BAND_HEIGHT = 256;

/** Vrai si la carte ouverte est imprimée en noir sur papier blanc : son style le propose, et l'option est choisie. */
export function isOnWhitePaper(): boolean {
  return !!activeMapStyle.current.offersWhitePaper && currentMapLayout().whitePaper;
}

/** Filtre CSS du style courant ; vide s'il n'en a pas. */
export function styleFilterCss(): string {
  if (isOnWhitePaper()) return BLACK_INK_FILTER;
  return activeMapStyle.current.mono ? 'grayscale(1)' : '';
}

/** Applique le filtre du style courant aux pixels d'une image déjà dessinée. */
export function filterStylePixels(canvas: HTMLCanvasElement) {
  if (activeMapStyle.current.mono) stylePixels(canvas, 'mono');
  if (isOnWhitePaper()) turnToBlackInk(canvas);
}

function turnToBlackInk(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d'),
    tones = blackInkTones();
  if (!context) return;
  for (let top = 0; top < canvas.height; top += BAND_HEIGHT) {
    const image = context.getImageData(0, top, canvas.width, Math.min(BAND_HEIGHT, canvas.height - top)),
      { data: pixels } = image;
    for (let i = 0; i < pixels.length; i += 4) {
      const lightness = Math.round(
        pixels[i] * LIGHTNESS_SHARES[0] + pixels[i + 1] * LIGHTNESS_SHARES[1] + pixels[i + 2] * LIGHTNESS_SHARES[2],
      );
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] = tones[channel][lightness];
    }
    context.putImageData(image, 0, top);
  }
}

/** Pour chaque clarté de 0 à 255, le rouge, le vert et le bleu que donne le filtre CSS. */
function blackInkTones(): Uint8ClampedArray[] {
  return SEPIA_GAINS.map((gain) =>
    Uint8ClampedArray.from({ length: 256 }, (_, lightness) => {
      const lightened = Math.min(1, (lightness / 255) * WASH_REMOVAL),
        contrasted = Math.max(0, Math.min(1, (lightened - 0.5) * INK_CONTRAST + 0.5));
      return contrasted * PAPER_BRIGHTNESS * (1 - PAPER_WARMTH + PAPER_WARMTH * gain) * 255;
    }),
  );
}
