/**
 * river-context
 * Ce que les étapes du tracé des rivières automatiques se transmettent.
 */
import type { MapItem, MapPath } from '../../models/map.model.js';

/**
 * Chaque étape lit ce dont elle a besoin et y ajoute ce qu'elle a calculé.
 * Les tableaux sont indexés par case : i = y × W + x.
 */
export interface RiverGen {
  /** Sans message à l'écran (génération d'un monde). */
  quiet: boolean;
  /** Retracer le même réseau qu'au dernier appel (un réglage a changé). */
  sameSeed: boolean;
  /** Noms de rivières renommés à la main, à remettre sur les nouveaux tracés. */
  handNamedLabels: MapItem[];
  /** Taille de la carte en cases, et nombre de cases. */
  W: number;
  H: number;
  cellCount: number;
  /** Terrain de chaque case (lettre). */
  terrainCells: string[];
  /** Taille d'une case en unités de dessin. */
  cellPx: number;
  /** Échelle des cases : 1 pour des cases de 16, 2 pour des cases de 8 (les distances en cases sont multipliées). */
  scale: number;
  /** Distance de chaque case à la mer, en cases. */
  seaDistance: any;
  /** Graine du réseau. */
  seed: number;
  /** Réglage « Quantité » (1 à 5) et multiplicateur du nombre de rivières qui en découle. */
  amountSetting: number;
  amountFactor: number;
  /** Sinuosité : 0 (presque droites) à 1,5 (méandres très amples). */
  windiness: number;
  /** Longueur : 0 (petits fleuves côtiers) à 2,7 (grands bassins qui traversent le continent). */
  lengthBoost: number;
  /** Nombre de cases de terre. */
  landCells: number;
  /** La carte a assez de montagnes et collines pour y faire naître les rivières. */
  hasRelief: boolean;
  /** Altitude de chaque case, adoucie, avec la pente vers la mer et le creux autour des villes. */
  elevation: Float32Array;
  /** Case vers laquelle s'écoule chaque case (-1 pour la mer). */
  flowsTo: Int32Array;
  /** Niveau de l'eau dans chaque case une fois les creux remplis. */
  waterLevel: Float32Array;
  /** Cases dans l'ordre où l'eau les atteint depuis la mer (de l'aval vers l'amont). */
  fillOrder: number[];
  /** Débit cumulé de chaque case, et part de ce débit venue du relief. */
  flow: Float32Array;
  reliefFlow: Float32Array;
  /** Île de chaque case, taille de chaque île, et « la case est-elle sur une petite île ? ». */
  islandOf: Int32Array;
  islandSize: number[];
  onSmallIsland: (i: number) => boolean;
  /** Débit de référence (pour les largeurs), seuils d'un fleuve et d'un affluent. */
  refFlow: number;
  riverThreshold: number;
  tributaryThreshold: number;
  /** Le débit de cette case vient-il assez du relief ? */
  comesFromRelief: (i: number, k: number) => boolean;
  /** Affluents gardés de chaque case de confluence. */
  tributariesOf: Map<number, number[]>;
  /** Embouchures des rivières gardées. */
  mouths: number[];
  /** Ce point du dessin est-il en mer (hors carte compte comme mer) ? */
  seaAt: (x: number, y: number) => boolean;
  /** Échelle du dessin (1 pour des cases de 16). */
  drawScale: number;
  /** Points intermédiaires par pas de tracé. */
  subSteps: number;
  /** Fleuves tracés (le tracé, son débit à l'embouchure, ses cases). */
  mainRivers: { p: MapPath; acc: number; cells: number[] }[];
  /** Nombre de rivières tracées. */
  riversMade: number;
  /** Nombre de fleuves nommés. */
  namedCount: number;
}
