/**
 * wood-designs
 * Les trois murailles de bois : rondins, bois sombre et fer, bois et terre avec des piques.
 */
import { fadeColor } from '../plazas/plaza-colors.js';
import { polygonShape, regularPolygon } from '../plazas/plaza-geometry.js';
import type { QuayStrip } from '../quays/quay-strip.js';
import { layCourses } from '../quays/quay-paving.js';
import { layBeam } from '../quays/wood-pieces.js';
import { drawSpikes, drawStakeRow, layPlankFloor } from './stakes.js';
import { type WallDesign, type WallStretch, fillWallGround } from './wall-design.js';
import { IRON_COLOR, type WoodLook, drawWoodGatehouse, drawWoodTower } from './wood-tower.js';

/** Rayon des pieux d'un mur, et poutre qui borde le chemin de ronde côté ville. */
const STAKE_RADIUS = 1.7;
const EDGE_BEAM_WIDTH = 1.4;
const EDGE_BEAM_LENGTH = 15;
const EDGE_BEAM_COLOR = '#96703f';
/** Panneaux de madriers (mantelets) du mur ferré : longueur, vide jusqu'au suivant, profondeur, nombre de madriers. */
const PANEL_LENGTH = 5.2;
const PANEL_GAP = 2.2;
const PANEL_DEPTH = 3.6;
const PANEL_BEAMS = 3;
/** Ferrures : largeur, retrait depuis le bout du panneau, et une bande en travers du mur tous les tant de panneaux. */
const STRAP_WIDTH = 0.8;
const STRAP_INSET = 0.8;
const CROSS_STRAP_EVERY = 2;
/** Terre du mur, par unité de longueur : taches, pierres et touffes d'herbe ; écart des traverses de bois. */
const EARTH_SPOT_DENSITY = 3.2;
const STONE_DENSITY = 0.5;
const GRASS_DENSITY = 0.3;
const CROSSBEAM_SPACING = 11;
const CROSSBEAM_WIDTH = 1.7;

/** Le style complet d'une muraille de bois : ses couleurs, et le dessus de son mur. */
function woodWallDesign(look: WoodLook, drawWall: (stretch: WallStretch, look: WoodLook) => void): WallDesign {
  return {
    drawWall: (stretch) => drawWall(stretch, look),
    drawTower: (pen, radius) => drawWoodTower(pen, look, radius),
    drawGatehouse: (pen) => drawWoodGatehouse(pen, look),
  };
}

/** Poutre du bord côté ville. */
function layEdgeBeam(strip: QuayStrip, size: number) {
  layBeam(strip, 0, EDGE_BEAM_WIDTH * size, EDGE_BEAM_COLOR, EDGE_BEAM_LENGTH);
  strip.longLine(0, 0.5);
}

/** Chemin de ronde en planches derrière une rangée de rondins pointus. */
export const LOG_WALL = woodWallDesign(
  {
    ground: '#46331f',
    postColor: '#97703f',
    floorColors: ['#b98f5d', '#a97f4f', '#c49c6a', '#b0885a'],
    stakeColors: ['#a87d50', '#96703f', '#b68d61'],
  },
  ({ strip, pieceScale }, look) => {
    fillWallGround(strip, look.ground);
    layPlankFloor(strip, 1.2 * pieceScale, strip.width - 3.2 * pieceScale, look.floorColors, 2.1);
    layEdgeBeam(strip, pieceScale);
    drawStakeRow(strip, strip.width - STAKE_RADIUS * pieceScale, STAKE_RADIUS * pieceScale, look.stakeColors);
  },
);

/** Un panneau de madriers et ses deux ferrures cloutées. */
function drawPanel(strip: QuayStrip, start: number, end: number, size: number) {
  const { pen, width } = strip,
    inner = width - PANEL_DEPTH * size,
    beamDepth = (PANEL_DEPTH * size) / PANEL_BEAMS;
  pen.castShadow(polygonShape(strip.outlineOf([start, inner, end, width])), 1);
  for (let beam = 0; beam < PANEL_BEAMS; beam++) {
    const across = inner + beam * beamDepth;
    strip.piece(
      strip.outlineOf([start, across, end, across + beamDepth], 0.06),
      strip.pickTone(['#7a5e49', '#6b5140', '#846751']),
      { outline: 0.32, variation: 0.1 },
    );
  }
  for (const along of [start + STRAP_INSET * size, end - STRAP_INSET * size]) {
    layIronStrap(strip, along, inner - 0.2, width + 0.4);
    for (const across of [inner + 0.6, width - 0.4]) pen.fillDisc(...strip.pointAt(along, across), 0.2, pen.tones.ink);
  }
}

