/**
 * frame-geometry
 * Repères pour dessiner le cadre tout autour de la carte : chaque bord est dessiné dans un repère où
 * `x` va le long du bord et `y` va du bord extérieur (0) vers l'intérieur de la carte ; chaque coin
 * dans un carré dont les bords extérieurs sont en x = 0 et y = 0.
 */

/** Un bord de la carte, dans son repère : `length` est sa longueur, `lit` vaut vrai s'il est éclairé (haut, gauche). */
export interface FrameSide {
  length: number;
  lit: boolean;
  /** Numéro du bord : 0 haut, 1 droite, 2 bas, 3 gauche. */
  index: number;
}

/** Place le repère du bord `index` d'une carte de `width` × `height`. */
function enterSide(c: CanvasRenderingContext2D, index: number, width: number, height: number) {
  const origins = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  c.translate(origins[index][0], origins[index][1]);
  c.rotate((index * Math.PI) / 2);
}

/** Dessine `drawSide` sur les quatre bords d'une carte de `width` × `height`. */
export function drawOnEachSide(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  drawSide: (side: FrameSide) => void,
) {
  for (let index = 0; index < 4; index++) {
    c.save();
    enterSide(c, index, width, height);
    drawSide({ length: index % 2 ? height : width, lit: index === 0 || index === 3, index });
    c.restore();
  }
}

/** Dessine `drawCorner` dans les quatre coins (le coin haut gauche du bord `index`). */
export function drawInEachCorner(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  drawCorner: (index: number) => void,
) {
  for (let index = 0; index < 4; index++) {
    c.save();
    enterSide(c, index, width, height);
    drawCorner(index);
    c.restore();
  }
}

/** Trace le trapèze d'un bord coupé à 45° dans les coins, comme la baguette d'un cadre de tableau. */
export function traceMiteredSide(c: CanvasRenderingContext2D, length: number, bandWidth: number) {
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length, 0);
  c.lineTo(length - bandWidth, bandWidth);
  c.lineTo(bandWidth, bandWidth);
  c.closePath();
}

/** Trait droit le long du bord, à la distance `y` du bord extérieur, entre les deux coins rentrés de `inset`. */
export function strokeAlongSide(
  c: CanvasRenderingContext2D,
  length: number,
  y: number,
  inset: number,
  lineWidth: number,
  color: string,
) {
  c.strokeStyle = color;
  c.lineWidth = lineWidth;
  c.beginPath();
  c.moveTo(inset, y);
  c.lineTo(length - inset, y);
  c.stroke();
}
