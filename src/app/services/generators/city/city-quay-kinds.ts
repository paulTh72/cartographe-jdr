/**
 * city-quay-kinds
 * Génération d'une ville : la matière du port (pierre ou bois), la même pour le quai et ses jetées.
 *
 * Cette étape tire au hasard après les métiers, et avant le modèle des rues (city-street-kinds) : son tirage ne
 * déplace donc rien dans les villes déjà générées, il ne change que le dessin du port.
 * Étapes : choix de la matière selon le type du lieu, quai tourné vers l'eau, pied des jetées ramené au bord du quai.
 */
import type { MapData, MapPath } from '../../../models/map.model.js';
import type { QuayKind } from '../../../models/quay.model.js';
import { round1 } from '../../../core/utils/math.util.js';
import { turnQuayTowardWater } from '../../quay-side.service.js';
import type { CityGen } from './city-context.js';
import type { SettlementType } from './city-profiles.js';

/** Matières possibles, à chances égales : le bois dans les petits lieux, surtout la pierre dans les grands. */
const QUAY_KINDS_BY_SETTLEMENT: Record<SettlementType, QuayKind[]> = {
  hameau: ['logs', 'weathered', 'oak'],
  village: ['oak', 'weathered', 'logs', 'crib'],
  bourg: ['oak', 'weathered', 'tarred', 'crib', 'cobble'],
  ville: ['ashlar', 'limestone', 'basalt', 'cobble', 'brick', 'ruined', 'oak', 'tarred', 'redwood', 'crib'],
  grandeville: ['ashlar', 'limestone', 'basalt', 'brick', 'redwood'],
  capitale: ['ashlar', 'limestone', 'basalt', 'brick', 'redwood'],
};

/** Une jetée part du bord du quai, à cette distance de son milieu : elle ne couvre pas son revêtement. */
const QUAY_EDGE_DISTANCE = 7;
/** Une jetée part du quai si son premier point est à moins de cette distance d'un point du quai. */
const PIER_FOOT_TOLERANCE = 1;

/** Le tracé part-il d'un point du quai ? (la tête d'un ponton en T ou en L part du large) */
function startsOnQuay(pier: MapPath, quay: MapPath): boolean {
  const [footX, footY] = pier.pts[0];
  return quay.pts.some(([x, y]) => Math.hypot(x - footX, y - footY) < PIER_FOOT_TOLERANCE);
}

/** Avance le pied de la jetée jusqu'au bord du quai. */
function movePierFootToQuayEdge(pier: MapPath) {
  const [[footX, footY], [nextX, nextY]] = pier.pts,
    share = QUAY_EDGE_DISTANCE / Math.hypot(nextX - footX, nextY - footY);
  if (share < 1) pier.pts[0] = [round1(footX + (nextX - footX) * share), round1(footY + (nextY - footY) * share)];
}

/** Donne sa matière au port de la ville. */
export function chooseQuayKind(c: CityGen) {
  const { cityMap, opts, rand } = c,
    quays = cityMap.paths.filter((path) => path.t === 'quai'),
    piers = cityMap.paths.filter((path) => path.t === 'ponton');
  if (!quays.length && !piers.length) return;
  const kinds = QUAY_KINDS_BY_SETTLEMENT[opts.settlement || 'ville'],
    quayKind = kinds[Math.floor(rand() * kinds.length)];
  for (const path of [...quays, ...piers]) path.quayKind = quayKind;
  joinPiersToQuays(cityMap, quays, piers);
}

/** Tourne les quais vers l'eau, et ramène à leur bord le pied des jetées qui en partent. */
export function joinPiersToQuays(cityMap: MapData, quays: MapPath[], piers: MapPath[]) {
  for (const quay of quays) {
    turnQuayTowardWater(quay, cityMap);
    for (const pier of piers) if (startsOnQuay(pier, quay)) movePierFootToQuayEdge(pier);
  }
}
