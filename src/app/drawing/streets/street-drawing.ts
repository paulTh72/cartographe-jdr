/**
 * street-drawing
 * Dessine une rue ou une ruelle dans son modèle (choisis par Paul sur la planche de #170).
 * Ordre : la rue est composée une fois (bas-côtés et bordures, puis chaussée), ses gestes sont rangés par carreaux,
 * et les carreaux visibles sont peints. Elle est recomposée quand le tracé, le modèle ou le style de la carte changent.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import type { MapPath } from '../../models/map.model.js';
import type { StreetKind } from '../../models/street-kind.model.js';
import { countrysideTonesForCurrentStyle } from '../countryside/countryside-tones.js';
import { PlazaPen } from '../plazas/plaza-pen.js';
import { QuayCourse } from '../quays/quay-course.js';
import { QuayStrip } from '../quays/quay-strip.js';
import { fixedSequence } from '../sea-monsters/styles/style-brush.js';
import { GRASSY_FLAGS_ALLEY, GRAVEL_ALLEY, GUTTER_ALLEY, PLANK_ALLEY, RUTTED_ALLEY } from './alleys.js';
import { ARCHED_SETTS_STREET, BRICK_STREET, COBBLED_STREET, FLAGGED_STREET, LOG_STREET } from './main-streets.js';
import type { StreetDesign } from './street-design.js';
import { StreetRecorder } from './street-recorder.js';
import { drawTiles, sortIntoTiles, type StreetTile } from './street-tiles.js';

const STREET_DESIGNS: Record<StreetKind, StreetDesign> = {
  arched: ARCHED_SETTS_STREET,
  flagged: FLAGGED_STREET,
  cobbled: COBBLED_STREET,
  brick: BRICK_STREET,
  logs: LOG_STREET,
  rutted: RUTTED_ALLEY,
  gutter: GUTTER_ALLEY,
  grassy: GRASSY_FLAGS_ALLEY,
  gravel: GRAVEL_ALLEY,
  planks: PLANK_ALLEY,
};

/** Largeur d'une rue et d'une ruelle, bordures comprises, pour une épaisseur 1 : la même que l'ancien dessin. */
const STREET_WIDTH = 17;
const ALLEY_WIDTH = 9;
/** La même rue se redessine toujours pareil. */
const DRAWING_SEED = 7;
/** Place gardée de chaque côté de la rue : bas-côtés, herbe, bouts de rondins. */
const SIDE_MARGIN = 5;
/** Écart entre deux points du tracé, pour trouver les carreaux où il passe. */
const COURSE_STEP = 8;
/** Une rue plus courte (tracé à peine commencé) n'est pas dessinée. */
const SHORTEST_STREET = 1;

/** Les deux couches d'une rue : bas-côtés et bordures (0), puis chaussée (1). */
type StreetLayer = 0 | 1;

/** Une rue composée ; `signature` dit ce qu'elle montre : si cela change, elle est recomposée. */
interface ComposedStreet {
  signature: string;
  layers: [StreetTile[], StreetTile[]];
}

const composedStreets = new WeakMap<MapPath, ComposedStreet>();

/**
 * Une rue de la carte, pendant un geste. Les vignettes du panneau n'en sont pas : elles sont peintes quand on touche
 * une rue, donc avant la fin du geste, puis gardées en mémoire. Il leur faut tout de suite le vrai dessin.
 */
const isChangingUnderFinger = (path: MapPath) =>
  appState.pointerGesture !== null && appState.currentMap.paths.includes(path);

/**
 * Dessine une rue ou une ruelle. `pass` 0 : bas-côtés et bordures ; 1 : la chaussée ; sans `pass` : les deux.
 * Renvoie faux, sans rien dessiner, si la rue est en train de changer sous le doigt : composer ses pierres à chaque
 * image serait trop lent, l'appelant montre alors le dessin simple jusqu'à la fin du geste.
 */
export function drawStreet(c: CanvasRenderingContext2D, path: MapPath, kind: StreetKind, pass?: number): boolean {
  const signature = [kind, activeMapStyle.current.id, path.t, path.w || 1, path.pts.join(' ')].join('|');
  let street = composedStreets.get(path);
  if (street?.signature !== signature) {
    if (isChangingUnderFinger(path)) return false;
    street = { signature, layers: composeStreet(path, STREET_DESIGNS[kind]) };
    composedStreets.set(path, street);
  }
  const tones = countrysideTonesForCurrentStyle(),
    createPen = (context: CanvasRenderingContext2D) => new PlazaPen(context, tones, fixedSequence(DRAWING_SEED));
  for (const layer of [0, 1] as StreetLayer[])
    if (pass === undefined || pass === layer) drawTiles(c, street.layers[layer], createPen);
  return true;
}

/** Compose les deux couches de la rue, rangées par carreaux. */
function composeStreet(path: MapPath, design: StreetDesign): [StreetTile[], StreetTile[]] {
  const course = new QuayCourse(path.pts),
    width = (path.t === 'rue' ? STREET_WIDTH : ALLEY_WIDTH) * (path.w || 1),
    // chaque rue a son propre hasard, tiré de son départ : deux rues voisines n'ont pas les mêmes pierres
    seed = DRAWING_SEED + Math.round(path.pts[0][0] * 31 + path.pts[0][1] * 17);
  if (!(course.length >= SHORTEST_STREET)) return [[], []];
  const points: number[][] = [];
  for (let along = 0; along < course.length + COURSE_STEP; along += COURSE_STEP)
    points.push(course.pointAt(Math.min(along, course.length), 0));
  const composeLayer = (draw: (strip: QuayStrip) => void) => {
    const recorder = new StreetRecorder(countrysideTonesForCurrentStyle(), fixedSequence(seed));
    // une rue ne montre jamais d'eau à travers elle : la couleur de l'eau ne sert pas
    draw(new QuayStrip(recorder, course, width, false, ''));
    return sortIntoTiles(recorder.gestures, points, width / 2 + SIDE_MARGIN);
  };
  return [composeLayer(design.drawUnderside), composeLayer(design.drawSurface)];
}
