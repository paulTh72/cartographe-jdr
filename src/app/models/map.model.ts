/**
 * map.model
 * Modèle de carte : ce que contient une carte, et la création d'une carte vierge.
 * Son enregistrement est dans `map-writing.ts`, sa relecture dans `map-reading.ts`.
 */
import { newUniqueId } from '../core/utils/math.util.js';
import type { CityPopulation } from '../services/generators/city/city-population.js';
import type { BlockRoofColor } from './city-block.model.js';
import type { CityRelief } from './city-relief.model.js';
import type { PlacedDecoration } from './deco.model.js';
import type { MapFog } from './fog.model.js';
import type { HouseRoof } from './house-roof.model.js';
import type { NameKind } from './name-colors.model.js';
import type { MapParty } from './party.model.js';
import { EARTH_RIBBON, type RoadLook } from './road-look.model.js';
import type { UnknownLandsEdge } from './unknown-lands.model.js';

/**
 * Un élément posé sur la carte : lieu, bâtiment, pont, texte…
 * Les champs propres à certains types (port, vocation, police…) sont facultatifs.
 */
export interface MapItem {
  id: string;
  /** Type d'élément : clé de WORLD_ASSETS ou CITY_ASSETS, ou 'text'. */
  t: string;
  /** Position, en unités de dessin. */
  x: number;
  y: number;
  /** Rotation en radians. */
  r?: number;
  /** Dessin retourné de gauche à droite (mode miroir). Absent sur les cartes d'avant ce réglage. */
  mirrored?: boolean;
  /** Taille (1 = normale). */
  s?: number;
  /** Nombre au hasard entre 0 et 1, tiré à la pose : il fixe les variations du dessin de l'icône. */
  v?: number;
  /** Nom affiché. */
  label?: string;
  /** Note secrète du MJ : jamais montrée aux joueurs. Les notes d'avant `playerNote` sont toutes ici. */
  note?: string;
  /** Note que les joueurs lisent en touchant le lieu ; absente sur les cartes d'avant ce réglage. */
  playerNote?: string;
  /** Lien vers une autre carte (plan de ville, région). */
  link?: string;
  /** Texte, police, taille, couleur et courbure (éléments 'text'). */
  text?: string;
  font?: string;
  size?: number;
  col?: string;
  curve?: number;
  /** Écart entre les lettres d'un texte à la plume, en part de sa taille (noms de golfes et de détroits). */
  letterSpacing?: number;
  /** Texte recoloré à la main : il garde sa couleur au lieu de celle que le style donne à son type. */
  handColor?: boolean;
  /** Ce que désigne un nom généré (mer, forêt…) : il prend alors la couleur que le style donne à ce type. */
  nameKind?: NameKind;
  /** Port : '' automatique, 'oui' ou 'non'. */
  port?: string;
  /** Vocation d'une ville (place forte, cité sainte, cité minière…). */
  role?: string;
  /** Population d'un lieu habité, pour générer son plan ('peuplee'…) ; absente, elle est normale. */
  population?: CityPopulation;
  /** Toit choisi pour une maison de plan de ville ; absent, il suit le quartier (voir house-roof.model). */
  houseRoof?: HouseRoof;
  /** Métier d'un bâtiment de plan de ville (clé d'enseigne, `e_forgeron`…), peint en logo sur son toit. */
  trade?: string;
  /** Métier donné automatiquement : `trade` a été choisi à la main s'il n'est pas le même. */
  autoTrade?: string;
  /** Humeur d'un monstre marin : 'joyeux' ou 'triste' ; absente pour féroce. */
  mood?: string;
  /** Style de dessin d'un monstre marin ou terrestre ('detaille', 'encre'…) ; absent, il suit celui de la carte. */
  monsterStyle?: string;
  /** Couleur choisie pour un monstre (« #rrggbb ») ; absente, il garde ses couleurs d'origine. */
  monsterColor?: string;
  /** Longueur d'un pont (1 = normale). */
  span?: number;
  /** Modèle d'un pont du monde (dos d'âne, troncs, bateaux…), voir bridge.model. */
  bridgeKind?: string;
  /** Élément posé automatiquement : true, ou le générateur qui l'a posé ('realm', 'range', 'rivername'…). */
  auto?: boolean | string;
  /** Rose des vents : laquelle des trois roses du style (0 ou absent : celle par défaut). */
  compassDesign?: number;
  /** Lieu habité, château ou tour : numéro de son architecture dans le style (absent : tirée avec `v`). */
  settlementDesign?: number;
  /** Emblème du blason et de la bannière d'un lieu (voir emblem-designs) ; absent : le signe du lieu. */
  emblem?: string;
  /** Bannière d'un lieu : absente, automatique ; 'non', jamais ; sinon le numéro de son modèle, '1' à '4'. */
  banner?: string;
  /**
   * Marque du papier posée par un niveau d'usure : là où le niveau l'a posée. Tant qu'elle y est,
   * changer de niveau la remplace ; déplacée, tournée ou agrandie, elle reste (voir paper-marks.service).
   */
  autoPlacement?: { x: number; y: number; r: number; s: number };
  [key: string]: any;
}

