/**
 * trade-house-builder
 * Les mots dont se servent les modèles de taverne, de forge, de grange et de moulin : chaque méthode ajoute une pièce à
 * la scène et se laisse enchaîner. Repère : centre du bâtiment, x le long de la façade, y vers le bas, où est la
 * porte ; unités du plan de ville.
 */
import { drawChimney, drawPatch, drawTower } from '../city-houses/house-details.js';
import { chimney, dormers, leanTo, roof, type RoofPart, tower, wing, yard } from '../city-houses/house-parts.js';
import { boxPoints, type Point, roundPoints } from '../city-houses/house-pen.js';
import { drawLeanTo, drawRoof } from '../city-houses/roof-drawing.js';
import { drawAwning, drawBarrel, drawBush, drawCrate, drawDeck, drawPaving } from '../city-houses/yard-details.js';
import { drawButtresses } from '../sacred-buildings/masonry.js';
import { drawPool } from '../sacred-buildings/ornaments.js';
import { drawSpire } from '../sacred-buildings/pointed-roofs.js';
import { drawRoundPlatform } from '../sacred-buildings/round-masonry.js';
import { buttresses, roundPlatform, spire } from '../sacred-buildings/sacred-builders.js';
import { outlinesOf } from '../sacred-buildings/sacred-outlines.js';
import type { Covering } from '../sacred-buildings/sacred-parts.js';
import { addBrewingVat, addGiantBarrel, addKeg, addLongTable, addRoundTable } from './pieces/drinks.js';
import { addBarnDoor, addFeedTrough, addFence, addSacks, addSheep } from './pieces/farmyard.js';
import { addBigChimney, addBlastFurnace, addHearth, addSmoke } from './pieces/fire.js';
import { addHangingSign, type SignEmblem } from './pieces/hanging-sign.js';
import { addHayBale, addHayLoft, addHaystack, addPitchfork, addScatteredStraw } from './pieces/hay.js';
import { addJibSails, addLatticeSails, type LatticeSailOptions } from './pieces/mill-sails.js';
import { addGallery, addTailPole, addTrestle, addWoodenStairs } from './pieces/mill-timber.js';
import {
  addAnvil,
  addBellows,
  addCoal,
  addGrindstone,
  addIngots,
  addShoeingFrame,
  addWeaponRack,
} from './pieces/smithing.js';
import { addEarthYard, addHayCart, addStripedAwning, addTrellis } from './pieces/yard-pieces.js';
import type { TradeHouseLook } from './trade-house-looks.js';
import { type TradeHouseScene, turnedBox } from './trade-house-scene.js';

/** Longueurs d'ombre. */
const ROOF_RISE = 3;
const WING_RISE = 2.6;
const TOWER_RISE = 4;
const LEAN_TO_RISE = 1.6;
const DECK_RISE = 0.7;
const STONE_TOWER_RISE = 5;
const SILO_RISE = 4;
const CAP_RISE = 1.5;
const DORMER_SIZE = { width: 3, height: 2.8 };
/** Bois des planches clouées sur un toit de planches. */
const PATCH_WOOD: Covering = { texture: 'planks', color: '#c0935c' };

export class TradeHouseBuilder {
  /** Couleurs et matières du style de la carte. */
  readonly look: TradeHouseLook;

  /** `scene` sert aux marchandises et aux tentes, qui y posent leurs pièces elles-mêmes. */
  constructor(readonly scene: TradeHouseScene) {
    this.look = scene.look;
  }

  // --- au sol ---
  earth(x: number, y: number, width: number, height: number): this {
    addEarthYard(this.scene, x, y, width, height);
    return this;
  }
  paving(x: number, y: number, width: number, height: number): this {
    const { pen } = this.scene;
    this.scene.add({
      outlines: [boxPoints(x, y, width, height)],
      rise: 0,
      draw: () => drawPaving(pen, yard('paving', x, y, width, height)),
    });
    return this;
  }
  deck(x: number, y: number, width: number, height: number): this {
    const { pen } = this.scene;
    this.scene.add({
      outlines: [boxPoints(x, y, width, height)],
      rise: DECK_RISE,
      draw: () => drawDeck(pen, yard('deck', x, y, width, height)),
    });
    return this;
  }
  /** La terrasse des clients, en planches ou en dalles selon le style. */
  terrace(x: number, y: number, width: number, height: number): this {
    return this.look.hasPlankFloor ? this.deck(x, y, width, height) : this.paving(x, y, width, height);
  }

