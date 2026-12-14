/**
 * legend.drawing
 * La légende de la carte, posée en bas à droite.
 * Étapes : rassembler les lignes (terrains, tracés, lieux présents), mesurer la place qu'elles prennent,
 * choisir l'endroit (en bas à droite, à gauche de la rose des vents si elle y est), puis peindre
 * le cadre du style et chaque ligne.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import type { MapItem } from '../../models/map.model.js';
import { assetDefinition, iconScale } from '../assets.js';
import { layoutMetrics } from '../layout.drawing.js';
import { shownLegendEntries, LegendEntry } from './legend-entries.js';
import { drawLegendFrame, fontAtSize, LegendLook, legendLookFor } from './legend-frame.js';

/** Hauteur d'une ligne de la légende. */
const ROW_HEIGHT = 22;
/** Lignes par colonne avant d'ouvrir une deuxième colonne. */
const ROWS_PER_COLUMN = 11;
/** Colonnes au plus : au-delà, les dernières lignes ne sont pas montrées. */
const MAX_COLUMNS = 3;
/** Taille de la case du symbole (largeur, hauteur). */
const SYMBOL_WIDTH = 32;
const SYMBOL_HEIGHT = 16;
/** Écart entre le symbole et son texte. */
const SYMBOL_TEXT_GAP = 8;
/** Écart entre deux colonnes. */
const COLUMN_GAP = 18;
/** Marge intérieure du cadre. */
const INNER_MARGIN = 14;
/** Hauteur réservée au titre « Légende ». */
const TITLE_HEIGHT = 30;
/** Taille des textes (titre, lignes). */
const TITLE_SIZE = 14;
const ENTRY_SIZE = 12;
/** Taille de la légende par rapport aux autres éléments de mise en page (cartouche, échelle). */
const LEGEND_SCALE = 0.85;
/** Écart laissé entre la légende et la rose des vents. */
const COMPASS_GAP = 12;

/** Place prise par la légende, en unités de légende (avant l'agrandissement selon la taille de la carte). */
interface LegendSize {
  columns: LegendEntry[][];
  columnWidths: number[];
  width: number;
  height: number;
}

/**
 * Range les lignes en colonnes de même hauteur (à une ligne près) : juste assez de colonnes pour
 * ne pas dépasser ROWS_PER_COLUMN lignes chacune, puis les lignes réparties à parts égales.
 */
function splitIntoColumns(entries: LegendEntry[]): LegendEntry[][] {
  const columnCount = Math.min(MAX_COLUMNS, Math.ceil(entries.length / ROWS_PER_COLUMN)),
    shownEntries = entries.slice(0, columnCount * ROWS_PER_COLUMN),
    rowsPerColumn = Math.ceil(shownEntries.length / columnCount),
    columns: LegendEntry[][] = [];
  for (let i = 0; i < shownEntries.length; i += rowsPerColumn) columns.push(shownEntries.slice(i, i + rowsPerColumn));
  return columns;
}

/** Range les lignes en colonnes et mesure la largeur de chacune. */
function measureLegend(c: CanvasRenderingContext2D, look: LegendLook, entries: LegendEntry[]): LegendSize {
  const columns = splitIntoColumns(entries);
  c.font = fontAtSize(look.entryFont, ENTRY_SIZE);
  const columnWidths = columns.map(
    (column) => SYMBOL_WIDTH + SYMBOL_TEXT_GAP + Math.max(...column.map((entry) => c.measureText(entry.label).width)),
  );
  c.font = fontAtSize(look.titleFont, TITLE_SIZE);
  const columnsWidth = columnWidths.reduce((sum, width) => sum + width, 0) + COLUMN_GAP * (columns.length - 1),
    width = Math.max(columnsWidth, c.measureText('Légende').width) + INNER_MARGIN * 2,
    height = TITLE_HEIGHT + columns[0].length * ROW_HEIGHT + INNER_MARGIN;
  return { columns, columnWidths, width, height };
}

