/**
 * scene-icons
 * Les icônes de la carte : lieux avec leur port et leur vocation, blasons, bâtiments, décors posés.
 */
import { appState } from '../../core/state.js';
import { assetDefinition, iconScale } from '../../drawing/assets.js';
import { drawFortBack, drawFortFront, drawMineBack, drawMineFront, drawSainteBack } from '../../drawing/city-roles/role-decor.js';
import { drawPort } from '../../drawing/city-roles/town-port.js';
import { type PortWater } from '../../drawing/city-roles/town-port-plan.js';
import { drawCoatOfArms, drawPlaceBanner } from '../../drawing/heraldry/coat-of-arms.js';
import { hasCoatOfArms } from '../../drawing/heraldry/signs/place-signs.js';
import { drawItemIcon } from '../../drawing/mirror.drawing.js';
import { drawPortOnMap } from '../../drawing/ports/port-assets.js';
import { drawTradeLogo } from '../../drawing/trade-logos.js';
import { seedIconRandom } from '../../drawing/watercolor.js';
import { isPaperMark } from '../../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import { SETTLE, TOWN_RANK } from '../../models/asset.model.js';
import { toolOptions } from '../../models/editor.model.js';
import type { MapItem } from '../../models/map.model.js';
import { PORT_TYPE } from '../../models/port.model.js';
import { harborOf, wetAt } from '../harbor.service.js';
import type { PortTown } from '../icon-order.service.js';
import { realmColorAt } from '../place-realm.service.js';
import type { RiverMooring } from '../river-mooring.service.js';

/** Un dessin dépasse du rayon de son icône : on le dessine encore quand il sort de l'écran de cette part, et de cette marge. */
const ICON_OVERFLOW = 1.6;
const ICON_MARGIN = 30;

/** Le dessin d'un élément et son rayon. */
type AssetDefinition = ReturnType<typeof assetDefinition>;

/** Tests d'eau autour d'un lieu, dans le repère de son icône, rotation et échelle `k` comprises. */
function waterAroundIcon(o: MapItem, k: number): PortWater {
  const cosine = Math.cos(o.r || 0),
    sine = Math.sin(o.r || 0),
    // marge d'une demi-case : le trait de côte dessiné est lissé, pas en escalier
    margin = appState.cellSize * 0.6;
  const isOpenWaterAt = (x: number, y: number) =>
    wetAt(x, y) && wetAt(x + margin, y) && wetAt(x - margin, y) && wetAt(x, y + margin) && wetAt(x, y - margin);
  const toMap = (x: number, y: number): [number, number] => [
    o.x + (cosine * x - sine * y) * k,
    o.y + (sine * x + cosine * y) * k,
  ];
  return { isWater: (x, y) => wetAt(...toMap(x, y)), isOpenWater: (x, y) => isOpenWaterAt(...toMap(x, y)) };
}

/** La place d'une barque sur la rivière, dans le repère de l'icône du lieu à l'échelle `k` ; null sans rivière. */
function riverFromIcon(o: MapItem, river: RiverMooring | undefined, k: number): RiverMooring | null {
  if (!river) return null;
  const cosine = Math.cos(o.r || 0),
    sine = Math.sin(o.r || 0),
    toIcon = ([x, y]: [number, number]): [number, number] => {
      const dx = (x - o.x) / k,
        dy = (y - o.y) / k;
      return [cosine * dx + sine * dy, -sine * dx + cosine * dy];
    };
  return { ship: toIcon(river.ship), bank: river.bank && toIcon(river.bank) };
}

