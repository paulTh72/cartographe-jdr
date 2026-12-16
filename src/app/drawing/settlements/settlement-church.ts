/**
 * settlement-church
 * L'église des lieux habités : nef vue de trois quarts (contreforts, fenêtres cintrées, portail,
 * toit à deux pans, rosace pour les grandes), avec un clocher à flèche sur sa gauche,
 * ou deux tours de façade pour la cathédrale.
 */
import { lightenOrDarken } from '../../core/utils/color.util.js';
import { circPath, fillShapeInMapStyle, iconRandom, polyPath, rectPath, W_STONE, wline } from '../watercolor.js';
import { drawBelfry } from './settlement-towers.js';

/** En dessous de ce tirage, les vitraux sont dorés et sertis ; sinon bleu sombre. */
const GOLDEN_GLASS_BELOW = 0.42;
/** Une nef plus large que cela a trois fenêtres au lieu de deux. */
const MIN_THREE_WINDOWS_WIDTH = 8.4;
/** Une nef au moins aussi large a une rosace (la cathédrale en a toujours une). */
const MIN_ROSE_WINDOW_WIDTH = 8.8;
/** Profondeur du pignon de la nef, en part de sa largeur, et sa fuite vers le haut. */
const NAVE_DEPTH_SHARE = 0.34;
const NAVE_DEPTH_SLANT = 0.44;

/** Une église : nef et clocher(s). Posée par le pied de son clocher. */
export interface ChurchShape {
  x: number;
  y: number;
  naveWidth: number;
  naveHeight: number;
  towerWidth: number;
  towerHeight: number;
  spireHeight: number;
  /** Cathédrale : deux tours de façade, sans portail visible. */
  twinTowers?: boolean;
}

/** Ce que les parties de l'église partagent. */
interface ChurchFrame {
  c: CanvasRenderingContext2D;
  roof: string;
  naveX: number;
  naveY: number;
  width: number;
  height: number;
  depth: number;
  goldenGlass: boolean;
  twinTowers: boolean;
}

/** Trace une baie cintrée (fenêtre ou portail) dont le haut est à `top`. */
function archedOpening(c: CanvasRenderingContext2D, centerX: number, top: number, width: number, height: number) {
  return () => {
    c.moveTo(centerX - width / 2, top + height);
    c.lineTo(centerX - width / 2, top + width / 2);
    c.arc(centerX, top + width / 2, width / 2, Math.PI, 0);
    c.lineTo(centerX + width / 2, top + height);
    c.closePath();
  };
}

/** Dessine une église. */
export function drawChurch(c: CanvasRenderingContext2D, shape: ChurchShape, roof: string) {
  const twinTowers = !!shape.twinTowers,
    church: ChurchFrame = {
      c,
      roof,
      goldenGlass: iconRandom() < GOLDEN_GLASS_BELOW,
      naveX: twinTowers ? shape.x : shape.x + shape.naveWidth * 0.18,
      naveY: twinTowers ? shape.y - 1.6 : shape.y,
      width: shape.naveWidth,
      height: shape.naveHeight,
      depth: shape.naveWidth * NAVE_DEPTH_SHARE,
      twinTowers,
    };
  drawNaveWalls(church);
  drawNaveWindows(church);
  if (!twinTowers) drawPortal(church);
  drawNaveRoof(church);
  if (twinTowers || church.width >= MIN_ROSE_WINDOW_WIDTH) drawRoseWindow(church);
  drawChurchTowers(c, shape, roof);
}

/** Pignon à l'ombre, façade claire au pied assombri, et deux contreforts. */
function drawNaveWalls({ c, naveX, naveY, width, height, depth }: ChurchFrame) {
  const right = naveX + width / 2,
    rise = depth * NAVE_DEPTH_SLANT;
  fillShapeInMapStyle(
    c,
    polyPath(c, [
      right,
      naveY,
      right + depth,
      naveY - rise,
      right + depth,
      naveY - rise - height,
      right,
      naveY - height,
    ]),
    '#cdb895',
  );
  fillShapeInMapStyle(c, rectPath(c, naveX - width / 2, naveY - height, width, height), '#efe4cf');
  c.globalAlpha = 0.1;
  c.fillStyle = '#6b543c';
  c.fillRect(naveX - width / 2, naveY - height * 0.18, width, height * 0.18);
  c.globalAlpha = 1;
  const buttress = lightenOrDarken(W_STONE, 0.06);
  fillShapeInMapStyle(
    c,
    rectPath(c, naveX - width / 2 - 0.35, naveY - height * 0.94, 1.15, height * 0.94),
    buttress,
    false,
  );
  fillShapeInMapStyle(
    c,
    rectPath(c, naveX + width / 2 - 0.8, naveY - height * 0.94, 1.15, height * 0.94),
    buttress,
    false,
  );
}

