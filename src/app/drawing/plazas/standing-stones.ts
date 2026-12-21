/**
 * standing-stones
 * Le cercle de vieilles pierres levées, dans l'herbe, autour d'un feu.
 */
import { TAU } from '../../core/constants.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { fadeColor, isUncolored, vividOrPlain } from './plaza-colors.js';
import { handDrawnRound, polarPoint, regularPolygon } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Places du cercle, et celle dont la pierre est tombée depuis longtemps. */
const STONE_PLACES = 9;
const MISSING_STONE = 6;
/** Rayon du cercle de pierres, et nombre de coins d'une pierre. */
const CIRCLE_RADIUS = 14;
const STONE_CORNERS = 8;
/** Une pierre sur trois a de la mousse. */
const MOSSY_STONE_EVERY = 3;
const GRASS_TUFTS = 46;
/** Pierres du foyer et pointes de la flamme. */
const HEARTH_STONES = 11;
const FLAME_POINTS = 14;

/** Cercle de pierres levées et son feu. */
export function drawStandingStones(pen: PlazaPen) {
  const opacity = isUncolored(pen.tones) ? 0.5 : 0.8;
  pen.fillSmooth(handDrawnRound(0, 0, 19, pen.random, 0.07), fadeColor(pen.tones.meadow[1], opacity));
  for (let i = 0; i < GRASS_TUFTS; i++) {
    const [x, y] = polarPoint(pen.random() * TAU, 9 + pen.random() * 9.4);
    pen.grassTuft(x, y, 1.2 + pen.random() * 0.6, 0.4);
  }
  for (let i = 0; i < STONE_PLACES; i++) if (i !== MISSING_STONE) drawStandingStone(pen, i);
  drawCampfire(pen);
}

/** Une pierre levée : bloc irrégulier, tourné vers le centre, avec sa grande ombre. */
function drawStandingStone(pen: PlazaPen, index: number) {
  const { stone, meadow, hatch } = pen.tones,
    angle = (index * TAU) / STONE_PLACES + pen.jitter(0.12),
    [x, y] = polarPoint(angle, CIRCLE_RADIUS),
    halfLength = 2.9 + pen.random(),
    halfWidth = 1.7 + pen.random() * 0.5,
    turn = angle + Math.PI / 2,
    corners: Point[] = [];
  for (let i = 0; i < STONE_CORNERS; i++) {
    const [unitX, unitY] = polarPoint((i * TAU) / STONE_CORNERS, 1),
      along = unitX * halfLength * (0.85 + pen.random() * 0.28),
      across = unitY * halfWidth * (0.85 + pen.random() * 0.28);
    corners.push([
      x + along * Math.cos(turn) - across * Math.sin(turn),
      y + along * Math.sin(turn) + across * Math.cos(turn),
    ]);
  }
  pen.block(corners, stone, 0.6, 3.4, 0.55);
  for (let i = 0; i < 4; i++) {
    const crackX = x + (i - 1.5) * 0.9;
    pen.line([crackX, y - 0.4], [crackX + 0.7, y + 0.9 + pen.random() * 0.4], 0.26, hatch);
  }
  if (index % MOSSY_STONE_EVERY === 0) pen.specks(x - 0.2, y - 0.3, 4, 1.4, 0.36, meadow[1]);
}

/** Le foyer : pierres en rond, cendres, bûches et flammes. */
function drawCampfire(pen: PlazaPen) {
  const { stone, beam, wall } = pen.tones;
  for (let i = 0; i < HEARTH_STONES; i++) {
    const [x, y] = polarPoint((i * TAU) / HEARTH_STONES, 4.6);
    pen.block(regularPolygon(x, y, 1.2, 5, pen.random()), stone, 0.4);
  }
  pen.fillDisc(0, 0, 3.5, vividOrPlain(pen.tones, '#5a4a3e', stone[2]));
  for (let i = 0; i < 5; i++) {
    const angle = (i * TAU) / 5 + 0.3;
    pen.line(polarPoint(angle, 3.2), polarPoint(angle, -0.6), 1, beam);
  }
  drawFlame(pen, 2, vividOrPlain(pen.tones, '#e9762c', wall[0]));
  drawFlame(pen, 1.1, vividOrPlain(pen.tones, '#ffd877', wall[0]));
}

/** Une couche de flammes, en étoile ; sans couleur, son contour est dessiné. */
function drawFlame(pen: PlazaPen, radius: number, color: string) {
  const points = Array.from({ length: FLAME_POINTS }, (_, i) =>
    polarPoint((i * TAU) / FLAME_POINTS, radius * (i % 2 ? 0.6 : 1.15)),
  );
  pen.fillPolygon(points, color);
  if (isUncolored(pen.tones)) pen.outline(points, 0.24);
}