/** Icône illustrée d'un lieu habité, avec son port et sa vocation (`k` : échelle de l'icône). */
function drawSettlement(c, o, d, hb, k) {
  const rank = TOWN_RANK[o.t] ?? 2,
    R = d.r,
    role = o.role,
    mineSide = hb && (hb.side === 1 || hb.side === -1) ? -hb.side : -1;
  let spot = null,
    water: PortWater | null = null;
  if (hb) {
    water = waterAroundIcon(o, k);
    spot = { side: hb.side, sea: hb.sea, river: riverFromIcon(o, hb.river, k), isForced: hb.isForced };
  }
  if (spot) drawPort(c, R, rank, spot, water, 'back');
  if (role === 'fort') drawFortBack(c, R, rank);
  else if (role === 'sainte') drawSainteBack(c, R, rank);
  else if (role === 'mine') drawMineBack(c, R, rank, mineSide);
  drawItemIcon(c, o, () => d.d(c, o));
  if (spot) drawPort(c, R, rank, spot, water, 'front');
  if (role === 'fort') drawFortFront(c, R, rank);
  else if (role === 'mine') drawMineFront(c, R, rank, mineSide);
}

/** Ville portuaire de la carte du monde, avec la hauteur où mouille son grand navire, ou null. */
export function portTownOf(o: MapItem, kind: string): PortTown | null {
  const definition = assetDefinition(o.t);
  if (kind !== 'world' || !definition || !SETTLE.includes(o.t) || !harborOf(o, definition.r)) return null;
  return { x: o.x, y: o.y, shipLineY: o.y + definition.r * (o.s || 1) * 0.75 };
}

/** Dit si une icône de ce rayon, posée à cet endroit, se voit à l'écran. */
export type VisibilityTest = (place: { x: number; y: number }, radius: number) => boolean;

/** Dessine les icônes, dans l'ordre donné, sans celles qui sont hors de l'écran. */
export function drawIcons(c: CanvasRenderingContext2D, isExport: boolean, items: MapItem[], isVisible: VisibilityTest) {
  if (toolOptions.hiddenLayers.lieux) return;
  for (const item of items) {
    // les marques du papier se dessinent avec le papier, par-dessus les noms et le cadre
    if (item.t === 'text' || isPaperMark(item.t)) continue;
    const definition = assetDefinition(item.t);
    if (!definition) continue;
    const scale = iconScale(item, definition, isExport);
    seedIconRandom(item);
    if (!isVisible(item, definition.r * scale * ICON_OVERFLOW * Math.max(1, item.span || 1) + ICON_MARGIN)) continue;
    c.save();
    c.translate(item.x, item.y);
    c.rotate(item.r || 0);
    c.scale(scale, scale);
    drawIcon(c, item, definition, scale);
    c.restore();
  }
}

/** Dessine une icône dans son propre repère : blason, lieu habité, port ou dessin simple, puis ses signes. */
function drawIcon(c: CanvasRenderingContext2D, item: MapItem, definition: AssetDefinition, scale: number) {
  const { icons, kind } = appState.currentMap,
    isTown = kind === 'world' && SETTLE.includes(item.t),
    harbor = isTown ? harborOf(item, definition.r) : null,
    hasArms = kind === 'world' && hasCoatOfArms(item.t);
  if (icons === 'blason' && hasArms) {
    drawCoatOfArms(c, item, realmColorAt(item), isTown ? { hasPort: !!harbor, role: item.role } : undefined);
    return;
  }
  if (isTown) drawSettlement(c, item, definition, harbor, scale);
  else if (kind === 'world' && item.t === PORT_TYPE) {
    const river = riverFromIcon(item, harborOf(item, definition.r)?.river, scale);
    drawPortOnMap(c, item, waterAroundIcon(item, scale), river?.ship ?? null);
  } else drawItemIcon(c, item, () => definition.d(c, item));
  if (kind === 'city' && item.trade) drawTradeLogo(c, item);
  // le grand navire d'un port à droite ou derrière la ville mouille à droite : la bannière passe à gauche
  const bannerSide = harbor && harbor.side > 0 ? -1 : 1;
  if (hasArms) drawPlaceBanner(c, item, definition.r, bannerSide, realmColorAt(item));
}
