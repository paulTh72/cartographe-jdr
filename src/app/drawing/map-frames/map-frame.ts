/**
 * map-frame
 * Cadres dessinés autour de toute la carte, au choix dans la fenêtre « Mise en page » ; chacun prend les tons d'un style.
 * Les noms des cadres sont enregistrés dans les cartes (`lay.border`) : ils ne se renomment jamais.
 */
import { cartoucheLookFor, type CartoucheLook } from '../cartouche/cartouche-looks.js';
import { CABLE_FRAME_WIDTH, CHECKER_FRAME_WIDTH, GRADUATED_FRAME_WIDTH, HATCHED_FRAME_WIDTH } from './ink-frames.js';
import { drawCableFrame, drawCheckerFrame, drawGraduatedFrame, drawHatchedFrame } from './ink-frames.js';
import { PAINTED_FRAME_WIDTH, drawRedAndGoldFrame, drawWoodMoldingFrame } from './painted-frames.js';
import { BURNT_EDGE_WIDTH, ROPE_FRAME_WIDTH, drawBurntEdgeFrame, drawRopeFrame } from './pirate-frames.js';
import { STONE_FRAME_WIDTH, drawStoneFrame } from './stone-frame.js';
import { SCROLL_FRIEZE_WIDTH, WASHED_FILLET_WIDTH } from './watercolor-frames.js';
import { drawScrollFriezeFrame, drawWashedFilletFrame } from './watercolor-frames.js';

/** Un cadre de carte : sa largeur (avant agrandissement) et son dessin, dans un repère où la carte fait `width` × `height`. */
interface MapFrameDrawing {
  width: number;
  /** Style dont le cadre prend le papier et les encres. */
  lookStyle: string;
  draw: (c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) => void;
}

const MAP_FRAMES: Record<string, MapFrameDrawing> = {
  frise: { width: SCROLL_FRIEZE_WIDTH, lookStyle: 'aquarelle', draw: drawScrollFriezeFrame },
  filetLave: { width: WASHED_FILLET_WIDTH, lookStyle: 'aquarelle', draw: drawWashedFilletFrame },
  damierGradue: { width: CHECKER_FRAME_WIDTH, lookStyle: 'brigandine', draw: drawCheckerFrame },
  hachure: { width: HATCHED_FRAME_WIDTH, lookStyle: 'brigandine', draw: drawHatchedFrame },
  gradue: { width: GRADUATED_FRAME_WIDTH, lookStyle: 'dnd_encre', draw: drawGraduatedFrame },
  torsade: { width: CABLE_FRAME_WIDTH, lookStyle: 'dnd_encre', draw: drawCableFrame },
  pierres: { width: STONE_FRAME_WIDTH, lookStyle: 'dnd_encre', draw: drawStoneFrame },
  baguette: {
    width: PAINTED_FRAME_WIDTH,
    lookStyle: 'dnd_atlas',
    draw: (c, _look, w, h) => drawWoodMoldingFrame(c, w, h),
  },
  rougeOr: {
    width: PAINTED_FRAME_WIDTH,
    lookStyle: 'dnd_atlas',
    draw: (c, _look, w, h) => drawRedAndGoldFrame(c, w, h),
  },
  brule: { width: BURNT_EDGE_WIDTH, lookStyle: 'pirate', draw: (c, _look, w, h) => drawBurntEdgeFrame(c, w, h) },
  cordage: { width: ROPE_FRAME_WIDTH, lookStyle: 'pirate', draw: drawRopeFrame },
};

/** Cadres dessinés proposés dans la fenêtre « Mise en page » : nom enregistré et texte du bouton. */
export const MAP_FRAME_CHOICES: [string, string][] = [
  ['frise', 'Frise lavée'],
  ['filetLave', 'Filet et laurier'],
  ['damierGradue', 'Damier gradué'],
  ['hachure', 'Filet hachuré'],
  ['gradue', 'Gradué gravé'],
  ['torsade', 'Torsade'],
  ['pierres', 'Pierres et dés'],
  ['baguette', 'Baguette de bois'],
  ['rougeOr', 'Rouge et or à fleurons'],
  ['brule', 'Bords brûlés'],
  ['cordage', 'Cordage'],
];

/** Largeur du cadre `frameName` pour l'agrandissement `scale`, ou `null` si ce n'est pas un cadre dessiné ici. */
export function mapFrameWidth(frameName: string, scale: number): number | null {
  const frame = MAP_FRAMES[frameName];
  return frame ? Math.round(frame.width * scale) : null;
}

/** Dessine le cadre `frameName` autour d'une carte de `width` × `height` ; ne fait rien si ce cadre n'est pas dessiné ici. */
export function drawMapFrame(
  c: CanvasRenderingContext2D,
  frameName: string,
  width: number,
  height: number,
  scale: number,
) {
  const frame = MAP_FRAMES[frameName];
  if (!frame) return;
  c.save();
  c.scale(scale, scale);
  frame.draw(c, cartoucheLookFor(frame.lookStyle), width / scale, height / scale);
  c.restore();
}
