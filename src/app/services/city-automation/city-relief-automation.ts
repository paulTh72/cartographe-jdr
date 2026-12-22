/**
 * city-relief-automation
 * Le relief automatique d'un plan de ville : colline, pente, falaise ou ravin, avec les formes du générateur.
 * La colline est sous le château, la pente descend vers l'eau, et le ravin borde la ville à l'opposé de l'eau.
 */
import { round1 } from '../../core/utils/math.util.js';
import { isKeptBuilding, isReplaceable } from '../../models/city-automation.model.js';
import {
  CITY_RELIEF_KINDS,
  CLIFF,
  HILL,
  RAVINE,
  SLOPE,
  type CityRelief,
  type CityReliefKind,
} from '../../models/city-relief.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { isOnReliefObstacle } from '../city-relief/relief-geometry.js';
import type { CityGen } from '../generators/city/city-context.js';
import { RAVINE_WIDTH, traceRavine } from '../generators/city/city-ravine.js';
import { cliffRelief, hillRelief, slopeRelief } from '../generators/city/city-relief.js';
import { groundRadiusOf } from './city-draft.js';
import { readCity } from './city-outline.js';
import { findWaterAngle } from './district-plan.js';
import { turnDraft } from './turned-draft.js';

/** Reliefs tirés avant de garder celui qui gêne le moins de bâtiments à garder. */
const RELIEF_ATTEMPTS = 12;
/** Sans château, la colline s'écarte au plus de cet angle de l'opposé de l'eau. */
const HILL_SPREAD = 1.2;
/** Demi-largeur d'une très grande place, en part du rayon de la ville. */
const PLAZA_SHARE = 0.35;
/** Un élément peut mordre sur le bord de la paroi ou du ravin de cette part de son rayon. */
const ITEM_RADIUS_SHARE = 0.7;

/** Donne à la ville le relief choisi dans le panneau. Renvoie faux si elle n'a pas la place pour lui. */
export function shapeAutomaticRelief(cityMap: MapData): boolean {
  const { c } = readCity(cityMap),
    kind = chooseKind(cityMap),
    keptItems = cityMap.objs.filter(isKeptBuilding),
    countInTheWay = (relief: CityRelief) => keptItems.filter((item) => isInTheWay(relief, item)).length;
  let best: CityRelief | null = null;
  for (let attempt = 0; attempt < RELIEF_ATTEMPTS && (!best || countInTheWay(best)); attempt++) {
    const relief = drawRelief(c, cityMap, kind);
    if (relief && (!best || countInTheWay(relief) < countInTheWay(best))) best = relief;
  }
  if (!best) return false;
  const relief = best;
  cityMap.cityRelief = relief;
  cityMap.objs = cityMap.objs.filter((item) => !isReplaceable(item) || !isInTheWay(relief, item));
  return true;
}

/** Aplanit la ville. Renvoie faux si elle était déjà plate. */
export function clearRelief(cityMap: MapData): boolean {
  const hadRelief = !!cityMap.cityRelief;
  delete cityMap.cityRelief;
  return hadRelief;
}

/** La sorte de relief choisie, ou une au hasard : pas de falaise en travers d'une rivière, il faudrait une cascade. */
function chooseKind(cityMap: MapData): CityReliefKind {
  if (toolOptions.cityReliefKind !== 'hasard') return toolOptions.cityReliefKind;
  const hasRiver = cityMap.paths.some((path) => path.t === 'riviere'),
    kinds = CITY_RELIEF_KINDS.filter((kind) => kind !== CLIFF || !hasRiver);
  return kinds[Math.floor(Math.random() * kinds.length)];
}

/** L'élément est-il sur la paroi de la falaise ou dans le ravin ? */
const isInTheWay = (relief: CityRelief, item: MapItem) =>
  isOnReliefObstacle(relief, item.x, item.y, groundRadiusOf(item) * ITEM_RADIUS_SHARE);

/** Tire un relief de cette sorte sur la ville tournée, l'eau à l'est, puis le remet dans le sens de la carte. */
function drawRelief(c: CityGen, cityMap: MapData, kind: CityReliefKind): CityRelief | null {
  const castle = cityMap.objs.find((item) => item.t === 'chateau');
  if (kind === HILL && castle) return { ...hillOf(c), line: [[round1(castle.x), round1(castle.y)]] };
  // sans eau, le relief est tourné dans l'un des quatre sens
  const angle = findWaterAngle(c, cityMap) ?? (Math.floor(c.rand() * 4) * Math.PI) / 2,
    { c: turned, toMap } = turnDraft(c, angle),
    relief = drawTurnedRelief(turned, kind);
  return relief && { ...relief, line: relief.line.map(toMap), ...(relief.low ? { low: toMap(relief.low) } : {}) };
}

/** Une colline à l'opposé de l'est, un peu au hasard. */
function hillOf(c: CityGen): CityRelief {
  const castle = Math.PI + (c.rand() - 0.5) * HILL_SPREAD;
  return hillRelief({ ...c, sides: { ...c.sides, castle } });
}

/** Le brouillon, avec la place qu'il faut à la grande place : la falaise passe à côté, même si elle n'est pas encore là. */
function keepRoomForPlaza(c: CityGen): CityGen {
  const { plaza, radius } = c,
    middle = [(plaza.x0 + plaza.x1) / 2, (plaza.y0 + plaza.y1) / 2],
    halfSize = Math.max((plaza.x1 - plaza.x0) / 2, radius * PLAZA_SHARE);
  return {
    ...c,
    plaza: {
      x0: middle[0] - halfSize,
      y0: middle[1] - halfSize,
      x1: middle[0] + halfSize,
      y1: middle[1] + halfSize,
    },
  };
}

/** Le relief du générateur, qui suppose l'eau à l'est. */
function drawTurnedRelief(turned: CityGen, kind: CityReliefKind): CityRelief | null {
  if (kind === HILL) return hillOf(turned);
  // « rivière » : la pente descend vers l'est, même quand la carte n'a pas d'eau
  if (kind === SLOPE) return slopeRelief({ ...turned, water: 'riviere' });
  if (kind === CLIFF) return cliffRelief(keepRoomForPlaza(turned));
  const ravineDraft: CityGen = { ...turned, relief: { kind: RAVINE, line: [], size: RAVINE_WIDTH } };
  traceRavine(ravineDraft);
  return ravineDraft.relief;
}
