/**
 * house-fitting
 * Met chaque modèle à la taille de la place que la génération réserve à son type (voir city-building-footprints) :
 * une terrasse ou un appentis ne mord ni sur la rue ni sur la maison voisine.
 */
import type { HousePart } from './house-parts.js';

/** Un modèle prêt à dessiner : son agrandissement, et le point du modèle à mettre au centre. */
export interface FittedHouse {
  parts: HousePart[];
  scale: number;
  centerX: number;
  centerY: number;
}

/** Place réservée à chaque type. La demeure n'y est pas : ses modèles sont dessinés d'emblée dans la sienne. */
const RESERVED_SIZE: Record<string, { width: number; height: number }> = {
  maison: { width: 22, height: 16 },
  maisonL: { width: 34, height: 14 },
  masure: { width: 19, height: 11 },
};
/** Une petite maison n'est pas trop agrandie pour remplir sa place : ses traits resteraient plus épais que ceux des autres. */
const LARGEST_SCALE = 1.05;

/** Demi-côtés de l'image de chaque type, ombre portée comprise. */
export const HOUSE_IMAGE_BOX: Record<string, { halfWidth: number; halfHeight: number }> = {
  maison: { halfWidth: 16, halfHeight: 13 },
  maisonL: { halfWidth: 22, halfHeight: 12 },
  masure: { halfWidth: 14, halfHeight: 10 },
  demeure: { halfWidth: 28, halfHeight: 25 },
};

/** Demi-largeur et demi-hauteur d'un morceau, une fois tourné. */
function halfSizeOf(part: HousePart): { halfWidth: number; halfHeight: number } {
  if ('radius' in part) return { halfWidth: part.radius, halfHeight: part.radius };
  const isQuarterTurn = part.kind === 'roof' && Math.abs(Math.sin(part.angle)) > 0.5;
  return isQuarterTurn
    ? { halfWidth: part.height / 2, halfHeight: part.width / 2 }
    : { halfWidth: part.width / 2, halfHeight: part.height / 2 };
}

/** Réduit et recentre un modèle pour qu'il tienne dans la place de son type. */
export function fitHouse(type: string, parts: HousePart[]): FittedHouse {
  const reserved = RESERVED_SIZE[type];
  if (!reserved) return { parts, scale: 1, centerX: 0, centerY: 0 };
  const sizes = parts.map((part) => ({ ...halfSizeOf(part), x: part.x, y: part.y })),
    left = Math.min(...sizes.map(({ x, halfWidth }) => x - halfWidth)),
    right = Math.max(...sizes.map(({ x, halfWidth }) => x + halfWidth)),
    top = Math.min(...sizes.map(({ y, halfHeight }) => y - halfHeight)),
    bottom = Math.max(...sizes.map(({ y, halfHeight }) => y + halfHeight));
  return {
    parts,
    scale: Math.min(LARGEST_SCALE, reserved.width / (right - left), reserved.height / (bottom - top)),
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  };
}
