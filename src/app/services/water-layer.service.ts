/**
 * water-layer.service
 * Les tracés du dessous de la carte (rivières, canaux, courants), gardés en image : ce sont de loin les plus longs à
 * dessiner, et ils ne changent pas quand on déplace un lieu ou qu'on étire une route.
 *
 * Étapes : repérer les tracés qui changent sous le doigt, refaire l'image des autres si elle ne convient plus, puis
 * poser l'image entre le contour et l'eau des tracés qui changent, pour que les confluents restent ouverts.
 */
import { appState } from '../core/state.js';
import { marshesText } from '../drawing/marshes/marshes.js';
import { mountainStreamHalfWidth } from '../drawing/mountains/mountain-placement.js';
import { currentTerrainPainting, shoreColorsText } from '../drawing/rivers/river-mouth-fade.js';
import { cachedRiverShape } from '../drawing/rivers/river-shape.js';
import type { MapPath } from '../models/map.model.js';
import { coastKey, coastLines } from './contour.service.js';
import { VIEW_MARGIN_SHARE } from './scene-snapshot.service.js';
import { ViewImage } from './view-image.js';

/** Dessine les tracés donnés, de la passe `firstPass` à la passe `lastPass` comprise (toutes si elles manquent). */
type PathsPainter = (
  context: CanvasRenderingContext2D,
  paths: MapPath[],
  firstPass?: number,
  lastPass?: number,
) => void;

const waterImage = new ViewImage();
/** Ce que montre l'image : les tracés et le style, puis le terrain dont l'eau dépend, lu à la peinture de ce numéro. */
let imageSignature = '';
let imageGround = '';
let imageTerrainPainting = -1;
/** Contenu de chaque tracé au dernier dessin, pour voir lesquels changent. */
const knownContents = new WeakMap<MapPath, string>();
/** Tracés qui ont changé depuis le début du geste : ils sont redessinés à chaque image. */
const changingPaths = new Set<MapPath>();

/** Contenu de chaque tracé, en texte ; note au passage ceux qui changent pendant un geste. */
function readPathContents(paths: MapPath[]): Map<MapPath, string> {
  if (!appState.pointerGesture) changingPaths.clear();
  const contents = new Map<MapPath, string>();
  for (const path of paths) {
    const content = JSON.stringify(path),
      known = knownContents.get(path);
    if (appState.pointerGesture && known !== undefined && known !== content) changingPaths.add(path);
    knownContents.set(path, content);
    contents.set(path, content);
  }
  return contents;
}

/** Ce que les tracés prennent au terrain, en texte : la côte, les marais, les ruisseaux et la couleur du rivage. */
function groundUnderWater(paths: MapPath[]): string {
  if (appState.currentMap.kind !== 'world') return '';
  // la côte est relue ici : elle a pu changer avec le terrain
  coastLines();
  const rivers = paths.filter(
    ({ t: type, taper, pts: points }) => type === 'riviere' && taper !== false && points?.length > 1,
  );
  return [
    coastKey(),
    marshesText(),
    ...rivers.map((river) => mountainStreamHalfWidth(river) + shoreColorsText(cachedRiverShape(river, river.w || 1))),
  ].join('|');
}

/** L'eau de l'image s'accorde encore au terrain, même s'il a été repeint. */
function isGroundUnchanged(paths: MapPath[]): boolean {
  // pendant un coup de pinceau, le terrain est repeint sans arrêt : l'eau s'y accorde à la fin du geste
  if (appState.pointerGesture || imageTerrainPainting === currentTerrainPainting()) return true;
  if (imageGround !== groundUnderWater(paths)) return false;
  imageTerrainPainting = currentTerrainPainting();
  return true;
}

/** Refait l'image des tracés `paths` si elle ne montre plus la même chose, ou plus assez de la carte. */
function refreshImage(context: CanvasRenderingContext2D, paths: MapPath[], signature: string, paint: PathsPainter) {
  if (
    signature === imageSignature &&
    isGroundUnchanged(paths) &&
    waterImage.stretchOn(context) === 1 &&
    waterImage.covers(context)
  )
    return;
  // l'image d'un instantané a déjà ses marges
  const marginShare = context === appState.canvasCtx ? VIEW_MARGIN_SHARE : 0;
  waterImage.paint(context, marginShare, (imageContext) => paint(imageContext, paths));
  imageSignature = signature;
  imageGround = groundUnderWater(paths);
  imageTerrainPainting = currentTerrainPainting();
}

/** Dessine à l'écran les tracés du dessous de la carte, en reprenant leur image quand ils n'ont pas changé. */
export function drawWaterLayer(context: CanvasRenderingContext2D, paths: MapPath[], paint: PathsPainter) {
  const contents = readPathContents(paths),
    { id, style } = appState.currentMap,
    still = paths.filter((path) => !changingPaths.has(path)),
    changing = paths.filter((path) => changingPaths.has(path));
  if (changing.length) paint(context, changing, 0, 0);
  if (still.length) {
    refreshImage(context, still, [id, style, ...still.map((path) => contents.get(path))].join('|'), paint);
    waterImage.show(context);
  }
  if (changing.length) paint(context, changing, 1);
}
