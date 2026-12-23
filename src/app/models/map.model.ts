/**
 * map.model
 * Modèle de carte : création, sérialisation et validation.
 */
import type { CityPopulation } from '../services/generators/city/city-population.js';
import type { NameKind } from './name-colors.model.js';
import { LETTERINGS } from './lettering.model.js';
import { STYLES } from './style.model.js';
import { type MapParty, readParty } from './party.model.js';
import { fogToPlain, type MapFog, readFog } from './fog.model.js';
import { newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { CULTURES } from './culture.model.js';
import { DECORATIONS, type PlacedDecoration } from './deco.model.js';
import { ANNOTATION_COLORS } from './editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from './path.model.js';
import { type UnknownLandsEdge, isUnknownLandsEdge } from './unknown-lands.model.js';
import { RCODES, REALM_COLORS } from './realm.model.js';
import { DISTRICTS, CITY_TERRAINS, WORLD_TERRAINS } from './terrain.model.js';
import { type BlockRoofColor, isBlockRoofColor } from './city-block.model.js';
import { type HouseRoof, isHouseRoof, readDistrictRoofs } from './house-roof.model.js';
import { type CityRelief, readCityRelief } from './city-relief.model.js';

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
  /** Notes du MJ et lien vers une autre carte (plan de ville, région). */
  note?: string;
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

export function newMap(kind, W, H, name, cs?): MapData {
  const now = Date.now();
  return {
    id: 'map-' + now.toString(36) + newUniqueId().slice(0, 5),
    name,
    kind,
    w: W,
    h: H,
    cs: kind === 'world' ? cs || 16 : 16,
    cells: Array(W * H).fill(kind === 'world' ? 'o' : 'g'),
    dist: kind === 'city' ? Array(W * H).fill('0') : null,
    objs: [],
    paths: [],
    created: now,
    updated: now,
  };
}

export const toPlain = (m) => ({
  id: m.id,
  parent: m.parent || '',
  name: m.name,
  kind: m.kind,
  w: m.w,
  h: m.h,
  cs: m.cs || 16,
  cells: m.cells.join(''),
  dist: m.dist ? m.dist.join('') : '',
  objs: m.objs,
  paths: m.paths,
  deco: m.deco || [],
  zones: m.zones || [],
  dscale: m.dscale || 1,
  realm: m.realm ? m.realm.join('') : '',
  realms: m.realms || [],
  terrainUnderFields: m.terrainUnderFields ? m.terrainUnderFields.join('') : '',
  ...(m.terrainUnderWater ? { terrainUnderWater: m.terrainUnderWater.join('') } : {}),
  ...(m.terrainUnderSquares ? { terrainUnderSquares: m.terrainUnderSquares.join('') } : {}),
  ...(m.automaticDistricts ? { automaticDistricts: m.automaticDistricts.join('') } : {}),
  ...(m.cityCenter ? { cityCenter: m.cityCenter } : {}),
  notes: m.notes || [],
  culture: m.culture || '',
  shade: m.shade !== false,
  lay: m.lay || null,
  style: m.style || '',
  ...(m.lettering ? { lettering: m.lettering } : {}),
  icons: m.icons || '',
  relief: m.relief || '',
  ...(m.unknownLandsEdge ? { unknownLandsEdge: m.unknownLandsEdge } : {}),
  ...(m.fog ? { fog: fogToPlain(m.fog) } : {}),
  ...(m.forPlayers ? { forPlayers: true } : {}),
  ...(m.party ? { party: m.party } : {}),
  ...(m.cityRelief ? { cityRelief: m.cityRelief } : {}),
  ...(m.blockRoofColor ? { blockRoofColor: m.blockRoofColor } : {}),
  ...(m.houseRoof ? { houseRoof: m.houseRoof } : {}),
  ...(m.districtRoofs ? { districtRoofs: m.districtRoofs } : {}),
  versions: m.versions || [],
  created: m.created || 0,
  updated: m.updated || 0,
  sample: !!m.sample,
});

export function fromPlain(d) {
  if (!d || (d.kind !== 'world' && d.kind !== 'city')) return null;
  const W = d.w | 0,
    H = d.h | 0;
  if (W < 8 || H < 8 || W > 400 || H > 400 || typeof d.cells !== 'string' || d.cells.length !== W * H)
    return null;
  const T = d.kind === 'world' ? WORLD_TERRAINS : CITY_TERRAINS;
  const cells = [...d.cells].map((ch) => (T[ch] ? ch : d.kind === 'world' ? 'o' : 'g'));
  const dist =
    d.kind === 'city'
      ? typeof d.dist === 'string' && d.dist.length === W * H
        ? [...d.dist].map((ch) => (DISTRICTS[ch] ? ch : '0'))
        : Array(W * H).fill('0')
      : null;
  const objs = (Array.isArray(d.objs) ? d.objs : [])
    .filter((o) => o && typeof o.x === 'number' && typeof o.y === 'number' && (o.t === 'text' || assetDefinition(o.t)))
    .map((o) => ({
      ...o,
      id: String(o.id || newUniqueId()),
      label: typeof o.label === 'string' ? o.label : '',
      note: typeof o.note === 'string' ? o.note : '',
      link: typeof o.link === 'string' ? o.link : '',
      text: typeof o.text === 'string' ? o.text : '',
    }));
  const paths = (Array.isArray(d.paths) ? d.paths : []).filter(
    (p) =>
      p &&
      Array.isArray(p.pts) &&
      p.pts.length > 1 &&
      (WORLD_PATH_TYPES[p.t] || CITY_PATH_TYPES[p.t]) &&
      p.pts.every((q) => Array.isArray(q) && typeof q[0] === 'number' && typeof q[1] === 'number'),
  );
  const deco = (Array.isArray(d.deco) ? d.deco : [])
    .filter((q) => Array.isArray(q) && DECORATIONS[q[0]] && typeof q[1] === 'number' && typeof q[2] === 'number')
    // une vieille carte peut ne pas avoir la taille ou le modèle
    .map(([type, x, y, size, look]): PlacedDecoration => [type, x, y, Number(size) || 1, Number(look) || 0])
    .slice(0, 8000);
  const zones = (Array.isArray(d.zones) ? d.zones : [])
    .filter(
      (z) =>
        z &&
        typeof z.link === 'string' &&
        Array.isArray(z.rect) &&
        z.rect.length === 4 &&
        z.rect.every((v) => typeof v === 'number'),
    )
    .map((z) => ({
      id: String(z.id || newUniqueId()),
      link: z.link,
      rect: z.rect,
      name: String(z.name || 'Région').slice(0, 80),
    }));
  const realm =
      typeof d.realm === 'string' && d.realm.length === W * H
        ? [...d.realm].map((ch) => (ch === '0' || RCODES.includes(ch) ? ch : '0'))
        : null,
    realms = (Array.isArray(d.realms) ? d.realms : [])
      .filter((r) => r && RCODES.includes(r.c))
      .map((r) => ({
        c: r.c,
        name: String(r.name || 'Royaume').slice(0, 50),
        col: /^#[0-9a-f]{6}$/i.test(r.col) ? r.col : REALM_COLORS[0],
        cul: CULTURES[r.cul] ? r.cul : 'generique',
        ...(r.auto === true ? { auto: true } : {}),
      })),
    notes = (Array.isArray(d.notes) ? d.notes : [])
      .filter((n) => n && ['arrow', 'zone', 'circle', 'note'].includes(n.t))
      .map((n) => ({
        ...n,
        col: /^#[0-9a-f]{6}$/i.test(n.col) ? n.col : ANNOTATION_COLORS[0],
        text: typeof n.text === 'string' ? n.text.slice(0, 140) : '',
      }))
      .filter((n) =>
        n.t === 'circle' || n.t === 'note'
          ? typeof n.x === 'number' && typeof n.y === 'number'
          : Array.isArray(n.pts) && n.pts.every((q) => Array.isArray(q) && typeof q[0] === 'number'),
      );
  const readTerrainUnder = (letters: unknown) =>
      typeof letters === 'string' && letters.length === W * H
        ? [...letters].map((letter) => (T[letter] ? letter : '0'))
        : undefined,
    terrainUnderFields = readTerrainUnder(d.terrainUnderFields),
    terrainUnderWater = readTerrainUnder(d.terrainUnderWater),
    terrainUnderSquares = readTerrainUnder(d.terrainUnderSquares);
  const cs = d.kind === 'world' && +d.cs === 8 ? 8 : 16,
    fog = readFog(d.fog, { w: W, h: H, cs }),
    party = readParty(d.party);
  return {
    ...(fog ? { fog } : {}),
    ...(d.forPlayers === true ? { forPlayers: true } : {}),
    ...(party ? { party } : {}),
    ...(terrainUnderFields ? { terrainUnderFields } : {}),
    ...(terrainUnderWater ? { terrainUnderWater } : {}),
    ...(terrainUnderSquares ? { terrainUnderSquares } : {}),
    ...(typeof d.automaticDistricts === 'string' && d.automaticDistricts.length === W * H
      ? { automaticDistricts: [...d.automaticDistricts].map((code) => (DISTRICTS[code] ? code : '0')) }
      : {}),
    ...(Array.isArray(d.cityCenter) && d.cityCenter.length === 2 && d.cityCenter.every(Number.isFinite)
      ? { cityCenter: d.cityCenter }
      : {}),
    realm,
    realms,
    notes,
    culture: CULTURES[d.culture] ? d.culture : '',
    dscale: Math.max(1, Math.min(3, +d.dscale || 1)),
    zones,
    deco,
    shade: d.shade !== false,
    lay: d.lay && typeof d.lay === 'object' ? d.lay : null,
    parent: typeof d.parent === 'string' ? d.parent : '',
    id: String(d.id || 'map-' + newUniqueId()),
    name: String(d.name || 'Sans titre').slice(0, 80),
    kind: d.kind,
    w: W,
    h: H,
    cs,
    cells,
    dist,
    objs,
    paths,
    created: +d.created || Date.now(),
    updated: +d.updated || Date.now(),
    sample: !!d.sample,
    style: STYLES[d.style] ? d.style : '',
    ...(LETTERINGS[d.lettering] ? { lettering: d.lettering } : {}),
    icons: d.icons === 'blason' ? 'blason' : '',
    relief: d.relief === 'plat' ? 'plat' : '',
    ...(d.kind === 'world' && isUnknownLandsEdge(d.unknownLandsEdge) ? { unknownLandsEdge: d.unknownLandsEdge } : {}),
    ...(d.kind === 'city' && readCityRelief(d.cityRelief) ? { cityRelief: readCityRelief(d.cityRelief) } : {}),
    ...(d.kind === 'city' && isBlockRoofColor(d.blockRoofColor) ? { blockRoofColor: d.blockRoofColor } : {}),
    ...(d.kind === 'city' && isHouseRoof(d.houseRoof) ? { houseRoof: d.houseRoof } : {}),
    ...(d.kind === 'city' && readDistrictRoofs(d.districtRoofs)
      ? { districtRoofs: readDistrictRoofs(d.districtRoofs) }
      : {}),
    versions: (Array.isArray(d.versions) ? d.versions : [])
      .filter((v) => v && typeof v.data === 'string')
      .slice(0, 12)
      .map((v) => ({ id: String(v.id || newUniqueId()), name: String(v.name || 'Version').slice(0, 60), at: +v.at || 0, data: v.data })),
  };
}

/** Sérialisation pour l'historique Annuler / Rétablir (sans les versions, trop lourdes). */
export const serializeForHistory = (m) => JSON.stringify({ ...toPlain(m), versions: [] });
