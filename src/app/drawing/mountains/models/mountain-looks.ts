/**
 * mountain-looks
 * La manière de dessiner les montagnes dans chaque style : tons de la roche, de la neige et de l'eau, et force
 * des traits. Les tons restent proches les uns des autres : ce sont les traits qui font le dessin.
 */
import { STYLES } from '../../../models/style.model.js';

/** Tons d'une matière (roche ou neige), de la lumière à l'ombre. */
export interface FaceTones {
  /** Haut et pied du versant éclairé. */
  litTop: string;
  litFoot: string;
  /** Ombre contre l'arête, puis près du ravin où elle se perd. */
  shadeNear: string;
  shadeFar: string;
  highlight: string;
}

/** Pains de sucre au pinceau, pics à l'encre de Chine ou pics gravés. */
export type OwnMountains = 'sugarloaves' | 'ink-wash' | 'engraving';

/** Ce qui est propre aux montagnes ; l'eau et ses rives viennent du style de la carte. */
type OwnLook = Omit<MountainLook, 'water' | 'bank'>;

export interface MountainLook {
  /** Eau et rives des rivières de la carte : un ruisseau de montagne s'y prolonge sans changer de couleur. */
  water: string;
  bank: string;
  rock: FaceTones;
  snow: FaceTones;
  snowEdge: string;
  waterLight: string;
  ink: string;
  /** Ombre au sol, transparente au bord. */
  ground: string;
  groundStrength: number;
  /** Épaisseur de la crête au plus fort, et des arêtes. */
  crestWidth: number;
  ridgeWidth: number;
  hatchWidth: number;
  /** Écart entre deux hachures de l'ombre : plus petit, plus sombre. */
  hatchGap: number;
  /** Longueur des hachures, en part de la largeur de l'ombre. */
  hatchLength: number;
  hatchColor: string;
  /** Touches de pinceau larges dans les versants. */
  brushed: boolean;
  /** Montagnes propres au style, à la place des massifs. */
  ownMountains?: OwnMountains;
}

const WATERCOLOR: OwnLook = {
  rock: { litTop: '#f3e9d4', litFoot: '#d9c7a3', shadeNear: '#ab9678', shadeFar: '#cbb793', highlight: '#fffaec' },
  snow: { litTop: '#fdfdfe', litFoot: '#eef2f6', shadeNear: '#a9bacb', shadeFar: '#d0dbe5', highlight: '#ffffff' },
  snowEdge: 'rgba(92,114,140,.7)',
  waterLight: '#f1f8f8',
  ink: '#5a4231',
  ground: '#5c4834',
  groundStrength: 0.13,
  crestWidth: 1.9,
  ridgeWidth: 1.15,
  hatchWidth: 0.6,
  hatchGap: 3.4,
  hatchLength: 0.6,
  hatchColor: 'rgba(84,62,42,.48)',
  brushed: true,
};

const BRIGANDINE: OwnLook = {
  rock: { litTop: '#dededa', litFoot: '#bdbdb9', shadeNear: '#858582', shadeFar: '#a6a6a2', highlight: '#fafaf8' },
  snow: { litTop: '#fbfbfa', litFoot: '#ebebe9', shadeNear: '#b2b2af', shadeFar: '#d3d3d0', highlight: '#ffffff' },
  snowEdge: 'rgba(30,30,30,.65)',
  waterLight: '#fbfbfa',
  ink: '#1c1c1c',
  ground: '#1c1c1c',
  groundStrength: 0.12,
  crestWidth: 2.3,
  ridgeWidth: 1.4,
  hatchWidth: 0.75,
  hatchGap: 2.5,
  hatchLength: 0.72,
  hatchColor: 'rgba(24,24,24,.72)',
  brushed: false,
  ownMountains: 'ink-wash',
};

const ENGRAVED_INK: OwnLook = {
  rock: { litTop: '#f6edd6', litFoot: '#ebdfc1', shadeNear: '#d6c6a2', shadeFar: '#e4d7b6', highlight: '#fffaeb' },
  snow: { litTop: '#fdf9ee', litFoot: '#faf4e4', shadeNear: '#ebe2cb', shadeFar: '#f5eedb', highlight: '#ffffff' },
  snowEdge: 'rgba(36,26,18,.6)',
  waterLight: '#fdf9ee',
  ink: '#241a12',
  ground: '#241a12',
  groundStrength: 0.05,
  crestWidth: 2.2,
  ridgeWidth: 1.3,
  hatchWidth: 0.8,
  hatchGap: 2.1,
  hatchLength: 0.8,
  hatchColor: 'rgba(36,26,18,.82)',
  brushed: false,
  ownMountains: 'engraving',
};

const PAINTED: OwnLook = {
  rock: { litTop: '#efc69c', litFoot: '#bf7a4e', shadeNear: '#8a4a2e', shadeFar: '#a9633f', highlight: '#ffe6c6' },
  snow: { litTop: '#ffffff', litFoot: '#e4e8ee', shadeNear: '#a4adbb', shadeFar: '#c9d0da', highlight: '#ffffff' },
  snowEdge: 'rgba(96,84,96,.5)',
  waterLight: '#eafaf8',
  ink: '#57271a',
  ground: '#46230f',
  groundStrength: 0.17,
  crestWidth: 1.5,
  ridgeWidth: 1,
  hatchWidth: 1.1,
  hatchGap: 4.6,
  hatchLength: 0.7,
  hatchColor: 'rgba(74,32,16,.42)',
  brushed: true,
};

const PIRATE: OwnLook = {
  rock: { litTop: '#f0dfb2', litFoot: '#ddc68f', shadeNear: '#b2935e', shadeFar: '#cbb079', highlight: '#fbeecb' },
  snow: { litTop: '#fbf2d8', litFoot: '#f3e6c2', shadeNear: '#d3bd8c', shadeFar: '#e6d5a9', highlight: '#fffaea' },
  snowEdge: 'rgba(58,36,20,.6)',
  waterLight: '#fbf2d8',
  ink: '#3a2414',
  ground: '#3a2414',
  groundStrength: 0.1,
  crestWidth: 2.5,
  ridgeWidth: 1.5,
  hatchWidth: 0.85,
  hatchGap: 3.6,
  hatchLength: 0.62,
  hatchColor: 'rgba(58,36,20,.72)',
  brushed: false,
  ownMountains: 'sugarloaves',
};

const LOOKS: Record<string, OwnLook> = {
  aquarelle: WATERCOLOR,
  brigandine: BRIGANDINE,
  dnd_encre: ENGRAVED_INK,
  dnd_atlas: PAINTED,
  pirate: PIRATE,
};

/** La manière de dessiner les montagnes du style `styleId` (aquarelle si le style est inconnu). */
export function mountainLookOf(styleId: string): MountainLook {
  const { riverWater, coast } = STYLES[styleId] || STYLES.aquarelle;
  return { ...(LOOKS[styleId] || WATERCOLOR), water: riverWater, bank: coast.line[0] };
}
