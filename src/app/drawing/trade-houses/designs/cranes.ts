/**
 * cranes
 * Les cinq modèles de grue de quai, vus du dessus. Le pied tient dans un carré de 18 autour du centre ; la flèche va vers
 * la droite, au-dessus de l'eau, sans dépasser le bout que connaît la génération.
 */
import type { HarborBuilder } from '../harbor-builder.js';

/** Bout de la flèche ; la génération s'en sert pour poser la grue sans toucher un ponton. */
export const CRANE_JIB_END = 17;
/** La charge pend juste sous la poulie. */
const LOAD_X = CRANE_JIB_END - 2.3;

/** Grue à roue : un plancher, une grande roue où marchent les hommes, et une flèche simple. */
export function buildTreadwheelCrane(crane: HarborBuilder) {
  crane
    .paving(-0.6, 0, 16, 16)
    .ropeCoil(-6, 5.8, 1.5)
    .barrel(5, 6, 1.2)
    .treadwheel(-2.4, 0, 11, 6)
    .craneLoad(LOAD_X, 0, 'crate')
    .jib({ startX: 1.6, spread: 4.6, tipX: CRANE_JIB_END, ropeX: 3 });
}

/** Grue à deux roues : une cabane couverte entre deux grandes roues. */
export function buildTwinWheelCrane(crane: HarborBuilder) {
  const [cabinRoof] = crane.look.craneRoofs;
  crane
    .deck(-0.4, 0, 16, 17)
    .treadwheel(-0.6, -5.6, 9.6, 3.2)
    .treadwheel(-0.6, 5.6, 9.6, 3.2)
    .craneLoad(LOAD_X, 0, 'barrel')
    .jib({ startX: 3, spread: 2.4, tipX: CRANE_JIB_END })
    .roof(-0.8, 0, 14.4, 7.6, cabinRoof);
}

/** Tour-grue : une tour de pierre ronde, sous un toit pointu d'où sort la flèche. */
export function buildTowerCrane(crane: HarborBuilder) {
  const [, towerRoof] = crane.look.craneRoofs;
  crane
    .paving(-0.4, 0, 16.6, 16.6)
    .bigCrates([[-6.4, 6, 2.6, 0.2]])
    .ropeCoil(5.6, 6, 1.5)
    .craneLoad(LOAD_X, 0, 'crate')
    .jib({ startX: 3, spread: 2.8, tipX: CRANE_JIB_END })
    .roundTower(0, 0, 7, towerRoof);
}

/** Grue à contrepoids : un plateau tournant, et une caisse de pierres qui équilibre la charge. */
export function buildCounterweightCrane(crane: HarborBuilder) {
  crane
    .turntable(7.4)
    .counterweight(-6, 5, 7)
    .craneLoad(LOAD_X, 0, 'net')
    .jib({ startX: 0.8, spread: 3, tipX: CRANE_JIB_END, braces: 4, ropeX: -3 });
}

/** Grue à cabestan : une chèvre à deux longues jambes, et un treuil que l'on pousse à la barre. */
export function buildCapstanCrane(crane: HarborBuilder) {
  crane
    .deck(-0.4, 0, 16, 17)
    .ropeCoil(5.4, -6.4, 1.3)
    .barrel(-6.6, 6.4, 1.2)
    .barrel(-6.4, -6.3, 1.2)
    .capstan(-3.4, 0, 1.9)
    .craneLoad(LOAD_X, 0, 'bale')
    .jib({ startX: -0.4, spread: 7.2, tipX: CRANE_JIB_END, braces: 2, ropeX: -1.4 });
}
