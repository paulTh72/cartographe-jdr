/**
 * title-cartouche
 * Le cartouche de titre, en haut à gauche de la carte, habillé selon le style de la carte
 * et écrit dans l'écriture des noms de la carte (titre dans la police des titres,
 * sous-titre dans celle des lieux).
 * Étapes : mesurer les textes, dessiner le cadre du style, puis écrire le titre et ses ornements.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { Lettering } from '../../models/lettering.model.js';
import { ribbonTitle } from '../brigandine-extras.drawing.js';
import { activeLettering } from '../text.drawing.js';
import { cartoucheLookFor, type CartoucheLook } from './cartouche-looks.js';
import { drawEngravedFrame, drawGoldSeparator, drawPlaqueFrame } from './cartouche-frames.js';
import { drawFleuron } from './cartouche-ornaments.js';
import { drawScrollFrame, SCROLL_SIDE_ROOM } from './cartouche-scrolls.js';

/** Taille du titre et du sous-titre. */
const TITLE_SIZE = 24;
const SUBTITLE_SIZE = 13;
/** Espacement des lettres du titre, en part de sa taille. */
const TITLE_LETTER_SPACING = 0.08;
/** Place entre le titre et le bord du cadre, fleurons compris. */
const SIDE_PADDING = 30;
/** Hauteur du cartouche, avec ou sans sous-titre. */
const HEIGHT_WITH_SUBTITLE = 62;
const HEIGHT_TITLE_ONLY = 46;
/** Les ornements (rouleaux, volutes, fronton) dépassent du cadre : on décale le cartouche d'autant. */
const ORNAMENT_ROOM_LEFT = 16;
const ORNAMENT_ROOM_TOP = 15;
/** Écart entre le titre et ses fleurons. */
const FLEURON_GAP = 7;

/** Les textes du cartouche et leurs mesures. */
interface CartoucheText {
  title: string;
  subtitle: string;
  titleFont: string;
  subtitleFont: string;
  titleWidth: number;
  width: number;
  height: number;
}

/** Mesure le titre et le sous-titre, et en déduit la taille du cartouche. */
function measureCartouche(
  c: CanvasRenderingContext2D,
  lettering: Lettering,
  title: string,
  subtitle: string,
): CartoucheText {
  const titleFont = lettering.title.replace('{s}', String(TITLE_SIZE)),
    subtitleFont = lettering.place.replace('{s}', String(SUBTITLE_SIZE));
  c.font = titleFont;
  c.letterSpacing = TITLE_SIZE * TITLE_LETTER_SPACING + 'px';
  const titleWidth = c.measureText(title).width;
  c.letterSpacing = '0px';
  c.font = subtitleFont;
  const subtitleWidth = subtitle ? c.measureText(subtitle).width : 0,
    width = Math.max(titleWidth, subtitleWidth) + 2 * (SIDE_PADDING + SCROLL_SIDE_ROOM),
    height = subtitle ? HEIGHT_WITH_SUBTITLE : HEIGHT_TITLE_ONLY;
  return { title, subtitle, titleFont, subtitleFont, titleWidth, width, height };
}

/** Cadre du cartouche selon le style. */
function drawCartoucheFrame(c: CanvasRenderingContext2D, look: CartoucheLook, text: CartoucheText) {
  if (look.frame === 'engraved') drawEngravedFrame(c, look, text.width, text.height);
  else if (look.frame === 'plaque') drawPlaqueFrame(c, look, text.width, text.height);
  else drawScrollFrame(c, look, text.width, text.height, look.frame === 'tornScroll');
}

/** Titre, sous-titre et ornements, centrés dans le cadre. */
function drawCartoucheText(c: CanvasRenderingContext2D, look: CartoucheLook, text: CartoucheText) {
  const centerX = text.width / 2,
    titleY = text.subtitle ? text.height * 0.4 : text.height / 2,
    subtitleY = text.height * 0.75;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = look.titleInk;
  c.font = text.titleFont;
  c.letterSpacing = TITLE_SIZE * TITLE_LETTER_SPACING + 'px';
  c.fillText(text.title, centerX, titleY);
  c.letterSpacing = '0px';
  const fleuronX = text.titleWidth / 2 + FLEURON_GAP;
  for (const direction of [-1, 1]) drawFleuron(c, centerX + direction * fleuronX, titleY, direction, look.ink);
  if (!text.subtitle) return;
  if (look.frame === 'plaque') drawGoldSeparator(c, centerX, text.height * 0.59, text.titleWidth * 0.3);
  c.font = text.subtitleFont;
  c.fillStyle = look.ink;
  c.fillText(text.subtitle, centerX, subtitleY);
}

/**
 * Dessine le cartouche de titre dans le coin haut gauche, à `margin` du bord.
 * `scale` agrandit le cartouche avec la carte ; le style Brigandine garde son ruban,
 * qui cherche le coin le plus libre (et laisse les coins bas à la légende et à l'échelle si elles sont là).
 */
export function drawTitleCartouche(
  c: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  map: {
    width: number;
    height: number;
    scale: number;
    margin: number;
    border: number;
    legendShown: boolean;
    scaleShown: boolean;
  },
) {
  const look = cartoucheLookFor(activeMapStyle.current.id),
    lettering = activeLettering();
  if (look.frame === 'ribbon') {
    ribbonTitle(
      c,
      title,
      subtitle,
      map.scale,
      map.width,
      map.height,
      map.border,
      { bottomLeft: map.scaleShown, bottomRight: map.legendShown },
      lettering,
    );
    return;
  }
  c.save();
  const text = measureCartouche(c, lettering, title, subtitle);
  c.translate(map.margin + ORNAMENT_ROOM_LEFT * map.scale, map.margin + ORNAMENT_ROOM_TOP * map.scale);
  c.scale(map.scale, map.scale);
  drawCartoucheFrame(c, look, text);
  drawCartoucheText(c, look, text);
  c.restore();
}
