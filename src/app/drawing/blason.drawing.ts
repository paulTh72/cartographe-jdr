/**
 * blason.drawing
 * Icônes « blason » des lieux : un écu aux couleurs du royaume (ou de la nature du lieu),
 * bordé d'or, chargé de la silhouette du lieu, sommé d'une couronne pour les grandes villes.
 * En style encre, les couleurs deviennent les hachures héraldiques classiques.
 */
import { activeMapStyle } from '../core/render-style.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { roleGlyph } from './city-roles.js';

/** Lieux dessinés en blason quand la carte est réglée ainsi. */
export const BLASON_T = new Set([
  'hameau',
  'village',
  'bourg',
  'ville',
  'grandeville',
  'capitale',
  'chateau',
  'tour',
  'ruine',
  'grotte',
  'mine',
  'temple',
  'camp',
  'bataille',
  'repere',
  'port',
  'phare',
  'poste',
]);

/** Émaux par nature de lieu, quand le lieu n'est dans aucun royaume. */
const FIELD: Record<string, string> = {
  hameau: '#2e64b0',
  village: '#2e64b0',
  bourg: '#2e64b0',
  ville: '#2e64b0',
  grandeville: '#2e64b0',
  capitale: '#2e64b0',
  chateau: '#b8322a',
  tour: '#b8322a',
  poste: '#b8322a',
  temple: '#6f3f86',
  mine: '#3f7a4a',
  camp: '#3f7a4a',
  ruine: '#2b2a2e',
  grotte: '#2b2a2e',
  bataille: '#2b2a2e',
  repere: '#2b2a2e',
  port: '#22668c',
  phare: '#22668c',
};

const GOLD = '#d9a83e',
  GOLD_D = '#8a6420',
  ARGENT = '#f6f1e4',
  EDGE = '#1d1a22';

/** Contour de l'écu (écu français ancien), de demi-largeur w et de hauteur h. */
function shieldPath(c, w, h) {
  const top = -h * 0.52,
    mid = h * 0.12,
    bot = h * 0.48;
  c.beginPath();
  c.moveTo(-w, top);
  c.lineTo(w, top);
  c.lineTo(w, mid);
  c.quadraticCurveTo(w * 0.95, bot * 0.8, 0, bot);
  c.quadraticCurveTo(-w * 0.95, bot * 0.8, -w, mid);
  c.closePath();
}

