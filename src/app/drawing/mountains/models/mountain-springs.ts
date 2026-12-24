/**
 * mountain-springs
 * L'eau qui naît dans une montagne : la grotte et le lac dont elle sort, puis le cours d'eau qui descend au
 * pied en s'élargissant.
 */
import type { TreePen } from '../../forest/trees/tree-pen.js';
import { blendColors } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import type { CaveFeature, LakeFeature, WaterCourse } from './mountain-model.js';
import type { MountainLook } from './mountain-looks.js';
import { roughen } from './mountain-relief.js';

/** Épaisseur d'une rive, au plus, en part de la demi-largeur de l'eau. */
const BANK_SHARE = 0.7;
/** Points calculés entre deux points d'un cours d'eau. */
const COURSE_STEPS = 7;
/** Demi-largeur à partir de laquelle un cours d'eau a des rides, et écart entre deux rides. */
const RIPPLED_HALF_WIDTH = 1.8;
const RIPPLE_GAP = 3;
/** Traits de reflet sur un lac. */
const LAKE_GLINTS = 5;

/** Hauteur, au-dessus du sol de la grotte, où l'eau commence. */
const WATER_ABOVE_CAVE_FLOOR = 5;

/** Cours d'eau d'une montagne source, et part de leur pleine largeur. */
export interface SpringWater {
  rivers?: WaterCourse[];
  riverShare: number;
}

/** Le milieu d'un cours d'eau et sa demi-largeur en chaque point. */
interface SmoothCourse {
  center: Point[];
  halfWidths: number[];
}

function smoothCourse(course: WaterCourse, widthShare: number): SmoothCourse {
  return {
    center: smoothCurve(
      course.map(([x, height]): Point => [x, -height]),
      COURSE_STEPS,
    ),
    halfWidths: smoothCurve(
      course.map(([, , halfWidth], i): Point => [i, halfWidth * widthShare]),
      COURSE_STEPS,
    ).map(([, halfWidth]) => halfWidth),
  };
}

/**
 * Dessine les cours d'eau d'un modèle : toutes les rives d'abord, puis toute l'eau, pour que les confluents
 * s'ouvrent. `widthShare` : part de leur pleine largeur, pour se raccorder à une rivière plus fine.
 */
export function drawRivers(pen: TreePen, look: MountainLook, courses: WaterCourse[], widthShare: number) {
  const rivers = courses.map((course) => smoothCourse(course, widthShare));
  for (const river of rivers) fillCourse(pen, river, look.ridgeWidth, look.bank);
  for (const river of rivers) fillCourse(pen, river, 0, look.water);
  for (const river of rivers) drawCurrent(pen, look, river);
}

/** Grotte d'une montagne propre à un style, s'il y en a une, et l'eau qui en sort : rien au-dessus de son seuil. */
export function drawSpring(
  pen: TreePen,
  look: MountainLook,
  cave: CaveFeature | undefined,
  { rivers, riverShare }: SpringWater,
) {
  if (cave) drawCave(pen, look, cave);
  if (!rivers) return;
  const waterTop = cave ? cave.foot + WATER_ABOVE_CAVE_FLOOR : Infinity,
    visibleRivers = rivers.map((course) => course.filter(([, height]) => height <= waterTop));
  drawRivers(pen, look, visibleRivers, riverShare);
}

/** Remplit le cours d'eau, élargi au plus de `margin` de chaque côté : un filet d'eau garde des rives fines. */
function fillCourse(pen: TreePen, { center, halfWidths }: SmoothCourse, margin: number, color: string) {
  // la largeur se compte à l'horizontale : l'eau vue de face s'étale au pied, elle ne se tord pas dans les coudes
  const side = (direction: number) =>
    center.map(
      ([x, y], i): Point => [x + direction * (halfWidths[i] + Math.min(margin, halfWidths[i] * BANK_SHARE)), y],
    );
  pen.traceOutline([...side(-1), ...side(1).reverse()]);
  pen.context.fillStyle = color;
  pen.context.fill();
}

/** Courant : un filet clair à gauche, et des rides en travers là où l'eau est assez large. */
function drawCurrent(pen: TreePen, look: MountainLook, { center, halfWidths }: SmoothCourse) {
  const { length } = center;
  pen.ribbon(
    center.map(([x, y], i): Point => [x - halfWidths[i] * 0.4, y]),
    (t) => halfWidths[Math.round(t * (length - 1))] * 0.4,
    look.waterLight,
  );
  for (let i = 2; i < center.length - 1; i += RIPPLE_GAP) {
    const reach = halfWidths[i] * (0.3 + pen.random() * 0.25);
    if (halfWidths[i] < RIPPLED_HALF_WIDTH) continue;
    const x = center[i][0] + halfWidths[i] * (0.1 + pen.random() * 0.3),
      y = center[i][1];
    const ripple: Point[] = [
      [x - reach, y],
      [x, y + 0.9],
      [x + reach, y],
    ];
    pen.stroke(ripple, look.hatchWidth, i % 2 ? look.waterLight : look.hatchColor, 0.1);
  }
}

