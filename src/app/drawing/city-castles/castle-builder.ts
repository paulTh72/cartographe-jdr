/**
 * castle-builder
 * Les mots dont se servent les modèles de château : chaque méthode ajoute une pièce à la scène et se laisse enchaîner.
 * Repère : centre du château, x vers la droite, y vers le bas, où est la porte ; unités du plan de ville.
 */
import { roof, type RoofPart, wing } from '../city-houses/house-parts.js';
import type { Point } from '../city-houses/house-pen.js';
import { drawBarrel, drawBush, drawCrate } from '../city-houses/yard-details.js';
import type { CastleRoof } from './castle-looks.js';
import type { CastleScene } from './castle-scene.js';
import type { MerlonLook } from './pieces/battlements.js';
import { addBuilding, addChapel, addChimney, addDome, addDormers } from './pieces/buildings.js';
import { addAwning, addFountain, addRubble, addWell } from './pieces/court-details.js';
import { addWall, type WallOptions } from './pieces/curtain-wall.js';
import { addMoat, addMound } from './pieces/earthworks.js';
import { addCourt, addGarden, addParterre, addPath, type CourtGround } from './pieces/grounds.js';
import { addGatehouse, addKeep, type KeepOptions } from './pieces/keep.js';
import { addCannon, addCannonballs, addRampart } from './pieces/rampart.js';
import { addShipHull } from './pieces/ship-hull.js';
import {
  addPalisade,
  addPlankBridge,
  addPlatform,
  type PalisadeOptions,
  type PlatformOptions,
} from './pieces/timber.js';
import { addSpire, addTower, type SpireOptions, type TowerOptions } from './pieces/towers.js';

/** Largeur du passage d'une porte. */
const GATE_WIDTH = 4.6;

/** Sens et bouts d'un bâtiment, comme pour les maisons. */
type BuildingShape = Partial<Pick<RoofPart, 'angle' | 'start' | 'end' | 'tone'>>;

export class CastleBuilder {
  constructor(private readonly scene: CastleScene) {}

  // --- au sol ---
  court(outline: Point[], ground: CourtGround = 'paved'): this {
    addCourt(this.scene, outline, ground);
    return this;
  }
  path(line: Point[], width = 3): this {
    addPath(this.scene, line, width);
    return this;
  }
  garden(x: number, y: number, width: number, height: number): this {
    addGarden(this.scene, x, y, width, height);
    return this;
  }
  parterre(x: number, y: number, width: number, height: number): this {
    addParterre(this.scene, x, y, width, height);
    return this;
  }
  moat(outline: Point[]): this {
    addMoat(this.scene, outline);
    return this;
  }
  mound(outline: Point[], slopeWidth: number, isRocky = false): this {
    addMound(this.scene, outline, slopeWidth, isRocky);
    return this;
  }
  bridge(from: Point, to: Point, width = GATE_WIDTH - 0.2): this {
    addPlankBridge(this.scene, from, to, width);
    return this;
  }

  // --- défenses ---
  wall(line: Point[], options: Partial<WallOptions> = {}): this {
    addWall(this.scene, line, options);
    return this;
  }
  tower(x: number, y: number, radius: number, options: Partial<TowerOptions> = {}): this {
    addTower(this.scene, x, y, radius, options);
    return this;
  }
  spire(x: number, y: number, radius: number, options: Partial<SpireOptions> = {}): this {
    addSpire(this.scene, x, y, radius, options);
    return this;
  }
  keep(x: number, y: number, width: number, height: number, options: Partial<KeepOptions> = {}): this {
    addKeep(this.scene, x, y, width, height, options);
    return this;
  }
  /** La porte, au milieu du mur du bas, du côté cour (`top`) au côté ville (`bottom`). */
  gate(top: number, bottom: number, width = GATE_WIDTH): this {
    addGatehouse(this.scene, 0, top, bottom, width);
    return this;
  }
  rampart(outer: Point[], court: Point[], merlon: MerlonLook): this {
    addRampart(this.scene, outer, court, merlon);
    return this;
  }
  cannon(x: number, y: number, angle: number): this {
    addCannon(this.scene, x, y, angle);
    return this;
  }
  cannonballs(x: number, y: number): this {
    addCannonballs(this.scene, x, y);
    return this;
  }
  palisade(line: Point[], options: Partial<PalisadeOptions> = {}): this {
    addPalisade(this.scene, line, options);
    return this;
  }
  platform(x: number, y: number, side: number, options: Partial<PlatformOptions> = {}): this {
    addPlatform(this.scene, x, y, side, options);
    return this;
  }

  // --- bâtiments ---
  /** Un bâtiment à deux pignons ; `shape` le tourne ou lui donne des croupes. */
  building(x: number, y: number, width: number, height: number, roofName: CastleRoof, shape: BuildingShape = {}): this {
    addBuilding(this.scene, roof(x, y, width, height, shape), roofName);
    return this;
  }
  /** Un bâtiment à deux croupes. */
  hippedBuilding(x: number, y: number, width: number, height: number, roofName: CastleRoof, angle = 0): this {
    return this.building(x, y, width, height, roofName, { angle, start: 'hip', end: 'hip' });
  }
  /** Une aile vers le bas, qui entre dans le toit d'au-dessus. */
  wing(x: number, y: number, length: number, height: number, end: RoofPart['end'] = 'gable'): this {
    addBuilding(this.scene, wing(x, y, length, height, { end }), 'noble');
    return this;
  }
  dormers(xs: number[], y: number, facesUp = false): this {
    addDormers(this.scene, xs, y, facesUp);
    return this;
  }
  chimney(x: number, y: number, flues = 1): this {
    addChimney(this.scene, x, y, flues);
    return this;
  }
  chapel(x: number, y: number, width: number, height: number, angle: number): this {
    addChapel(this.scene, x, y, width, height, angle);
    return this;
  }
  dome(x: number, y: number, radius: number): this {
    addDome(this.scene, x, y, radius);
    return this;
  }
  shipHull(x: number, y: number, length: number, width: number, angle: number): this {
    addShipHull(this.scene, x, y, length, width, angle);
    return this;
  }

  // --- petits objets ---
  well(x: number, y: number): this {
    addWell(this.scene, x, y);
    return this;
  }
  fountain(x: number, y: number, radius: number): this {
    addFountain(this.scene, x, y, radius);
    return this;
  }
  rubble(x: number, y: number, count: number, spread: number): this {
    addRubble(this.scene, x, y, count, spread);
    return this;
  }
  awning(x: number, y: number, width: number, height: number): this {
    addAwning(this.scene, x, y, width, height);
    return this;
  }
  bush(x: number, y: number, radius: number): this {
    this.scene.detail(() => drawBush(this.scene.pen, { kind: 'bush', x, y, radius }));
    return this;
  }
  barrel(x: number, y: number): this {
    this.scene.detail(() => drawBarrel(this.scene.pen, { kind: 'barrel', x, y, radius: 1.05 }));
    return this;
  }
  crate(x: number, y: number, angle = 0.2): this {
    this.scene.detail(() => drawCrate(this.scene.pen, { kind: 'crate', x, y, width: 2, height: 2, angle }));
    return this;
  }
}
