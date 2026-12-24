/**
 * trade-sign-image
 * Les enseignes de métier des plans de ville : dans chaque style de carte, un support et un objet propres au style. Une
 * enseigne demande des centaines de traits : son dessin est gardé en mémoire comme celui des maisons (building-images).
 */
import { activeMapStyle } from '../../core/render-style.js';
import { createMemoryCanvas } from '../../core/utils/canvas.util.js';
import { drawBuildingImage, type ImageBox } from '../city-houses/building-images.js';
import { realmDye, toned } from '../heraldry/tools/heraldry-colors.js';
import { SIGN_BOARDS } from './sign-boards.js';
import { type TradeDrawing, TradePen } from './tools/trade-pen.js';
import { BRIGANDINE_CRAFTS } from './trades/brigandine-crafts.js';
import { BRIGANDINE_GOODS } from './trades/brigandine-goods.js';
import { INK_CRAFTS } from './trades/ink-crafts.js';
import { INK_GOODS } from './trades/ink-goods.js';
import { PAINTED_CRAFTS } from './trades/painted-crafts.js';
import { PAINTED_GOODS } from './trades/painted-goods.js';
import { PIRATE_CRAFTS } from './trades/pirate-crafts.js';
import { PIRATE_GOODS } from './trades/pirate-goods.js';
import { WATERCOLOR_CRAFTS } from './trades/watercolor-crafts.js';
import { WATERCOLOR_GOODS } from './trades/watercolor-goods.js';

/** Les objets de chaque style, par clé d'enseigne. */
const TRADE_DRAWINGS: Record<string, Record<string, TradeDrawing>> = {
  aquarelle: { ...WATERCOLOR_CRAFTS, ...WATERCOLOR_GOODS },
  brigandine: { ...BRIGANDINE_CRAFTS, ...BRIGANDINE_GOODS },
  dnd_encre: { ...INK_CRAFTS, ...INK_GOODS },
  dnd_atlas: { ...PAINTED_CRAFTS, ...PAINTED_GOODS },
  pirate: { ...PIRATE_CRAFTS, ...PIRATE_GOODS },
};

/** Taille d'une unité de dessin sur le plan : l'enseigne garde la place de l'ancienne, ronde, de rayon 8. */
const SIGN_SCALE = 0.195;
/** Demi-côtés de l'image, anneau, pointes et ombre portée compris, en unités du plan. */
const IMAGE_BOX: ImageBox = { halfWidth: 12, halfHeight: 12 };
/** Styles sans couleurs vives : le fond y est foncé, pour que l'objet clair s'en détache. */
const DARK_FIELD_STYLES = new Set(['brigandine', 'dnd_encre', 'pirate']);
const DARK_FIELD_SHADE = -0.3;
/** Graine de chaque métier : il garde les détails validés sur la planche. */
const FIRST_SEED = 3;
const SEEDS_PER_TRADE = 5;
/** Ombre portée, en unités de dessin. */
const SHADOW = { color: 'rgba(40, 28, 20, 0.32)', blur: 4, offsetX: 4, offsetY: 5 };

/** Un métier à dessiner. */
export interface TradeSign {
  /** Clé de l'enseigne (`e_forgeron`…). */
  key: string;
  /** Rang du métier dans le catalogue. */
  rank: number;
  /** Couleur du fond, avant d'être traduite dans la palette du style. */
  color: string;
}

/** Dessine l'enseigne au centre du repère, dans le style de la carte. */
export function drawTradeSign(context: CanvasRenderingContext2D, sign: TradeSign) {
  drawBuildingImage(context, sign.key, IMAGE_BOX, (imageContext) => {
    const { a: resolution } = imageContext.getTransform(),
      drawing = createMemoryCanvas(),
      drawingContext = drawing.getContext('2d');
    drawing.width = imageContext.canvas.width;
    drawing.height = imageContext.canvas.height;
    drawingContext.setTransform(imageContext.getTransform());
    drawingContext.scale(SIGN_SCALE, SIGN_SCALE);
    paintSign(drawingContext, sign);
    copyWithShadow(imageContext, drawing, resolution * SIGN_SCALE);
  });
}

/** Peint le support, puis l'objet du métier. */
function paintSign(context: CanvasRenderingContext2D, { key, rank, color }: TradeSign) {
  const style = activeMapStyle.current,
    styleId = style.id in SIGN_BOARDS ? style.id : 'aquarelle',
    board = SIGN_BOARDS[styleId],
    pen = new TradePen(context, style, FIRST_SEED + rank * SEEDS_PER_TRADE);
  board.draw(pen, realmDye(DARK_FIELD_STYLES.has(styleId) ? toned(color, DARK_FIELD_SHADE) : color));
  pen.placeAt(0, board.objectY, board.objectScale, () => TRADE_DRAWINGS[styleId][key](pen));
}

/** Recopie le dessin fini avec son ombre : posée après coup, elle suit la silhouette au lieu de chaque trait. */
function copyWithShadow(context: CanvasRenderingContext2D, drawing: HTMLCanvasElement, pixelsPerUnit: number) {
  context.save();
  context.resetTransform();
  context.shadowColor = SHADOW.color;
  context.shadowBlur = SHADOW.blur * pixelsPerUnit;
  context.shadowOffsetX = SHADOW.offsetX * pixelsPerUnit;
  context.shadowOffsetY = SHADOW.offsetY * pixelsPerUnit;
  context.drawImage(drawing, 0, 0);
  context.restore();
}