/** Voûte de la grotte, du pied gauche au pied droit : de travers, comme une faille élargie par l'eau. */
const VAULT: Point[] = [
  [-1, 0],
  [-0.86, 0.3],
  [-0.8, 0.56],
  [-0.42, 0.82],
  [-0.16, 1],
  [0.22, 0.86],
  [0.5, 0.66],
  [0.66, 0.36],
  [1, 0],
];
/** Rochers à l'entrée de la grotte : place et rayon, en part de sa demi-largeur. */
const DOORSTEP_ROCKS: Point[] = [
  [-1.02, 0.34],
  [-0.62, 0.2],
  [0.98, 0.3],
  [0.7, 0.17],
];

/** Grotte : une faille sombre, l'épaisseur de la roche éclairée sur son bord droit, et des rochers à l'entrée. */
export function drawCave(pen: TreePen, look: MountainLook, { x, foot, halfWidth, height }: CaveFeature) {
  const vault = (scale: number, shift: number): Point[] =>
    VAULT.map(([u, v]): Point => [x + shift + u * halfWidth * scale, -foot - v * height * scale]);
  const rim = roughen(vault(1, 0), 0.25, pen.random);
  pen.traceOutline(rim);
  pen.fillGradient(
    [x, -foot - height],
    [x, -foot],
    [
      [0, look.rock.shadeNear],
      [1, look.rock.shadeFar],
    ],
  );
  pen.traceOutline(roughen(vault(0.86, -halfWidth * 0.13), 0.25, pen.random));
  pen.fillGradient(
    [x, -foot - height * 0.8],
    [x, -foot],
    [
      [0, look.ink],
      [0.55, look.ink],
      [1, blendColors(look.ink, look.rock.shadeNear, 0.55)],
    ],
  );
  // le trait suit la voûte sans fermer le seuil : l'eau et les rochers y passent
  pen.ribbon(rim, (t) => look.crestWidth * (0.35 + 0.75 * Math.sin(Math.PI * t)), look.ink);
  for (const point of rim.slice(2, -2)) {
    if (pen.random() < 0.45) continue;
    const length = 0.12 + pen.random() * 0.2,
      end: Point = [point[0] + (point[0] - x) * length, point[1] + (point[1] + foot) * length];
    pen.stroke([point, end], look.hatchWidth * 1.2, look.hatchColor, 0.2);
  }
  for (const [place, radius] of DOORSTEP_ROCKS)
    drawBoulder(pen, look, [x + place * halfWidth, -foot + 2.5], radius * halfWidth);
}

/** Rocher à facettes, face de droite à l'ombre. */
function drawBoulder(pen: TreePen, look: MountainLook, [x, y]: Point, radius: number) {
  const at = (u: number, v: number): Point => [x + u * radius, y - v * radius],
    top = at(-0.1 + pen.random() * 0.3, 1.25);
  pen.traceOutline([at(-1, 0), at(-0.75, 0.75), top, at(0.75, 0.8), at(1, 0)]);
  pen.outlinePath(look.ink, look.ridgeWidth * 1.3);
  pen.context.fillStyle = look.rock.litTop;
  pen.context.fill();
  pen.traceOutline([top, at(0.75, 0.8), at(1, 0), at(0.25, 0)]);
  pen.context.fillStyle = look.rock.shadeNear;
  pen.context.fill();
  pen.stroke([top, at(0.12, 0.6), at(0.25, 0.1)], look.hatchWidth, look.ink, 0.2);
}

/** Lac d'altitude : nappe à la rive du fond presque plate (vue de biais), plus claire au fond, avec des reflets. */
export function drawLake(pen: TreePen, look: MountainLook, { x, height, halfWidth, depth }: LakeFeature) {
  const shore: Point[] = [
    [-1, 0.25],
    [-0.84, -0.22],
    [-0.5, -0.4],
    [-0.12, -0.26],
    [0.26, -0.48],
    [0.68, -0.3],
    [1, 0.2],
    [0.55, 0.9],
    [-0.4, 1],
    [-1, 0.25],
  ].map(([u, v]): Point => [x + u * halfWidth, -height + v * depth]);
  pen.traceOutline(roughen(shore, 0.16, pen.random));
  pen.outlinePath(look.ink, look.ridgeWidth * 1.2);
  pen.fillGradient(
    [x, -height - depth * 0.5],
    [x, -height + depth],
    [
      [0, look.waterLight],
      [0.6, look.water],
    ],
  );
  for (let i = 0; i < LAKE_GLINTS; i++) {
    const glintX = x + (pen.random() - 0.5) * halfWidth,
      glintY = -height + (i / LAKE_GLINTS - 0.2) * depth,
      reach = halfWidth * (0.12 + pen.random() * 0.2);
    const glint: Point[] = [
      [glintX - reach, glintY],
      [glintX, glintY + 0.5],
      [glintX + reach, glintY],
    ];
    pen.stroke(glint, look.hatchWidth, i % 2 ? look.waterLight : look.hatchColor, 0.1);
  }
}