/** Hachures héraldiques (gravure) selon l'émail. */
function hatchFor(col: string) {
  const n = parseInt(col.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  if (r + g + b < 200) return 'x'; // sable : quadrillé
  if (r > g + 40 && r > b + 40) return 'v'; // gueules : verticales
  if (b > r + 30 && b >= g) return 'h'; // azur : horizontales
  if (g > r && g > b) return 'd'; // sinople : diagonales
  return 'a'; // pourpre : diagonales inverses
}

function fieldFill(c, w, h, col) {
  if (activeMapStyle.current.icon === 'ink') {
    c.fillStyle = '#f3e8cc';
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(36,26,18,.75)';
    c.lineWidth = 0.45;
    c.beginPath();
    const k = hatchFor(col),
      s = 1.6;
    for (let t = -h; t <= h; t += s) {
      if (k === 'v' || k === 'x') {
        c.moveTo(t, -h);
        c.lineTo(t, h);
      }
      if (k === 'h' || k === 'x') {
        c.moveTo(-h, t);
        c.lineTo(h, t);
      }
      if (k === 'd') {
        c.moveTo(t - h, -h);
        c.lineTo(t + h, h);
      }
      if (k === 'a') {
        c.moveTo(t + h, -h);
        c.lineTo(t - h, h);
      }
    }
    c.stroke();
    c.restore();
    return;
  }
  c.fillStyle = col;
  c.fill();
  // reflet en biais sur l'émail
  c.save();
  c.clip();
  c.globalAlpha = 0.22;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(-w, -h);
  c.lineTo(-w * 0.1, -h);
  c.lineTo(-w * 0.9, h * 0.2);
  c.lineTo(-w, h * 0.1);
  c.closePath();
  c.fill();
  c.globalAlpha = 0.25;
  c.fillStyle = lightenOrDarken(col, -0.5);
  c.fillRect(w * 0.45, -h, w, h * 2);
  c.restore();
}

/* ---- meubles (silhouettes) ----------------------------------------- */

type Draw = (c: CanvasRenderingContext2D) => void;

const rect = (c, x, y, w, h) => c.rect(x, y, w, h);

function crenel(c, x, y, w) {
  for (let i = 0; i < 3; i++) c.rect(x + (i * w) / 2.5, y - 1.2, w / 5, 1.3);
}

/** Silhouettes posées sur un repère d'environ 20 × 20. */
const CHARGE: Record<string, Draw> = {
  house1: (c) => {
    c.moveTo(-6, 6);
    c.lineTo(-6, -1);
    c.lineTo(0, -6.5);
    c.lineTo(6, -1);
    c.lineTo(6, 6);
    c.closePath();
  },
  houses2: (c) => {
    c.moveTo(-9, 6);
    c.lineTo(-9, 0);
    c.lineTo(-4.5, -4.5);
    c.lineTo(0, 0);
    c.lineTo(0, 6);
    c.closePath();
    c.moveTo(1, 6);
    c.lineTo(1, -2);
    c.lineTo(5.5, -6.5);
    c.lineTo(10, -2);
    c.lineTo(10, 6);
    c.closePath();
  },
  town: (c) => {
    rect(c, -9, -2, 18, 8);
    rect(c, -10, -7, 5, 13);
    rect(c, 5, -7, 5, 13);
    rect(c, -2.5, -10, 5, 8);
    crenel(c, -10, -7, 5);
    crenel(c, 5, -7, 5);
    crenel(c, -2.5, -10, 5);
  },
  castle: (c) => {
    rect(c, -10, -3, 20, 9);
    rect(c, -11, -9, 5.5, 15);
    rect(c, 5.5, -9, 5.5, 15);
    rect(c, -3, -12, 6, 9);
    crenel(c, -11, -9, 5.5);
    crenel(c, 5.5, -9, 5.5);
    crenel(c, -3, -12, 6);
    crenel(c, -5, -3, 10);
  },
  tower: (c) => {
    c.moveTo(-4, 7);
    c.lineTo(-3, -6);
    c.lineTo(3, -6);
    c.lineTo(4, 7);
    c.closePath();
    rect(c, -5, -9, 10, 3.2);
    crenel(c, -5, -9, 10);
  },
  temple: (c) => {
    c.moveTo(-9, -4);
    c.lineTo(0, -10);
    c.lineTo(9, -4);
    c.closePath();
    for (let i = 0; i < 4; i++) rect(c, -7.5 + i * 4.4, -3, 2.2, 8);
    rect(c, -9.5, 5, 19, 2);
  },
  ruin: (c) => {
    rect(c, -7, -6, 3, 12);
    c.moveTo(-1.5, 6);
    c.lineTo(-1.5, -2);
    c.lineTo(0.5, -3.5);
    c.lineTo(1.5, -1);
    c.lineTo(1.5, 6);
    c.closePath();
    rect(c, 5, 1, 3, 5);
    rect(c, -9, 6, 18, 1.6);
    rect(c, -8, -8, 7, 2);
  },
  cave: (c) => {
    c.moveTo(-10, 7);
    c.quadraticCurveTo(-8, -9, 0, -9);
    c.quadraticCurveTo(8, -9, 10, 7);
    c.closePath();
  },
  mine: (c) => {
    // deux pics croisés
    const pick = (a) => {
      c.save();
      c.rotate(a);
      c.rect(-0.9, -8, 1.8, 16);
      c.moveTo(-7, -7);
      c.quadraticCurveTo(0, -10.5, 7, -7);
      c.quadraticCurveTo(0, -8.6, -7, -7);
      c.restore();
    };
    pick(0.75);
    pick(-0.75);
  },
  tent: (c) => {
    c.moveTo(-9, 6);
    c.lineTo(0, -8);
    c.lineTo(9, 6);
    c.closePath();
    rect(c, -0.6, -11, 1.2, 4);
    c.moveTo(0.6, -11);
    c.lineTo(5, -9.5);
    c.lineTo(0.6, -8);
  },
  swords: (c) => {
    const sw = (a) => {
      c.save();
      c.rotate(a);
      c.rect(-0.9, -9, 1.8, 13);
      c.moveTo(-0.9, -9);
      c.lineTo(0, -11);
      c.lineTo(0.9, -9);
      c.rect(-3.5, 4, 7, 1.4);
      c.rect(-0.8, 5.4, 1.6, 3.5);
      c.restore();
    };
    sw(0.7);
    sw(-0.7);
  },
  star: (c) => {
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5,
        r = k % 2 ? 3.6 : 8.5;
      k ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
  },
  anchor: (c) => {
    rect(c, -0.9, -7, 1.8, 13);
    rect(c, -4.5, -5, 9, 1.6);
    c.moveTo(-8, 1);
    c.quadraticCurveTo(-7, 8, 0, 8);
    c.quadraticCurveTo(7, 8, 8, 1);
    c.lineTo(6.6, 1);
    c.quadraticCurveTo(5.5, 6.2, 0, 6.3);
    c.quadraticCurveTo(-5.5, 6.2, -6.6, 1);
    c.closePath();
    c.moveTo(2, -8.5);
    c.arc(0, -8.5, 2, 0, Math.PI * 2);
  },
  lighthouse: (c) => {
    c.moveTo(-4, 7);
    c.lineTo(-2.5, -5);
    c.lineTo(2.5, -5);
    c.lineTo(4, 7);
    c.closePath();
    rect(c, -3.5, -8.5, 7, 3.2);
    c.moveTo(-3, -8.5);
    c.lineTo(0, -11);
    c.lineTo(3, -8.5);
  },
  gate: (c) => {
    rect(c, -8, -6, 16, 12);
    crenel(c, -8, -6, 16);
  },
};

const CHARGE_OF: Record<string, string> = {
  hameau: 'house1',
  village: 'houses2',
  bourg: 'town',
  ville: 'town',
  grandeville: 'town',
  capitale: 'castle',
  chateau: 'castle',
  tour: 'tower',
  poste: 'gate',
  temple: 'temple',
  ruine: 'ruin',
  grotte: 'cave',
  mine: 'mine',
  camp: 'tent',
  bataille: 'swords',
  repere: 'star',
  port: 'anchor',
  phare: 'lighthouse',
};

/** Couronne murale (grandes villes) ou royale (capitale), posée sur l'écu. */
function crown(c, w, top, royal) {
  const y = top - 0.6;
  c.beginPath();
  if (royal) {
    c.moveTo(-w * 0.7, y);
    c.lineTo(-w * 0.8, y - 6);
    c.lineTo(-w * 0.4, y - 3.4);
    c.lineTo(0, y - 8);
    c.lineTo(w * 0.4, y - 3.4);
    c.lineTo(w * 0.8, y - 6);
    c.lineTo(w * 0.7, y);
  } else {
    c.moveTo(-w * 0.75, y);
    for (let i = 0; i < 5; i++) {
      const x0 = -w * 0.75 + (i * w * 1.5) / 5,
        x1 = x0 + (w * 1.5) / 10;
      c.lineTo(x0, y - 5);
      c.lineTo(x1, y - 5);
      c.lineTo(x1, y - 3);
      c.lineTo(x0 + (w * 1.5) / 5, y - 3);
    }
    c.lineTo(w * 0.75, y);
  }
  c.closePath();
  c.fillStyle = activeMapStyle.current.icon === 'ink' ? '#f3e8cc' : GOLD;
  c.fill();
  c.strokeStyle = activeMapStyle.current.icon === 'ink' ? '#241a12' : GOLD_D;
  c.lineWidth = 0.7;
  c.stroke();
  if (royal && activeMapStyle.current.icon !== 'ink') {
    c.fillStyle = '#c0392b';
    for (const [x, yy] of [
      [0, y - 8],
      [-w * 0.8, y - 6],
      [w * 0.8, y - 6],
    ]) {
      c.beginPath();
      c.arc(x, yy, 1.1, 0, Math.PI * 2);
      c.fill();
    }
  }
}

/** Médaillon au flanc de l'écu, chargé d'un signe de vocation (ancre, tour…). */
function medal(c, x, y, k, g, ink) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.arc(0, 0, 4.8 * k, 0, Math.PI * 2);
  c.fillStyle = ink ? '#f3e8cc' : g === 'port' ? '#2f6fa4' : GOLD;
  c.fill();
  c.strokeStyle = ink ? '#241a12' : GOLD_D;
  c.lineWidth = 0.7;
  c.stroke();
  roleGlyph(c, g, 3.2 * k, ink ? '#241a12' : g === 'port' ? ARGENT : EDGE, 'rgba(0,0,0,0)');
  c.restore();
}

