/**
 * town-markers
 * Marques simples des lieux habités, à la place de leur icône illustrée :
 * étoile noire (style Brigandine) ou point cerclé (cartes peintes).
 */
import { TOWN_RANK } from '../models/asset.model.js';

/** Étoile noire des villes (style Brigandine) ; cerclée pour la capitale. */
export function townStar(c, t) {
  const rk = TOWN_RANK[t] ?? 2,
    R = 4.2 + rk * 0.9,
    r = R * 0.5;
  c.beginPath();
  for (let k = 0; k < 12; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 6,
      q = k % 2 ? r : R;
    k ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 2.2;
  c.stroke();
  c.fillStyle = '#141414';
  c.fill();
  if (t === 'capitale') {
    c.strokeStyle = '#141414';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, 0, R + 3, 0, Math.PI * 2);
    c.stroke();
  }
}

/** Point de ville des cartes peintes : noir cerclé de blanc, double cercle pour la capitale. */
export function townDot(c, t) {
  const rk = TOWN_RANK[t] ?? 2,
    r = 1.8 + rk * 0.45;
  c.beginPath();
  c.arc(0, 0, r + 1.1, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,250,240,.95)';
  c.fill();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = '#1a1410';
  c.fill();
  if (rk >= 4) {
    c.strokeStyle = '#1a1410';
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(0, 0, r + 3, 0, Math.PI * 2);
    c.stroke();
  }
}