/** Bande de fer en travers du mur. */
function layIronStrap(strip: QuayStrip, along: number, start: number, end: number) {
  const outline = strip.outlineOf([along - STRAP_WIDTH / 2, start, along + STRAP_WIDTH / 2, end]);
  strip.piece(outline, strip.tone(IRON_COLOR), { outline: 0.3 });
}

/** Planches sombres dans la longueur, panneaux de madriers ferrés côté campagne. */
export const IRONWOOD_WALL = woodWallDesign(
  {
    ground: '#1f1712',
    postColor: '#5a4334',
    floorColors: ['#6d5443', '#5f4838', '#7a5f4c', '#66503f'],
    stakeColors: [],
    hasIron: true,
  },
  ({ strip, pieceScale }, look) => {
    const { length, width } = strip,
      floorEnd = width - (PANEL_DEPTH - 0.2) * pieceScale,
      panelCount = Math.max(1, Math.round(length / ((PANEL_LENGTH + PANEL_GAP) * pieceScale))),
      spacing = length / panelCount;
    fillWallGround(strip, look.ground);
    layCourses(strip, 0.2, floorEnd, look.floorColors, {
      rowHeight: 2.05,
      pieceLength: 13,
      gap: 0.06,
      outline: 0.3,
      variation: 0.14,
    });
    addWoodGrain(strip, floorEnd);
    for (let panel = 0; panel < panelCount; panel++) {
      const start = panel * spacing + (PANEL_GAP / 2) * pieceScale;
      drawPanel(strip, start, (panel + 1) * spacing - (PANEL_GAP / 2) * pieceScale, pieceScale);
      if (panel % CROSS_STRAP_EVERY) layIronStrap(strip, panel * spacing, 0, floorEnd);
    }
    strip.longLine(0, 0.5);
    strip.longLine(width, 0.8);
  },
);

/** Veines du bois, dans la longueur des planches. */
function addWoodGrain(strip: QuayStrip, floorEnd: number) {
  const { pen, length } = strip;
  for (let i = 0; i < length * 0.9; i++) {
    const along = pen.random() * length,
      across = 0.8 + pen.random() * (floorEnd - 1.6);
    strip.line(
      [along, across, Math.min(length, along + 2 + pen.random() * 3), across + pen.jitter(0.2)],
      0.2,
      pen.tones.hatch,
    );
  }
}

/** Terre battue semée de taches, de pierres et d'herbe, jusqu'à cette distance du bord côté ville. */
function layEarth(strip: QuayStrip, start: number, end: number) {
  const { pen, length } = strip,
    anywhere = () => strip.pointAt(pen.random() * length, start + pen.random() * (end - start)),
    dark = fadeColor(strip.tone('#7d623f'), 0.4),
    light = fadeColor(strip.tone('#ab8d62'), 0.4);
  fillWallGround(strip, '#927650');
  for (let i = 0; i < length * EARTH_SPOT_DENSITY; i++)
    pen.fillDisc(...anywhere(), 0.5 + pen.random() * 1.2, pen.random() < 0.5 ? dark : light);
  for (let i = 0; i < length * STONE_DENSITY; i++) {
    const stone = regularPolygon(...anywhere(), 0.5 + pen.random() * 0.6, 6, pen.random() * 3);
    strip.piece(stone, strip.pickTone(['#aaa394', '#959085']), { outline: 0.26 });
  }
  for (let i = 0; i < length * GRASS_DENSITY; i++) pen.grassTuft(...anywhere(), 1.7, 0.4);
}

/** Levée de terre tenue par des traverses, rangée de pieux et piques vers la campagne. */
export const EARTHWORK_WALL = woodWallDesign(
  {
    ground: '#6f5838',
    postColor: '#8a6a42',
    floorColors: ['#a98556', '#9a774a', '#b48f61'],
    stakeColors: ['#a07a4c', '#8e6a40', '#ae8859'],
  },
  ({ strip, pieceScale, isGateway }, look) => {
    const { pen, length, width } = strip,
      earthEnd = width - 2.6 * pieceScale;
    drawSpikes(strip, pieceScale, '#a88256', isGateway);
    layEarth(strip, 1.6 * pieceScale, earthEnd - pieceScale);
    for (let along = CROSSBEAM_SPACING / 2; along < length - CROSSBEAM_WIDTH; along += CROSSBEAM_SPACING) {
      strip.piece(strip.outlineOf([along, 0, along + CROSSBEAM_WIDTH, earthEnd], 0.1), strip.tone('#a07a4c'), {
        outline: 0.42,
      });
      strip.line([along + 0.7, 1, along + 0.7, earthEnd - 1], 0.2, pen.tones.hatch);
    }
    layEdgeBeam(strip, pieceScale);
    drawStakeRow(strip, width - STAKE_RADIUS * pieceScale, STAKE_RADIUS * pieceScale, look.stakeColors);
  },
);
