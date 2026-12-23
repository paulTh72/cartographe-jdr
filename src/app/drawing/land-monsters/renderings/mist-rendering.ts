/**
 * mist-rendering
 * Style « ombre dans la brume », l'équivalent sur terre de l'ombre sous l'eau : une silhouette floue qui se perd dans un
 * banc de brume, où seuls les yeux brillent.
 */
import type { BeastPen } from '../engraving/beast-pen.js';
import type { BeastPoint } from '../engraving/beast-points.js';
import type { BeastRendering } from './beast-rendering.js';
import { createMemoryCanvas } from '../../../core/utils/canvas.util.js';

/** Flou de la silhouette, en unités de dessin. */
const SILHOUETTE_BLUR = 0.75;
/** Opacité de la silhouette en haut, et hauteurs entre lesquelles elle se perd dans la brume. */
const SILHOUETTE_ALPHA = 0.82;
const FADE = { fromY: -4, toY: 31 };
/** Bancs de brume : milieu, demi-longueur, demi-hauteur. */
const MIST_BANKS: [x: number, y: number, halfLength: number, halfHeight: number][] = [
  [-22, 24, 36, 3.4],
  [20, 27, 40, 4],
  [2, 31, 54, 4.4],
  [-34, 14, 18, 1.8],
  [34, 15, 20, 2],
];

/** Un œil à rallumer par-dessus la silhouette : sa place à l'écran et sa taille. */
interface EyeGlow {
  place: DOMMatrix;
  radius: number;
}

/** Une façon de dessiner neuve par bête : elle retient où sont les yeux jusqu'à la dernière étape. */
export function createMistRendering(): BeastRendering {
  const eyes: EyeGlow[] = [];
  return {
    hasSmoothEdges: false,
    lineScale: 1,
    toothScale: 1.2,
    strokeOutline() {},
    dressSkin() {},
    drawEye(pen, x, y, radius) {
      eyes.push({ place: pen.context.getTransform().translate(x, y), radius });
    },
    drawGround() {},
    finish(pen) {
      blurSilhouette(pen);
      for (const bank of MIST_BANKS) drawMistBank(pen, bank);
      for (const eye of eyes) lightEye(pen, eye);
    },
  };
}

/** Remplace le dessin par sa silhouette sombre et floue, effacée vers le sol. */
function blurSilhouette(pen: BeastPen) {
  const { context, tones } = pen,
    { canvas } = context,
    scale = context.getTransform().a,
    silhouette = createMemoryCanvas();
  silhouette.width = canvas.width;
  silhouette.height = canvas.height;
  const silhouetteContext = silhouette.getContext('2d');
  silhouetteContext.drawImage(canvas, 0, 0);
  silhouetteContext.setTransform(context.getTransform());
  const fade = silhouetteContext.createLinearGradient(0, FADE.fromY, 0, FADE.toY);
  fade.addColorStop(0, tones.base);
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  silhouetteContext.globalCompositeOperation = 'source-in';
  silhouetteContext.fillStyle = fade;
  silhouetteContext.fillRect(-100, -100, 200, 200);
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.globalAlpha = SILHOUETTE_ALPHA;
  context.filter = `blur(${SILHOUETTE_BLUR * scale}px)`;
  context.drawImage(silhouette, 0, 0);
  context.restore();
}

/** Banc de brume : une tache claire très allongée et quelques filets. */
function drawMistBank(pen: BeastPen, [x, y, halfLength, halfHeight]: (typeof MIST_BANKS)[number]) {
  const { context, tones } = pen,
    mist = context.createRadialGradient(0, 0, 0, 0, 0, halfLength);
  mist.addColorStop(0, tones.halo);
  mist.addColorStop(1, 'rgba(255,255,255,0)');
  context.save();
  context.translate(x, y);
  context.scale(1, halfHeight / halfLength);
  pen.dot(0, 0, halfLength, mist);
  context.restore();
  for (const [shift, reach] of [
    [-0.35, 0.55],
    [0.4, 0.4],
  ]) {
    const middle = x + shift * halfLength * 0.4,
      wisp: BeastPoint[] = [
        [middle - halfLength * reach, y + shift * halfHeight],
        [middle, y + shift * halfHeight - 0.9],
        [middle + halfLength * reach, y + shift * halfHeight + 0.3],
      ];
    pen.line(wisp, 0.5, tones.line);
  }
}

/** Œil de braise : un point clair dans une lueur. */
function lightEye(pen: BeastPen, { place, radius }: EyeGlow) {
  const { context, tones } = pen,
    glow = context.createRadialGradient(0, 0, 0, 0, 0, radius * 3);
  glow.addColorStop(0, tones.eye);
  glow.addColorStop(0.3, tones.tongue);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  context.save();
  context.setTransform(place);
  pen.dot(0, 0, radius * 3, glow);
  pen.dot(0, 0, radius * 0.8, tones.tooth);
  context.restore();
}
