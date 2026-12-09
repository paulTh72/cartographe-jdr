/**
 * measure.drawing
 * Dessin du trajet de la règle de voyage (à l'écran seulement, jamais exporté).
 */
import { appState } from '../core/state.js';
import { formatDistance, travelStats } from '../services/travel.service.js';

export function drawMeasure(c) {
  const P = appState.travelSteps;
  if (!P || !P.length || appState.presentationMode) return;
  const k = 1 / appState.viewport.s;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // trait : liseré clair puis tirets rouges
  for (const [col, lw, dash] of [
    ['rgba(255,250,240,.9)', 5 * k, []],
    ['#c0392b', 2.2 * k, [8 * k, 5 * k]],
  ] as [string, number, number[]][]) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.setLineDash(dash);
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  c.setLineDash([]);
  const S = travelStats(P);
  P.forEach(([x, y], i) => {
    c.fillStyle = i === 0 ? '#2f7d4f' : '#c0392b';
    c.strokeStyle = '#fff';
    c.lineWidth = 2 * k;
    c.beginPath();
    c.arc(x, y, 5 * k, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    if (i > 0 && S) {
      // distance cumulée à chaque étape
      const t = formatDistance(S.legs[i], S.unit);
      c.font = `600 ${12 * k}px "Alegreya Sans", sans-serif`;
      const w = c.measureText(t).width + 10 * k,
        h = 18 * k,
        bx = x + 8 * k,
        by = y - h - 6 * k;
      c.fillStyle = 'rgba(20,28,30,.88)';
      c.beginPath();
      c.roundRect(bx, by, w, h, 5 * k);
      c.fill();
      c.fillStyle = '#fff';
      c.textBaseline = 'middle';
      c.fillText(t, bx + 5 * k, by + h / 2 + 0.5 * k);
    }
  });
  c.restore();
}
