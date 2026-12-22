/**
 * city-bridge-builder
 * Les mots de plus dont se servent les modèles de pont d'un plan de ville. Même repère que les bâtiments de métier :
 * centre du pont, x le long de la rue qui passe dessus, y le long de l'eau.
 */
import { CITY_BRIDGE_LENGTH } from '../../models/city-bridge.model.js';
import { boxPoints, type Point } from '../city-houses/house-pen.js';
import { drawBlock } from '../sacred-buildings/masonry.js';
import { drawKnob, drawPennant } from '../trade-houses/pieces/tent-fittings.js';
import { TradeHouseBuilder } from '../trade-houses/trade-house-builder.js';
import type { TradeHouseScene } from '../trade-houses/trade-house-scene.js';
import {
  addBrokenDeck,
  addLooseParapet,
  addMakeshiftPlanks,
  addMoss,
  addRubble,
  type BrokenDeck,
  type MakeshiftPlank,
} from './pieces/bridge-decay.js';
import { addIronStraps, addLiftingFrame, type LiftingFrame } from './pieces/bridge-lifting.js';
import { addBridgePier, addLanternPost, addStoneDeck, addStoneLanding } from './pieces/bridge-stonework.js';
import { addBrackets, addHandrail, addPiles, addPlankDeck, addSlackRope } from './pieces/bridge-timber.js';

/** Une tour carrée à cheval sur la chaussée : ombre, bord de pierre et écart des créneaux. */
const BRIDGE_TOWER_RISE = 4.5;
const TOWER_BORDER = 1.4;
const TOWER_MERLON_STEP = 2.7;
/** Un fanion part vers la droite, un peu vers le haut. */
const PENNANT_ANGLE = -0.35;
const PENNANT_LENGTH = 5;

/** Demi-longueur d'un pont à sa longueur normale, et demi-largeur de son tablier. */
export const NORMAL_HALF_LENGTH = CITY_BRIDGE_LENGTH / 2;
export const HALF_WIDTH = 6;

export class CityBridgeBuilder extends TradeHouseBuilder {
  /** `halfLength` : demi-longueur du pont à dessiner, sur laquelle les modèles se règlent. */
  constructor(
    scene: TradeHouseScene,
    readonly halfLength: number,
  ) {
    super(scene);
  }

  // --- pierre ---
  piers(xs: number[], halfWidth: number, thickness: number): this {
    for (const x of xs) addBridgePier(this.scene, x, halfWidth, thickness);
    return this;
  }
  stoneDeck(halfLength: number, halfWidth: number): this {
    addStoneDeck(this.scene, { halfLength, halfWidth });
    return this;
  }
  /** Des lanternes sur les deux parapets, à cette distance de l'axe. */
  lanterns(xs: number[], halfWidth: number): this {
    for (const x of xs) for (const side of [-1, 1]) addLanternPost(this.scene, x, side * halfWidth);
    return this;
  }
  landing(x: number, length: number, width: number): this {
    addStoneLanding(this.scene, x, length, width);
    return this;
  }
  /** Une tour crénelée sous laquelle passe la rue. */
  bridgeTower(x: number, width: number, height: number): this {
    const { pen } = this.scene;
    this.scene.add({
      outlines: [boxPoints(x, 0, width, height)],
      rise: BRIDGE_TOWER_RISE,
      draw: () =>
        drawBlock(pen, {
          kind: 'block',
          x,
          y: 0,
          width,
          height,
          rise: BRIDGE_TOWER_RISE,
          border: TOWER_BORDER,
          merlonStep: TOWER_MERLON_STEP,
        }),
    });
    return this;
  }
  pennant(x: number, y: number): this {
    const { pen } = this.scene;
    this.scene.addDetail(() => {
      drawPennant(pen, x, y, PENNANT_ANGLE, this.look.cloth, PENNANT_LENGTH);
      drawKnob(pen, x, y, 0.8);
    });
    return this;
  }

  // --- bois ---
  piles(xs: number[], halfWidth: number): this {
    addPiles(this.scene, xs, halfWidth);
    return this;
  }
  plankDeck(x: number, length: number, width: number): this {
    addPlankDeck(this.scene, { x, length, width });
    return this;
  }
  /** Une rambarde de chaque côté, à cette distance de l'axe. */
  handrails(halfWidth: number, from: number, to: number): this {
    for (const side of [-1, 1]) addHandrail(this.scene, side * halfWidth, from, to);
    return this;
  }
  /** Un seul morceau de rambarde, à la hauteur `y`. */
  handrail(y: number, from: number, to: number): this {
    addHandrail(this.scene, y, from, to);
    return this;
  }
  slackRope(from: Point, to: Point, sag: number): this {
    addSlackRope(this.scene, from, to, sag);
    return this;
  }
  brackets(xs: number[], innerY: number, outerY: number): this {
    for (const side of [-1, 1]) addBrackets(this.scene, xs, side * innerY, side * outerY);
    return this;
  }

  // --- usure ---
  brokenDeck(deck: BrokenDeck): this {
    addBrokenDeck(this.scene, deck);
    return this;
  }
  looseParapet(y: number, stones: [x: number, length: number][]): this {
    addLooseParapet(this.scene, y, stones);
    return this;
  }
  makeshiftPlanks(planks: MakeshiftPlank[]): this {
    addMakeshiftPlanks(this.scene, planks);
    return this;
  }
  rubble(places: [x: number, y: number, radius: number][]): this {
    addRubble(this.scene, places);
    return this;
  }
  moss(places: [x: number, y: number, radius: number][]): this {
    addMoss(this.scene, places);
    return this;
  }

  // --- pont-levis ---
  ironStraps(xs: number[], halfWidth: number): this {
    addIronStraps(this.scene, xs, halfWidth);
    return this;
  }
  liftingFrame(frame: LiftingFrame): this {
    addLiftingFrame(this.scene, frame);
    return this;
  }
}
