/**
 * harbor-builder
 * Les mots de plus dont se servent les modèles d'entrepôt et de grue : marchandises et pièces de levage. Même repère que
 * les autres bâtiments ; la flèche d'une grue va vers la droite.
 */
import type { Point } from '../city-houses/house-pen.js';
import {
  addAmphorae,
  addBales,
  addBigCrate,
  addHoist,
  addRopeCoil,
  addTarpaulin,
  addWeighingScale,
} from './pieces/cargo.js';
import {
  addCapstan,
  addCounterweight,
  addCraneLoad,
  addJib,
  addTreadwheel,
  addTurntable,
  type CraneLoad,
  type JibShape,
} from './pieces/crane-parts.js';
import { TradeHouseBuilder } from './trade-house-builder.js';

export class HarborBuilder extends TradeHouseBuilder {
  // --- marchandises ---
  /** De grosses caisses ; une caisse posée sur une autre est empilée dessus. */
  bigCrates(places: [x: number, y: number, side: number, angle: number][]): this {
    for (const place of places) addBigCrate(this.scene, ...place);
    return this;
  }
  bales(places: [x: number, y: number, angle: number][]): this {
    addBales(this.scene, places);
    return this;
  }
  tarpaulin(x: number, y: number, width: number, height: number): this {
    addTarpaulin(this.scene, x, y, width, height);
    return this;
  }
  ropeCoil(x: number, y: number, radius: number): this {
    addRopeCoil(this.scene, x, y, radius);
    return this;
  }
  amphorae(places: Point[]): this {
    addAmphorae(this.scene, places);
    return this;
  }
  /** La potence d'une porte haute, avec son ballot. */
  hoist(x: number, y: number): this {
    addHoist(this.scene, x, y);
    return this;
  }
  weighingScale(x: number, y: number, angle: number): this {
    addWeighingScale(this.scene, x, y, angle);
    return this;
  }

  // --- grue ---
  treadwheel(x: number, y: number, diameter: number, width: number): this {
    addTreadwheel(this.scene, x, y, diameter, width);
    return this;
  }
  jib(shape: JibShape): this {
    addJib(this.scene, shape);
    return this;
  }
  craneLoad(x: number, y: number, load: CraneLoad): this {
    addCraneLoad(this.scene, x, y, load);
    return this;
  }
  turntable(radius: number): this {
    addTurntable(this.scene, radius);
    return this;
  }
  counterweight(x: number, length: number, width: number): this {
    addCounterweight(this.scene, x, length, width);
    return this;
  }
  capstan(x: number, y: number, radius: number): this {
    addCapstan(this.scene, x, y, radius);
    return this;
  }
}