  // --- toits ---
  /** Le toit principal, avec les pignons du style ; `angle` le tourne. */
  roof(x: number, y: number, width: number, height: number, covering: Covering, angle = 0): this {
    return this.addRoof(roof(x, y, width, height, { ...this.look.gables, angle }), covering);
  }
  /** Une aile vers le bas, qui entre dans le toit déjà posé. */
  wing(x: number, y: number, length: number, width: number, covering: Covering): this {
    return this.addRoof(wing(x, y, length, width, { ...this.look.gables, start: 'valley' }), covering);
  }
  private addRoof(part: RoofPart, covering: Covering): this {
    const { pen } = this.scene,
      isWing = part.start === 'valley';
    this.scene.add({
      outlines: [turnedBox(part.x, part.y, part.width, part.height, part.angle)],
      rise: isWing ? WING_RISE : ROOF_RISE,
      shadesGroundOnly: isWing,
      draw: () => drawRoof(pen.covering(covering), part),
    });
    return this;
  }
  dormers(xs: number[], y: number): this {
    const { pen } = this.scene;
    for (const dormer of dormers(xs, y, DORMER_SIZE))
      this.scene.addDetail(() => drawRoof(pen.covering(this.look.dormerRoof), dormer));
    return this;
  }
  /** Une planche clouée de travers ; elle n'apparaît que sur un toit de planches. */
  patch(x: number, y: number, angle: number, roofCovering: Covering): this {
    const { pen } = this.scene;
    if (roofCovering.texture === 'planks')
      this.scene.addDetail(() =>
        drawPatch(pen.covering(PATCH_WOOD), { kind: 'patch', x, y, width: 3.6, height: 2.6, angle }),
      );
    return this;
  }
  leanTo(x: number, y: number, width: number, height: number, covering: Covering): this {
    const { pen } = this.scene;
    this.scene.add({
      outlines: [boxPoints(x, y, width, height)],
      rise: LEAN_TO_RISE,
      draw: () => drawLeanTo(pen.covering(covering), leanTo(x, y, width, height)),
    });
    return this;
  }
  tower(x: number, y: number, radius: number, covering: Covering): this {
    const { pen } = this.scene;
    this.scene.add({
      outlines: [roundPoints(x, y, radius, 24)],
      rise: TOWER_RISE,
      draw: () => drawTower(pen.covering(covering), tower(x, y, radius)),
    });
    return this;
  }
  chimney(x: number, y: number, flues = 1): this {
    this.scene.addDetail(() => drawChimney(this.scene.pen, chimney(x, y, flues > 1 ? 2.8 : 2, 2, flues)));
    return this;
  }

  // --- feu ---
  bigChimney(x: number, y: number, size: number): this {
    addBigChimney(this.scene, x, y, size);
    return this;
  }
  hearth(x: number, y: number, width: number, height: number): this {
    addHearth(this.scene, x, y, width, height);
    return this;
  }
  blastFurnace(x: number, y: number, radius: number): this {
    addBlastFurnace(this.scene, x, y, radius);
    return this;
  }
  smoke(x: number, y: number, scale: number): this {
    addSmoke(this.scene, x, y, scale);
    return this;
  }

  // --- taverne ---
  roundTable(x: number, y: number, radius: number, turn = 0.5): this {
    addRoundTable(this.scene, x, y, radius, turn);
    return this;
  }
  longTable(x: number, y: number, width: number, angle = 0): this {
    addLongTable(this.scene, x, y, width, angle);
    return this;
  }
  brewingVat(x: number, y: number, radius: number): this {
    addBrewingVat(this.scene, x, y, radius);
    return this;
  }
  kegs(xs: number[], y: number): this {
    for (const x of xs) addKeg(this.scene, x, y, 3.5, 2.5);
    return this;
  }
  giantBarrel(x: number, y: number, length: number, width: number): this {
    addGiantBarrel(this.scene, x, y, length, width);
    return this;
  }
  /** De l'ombre pour les clients : un auvent rayé, ou une voile tendue selon le style. */
  awning(x: number, y: number, width: number, height: number): this {
    const { pen } = this.scene;
    if (this.look.hasSail) this.scene.addDetail(() => drawAwning(pen, yard('awning', x, y, width, height)));
    else addStripedAwning(this.scene, x, y, width, height);
    return this;
  }
  trellis(x: number, y: number, width: number, height: number): this {
    addTrellis(this.scene, x, y, width, height);
    return this;
  }
  hayCart(x: number, y: number, angle: number): this {
    addHayCart(this.scene, x, y, angle);
    return this;
  }
  sign(x: number, y: number, emblem: SignEmblem = 'mug'): this {
    addHangingSign(this.scene, x, y, emblem);
    return this;
  }

  // --- forge ---
  anvil(x: number, y: number, angle: number): this {
    addAnvil(this.scene, x, y, angle);
    return this;
  }
  bellows(x: number, y: number, angle: number): this {
    addBellows(this.scene, x, y, angle);
    return this;
  }
  coal(x: number, y: number, radius: number): this {
    addCoal(this.scene, x, y, radius);
    return this;
  }
  grindstone(x: number, y: number, angle: number): this {
    addGrindstone(this.scene, x, y, angle);
    return this;
  }
  weaponRack(x: number, y: number, width: number): this {
    addWeaponRack(this.scene, x, y, width);
    return this;
  }
  ingots(x: number, y: number): this {
    addIngots(this.scene, x, y);
    return this;
  }
  shoeingFrame(x: number, y: number, width: number): this {
    addShoeingFrame(this.scene, x, y, width);
    return this;
  }

