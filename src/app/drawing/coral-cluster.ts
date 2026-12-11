/**
 * coral-cluster
 * Amas de coraux semés au pinceau « Coraux » (détail peint) : chaque touche du pinceau pose de petits amas
 * de coraux variés (branchus, ronds, en éventail), et un lagon clair les relie entre eux.
 */
import { TAU } from '../core/constants.js';
import { activeMapStyle, celColor, detailLineColor, inkColor, paintColor, pathColor } from '../core/render-style.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { ellipsePath, fillShapeInMapStyle, iconRandom } from './watercolor.js';

/** Clé du détail « Coraux » ; enregistrée dans les cartes, elle ne change plus. */
export const CORAL_DECORATION = 'corail';

/** Couleurs des coraux. */
const CORAL_COLORS = ['#e8846e', '#f0a65c', '#d96a8a', '#e9c35a', '#c9756a', '#e3967a'];
/** Nombre de coraux dans un amas : au moins le premier, au plus le premier plus le second. */
const MIN_CORALS = 4;
const EXTRA_CORALS = 3;
/** Étendue d'un amas autour de son centre, pour une taille 1. */
const CLUSTER_HALF_WIDTH = 6.5;
const CLUSTER_HALF_HEIGHT = 3.2;
/** Rayon du lagon clair autour d'un amas, pour une taille 1. */
export const LAGOON_RADIUS = 13;
/** Couleur du lagon : un turquoise léger, qui laisse voir la mer. */
const LAGOON_COLOR = 'rgba(143,208,204,.16)';
/** Le lagon est peint en couches de plus en plus petites, pour un bord fondu ; taille relative de chaque couche. */
const LAGOON_LAYERS = [1, 0.78, 0.56];
/** Les coraux sont dessinés un peu plus grands que leur taille de détail, pour se lire à la taille de la carte. */
const CORAL_SCALE = 1.4;

/** Un amas de coraux de taille `size` centré en (x, y) ; le hasard de l'icône est déjà réglé par le détail. */
export function drawCoralCluster(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const count = MIN_CORALS + Math.floor(iconRandom() * (EXTRA_CORALS + 1)),
    corals: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const angle = iconRandom() * TAU,
      distance = Math.sqrt(iconRandom());
    corals.push([
      x + Math.cos(angle) * distance * CLUSTER_HALF_WIDTH * size,
      y + Math.sin(angle) * distance * CLUSTER_HALF_HEIGHT * size,
    ]);
  }
  // Du fond vers l'avant, pour que les coraux du bas passent devant.
  corals.sort((first, second) => first[1] - second[1]);
  for (const [coralX, coralY] of corals) {
    const color = CORAL_COLORS[Math.floor(iconRandom() * CORAL_COLORS.length)],
      kind = iconRandom(),
      coralSize = size * CORAL_SCALE * (0.75 + iconRandom() * 0.5);
    if (kind < 0.4) drawBranchingCoral(c, coralX, coralY, coralSize, color);
    else if (kind < 0.7) drawBrainCoral(c, coralX, coralY, coralSize, color);
    else drawFanCoral(c, coralX, coralY, coralSize, color);
  }
}

/** Corail branchu : un tronc et des branches qui se recourbent vers le haut. */
function drawBranchingCoral(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const height = (3.5 + iconRandom() * 2.5) * size,
    lean = (iconRandom() - 0.5) * size;
  c.lineCap = 'round';
  for (const [width, strokeColor] of [
    [1.7 * size, detailLineColor(lightenOrDarken(color, -0.35))],
    [1.05 * size, coralColorInMapStyle(color)],
  ] as [number, string][]) {
    c.strokeStyle = strokeColor;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + lean, y - height * 0.5, x + lean * 0.6, y - height);
    c.moveTo(x + lean * 0.3, y - height * 0.35);
    c.quadraticCurveTo(x - 2.2 * size, y - height * 0.5, x - 2.4 * size, y - height * 0.9);
    c.moveTo(x + lean * 0.5, y - height * 0.55);
    c.quadraticCurveTo(x + 2.3 * size, y - height * 0.7, x + 2.2 * size, y - height * 1.05);
    c.moveTo(x - 1.6 * size, y - height * 0.6);
    c.lineTo(x - 0.9 * size, y - height * 0.85);
    c.stroke();
  }
}

/** Couleur de remplissage d'un corail dessiné au trait, convertie comme les icônes du style. */
function coralColorInMapStyle(color: string) {
  switch (activeMapStyle.current.icon) {
    case 'ink':
      return inkColor(color);
    case 'cel':
      return celColor(color);
    case 'paint':
      return paintColor(color);
    default:
      return color;
  }
}

/** Corail rond (cerveau) : une boule striée de méandres. */
function drawBrainCoral(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const radiusX = (2 + iconRandom()) * size,
    radiusY = radiusX * 0.72;
  fillShapeInMapStyle(c, ellipsePath(c, x, y - radiusY * 0.8, radiusX, radiusY), color, false);
  c.strokeStyle = detailLineColor(lightenOrDarken(color, -0.4));
  c.lineWidth = 0.35 * size;
  c.globalAlpha = 0.8;
  c.beginPath();
  for (let groove = -1; groove <= 1; groove++) {
    const grooveY = y - radiusY * 0.8 + groove * radiusY * 0.45;
    c.moveTo(x - radiusX * 0.7, grooveY);
    c.bezierCurveTo(
      x - radiusX * 0.3,
      grooveY - radiusY * 0.35,
      x + radiusX * 0.2,
      grooveY + radiusY * 0.35,
      x + radiusX * 0.7,
      grooveY,
    );
  }
  c.stroke();
  c.globalAlpha = 1;
}

/** Corail en éventail (gorgone) : une palme qui s'ouvre depuis le pied, nervurée. */
function drawFanCoral(c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const radius = (3.6 + iconRandom() * 1.6) * size,
    tilt = (iconRandom() - 0.5) * 0.5,
    from = -Math.PI / 2 - 0.9 + tilt,
    to = -Math.PI / 2 + 0.9 + tilt;
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x, y);
      c.arc(x, y, radius, from, to);
      c.closePath();
    },
    color,
    false,
  );
  c.strokeStyle = detailLineColor(lightenOrDarken(color, -0.4));
  c.lineWidth = 0.3 * size;
  c.beginPath();
  for (let rib = 0; rib <= 4; rib++) {
    const angle = from + ((to - from) * rib) / 4;
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(angle) * radius * 0.95, y + Math.sin(angle) * radius * 0.95);
  }
  c.stroke();
}

/** Lagon clair sous des amas de coraux. Chaque couche est un seul remplissage : les amas voisins se fondent
 * en un même lagon au lieu de foncer là où ils se chevauchent. */
export function drawCoralLagoon(c: CanvasRenderingContext2D, clusters: [number, number, number][]) {
  if (!clusters.length) return;
  c.fillStyle = activeMapStyle.current.icon === 'wash' ? LAGOON_COLOR : pathColor(LAGOON_COLOR);
  for (const layer of LAGOON_LAYERS) {
    c.beginPath();
    for (const [x, y, size] of clusters) {
      const radius = LAGOON_RADIUS * size * layer;
      c.moveTo(x + radius, y - size);
      c.ellipse(x, y - size, radius, radius * 0.7, 0, 0, TAU);
    }
    c.fill('nonzero');
  }
}
