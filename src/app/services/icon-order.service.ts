/**
 * icon-order.service
 * Ordre de dessin des lieux de la carte du monde. Les lieux se dessinent dans l'ordre de la liste,
 * sauf un navire posé dans le port d'une ville et plus loin du spectateur que ses quais :
 * il passe en premier, pour que la ville et ses propres navires, plus au premier plan, le couvrent.
 */
import { SHIP_KEYS } from '../drawing/ship-assets.js';

/** Lieu de la carte, réduit à ce qui sert à l'ordre de dessin. */
interface PlacedIcon {
  t: string;
  x: number;
  y: number;
}

/** Ville portuaire : sa position, et la hauteur (sur la carte) où mouille son grand navire. */
export interface PortTown {
  x: number;
  y: number;
  shipLineY: number;
}

/** Écart (en unités de carte) sous lequel un navire est dans le port d'une ville. */
const PORT_REACH = 60;

/** Lieux dans l'ordre où les dessiner ; `portOf` dit si un lieu est une ville portuaire. */
export function orderIconsForDrawing<T extends PlacedIcon>(icons: T[], portOf: (icon: T) => PortTown | null): T[] {
  const ships = icons.filter((icon) => SHIP_KEYS.includes(icon.t));
  if (!ships.length) return icons;
  const ports = icons.map(portOf).filter((port) => port);
  const behind = new Set(ships.filter((ship) => ports.some((port) => isBehindPort(ship, port))));
  if (!behind.size) return icons;
  return [...icons.filter((icon) => behind.has(icon)), ...icons.filter((icon) => !behind.has(icon))];
}

/** Le navire est dans le port, et sa ligne de flottaison est plus haut que celle du grand navire du port. */
function isBehindPort(ship: PlacedIcon, port: PortTown) {
  return Math.abs(ship.x - port.x) < PORT_REACH && Math.abs(ship.y - port.y) < PORT_REACH && ship.y < port.shipLineY;
}