  // --- grange ---
  scatteredStraw(x: number, y: number, width: number, height: number): this {
    addScatteredStraw(this.scene, x, y, width, height);
    return this;
  }
  /** Des bottes de foin, chacune à sa place et tournée de son angle. */
  hayBales(places: [x: number, y: number, angle: number][]): this {
    for (const place of places) addHayBale(this.scene, ...place);
    return this;
  }
  haystack(x: number, y: number, radius: number): this {
    addHaystack(this.scene, x, y, radius);
    return this;
  }
  hayLoft(x: number, y: number, width: number, height: number): this {
    addHayLoft(this.scene, x, y, width, height);
    return this;
  }
  pitchfork(x: number, y: number, angle: number): this {
    addPitchfork(this.scene, x, y, angle);
    return this;
  }
  barnDoor(x: number, y: number, width: number): this {
    addBarnDoor(this.scene, x, y, width);
    return this;
  }
  fence(x: number, y: number, width: number, height: number): this {
    addFence(this.scene, x, y, width, height);
    return this;
  }
  sheep(x: number, y: number, angle: number, isDark = false): this {
    addSheep(this.scene, x, y, angle, isDark);
    return this;
  }
  feedTrough(x: number, y: number, length: number): this {
    addFeedTrough(this.scene, x, y, length);
    return this;
  }
  sacks(places: Point[]): this {
    addSacks(this.scene, places);
    return this;
  }
  buttresses(xs: number[], y: number, length: number): this {
    const { pen } = this.scene,
      part = buttresses(
        xs.map((x): Point => [x, y]),
        1.7,
        length,
      );
    this.scene.add({ outlines: outlinesOf(part), rise: part.rise, draw: () => drawButtresses(pen, part) });
    return this;
  }

  // --- pierre ronde et toits pointus ---
  private stoneRound(x: number, y: number, radius: number, steps: number, rise: number): this {
    const { pen } = this.scene,
      part = roundPlatform(x, y, radius, steps);
    this.scene.add({ outlines: outlinesOf(part), rise, draw: () => drawRoundPlatform(pen, part) });
    return this;
  }
  private pointedRoof(x: number, y: number, radius: number, sides: number, covering: Covering, rise: number): this {
    const { pen } = this.scene,
      part = spire(x, y, radius, sides, covering);
    this.scene.add({ outlines: outlinesOf(part), rise, draw: () => drawSpire(pen, part) });
    return this;
  }
  /** Une tour à grain, ronde, sous son toit pointu. */
  roundTower(x: number, y: number, radius: number, covering: Covering): this {
    return this.stoneRound(x, y, radius, 1, SILO_RISE).pointedRoof(x, y, radius - 0.75, 12, covering, CAP_RISE);
  }
  /** Un petit toit carré qui aère le faîte. */
  roofLantern(x: number, y: number, radius: number, covering: Covering): this {
    return this.pointedRoof(x, y, radius, 4, covering, 2);
  }

  // --- moulin ---
  /** La tour de pierre au centre ; `steps` : ressauts de son pied. */
  millTower(radius: number, steps: number): this {
    return this.stoneRound(0, 0, radius, steps, STONE_TOWER_RISE);
  }
  millCap(radius: number, sides: number, covering: Covering, rise = CAP_RISE): this {
    return this.pointedRoof(0, 0, radius, sides, covering, rise);
  }
  latticeSails(angle: number, options?: LatticeSailOptions): this {
    addLatticeSails(this.scene, angle, options);
    return this;
  }
  jibSails(angle: number, count: number): this {
    addJibSails(this.scene, angle, count);
    return this;
  }
  tailPole(angle: number, length: number): this {
    addTailPole(this.scene, angle, length);
    return this;
  }
  gallery(radius: number): this {
    addGallery(this.scene, radius);
    return this;
  }
  trestle(length: number): this {
    addTrestle(this.scene, length);
    return this;
  }
  woodenStairs(x: number, top: number, bottom: number): this {
    addWoodenStairs(this.scene, x, top, bottom);
    return this;
  }

  // --- petits objets ---
  /** Abreuvoir, ou bac où l'on trempe le fer. */
  trough(x: number, y: number, width: number, height: number): this {
    const { pen } = this.scene;
    this.scene.addDetail(() => drawPool(pen, { kind: 'pool', x, y, width, height, isRound: false, rise: 0 }));
    return this;
  }
  barrel(x: number, y: number, radius = 1.05): this {
    this.scene.addDetail(() => drawBarrel(this.scene.pen, { kind: 'barrel', x, y, radius }));
    return this;
  }
  crate(x: number, y: number): this {
    this.scene.addDetail(() => drawCrate(this.scene.pen, { kind: 'crate', x, y, width: 2, height: 2, angle: 0.2 }));
    return this;
  }
  bush(x: number, y: number, radius: number): this {
    this.scene.addDetail(() => drawBush(this.scene.pen, { kind: 'bush', x, y, radius }));
    return this;
  }
}
