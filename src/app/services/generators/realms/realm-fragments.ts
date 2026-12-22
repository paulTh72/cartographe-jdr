/**
 * realm-fragments
 * Les morceaux de terre d'un seul tenant : trouver les vraies terres parmi les îlots, et rendre au voisin
 * les miettes de territoire coupées du reste (un bout de rive derrière un fleuve, par exemple).
 */
import { neighborCells } from '../../realm-borders/realm-lattice.js';
import type { RealmGen } from './realm-context.js';

/** Un morceau de territoire plus petit que cela, en cases de référence, revient au royaume qui le touche. */
const MAX_CRUMB_AREA = 20;

/** Regroupe les terres libres qui se touchent. `areTogether` dit si deux cases voisines restent ensemble. */
export function connectedLand(c: RealmGen, areTogether: (first: number, second: number) => boolean): number[][] {
  const waiting = new Set(c.freeLand),
    groups: number[][] = [];
  for (const start of c.freeLand) {
    if (!waiting.delete(start)) continue;
    const group = [start];
    for (const cell of group)
      for (const { cell: neighbor } of neighborCells(c.grid, cell))
        if (areTogether(cell, neighbor) && waiting.delete(neighbor)) group.push(neighbor);
    groups.push(group);
  }
  return groups;
}

/** Donne les miettes de chaque territoire au royaume qui les touche le plus. Une petite île entière ne change pas. */
export function absorbCrumbs(c: RealmGen, owner: Int8Array) {
  const seatCells = new Set(c.seats.map((seat) => seat.cell)),
    freeCells = new Set(c.freeLand);
  for (const group of connectedLand(c, (first, second) => owner[first] === owner[second])) {
    if (group.length > MAX_CRUMB_AREA * c.scale * c.scale || group.some((cell) => seatCells.has(cell))) continue;
    const contacts = new Map<number, number>();
    for (const cell of group)
      for (const { cell: neighbor } of neighborCells(c.grid, cell))
        if (freeCells.has(neighbor) && owner[neighbor] !== owner[cell])
          contacts.set(owner[neighbor], (contacts.get(owner[neighbor]) ?? 0) + 1);
    if (!contacts.size) continue;
    const [newOwner] = [...contacts].reduce((most, contact) => (contact[1] > most[1] ? contact : most));
    for (const cell of group) owner[cell] = newOwner;
  }
}
