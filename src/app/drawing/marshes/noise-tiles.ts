/**
 * noise-tiles
 * Garde en mémoire, par petits carrés, un bruit qui ne dépend que de la position. Une retouche au pinceau redonne
 * alors la forme du marais sans recalculer le bruit de toute sa surface.
 */

/** Côté d'un carré, en points de la grille. */
const TILE_SIZE = 16;
/** Au-delà de ce nombre de carrés (1 Ko chacun), on oublie tout : la mémoire ne grossit pas sans fin. */
const MAX_TILES = 20000;
/** Plus grand numéro de ligne de carrés : sert à donner un seul numéro à chaque carré. */
const TILE_ROW_LIMIT = 65536;

/** Le bruit `noiseAt`, lu aux points d'une grille d'écart `step` à partir de l'origine de la carte. */
export function rememberNoise(noiseAt: (x: number, y: number) => number, step: number) {
  const tiles = new Map<number, Float32Array>();
  return (column: number, row: number): number => {
    const tileColumn = Math.floor(column / TILE_SIZE),
      tileRow = Math.floor(row / TILE_SIZE),
      key = tileColumn * TILE_ROW_LIMIT + tileRow;
    let tile = tiles.get(key);
    if (!tile) {
      if (tiles.size >= MAX_TILES) tiles.clear();
      tile = new Float32Array(TILE_SIZE * TILE_SIZE);
      for (let i = 0; i < tile.length; i++)
        tile[i] = noiseAt(
          (tileColumn * TILE_SIZE + (i % TILE_SIZE)) * step,
          (tileRow * TILE_SIZE + Math.floor(i / TILE_SIZE)) * step,
        );
      tiles.set(key, tile);
    }
    return tile[(row - tileRow * TILE_SIZE) * TILE_SIZE + column - tileColumn * TILE_SIZE];
  };
}