/** Un tracé : rivière, route, rue, rempart, frontière… */
export interface MapPath {
  id: string;
  /** Type de tracé : clé de WORLD_PATH_TYPES ou CITY_PATH_TYPES. */
  t: string;
  /** Points du tracé [x, y], en unités de dessin. */
  pts: number[][];
  /** Épaisseur (1 = normale). */
  w?: number;
  /** Largeur en chaque point (rivières générées, qui s'élargissent vers l'aval). */
  wd?: number[];
  /** Rivière qui s'affine vers sa source. */
  taper?: boolean;
  /** Matière d'un quai ou d'une jetée (voir quay.model) ; absente sur les cartes d'avant : ancien dessin. */
  quayKind?: string;
  /** Modèle d'une rue ou d'une ruelle (voir street-kind.model) ; absent sur les cartes d'avant : ancien dessin. */
  streetKind?: string;
  /** Modèle d'une route maritime (voir sea-crossing.model) ; absent sur les cartes d'avant : ancien dessin. */
  crossingKind?: string;
  /** Style d'une muraille, de ses tours et de ses portes (voir wall-style.model) ; absent : dessin d'origine. */
  wallStyle?: string;
  /** Terrain où se jette une rivière, générée ou tracée à la main (lettre de terrain). */
  into?: string;
  /** Tracé posé automatiquement : true (routes), ou le générateur qui l'a posé ('river', 'border'…). */
  auto?: boolean | string;
  [key: string]: any;
}

/** Un royaume : code (une lettre, voir RCODES), nom, couleur et culture des noms. */
export interface Realm {
  c: string;
  name: string;
  col: string;
  cul: string;
  /** Royaume généré que rien n'a retouché : générer de nouveau le remplace. */
  auto?: boolean;
}

/** Une région de la carte reliée à une carte détaillée. */
export interface MapZone {
  id: string;
  link: string;
  /** Rectangle [x0, y0, x1, y1]. */
  rect: number[];
  name: string;
}

