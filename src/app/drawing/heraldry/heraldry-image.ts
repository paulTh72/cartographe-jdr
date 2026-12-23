/**
 * heraldry-image
 * Un écu ou une bannière demande des centaines de traits : chacun est dessiné une seule fois par modèle, couleur,
 * emblème, style et finesse, avec son ombre portée, dans une image gardée en mémoire puis recopiée sur la carte.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { bannerDesignsOf } from './banners/banner-designs.js';
import { drawEmblem, type EmblemDesign, emblemOf } from './emblems/emblem-designs.js';
import { shieldDesignsOf } from './shields/shield-designs.js';
import { drawPlaceSign } from './signs/place-signs.js';
import { HeraldryBrush } from './tools/heraldry-brush.js';
import { realmDye } from './tools/heraldry-colors.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';

/** Ce qu'il faut dessiner. */
export interface HeraldrySubject {
  kind: 'shield' | 'banner';
  designIndex: number;
  /** Couleur du royaume (« #rrggbb »). */
  color: string;
  /** Type du lieu : son signe est sur l'écu tant qu'aucun emblème n'est choisi. */
  placeType: string;
  /** Emblème choisi (`MapItem.emblem`). */
  emblemId?: string;
}

/** Cadre des dessins, en unités de dessin, autour du point (0, 0) au milieu de l'écu ou de la toile. */
export const HERALDRY_FRAME = { halfWidth: 68, above: 92, below: 80 };

/** Finesses possibles des images, en pixels par unité de dessin. */
const IMAGE_RESOLUTIONS = [0.5, 1, 2, 4];
/** Marge de finesse : l'image est réduite à la pose, et ses traits fins restent nets. */
const SHARPNESS_MARGIN = 1.4;
/** Images gardées : au-delà, la plus ancienne est oubliée. */
const MAX_IMAGES = 160;

/** Départ de la suite de nombres fixe de chaque modèle : il garde les détails validés sur les planches. */
const FIRST_SEEDS = { shield: 3, banner: 41 };
const SEEDS_PER_DESIGN = 3;

/** Un emblème choisi est un peu plus grand que le signe du lieu, pour rester lisible sur une petite carte. */
const EMBLEM_ENLARGEMENT = 1.08;
const SMALLEST_EMBLEM_SCALE = 0.8;

/** Ombre portée sur la carte, en unités de dessin. */
const SHADOW = { color: 'rgba(40, 28, 20, 0.3)', blur: 2.5, offsetX: 3.2, offsetY: 3.6 };

const heraldryImages = new Map<string, HTMLCanvasElement>();

/** Clé d'une image : le type du lieu n'y compte que s'il change le dessin. */
function imageKeyOf(subject: HeraldrySubject, emblem: EmblemDesign | undefined, resolution: number): string {
  const { kind, designIndex, color, placeType } = subject,
    sign = emblem ? emblem.id : kind === 'shield' ? 'lieu:' + placeType : '',
    crest = kind === 'shield' && placeType === 'capitale' ? 'coiffe' : '';
  return [activeMapStyle.current.id, kind, designIndex, color, sign, crest, resolution].join('/');
}

/** Dessine l'écu, avec l'emblème choisi ou le signe du lieu. */
function drawShield(brush: HeraldryBrush, subject: HeraldrySubject, emblem: EmblemDesign | undefined) {
  const styleId = activeMapStyle.current.id,
    drawDesign = shieldDesignsOf(styleId)[subject.designIndex];
  drawDesign(
    brush,
    realmDye(subject.color),
    (x, y, scale) =>
      emblem
        ? brush.placeAt(x, y, Math.max(SMALLEST_EMBLEM_SCALE, scale * EMBLEM_ENLARGEMENT), () =>
            drawEmblem(brush, emblem),
          )
        : brush.placeAt(x, y, scale, () => drawPlaceSign(brush, subject.placeType, styleId)),
    subject.placeType === 'capitale',
  );
}

/** Crée une toile au cadre des dessins, avec son repère posé au point (0, 0). */
function createFrameCanvas(resolution: number): CanvasRenderingContext2D {
  const canvas = createMemoryCanvas(),
    context = canvas.getContext('2d'),
    { halfWidth, above, below } = HERALDRY_FRAME;
  canvas.width = Math.ceil(halfWidth * 2 * resolution);
  canvas.height = Math.ceil((above + below) * resolution);
  context.setTransform(resolution, 0, 0, resolution, halfWidth * resolution, above * resolution);
  return context;
}

/** Recopie un dessin fini avec son ombre : posée après coup, elle suit la silhouette au lieu de chaque trait. */
function withCastShadow(drawing: HTMLCanvasElement, resolution: number): HTMLCanvasElement {
  const context = createFrameCanvas(resolution);
  context.resetTransform();
  context.shadowColor = SHADOW.color;
  context.shadowBlur = SHADOW.blur * resolution;
  context.shadowOffsetX = SHADOW.offsetX * resolution;
  context.shadowOffsetY = SHADOW.offsetY * resolution;
  context.drawImage(drawing, 0, 0);
  return context.canvas;
}

/** Dessine l'image d'un écu ou d'une bannière. */
function drawHeraldryImage(subject: HeraldrySubject, emblem: EmblemDesign | undefined, resolution: number) {
  const { kind, designIndex, color } = subject,
    style = activeMapStyle.current,
    context = createFrameCanvas(resolution),
    brush = new HeraldryBrush(context, style, FIRST_SEEDS[kind] + designIndex * SEEDS_PER_DESIGN);
  if (kind === 'shield') drawShield(brush, subject, emblem);
  else bannerDesignsOf(style.id)[designIndex](brush, realmDye(color), emblem && (() => drawEmblem(brush, emblem)));
  return withCastShadow(context.canvas, resolution);
}

/** L'image d'un écu ou d'une bannière dans le style courant, assez fine pour `neededResolution`. */
export function heraldryImage(subject: HeraldrySubject, neededResolution: number): HTMLCanvasElement {
  const finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
    resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution * SHARPNESS_MARGIN) ?? finest,
    emblem = emblemOf(subject.emblemId),
    imageKey = imageKeyOf(subject, emblem, resolution);
  let image = heraldryImages.get(imageKey);
  // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
  if (image) heraldryImages.delete(imageKey);
  else image = drawHeraldryImage(subject, emblem, resolution);
  heraldryImages.set(imageKey, image);
  if (heraldryImages.size > MAX_IMAGES) heraldryImages.delete(heraldryImages.keys().next().value);
  return image;
}

/** La couleur d'un royaume telle que le style courant la peint sur un écu. */
export function fieldColorOf(color: string): string {
  const context = createMemoryCanvas().getContext('2d');
  return new HeraldryBrush(context, activeMapStyle.current, FIRST_SEEDS.shield).pen.color(realmDye(color));
}

/** Dessine un emblème seul, sans écu, ou le signe du lieu si l'emblème n'existe pas (vignettes du choix). */
export function drawLoneEmblem(context: CanvasRenderingContext2D, emblemId: string, placeType: string) {
  const style = activeMapStyle.current,
    brush = new HeraldryBrush(context, style, FIRST_SEEDS.shield),
    emblem = emblemOf(emblemId);
  if (emblem) drawEmblem(brush, emblem);
  else drawPlaceSign(brush, placeType, style.id);
}
