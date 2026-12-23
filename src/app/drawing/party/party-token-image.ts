/**
 * party-token-image
 * Le pion du groupe sur la carte : dessiné une fois par style et par finesse, puis recopié.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { PartyToken } from '../../models/party.model.js';
import type { MapPoint } from '../../models/pointer-gesture.model.js';
import { DesignImages } from '../design-images.js';
import { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { shipStyleFor } from '../ships/ship-tones.js';
import { wildPlaceLookOf } from '../wild-places/wild-place-looks.js';
import { partyLookOf } from './party-looks.js';
import { PARTY_TOKEN_DESIGNS } from './party-tokens.js';

/** Ce qu'occupe le plus grand des pions, en unités de dessin, autour du milieu du socle. */
const FRAME = { left: 48, right: 56, above: 66, below: 20 };
/** Images gardées : quelques zooms de quelques pions. */
const MAX_IMAGES = 20;
/** Taille sur la carte : un peu plus grand que les lieux, pour qu'on le trouve d'un coup d'œil. */
const TOKEN_SCALE = 0.5;
/** Sous ce zoom, le pion garde sa taille à l'écran : sur la carte entière, il resterait introuvable. */
const FULL_SIZE_ZOOM = 1.4;
/** Zone où l'on attrape le pion, en unités de carte autour du socle, à sa taille normale. */
const GRAB_REACH = { side: 16, above: 27, below: 9 };

/** Agrandissement du pion sur la carte à l'écran ; `zoom` : pixels par unité de carte. */
export const partyTokenGrowth = (zoom: number): number => Math.max(1, FULL_SIZE_ZOOM / zoom);

const tokenImages = new DesignImages(FRAME, MAX_IMAGES);

/** Dessine un pion, le milieu de son socle en (x, y), dans le style de la carte ouverte. */
export function drawPartyToken(c: CanvasRenderingContext2D, token: PartyToken, x: number, y: number, growth = 1) {
  const style = activeMapStyle.current,
    { seed, draw } = PARTY_TOKEN_DESIGNS[token];
  const design = {
    key: `${style.id}/${token}`,
    seed,
    draw: ({ context }: { context: CanvasRenderingContext2D }) =>
      draw(new SettlementPen(context, shipStyleFor(style), seed), partyLookOf(style.id), wildPlaceLookOf(style.id)),
  };
  tokenImages.draw(c, design, { x, y, scale: TOKEN_SCALE * growth, mirrored: false });
}

/** Le doigt posé en `point` attrape-t-il le pion qui est en (x, y) ? `zoom` : pixels par unité de carte. */
export function isOnPartyToken(point: MapPoint, x: number, y: number, zoom: number): boolean {
  const growth = partyTokenGrowth(zoom),
    { side, above, below } = GRAB_REACH;
  return Math.abs(point.x - x) < side * growth && point.y > y - above * growth && point.y < y + below * growth;
}
