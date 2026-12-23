/**
 * city-step.model
 * Les quatre étapes de construction d'un plan de ville (#178) : terrain, rues et rempart, quartiers, bâtiments.
 * Chaque étape dit quels outils sont montrés, et ce que chacun propose de peindre, de tracer ou de poser.
 */
import { CITY_ASSET_CATEGORIES } from './asset.model.js';
import { PAVING_LETTERS } from './terrain.model.js';

export type CityStep = 'ground' | 'streets' | 'districts' | 'buildings';

/** Ce qu'on peut faire à une étape d'un plan de ville. */
interface CityStepDefinition {
  /** Nom affiché dans la barre du haut. */
  name: string;
  /** Bulle d'aide du bouton de l'étape. */
  description: string;
  /** Outils montrés, dans l'ordre de la barre. */
  tools: string[];
  /** Outil choisi quand on arrive à cette étape. */
  mainTool: string;
  /** Sols à peindre (lettres de CITY_TERRAINS). Vide : le pinceau peint les quartiers. */
  soils: string[];
  /** Types de tracés (clés de CITY_PATH_TYPES) et nom que prend l'outil Tracer. */
  pathTypes: string[];
  traceTitle: string;
  /** Éléments à poser, par catégorie. */
  assetCategories: [string, string[]][];
}

/** Catégories d'éléments de l'étape « Rues et rempart » ; toutes les autres sont à l'étape « Bâtiments ». */
const STREET_ASSET_CATEGORIES = ['Fortifications', 'Places et rues', 'Grandes places', 'Marché, stand par stand'];

const isStreetCategory = ([title]: [string, string[]]) => STREET_ASSET_CATEGORIES.includes(title);

export const CITY_STEPS: Record<CityStep, CityStepDefinition> = {
  ground: {
    name: 'Terrain',
    description: "l'eau, l'herbe, le sable et la roche",
    tools: ['main', 'paint', 'trace', 'deco', 'erase'],
    mainTool: 'paint',
    soils: ['g', 'e', 's', 'r', 'd'],
    pathTypes: ['riviere'],
    traceTitle: 'Rivières',
    assetCategories: [],
  },
  streets: {
    name: 'Rues et rempart',
    description: 'les rues, les murailles, les portes, les ponts et les places',
    tools: ['main', 'trace', 'paint', 'place', 'erase'],
    mainTool: 'trace',
    soils: ['c', 'q', ...PAVING_LETTERS, 'd', 'g'],
    pathTypes: ['rue', 'ruelle', 'sente', 'rempart', 'palissade'],
    traceTitle: 'Rues',
    assetCategories: CITY_ASSET_CATEGORIES.filter(isStreetCategory),
  },
  districts: {
    name: 'Quartiers',
    description: 'les quartiers et leurs noms',
    tools: ['main', 'paint', 'text', 'erase'],
    mainTool: 'paint',
    soils: [],
    pathTypes: [],
    traceTitle: '',
    assetCategories: [],
  },
  buildings: {
    name: 'Bâtiments',
    description: 'les monuments, les maisons, le port, les champs et les arbres',
    tools: ['main', 'place', 'trace', 'paint', 'deco', 'text', 'measure', 'annot', 'fog', 'party', 'erase'],
    mainTool: 'place',
    soils: ['f', 'k', 'g', 'd'],
    pathTypes: ['quai', 'ponton'],
    traceTitle: 'Port',
    assetCategories: CITY_ASSET_CATEGORIES.filter((category) => !isStreetCategory(category)),
  },
};

export const CITY_STEP_KEYS = Object.keys(CITY_STEPS) as CityStep[];
