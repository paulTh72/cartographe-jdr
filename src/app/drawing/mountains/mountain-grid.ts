/**
 * mountain-grid
 * Les montagnes posées sur la carte, rangées par bloc : trouve vite les voisines, dit si une place est libre et
 * compare deux poses.
 */
import type { MountainSize } from './models/mountain-model.js';

/** Une montagne posée : le bloc et le point de son pied (unités de carte), sa taille et son modèle. */
export interface PlacedMountain {
  blockX: number;
  blockY: number;
  x: number;
  y: number;
  size: MountainSize;
  scale: number;
  modelIndex: number;
  snowy: boolean;
  /** Largeur du cours d'eau, pour une montagne source (voir MountainOptions). */
  riverShare?: number;
}

/** Zone de blocs, bords compris. */
export interface BlockBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Place que prend une montagne, en unités de dessin : écart à garder avec sa voisine de côté et avec celle de
 * derrière. Plus petit que son dessin : les flancs se recouvrent et la chaîne paraît continue.
 */
const SPACE: Record<MountainSize, { beside: number; behind: number }> = {
  small: { beside: 54, behind: 28 },
  medium: { beside: 66, behind: 36 },
  large: { beside: 86, behind: 50 },
};
/** Plus grande distance, en blocs, où une montagne peut en gêner une autre. */
const NEIGHBOR_DISTANCE = 3;
/** Débord d'une montagne autour de son bloc, en blocs : ce qu'il faut repeindre quand elle change. */
const REACH = { beside: 3, above: 3, below: 2 };

/** Ce que contient un bloc vide : toujours le même tableau, car on en lit des milliers. */
const NO_MOUNTAIN: readonly PlacedMountain[] = [];

/** Les montagnes d'une carte de `columns` × `rows` blocs. */
export class MountainGrid {
  private readonly blocks: PlacedMountain[][] = [];

  constructor(
    private readonly columns: number,
    private readonly rows: number,
  ) {}

  /** Montagnes du bloc. */
  at(blockX: number, blockY: number): readonly PlacedMountain[] {
    if (blockX < 0 || blockY < 0 || blockX >= this.columns || blockY >= this.rows) return NO_MOUNTAIN;
    return this.blocks[blockY * this.columns + blockX] || NO_MOUNTAIN;
  }

  /** Montagnes à moins de `distance` blocs. */
  near(blockX: number, blockY: number, distance: number): PlacedMountain[] {
    const found: PlacedMountain[] = [];
    for (let y = blockY - distance; y <= blockY + distance; y++)
      for (let x = blockX - distance; x <= blockX + distance; x++)
        for (const mountain of this.at(x, y)) found.push(mountain);
    return found;
  }

  /** La montagne tient-elle sans trop recouvrir une autre ? */
  isFree(mountain: PlacedMountain): boolean {
    const space = SPACE[mountain.size];
    return this.near(mountain.blockX, mountain.blockY, NEIGHBOR_DISTANCE).every((other) => {
      const otherSpace = SPACE[other.size],
        beside = (space.beside * mountain.scale + otherSpace.beside * other.scale) / 2,
        behind = (space.behind * mountain.scale + otherSpace.behind * other.scale) / 2;
      return Math.hypot((mountain.x - other.x) / beside, (mountain.y - other.y) / behind) >= 1;
    });
  }

  add(mountain: PlacedMountain) {
    const index = mountain.blockY * this.columns + mountain.blockX;
    (this.blocks[index] ||= []).push(mountain);
  }

  /** Zones à repeindre pour passer de ces montagnes à celles de `next`. */
  changesTo(next: MountainGrid): BlockBox[] {
    const changed: BlockBox[] = [];
    for (let blockY = 0; blockY < Math.max(this.rows, next.rows); blockY++)
      for (let blockX = 0; blockX < Math.max(this.columns, next.columns); blockX++)
        if (!isSamePlacement(this.at(blockX, blockY), next.at(blockX, blockY)))
          changed.push({
            left: blockX - REACH.beside,
            top: blockY - REACH.above,
            right: blockX + REACH.beside,
            bottom: blockY + REACH.below,
          });
    return changed;
  }
}

/** Mêmes montagnes, aux mêmes places ? */
function isSamePlacement(before: readonly PlacedMountain[], after: readonly PlacedMountain[]) {
  return (
    before.length === after.length &&
    before.every((mountain, i) => {
      const other = after[i];
      return (Object.keys(mountain) as (keyof PlacedMountain)[]).every((field) => mountain[field] === other[field]);
    })
  );
}
