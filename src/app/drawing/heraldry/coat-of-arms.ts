/**
 * coat-of-arms
 * Le blason d'un lieu et la bannière de son royaume, posés sur la carte dans le style courant. Le blason remplace
 * l'icône quand la carte est réglée sur « Blasons » ; la bannière se plante à côté d'une icône illustrée.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { TOWN_RANK } from '../../models/asset.model.js';
import { bannerIndexOf, heraldryColorOf, shieldIndexOf } from '../../models/heraldry.model.js';
import type { MapItem } from '../../models/map.model.js';
import { type CityRole } from '../city-roles/role-choices.js';
import { roleGlyph } from '../city-roles/role-glyph.js';
import { HERALDRY_FRAME, heraldryImage, type HeraldrySubject } from './heraldry-image.js';

/** Port et vocation d'une ville, montrés en médaillons au flanc de l'écu. */
export interface TownDuties {
  hasPort: boolean;
  role?: string;
}

/** Rang d'un lieu qui n'est pas une ville : entre le bourg et la ville. */
const DEFAULT_RANK = 2.5;
/** Les armes d'une capitale sont une fois et demie plus grandes que celles d'un hameau. */
const SMALLEST_SIZE = 0.72;
const SIZE_PER_RANK = 0.085;
/** Unités de carte pour une unité de dessin, à la taille 1. */
const SHIELD_SCALE = 0.3;
const BANNER_SCALE = 0.24;
/** Pied de la hampe à côté de l'icône, en part de son rayon, plus un écart ; et sa place dans le dessin. */
const BANNER_FOOT = { x: 1.05, gap: 5, y: 0.55 };
const STAFF_BOTTOM = 72;

/** Médaillons : place au flanc de l'écu et rayon, en unités de carte à la taille 1. */
const MEDAL = { x: 11.5, y: 8, radius: 4.8, glyphSize: 3.2, outline: 0.7 };
const MEDAL_COLORS = { gold: '#d9a83e', goldEdge: '#8a6420', sea: '#2f6fa4', seaGlyph: '#f6f1e4', glyph: '#1d1a22' };
const INK_MEDAL_COLORS = { paper: '#f3e8cc', ink: '#241a12' };

/** Pose l'image d'un écu ou d'une bannière, son point (0, 0) à l'origine du repère. */
export function placeHeraldryImage(context: CanvasRenderingContext2D, subject: HeraldrySubject, scale: number) {
  const { halfWidth, above, below } = HERALDRY_FRAME;
  context.save();
  context.scale(scale, scale);
  const { a, b } = context.getTransform();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  const image = heraldryImage(subject, Math.hypot(a, b));
  context.drawImage(image, -halfWidth, -above, halfWidth * 2, above + below);
  context.restore();
}

/** Médaillon chargé d'un signe : ancre d'un port, tour d'une place forte… */
function drawRoleMedal(context: CanvasRenderingContext2D, x: number, y: number, size: number, role: CityRole) {
  const isInk = activeMapStyle.current.icon === 'ink',
    isPort = role === 'port',
    { gold, goldEdge, sea, seaGlyph, glyph } = MEDAL_COLORS,
    { paper, ink } = INK_MEDAL_COLORS;
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(0, 0, MEDAL.radius * size, 0, Math.PI * 2);
  context.fillStyle = isInk ? paper : isPort ? sea : gold;
  context.fill();
  context.strokeStyle = isInk ? ink : goldEdge;
  context.lineWidth = MEDAL.outline;
  context.stroke();
  roleGlyph(context, role, MEDAL.glyphSize * size, isInk ? ink : isPort ? seaGlyph : glyph, 'transparent');
  context.restore();
}

/** Dessine le blason d'un lieu, centré sur l'origine ; `duties` : port et vocation, pour une ville. */
export function drawCoatOfArms(
  context: CanvasRenderingContext2D,
  place: Partial<MapItem>,
  realmColor: string | null,
  duties?: TownDuties,
) {
  const size = SMALLEST_SIZE + (TOWN_RANK[place.t] ?? DEFAULT_RANK) * SIZE_PER_RANK,
    subject: HeraldrySubject = {
      kind: 'shield',
      designIndex: shieldIndexOf(place),
      color: heraldryColorOf(place.t, realmColor),
      placeType: place.t,
      emblemId: place.emblem,
    };
  placeHeraldryImage(context, subject, SHIELD_SCALE * size);
  if (duties?.hasPort) drawRoleMedal(context, -MEDAL.x * size, MEDAL.y * size, size, 'port');
  if (duties?.role) drawRoleMedal(context, MEDAL.x * size, MEDAL.y * size, size, duties.role as CityRole);
}

/** Plante la bannière d'un lieu, s'il en porte une, à droite (`side` : 1) ou à gauche (-1) de son icône. */
export function drawPlaceBanner(
  context: CanvasRenderingContext2D,
  place: MapItem,
  radius: number,
  side: 1 | -1,
  realmColor: string | null,
) {
  const designIndex = bannerIndexOf(place, realmColor !== null);
  if (designIndex === null) return;
  context.save();
  context.translate(
    side * (radius * BANNER_FOOT.x + BANNER_FOOT.gap),
    radius * BANNER_FOOT.y - STAFF_BOTTOM * BANNER_SCALE,
  );
  placeHeraldryImage(
    context,
    {
      kind: 'banner',
      designIndex,
      color: heraldryColorOf(place.t, realmColor),
      placeType: place.t,
      emblemId: place.emblem,
    },
    BANNER_SCALE,
  );
  context.restore();
}
