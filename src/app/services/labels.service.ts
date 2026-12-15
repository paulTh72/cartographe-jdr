/**
 * labels.service
 * Noms posés automatiquement le long de la forme d'une zone : royaumes,
 * chaînes de montagnes. Le nom suit l'axe principal de la zone, avec une
 * légère courbure quand la zone est allongée.
 */
import { appState } from '../core/state.js';
import { round1, newUniqueId } from '../core/utils/math.util.js';
import { randomName } from './names.service.js';
import { GENERATED_RANGE_COLOR } from '../models/name-colors.model.js';

/** Axe principal d'un ensemble de cases : centre, angle (lisible) et allongement. */
export function zoneMainAxis(cells: number[]) {
  const W = appState.currentMap.w;
  let sx = 0,
    sy = 0;
  for (const i of cells) {
    sx += i % W;
    sy += (i / W) | 0;
  }
  const n = cells.length,
    mx = sx / n,
    my = sy / n;
  let xx = 0,
    yy = 0,
    xy = 0;
  for (const i of cells) {
    const dx = (i % W) - mx,
      dy = ((i / W) | 0) - my;
    xx += dx * dx;
    yy += dy * dy;
    xy += dx * dy;
  }
  xx /= n;
  yy /= n;
  xy /= n;
  const tr = xx + yy,
    det = xx * yy - xy * xy,
    l1 = tr / 2 + Math.sqrt(Math.max(0, (tr * tr) / 4 - det)),
    l2 = Math.max(1e-3, tr - l1);
  let a = 0.5 * Math.atan2(2 * xy, xx - yy);
  // texte toujours lisible : jamais la tête en bas, inclinaison limitée
  if (a > Math.PI / 2) a -= Math.PI;
  if (a < -Math.PI / 2) a += Math.PI;
  a = Math.max(-0.75, Math.min(0.75, a));
  return { x: (mx + 0.5) * appState.cellSize, y: (my + 0.5) * appState.cellSize, angle: a, elong: Math.sqrt(l1 / l2), len: Math.sqrt(l1) * 4 * appState.cellSize };
}

/** Courbure (‑100…100) à donner à un nom selon l'allongement de sa zone. */
export const labelCurveFor = (elong: number) => (elong > 2.2 ? 12 : elong > 1.5 ? 7 : 0);

/** Chaînes de montagnes : ensembles connexes de cases de montagne. */
function mountainRanges(minCells: number) {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    seen = new Uint8Array(W * H),
    out: number[][] = [];
  const isM = (i) => C[i] === 'm' || C[i] === 'a' || C[i] === 'v';
  for (let s = 0; s < W * H; s++) {
    if (seen[s] || !isM(s)) continue;
    const comp = [s];
    seen[s] = 1;
    for (let h = 0; h < comp.length; h++) {
      const i = comp[h],
        x = i % W,
        y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (!seen[j] && isM(j)) {
            seen[j] = 1;
            comp.push(j);
          }
        }
    }
    if (comp.length >= minCells) out.push(comp);
  }
  return out.sort((a, b) => b.length - a.length);
}

/**
 * Retire les noms de chaînes de montagnes qui ne nomment plus rien : quand les
 * montagnes sous le nom ont été repeintes ou effacées. Renvoie le nombre de noms retirés.
 */
export function pruneRangeLabels() {
  const M = appState.currentMap;
  if (!M || !M.objs || !M.cells) return 0;
  const W = M.w,
    H = M.h,
    C = M.cells,
    CS = appState.cellSize,
    f = Math.max(1, Math.round(16 / CS)),
    need = 6 * f * f;
  const isM = (v) => v === 'm' || v === 'a' || v === 'v';
  const alive = (o) => {
    // zone autour du nom : sa demi-longueur approximative, plus une marge de deux cases
    const half = Math.max(2 * CS, String(o.text || '').length * (o.size || 14) * 0.3) + 2 * CS,
      x0 = Math.max(0, Math.floor((o.x - half) / CS)),
      x1 = Math.min(W - 1, Math.floor((o.x + half) / CS)),
      y0 = Math.max(0, Math.floor((o.y - half) / CS)),
      y1 = Math.min(H - 1, Math.floor((o.y + half) / CS));
    let n = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (!isM(C[y * W + x])) continue;
        const dx = (x + 0.5) * CS - o.x,
          dy = (y + 0.5) * CS - o.y;
        if (dx * dx + dy * dy <= half * half && ++n >= need) return true;
      }
    return false;
  };
  const before = M.objs.length;
  M.objs = M.objs.filter((o) => o.t !== 'text' || o.auto !== 'range' || alive(o));
  const gone = before - M.objs.length;
  if (gone && appState.selectedItem && appState.selectedItem.kind === 'obj' && !M.objs.includes(appState.selectedItem.item)) appState.selectedItem = null;
  return gone;
}

/** Pose (ou repose) le nom de chaque grande chaîne de montagnes, le long de son axe. */
export function nameRanges() {
  const f = Math.max(1, Math.round(16 / appState.cellSize)),
    ranges = mountainRanges(14 * f * f).slice(0, 12);
  // garde les noms déjà donnés à la main : on ne remplace que les noms automatiques
  const old = appState.currentMap.objs.filter((o) => o.auto === 'range');
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => o.auto !== 'range');
  let n = 0;
  for (const cells of ranges) {
    const A = zoneMainAxis(cells),
      // seuls les noms retouchés à la main sont gardés ; les autres sont retirés à chaque clic
      prev = old.find((o) => o.hand && Math.hypot(o.x - A.x, o.y - A.y) < A.len * 0.6),
      name = prev ? prev.text : (A.elong > 1.8 ? 'Chaîne des ' : 'Monts ') + randomName(2) + (A.elong > 1.8 ? 's' : '');
    const size = Math.max(11, Math.min(30, Math.sqrt(cells.length) * appState.cellSize * 0.06));
    appState.currentMap.objs.push({
      id: newUniqueId(),
      t: 'text',
      x: round1(A.x),
      y: round1(A.y),
      r: Math.round(A.angle * 100) / 100,
      text: name,
      size: Math.round(size),
      font: 'titre',
      col: GENERATED_RANGE_COLOR,
      curve: labelCurveFor(A.elong),
      auto: 'range',
      nameKind: 'relief',
      ...(prev ? { hand: true } : {}),
    });
    n++;
  }
  return n;
}