/** Une carte (monde ou ville) telle qu'elle vit en mémoire. */
export interface MapData {
  id: string;
  name: string;
  kind: 'world' | 'city';
  w: number;
  h: number;
  cs: number;
  /** Une lettre de terrain par case. */
  cells: string[];
  /** Quartiers (cartes de ville) : un code par case. */
  dist: string[] | null;
  /** Éléments posés (lieux, bâtiments, textes…). */
  objs: MapItem[];
  /** Tracés (rivières, routes, rues…). */
  paths: MapPath[];
  /** Décor peint (arbres, rochers…). */
  deco?: PlacedDecoration[];
  /** Régions reliées à des cartes détaillées. */
  zones?: MapZone[];
  /** Annotations du MJ (flèches, zones, cercles, notes). */
  notes?: any[];
  /** Royaume de chaque case (code, '0' = aucun) et liste des royaumes. */
  realm?: string[];
  realms?: Realm[];
  /**
   * Terrain qu'avait chaque case avant les champs semés par « Peupler la carte » (lettre, '0' = rien de semé).
   * Plan de ville : avant les champs et les faubourgs automatiques.
   */
  terrainUnderFields?: string[];
  /** Plan de ville : sol qu'avait chaque case avant la mer ou le lac automatiques (lettre, '0' = pas d'eau automatique). */
  terrainUnderWater?: string[];
  /** Plan de ville : sol qu'avait chaque case avant les places automatiques (lettre, '0' = pas de place automatique). */
  terrainUnderSquares?: string[];
  /** Plan de ville : quartier posé automatiquement sur chaque case (code de DISTRICTS, '0' = aucun). */
  automaticDistricts?: string[];
  /** Plan de ville : centre de la ville générée [x, y], d'où partent ses grandes rues. */
  cityCenter?: number[];
  /**
   * Plan de ville généré : dessin que la génération a donné à chaque rempart, quai et rue (id du tracé, puis clé du
   * dessin, '' = celui d'origine). Le décor du style Pirate le remplace, et on le retrouve en changeant de style.
   */
  generatedKinds?: Record<string, string>;
  /** Plan de ville généré : sol que la génération a donné à chaque case de place (lettre, '0' = pas une place). */
  generatedPavings?: string[];
  /** Culture des noms de la carte (clé de CULTURES). */
  culture?: string;
  /** Carte dont celle-ci est une région détaillée. */
  parent?: string;
  /** Taille du décor peint (1 à 3). */
  dscale?: number;
  /** Ombrage du relief. */
  shade?: boolean;
  /** Mise en page (cadre, cartouche, échelle…), voir models/layout.model.ts. */
  lay?: any;
  /** Carte d'exemple créée au premier lancement. */
  sample?: boolean;
  /** Versions enregistrées de la carte (voir services/versions.service.ts). */
  versions?: { id: string; name: string; at: number; data: string }[];
  /** Style de rendu (voir models/style.model.ts) ; aquarelle par défaut. */
  style?: string;
  /** Écriture des noms choisie (voir models/lettering.model.ts) ; sans elle, celle du style. */
  lettering?: string;
  /** Icônes des lieux : illustrées ('') ou en blason ('blason'). */
  icons?: string;
  /** Plan de ville : relief sous la ville (colline, pente, falaise, ravin) ; sans lui, la ville est plate. */
  cityRelief?: CityRelief;
  /** Plan de ville : couleur des toits des îlots serrés (voir city-block.model) ; absente, elle est variée. */
  blockRoofColor?: BlockRoofColor;
  /** Plan de ville : toit choisi pour toutes les maisons, et par quartier (code de DISTRICTS) ; voir house-roof.model. */
  houseRoof?: HouseRoof;
  districtRoofs?: Record<string, HouseRoof>;
  /** Carte du monde : aspect des routes et des sentiers (voir road-look.model) ; absent : les pointillés d'avant. */
  roadLook?: RoadLook;
  /** Bord des terres inconnues (voir unknown-lands.model) ; absent : le parchemin nu. */
  unknownLandsEdge?: UnknownLandsEdge;
  /** Brouillard qui cache la carte aux joueurs (voir fog.model) ; absent : tout se voit. */
  fog?: MapFog;
  /** Carte donnée par le MJ à ses joueurs, sans ce qui est caché : son brouillard est opaque et ne se lève pas. */
  forPlayers?: boolean;
  /** Le groupe de joueurs et son chemin (voir party.model) ; absent : il n'est pas sur la carte. */
  party?: MapParty;
  /** Hauteur des montagnes : selon la chaîne ('') ou uniforme ('plat'). */
  relief?: string;
  created: number;
  updated: number;
  [key: string]: any;
}

/** Identifiant d'une nouvelle carte. */
export const newMapId = (): string => 'map-' + Date.now().toString(36) + newUniqueId().slice(0, 6);

/** Crée une carte vierge : un monde en pleine mer, ou un plan de ville en herbe. */
export function newMap(kind: MapData['kind'], width: number, height: number, name: string, cellSize?: number): MapData {
  const now = Date.now();
  return {
    id: 'map-' + now.toString(36) + newUniqueId().slice(0, 5),
    name,
    kind,
    w: width,
    h: height,
    cs: kind === 'world' ? cellSize || 16 : 16,
    cells: Array(width * height).fill(kind === 'world' ? 'o' : 'g'),
    dist: kind === 'city' ? Array(width * height).fill('0') : null,
    objs: [],
    paths: [],
    ...(kind === 'world' ? { roadLook: EARTH_RIBBON } : {}),
    created: now,
    updated: now,
  };
}