/** Dessine le blason du lieu `o` (repère local : centre de l'icône) ; `town` : port et vocation d'une ville. */
export function drawBlason(c, o, realmCol: string | null, town?: { port: boolean; role?: string } | null) {
  const rank = o.t in TOWN_RANK ? TOWN_RANK[o.t] : 2.5,
    k = 0.72 + rank * 0.085,
    w = 9.5 * k,
    h = 24 * k,
    col = realmCol || FIELD[o.t] || '#2e64b0',
    ink = activeMapStyle.current.icon === 'ink';
  c.save();
  // ombre portée au sol
  c.globalAlpha = 0.25;
  c.fillStyle = '#2a1f16';
  c.beginPath();
  c.ellipse(1.5, h * 0.52, w * 0.9, 2.2, 0, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
  // bordure d'or
  c.save();
  c.scale(1.16, 1.1);
  shieldPath(c, w, h);
  c.fillStyle = ink ? '#f3e8cc' : GOLD;
  c.fill();
  c.strokeStyle = ink ? '#241a12' : EDGE;
  c.lineWidth = 0.9;
  c.stroke();
  c.restore();
  // champ
  shieldPath(c, w, h);
  fieldFill(c, w, h, col);
  // chef plus sombre pour les grandes villes et les forteresses
  if (rank >= 4 || o.t === 'chateau') {
    c.save();
    shieldPath(c, w, h);
    c.clip();
    c.fillStyle = ink ? 'rgba(36,26,18,.18)' : lightenOrDarken(col, -0.35);
    c.fillRect(-w, -h * 0.52, w * 2, h * 0.22);
    c.fillStyle = ink ? '#241a12' : GOLD;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(-w * 0.5 + i * w * 0.5, -h * 0.41, 0.9 * k, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  shieldPath(c, w, h);
  c.strokeStyle = ink ? '#241a12' : GOLD_D;
  c.lineWidth = 0.6;
  c.stroke();
  // meuble
  c.save();
  const sc = k * 0.85;
  c.translate(0, rank >= 4 || o.t === 'chateau' ? h * 0.06 : -h * 0.02);
  c.scale(sc, sc);
  c.beginPath();
  (CHARGE[CHARGE_OF[o.t]] || CHARGE.star)(c);
  c.fillStyle = ink ? '#f6ecd2' : ARGENT;
  c.fill('nonzero');
  c.strokeStyle = ink ? '#241a12' : EDGE;
  c.lineWidth = 0.7 / sc;
  c.stroke();
  c.restore();
  // couronnes
  if (o.t === 'capitale') crown(c, w, -h * 0.57, true);
  else if (o.t === 'grandeville') crown(c, w, -h * 0.57, false);
  if (town && town.port) medal(c, -w * 1.05, h * 0.3, k, 'port', ink);
  if (town && town.role) medal(c, w * 1.05, h * 0.3, k, town.role, ink);
  c.restore();
}
