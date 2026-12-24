/**
 * palisade
 * Dessin de la palissade des bourgs (choisie sur la planche de #119) : une rangée de pieux vus d'en haut,
 * chacun avec sa pointe taillée éclairée, liés par une corde côté ville, et l'ombre portée vers la campagne.
 * Le tracé enregistré (`'palissade'`) ne change pas : les cartes d'avant prennent ce dessin.
 */
import { appState } from '../../core/state.js';
import { GATE_POST_DISTANCE } from './palisade-towers.js';
import { type WallSample, lineBeside, outwardSideOf, sampleAlongWall, strokeAlong } from './wall-geometry.js';
import { type WallPalette, wallPalette } from './wall-palette.js';

/** Écart entre deux pieux (en unités de dessin). */
const STAKE_SPACING = 2.3;
/** Rayon d'un pieu, et ce qu'il peut avoir en plus : les pieux n'ont pas tous la même grosseur. */
const STAKE_RADIUS = 1.2;
const STAKE_RADIUS_SPREAD = 0.45;
/** De combien un pieu peut sortir de la rangée, de part et d'autre. */
const STAKE_WOBBLE = 0.3;
/** Ombre portée : décalage vers la campagne et largeur. */
const SHADOW_OFFSET = 1.8;
const SHADOW_WIDTH = 3.6;
/** Type des portes de la palissade sur le plan (valeur enregistrée dans les cartes). */
export const PALISADE_GATE = 'porte_palissade';

/** Corde qui lie les pieux, côté ville. */
const ROPE_OFFSET = -0.9;

/** Nombre fixe entre 0 et 1 pour le pieu n° `index` : la palissade se dessine toujours pareil. */
function stakeVariation(index: number) {
  const wave = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return wave - Math.floor(wave);
}

/** Dessine la palissade. `pass` 0 : son ombre seule ; 1 : les pieux ; sans `pass` : les deux. */
export function drawPalisade(
  c: CanvasRenderingContext2D,
  points: number[][],
  widthFactor: number,
  pass?: number,
  townCenter?: number[],
) {
  const palette = wallPalette(),
    outwardSide = outwardSideOf(points, townCenter),
    gates = palisadeGates(),
    inGateway = (x: number, y: number) => gates.some((gate) => Math.hypot(x - gate.x, y - gate.y) < GATE_POST_DISTANCE),
    stretches = splitAtGateways(sampleAlongWall(points, 1, outwardSide), inGateway);
  if (pass !== 1)
    for (const stretch of stretches)
      strokeAlong(c, lineBeside(stretch, SHADOW_OFFSET), SHADOW_WIDTH * widthFactor, palette.shadow);
  if (pass === 0) return;
  for (const stretch of stretches) strokeAlong(c, lineBeside(stretch, ROPE_OFFSET), 0.6, palette.woodDark);
  sampleAlongWall(points, STAKE_SPACING * widthFactor, outwardSide).forEach((stake, index) => {
    // Pas de pieu dans l'ouverture d'une porte : la rue passe entre ses deux poteaux.
    if (inGateway(stake.x, stake.y)) return;
    const radius = (STAKE_RADIUS + stakeVariation(index) * STAKE_RADIUS_SPREAD) * widthFactor,
      wobble = (stakeVariation(index + 50) - 0.5) * 2 * STAKE_WOBBLE;
    drawStake(c, stake.x + stake.outwardX * wobble, stake.y + stake.outwardY * wobble, radius, palette);
  });
}

/** Les morceaux de palissade entre les portes : l'ombre et la corde ne traversent pas la rue. */
function splitAtGateways(samples: WallSample[], inGateway: (x: number, y: number) => boolean) {
  const stretches: WallSample[][] = [[]];
  for (const sample of samples) {
    if (!inGateway(sample.x, sample.y)) stretches[stretches.length - 1].push(sample);
    else if (stretches[stretches.length - 1].length) stretches.push([]);
  }
  return stretches.filter((stretch) => stretch.length > 1);
}

/** Les portes de la palissade posées sur le plan affiché (aucune pour un échantillon de légende). */
function palisadeGates() {
  return appState.currentMap?.objs.filter((item) => item.t === PALISADE_GATE) ?? [];
}

/** Un pieu vu d'en haut : ombre, bois, pointe taillée claire côté lumière, contour et cœur sombre. */
function drawStake(c: CanvasRenderingContext2D, x: number, y: number, radius: number, palette: WallPalette) {
  c.fillStyle = palette.woodDark;
  c.beginPath();
  c.arc(x + 0.35, y + 0.35, radius + 0.35, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.wood;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.woodLight;
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, radius * 0.95, Math.PI, Math.PI * 1.6);
  c.closePath();
  c.fill();
  c.strokeStyle = palette.outline;
  c.lineWidth = 0.4;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = palette.outline;
  c.beginPath();
  c.arc(x, y, 0.28, 0, Math.PI * 2);
  c.fill();
}
