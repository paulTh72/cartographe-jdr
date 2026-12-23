/**
 * port-image
 * Un port demande des milliers de traits : ses bâtiments sont dessinés une seule fois par modèle, par style et par
 * finesse, dans une image gardée en mémoire, puis recopiés sur la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { portLookOf } from './port-looks.js';
import { PORT_MODELS } from './port-models.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Cadre d'un dessin, en unités de dessin, autour du point (0, 0) du port. */
const FRAME = { left: -74, top: -84, width: 126, height: 104 };
/** Finesses possibles des images, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [0.5, 1, 2, 4, 8];
/** Départ de la suite de nombres fixe du premier modèle : les détails validés sur la planche. */
const FIRST_SEED = 3;

const portImages = new Map<string, HTMLCanvasElement>();

/** Une plume dans le style courant, toujours la même suite de détails pour un modèle. */
export function portPen(context: CanvasRenderingContext2D, modelIndex: number): SettlementPen {
  return new SettlementPen(context, shipStyleFor(activeMapStyle.current), modelIndex + FIRST_SEED);
}

/** Dessine les bâtiments et le quai du modèle ; `isWet` : le pied du quai est dans l'eau. */
export function drawPortBuildings(c: CanvasRenderingContext2D, modelIndex: number, isWet: boolean) {
  const { a, b } = c.getTransform();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(portImage(modelIndex, isWet, Math.hypot(a, b)), FRAME.left, FRAME.top, FRAME.width, FRAME.height);
}

/** L'image du port, au moins aussi fine que demandé (dans la limite du possible). */
function portImage(modelIndex: number, isWet: boolean, neededResolution: number): HTMLCanvasElement {
  const styleId = activeMapStyle.current.id,
    finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
    imageKey = [modelIndex, isWet, styleId, resolution].join('/'),
    known = portImages.get(imageKey);
  if (known) return known;
  const canvas = createMemoryCanvas(),
    context = canvas.getContext('2d');
  canvas.width = FRAME.width * resolution;
  canvas.height = FRAME.height * resolution;
  context.scale(resolution, resolution);
  context.translate(-FRAME.left, -FRAME.top);
  PORT_MODELS[modelIndex].draw(portPen(context, modelIndex), portLookOf(styleId), isWet);
  portImages.set(imageKey, canvas);
  return canvas;
}
