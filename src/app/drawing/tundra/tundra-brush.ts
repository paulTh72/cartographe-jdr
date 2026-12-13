/**
 * tundra-brush
 * Outils de dessin propres au décor de la toundra : le trait effilé en courbe (rameaux, dessous d'une congère).
 */

/** Trait plein le long d'une courbe (départ, point de contrôle, arrivée) : fin aux deux bouts, `width` au milieu. */
export function drawTaperedCurve(c: CanvasRenderingContext2D, points: number[], width: number, color: string) {
  const [startX, startY, controlX, controlY, endX, endY] = points;
  const normalX = -(endY - startY),
    normalY = endX - startX,
    length = Math.hypot(normalX, normalY) || 1,
    offsetX = (normalX / length) * width,
    offsetY = (normalY / length) * width;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(startX, startY);
  c.quadraticCurveTo(controlX + offsetX, controlY + offsetY, endX, endY);
  c.quadraticCurveTo(controlX - offsetX, controlY - offsetY, startX, startY);
  c.fill();
}