/** Deux ou trois fenêtres cintrées ; les vitraux dorés ont un meneau. */
function drawNaveWindows({ c, naveX, naveY, width, height, goldenGlass, twinTowers }: ChurchFrame) {
  const windowWidth = Math.max(1.1, width * 0.085),
    windowHeight = Math.max(1.9, height * 0.36),
    top = naveY - height * 0.77,
    count = width > MIN_THREE_WINDOWS_WIDTH ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const centerX = twinTowers
      ? naveX - width * 0.25 + (i * width * 0.5) / (count - 1)
      : naveX - width * 0.28 + (i * width * 0.56) / (count - 1);
    fillShapeInMapStyle(
      c,
      archedOpening(c, centerX, top, windowWidth, windowHeight),
      goldenGlass ? '#d7a94f' : '#4d6a83',
      false,
    );
    if (goldenGlass) wline(c, '#7a5a2a', 0.32, 0.65, [[centerX, top + 0.3, centerX, top + windowHeight - 0.2]]);
  }
}

/** Portail cintré au milieu de la façade. */
function drawPortal({ c, naveX, naveY, width, height }: ChurchFrame) {
  const portalWidth = Math.max(1.3, width * 0.13),
    portalHeight = Math.max(2.2, height * 0.36);
  fillShapeInMapStyle(
    c,
    archedOpening(c, naveX - width * 0.02, naveY - portalHeight, portalWidth, portalHeight),
    '#5b3d2c',
    false,
  );
}

/** Pan de toit à l'ombre, puis pignon de façade. */
function drawNaveRoof({ c, naveX, naveY, width, height, depth, roof }: ChurchFrame) {
  const roofHeight = height * 0.76,
    rise = depth * NAVE_DEPTH_SLANT,
    eave = naveY - height,
    ridge = eave - roofHeight;
  fillShapeInMapStyle(
    c,
    polyPath(c, [
      naveX,
      ridge,
      naveX + depth,
      ridge - rise,
      naveX + width / 2 + depth,
      eave - rise,
      naveX + width / 2,
      eave,
    ]),
    lightenOrDarken(roof, -0.1),
  );
  fillShapeInMapStyle(
    c,
    polyPath(c, [naveX - width / 2 - 0.9, eave + 0.1, naveX, ridge, naveX + width / 2 + 0.9, eave + 0.1]),
    roof,
  );
}

/** Rosace sur le pignon. */
function drawRoseWindow({ c, naveX, naveY, width, height, goldenGlass }: ChurchFrame) {
  const roseY = naveY - height - height * 0.76 * 0.34;
  fillShapeInMapStyle(c, circPath(c, naveX, roseY, Math.min(1.45, width * 0.14)), '#4d6a83', false);
  fillShapeInMapStyle(
    c,
    circPath(c, naveX, roseY, Math.min(0.65, width * 0.065)),
    goldenGlass ? '#e7bd60' : '#d9a441',
    false,
  );
}

/** Le clocher à gauche de la nef, ou les deux tours de façade de la cathédrale. */
function drawChurchTowers(c: CanvasRenderingContext2D, shape: ChurchShape, roof: string) {
  const { x, y, naveWidth, towerWidth, towerHeight, spireHeight } = shape;
  if (!shape.twinTowers) {
    drawBelfry(c, x - naveWidth * 0.34, y + 0.5, towerWidth, towerHeight, roof, spireHeight);
    return;
  }
  const offset = naveWidth * 0.5 - towerWidth * 0.08;
  drawBelfry(c, x - offset, y + 0.4, towerWidth, towerHeight, roof, spireHeight);
  drawBelfry(c, x + offset, y + 0.4, towerWidth, towerHeight, roof, spireHeight);
}