/** Rayon de la rose des vents `place`, telle qu'elle est dessinée. */
export function compassRadius(place: MapItem): number {
  const definition = assetDefinition('rose');
  return definition.r * iconScale(place, definition, true);
}

/** Bord gauche le plus à droite possible, sans couvrir une rose des vents laissée dans le coin. */
function legendLeftEdge(right: number, top: number, bottom: number, width: number): number {
  let left = right - width;
  for (const place of appState.currentMap.objs) {
    if (place.t !== 'rose') continue;
    const radius = compassRadius(place);
    const overlaps =
      place.x + radius > left && place.x - radius < right && place.y + radius > top && place.y - radius < bottom;
    if (overlaps) left = Math.min(left, place.x - radius - COMPASS_GAP - width);
  }
  return left;
}

/** Rectangle de la légende (en unités de carte), collée au coin bas droit, sans tenir compte de la rose des vents. */
export function legendCornerBox(c: CanvasRenderingContext2D, mapWidth: number, mapHeight: number) {
  const entries = shownLegendEntries();
  if (!entries.length) return null;
  const { scale, margin } = layoutMetrics(mapWidth, mapHeight),
    legendScale = scale * LEGEND_SCALE,
    size = measureLegend(c, legendLookFor(activeMapStyle.current.id), entries);
  return {
    left: mapWidth - margin - size.width * legendScale,
    top: mapHeight - margin - size.height * legendScale,
    right: mapWidth - margin,
    bottom: mapHeight - margin,
  };
}

/** Peint le titre et les lignes, dans le repère de la légende. */
function drawLegendRows(c: CanvasRenderingContext2D, look: LegendLook, size: LegendSize) {
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillStyle = look.titleInk;
  c.font = fontAtSize(look.titleFont, TITLE_SIZE);
  c.fillText('Légende', size.width / 2, TITLE_HEIGHT / 2 + INNER_MARGIN / 3);
  let columnLeft = INNER_MARGIN;
  size.columns.forEach((column, columnIndex) => {
    column.forEach((entry, rowIndex) => {
      const rowTop = TITLE_HEIGHT + rowIndex * ROW_HEIGHT;
      c.save();
      entry.drawSymbol(c, columnLeft, rowTop + (ROW_HEIGHT - SYMBOL_HEIGHT) / 2, SYMBOL_WIDTH, SYMBOL_HEIGHT);
      c.restore();
      c.fillStyle = look.ink;
      c.textAlign = 'left';
      c.font = fontAtSize(look.entryFont, ENTRY_SIZE);
      c.fillText(entry.label, columnLeft + SYMBOL_WIDTH + SYMBOL_TEXT_GAP, rowTop + ROW_HEIGHT / 2);
    });
    columnLeft += size.columnWidths[columnIndex] + COLUMN_GAP;
  });
}

/**
 * Dessine la légende en bas à droite de la carte (`mapWidth` × `mapHeight` en unités de carte).
 * `scale` agrandit la légende avec la carte, `margin` l'écarte du bord (cadre compris).
 */
export function drawMapLegend(
  c: CanvasRenderingContext2D,
  mapWidth: number,
  mapHeight: number,
  scale: number,
  margin: number,
) {
  const entries = shownLegendEntries();
  if (!entries.length) return;
  const look = legendLookFor(activeMapStyle.current.id);
  c.save();
  const legendScale = scale * LEGEND_SCALE,
    size = measureLegend(c, look, entries),
    right = mapWidth - margin,
    bottom = mapHeight - margin,
    top = bottom - size.height * legendScale,
    left = legendLeftEdge(right, top, bottom, size.width * legendScale);
  c.translate(left, top);
  c.scale(legendScale, legendScale);
  drawLegendFrame(c, look, size.width, size.height);
  drawLegendRows(c, look, size);
  c.restore();
}
