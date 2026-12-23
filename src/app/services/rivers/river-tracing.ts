/**
 * river-tracing
 * Rivières automatiques, étapes 4 et 5 : choix des rivières et tracés.
 */
import { appState } from '../../core/state.js';
import { fractalNoise, randomAt, round1, newUniqueId } from '../../core/utils/math.util.js';
import { toolOptions } from '../../models/editor.model.js';
import { isMarsh, isWater } from '../../models/terrain.model.js';
import { ALT, findRiverSource, isRelief, isSea } from './river-terrain.js';
import type { RiverGen } from './river-context.js';

/** Parts du décalage d'ensemble essayées tour à tour, quand le décalage entier tombe à côté. */
const WARP_SHARES = [1, 0.5];
/** Une rivière plus courte que ça (en cases, × échelle) n'est pas tracée. */
const MIN_COURSE_CELLS = 3;

/** 4. Quelles rivières garder : seuils de débit, embouchures espacées, une seule par petite île. */
export function chooseRiverMouths(c: RiverGen) {
  const {
    W,
    amountFactor,
    amountSetting,
    fillOrder,
    flow,
    flowsTo,
    hasRelief,
    islandOf,
    islandSize,
    landCells,
    onSmallIsland,
    reliefFlow,
    scale,
    terrainCells,
  } = c;
  // 4. quelles rivières garder
  // T0 : débit de référence (largeurs) ; T : seuil d'un fleuve ; Tk : seuil d'un affluent, plus bas
  const refFlow = Math.max(3 * scale * scale, landCells / 700),
    riverThreshold = Math.max(1.2 * scale * scale, refFlow / amountFactor),
    tributaryThreshold = riverThreshold * 0.6,
    // Ts : une rivière remonte jusqu'à ce petit débit (vraie source, loin en amont)
    sourceThreshold = Math.max(scale * scale, tributaryThreshold * 0.6),
    comesFromRelief = (i, k) => !hasRelief || reliefFlow[i] >= k * scale * scale,
    tributariesOf = new Map<number, number[]>(),
    candidates: number[] = [];
  for (const i of fillOrder) {
    if (flow[i] < sourceThreshold) continue;
    const d = flowsTo[i];
    if (d < 0) continue;
    if (isSea(terrainCells[d])) {
      // un grand fleuve de plaine est gardé même s'il ne descend pas d'une montagne
      if (flow[i] >= riverThreshold && (comesFromRelief(i, 2 / amountFactor) || flow[i] >= 3 * riverThreshold))
        candidates.push(i);
    } else {
      let a = tributariesOf.get(d);
      if (!a) tributariesOf.set(d, (a = []));
      a.push(i);
    }
  }
  candidates.sort((a, b) => flow[b] - flow[a]);
  const mouthsPerIsland = new Map<number, number>(),
    mouths: number[] = [],
    minMouthGap = (6 * scale) / Math.sqrt(amountFactor);
  for (const m of candidates) {
    const id = islandOf[m],
      cap = onSmallIsland(m)
        ? amountSetting >= 4
          ? 2
          : 1
        : Math.max(1, Math.round((amountFactor * islandSize[id]) / (scale * scale) / (hasRelief ? 220 : 450)));
    if ((mouthsPerIsland.get(id) || 0) >= cap) continue;
    const mx = m % W,
      my = (m / W) | 0;
    // embouchures espacées
    if (mouths.some((o) => Math.hypot((o % W) - mx, ((o / W) | 0) - my) < minMouthGap)) continue;
    mouthsPerIsland.set(id, (mouthsPerIsland.get(id) || 0) + 1);
    mouths.push(m);
  }
  Object.assign(c, {
    refFlow,
    riverThreshold,
    tributaryThreshold,
    comesFromRelief,
    tributariesOf,
    mouths,
  });
}

/** 5. Tracés : chaque rivière remonte de son embouchure vers sa source, avec ses affluents, en méandres de plus en plus amples en plaine. */
export function traceRivers(c: RiverGen) {
  const {
    H,
    W,
    amountFactor,
    cellPx,
    comesFromRelief,
    elevation,
    flow,
    flowsTo,
    mouths,
    onSmallIsland,
    refFlow,
    riverThreshold,
    scale,
    seed,
    terrainCells,
    tributariesOf,
    tributaryThreshold,
    waterLevel,
    windiness,
  } = c;
  // 5. tracés
  const bigCell = cellPx * scale, // une « grande case » de 16 px
    warpScale = bigCell * 7,
    warpAmount = bigCell * (0.3 + 0.25 * windiness),
    warpSeedX = (seed + 101) % 9973,
    warpSeedY = (seed + 577) % 9973;
  // la mer sous un point du dessin (hors carte compte comme mer)
  const seaAt = (x: number, y: number) => {
    const cx = Math.floor(x / cellPx),
      cy = Math.floor(y / cellPx);
    return cx < 0 || cy < 0 || cx >= W || cy >= H || isSea(terrainCells[cy * W + cx]);
  };
  // le relief (collines, montagnes) sous un point du dessin
  const reliefAt = (x: number, y: number) => {
    const cx = Math.floor(x / cellPx),
      cy = Math.floor(y / cellPx);
    return cx >= 0 && cy >= 0 && cx < W && cy < H && isRelief(terrainCells[cy * W + cx]);
  };
  const cellToPoint = (i) => {
    const x = ((i % W) + 0.5) * cellPx,
      y = (((i / W) | 0) + 0.5) * cellPx,
      dx = (fractalNoise(x / warpScale, y / warpScale, warpSeedX) - 0.5) * 2 * warpAmount,
      dy = (fractalNoise(x / warpScale, y / warpScale, warpSeedY) - 0.5) * 2 * warpAmount;
    // le décalage ne pousse pas une case de terre dans la mer, ni une case de plaine sur les
    // collines ou les montagnes voisines (la rivière semblerait les traverser) : il se réduit
    for (const share of WARP_SHARES) {
      const wx = x + dx * share,
        wy = y + dy * share;
      if (isSea(terrainCells[i]) || !seaAt(wx, wy)) if (isRelief(terrainCells[i]) || !reliefAt(wx, wy)) return [wx, wy];
    }
    return [x, y];
  };
  const drawScale = (cellPx * scale) / 16,
    // largeur selon le débit, resserrée : une source n'est pas un filet à peine visible, un grand
    // fleuve pas un bras de mer (écart d'environ ×3 entre amont et aval, au lieu de ×7)
    riverWidthAt = (i) => Math.min(6, 1.3 + 0.85 * Math.log2(1 + flow[i] / refFlow)) * drawScale;
  const keepCells = new Set<number>(), // cases à garder dans un tracé (là où un affluent arrive)
    finalPos = new Map<number, number[]>(), // position finale (après méandres) de ces cases
    subSteps = 4, // points intermédiaires par pas de tracé
    bankSeed1 = (seed + 919) % 9973,
    bankSeed2 = (seed + 1231) % 9973;
  type Item = { start: number; end: number; main: boolean };
  const queue: Item[] = mouths.map((m) => ({
    start: m,
    end: flowsTo[m],
    main: true,
  }));
  const mainRivers: { p: any; acc: number; cells: number[] }[] = [];
  let riversMade = 0;

  const emitRiver = (cells: number[], end: number, into: string | undefined, isMain: boolean) => {
    if (cells.length < 3 * scale) return null;
    const ks = cells.filter((c, k) => k % scale === 0 || k === cells.length - 1 || keepCells.has(c));
    const raw = ks.map(cellToPoint),
      rw = ks.map(riverWidthAt);
    if (into && isSea(into)) {
      // embouchure : on prolonge dans la mer, au-delà du trait de côte, pour que l'estuaire s'y fonde
      const a = cells[cells.length - 1],
        ax = ((a % W) + 0.5) * cellPx,
        ay = (((a / W) | 0) + 0.5) * cellPx,
        ex = ((end % W) + 0.5) * cellPx,
        ey = (((end / W) | 0) + 0.5) * cellPx,
        L = Math.hypot(ex - ax, ey - ay) || 1,
        ux = (ex - ax) / L,
        uy = (ey - ay) / L,
        extMax = cellPx * Math.max(1.5, scale * 1.1);
      // le prolongement reste dans l'eau : il ne traverse pas une crique étroite
      // pour finir sur la rive d'en face
      let ext = 0;
      for (let s = cellPx / 4; s <= extMax; s += cellPx / 4) {
        if (!seaAt(ex + ux * s, ey + uy * s)) break;
        ext = s;
      }
      raw.push([ex + ux * ext, ey + uy * ext]);
    } else raw.push(finalPos.get(end) || cellToPoint(end)); // un affluent rejoint le vrai tracé de la rivière
    rw.push(rw[rw.length - 1]);
    const n = raw.length;
    // a. tracé de base densifié puis lissé : on efface l'escalier des cases
    let P: number[][] = [];
    const wd: number[] = [],
      cc: number[] = [];
    for (let k = 0; k < n - 1; k++) {
      const a = raw[k],
        b = raw[k + 1];
      for (let j = 0; j < subSteps; j++) {
        const t = j / subSteps;
        P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        wd.push(rw[k] + (rw[k + 1] - rw[k]) * t);
        cc.push(ks[Math.min(ks.length - 1, k + (t >= 0.5 ? 1 : 0))]);
      }
    }
    P.push(raw[n - 1].slice());
    wd.push(rw[n - 1]);
    cc.push(ks[ks.length - 1]);
    const m = P.length;
    for (let pass = 0; pass < 4; pass++) {
      const Q = P.map((q) => q.slice());
      for (let i = 1; i < m - 1; i++) {
        const a = P[Math.max(0, i - 2)],
          b = P[i - 1],
          c = P[i],
          d = P[i + 1],
          e = P[Math.min(m - 1, i + 2)];
        Q[i] = [(a[0] + 2 * b[0] + 2 * c[0] + 2 * d[0] + e[0]) / 8, (a[1] + 2 * b[1] + 2 * c[1] + 2 * d[1] + e[1]) / 8];
      }
      P = Q;
    }
    // b. méandres : une onde le long du cours, plus longue et plus ample quand la rivière grossit,
    //    presque nulle en montagne (torrent), ample en plaine et plus encore dans les marais
    const sAt = [0];
    for (let i = 1; i < m; i++) sAt.push(sAt[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const Ltot = sAt[m - 1];
    // confluences reçues : la rivière y reste droite sur une courte distance, pour que l'affluent
    // arrive dans le sens du courant (et non au creux d'un méandre, en T ou à contre-courant) et
    // que le coude du tracé à cet endroit ne devienne pas une petite boucle
    const conf: number[] = [];
    for (let k = 1; k < ks.length; k++) if (keepCells.has(ks[k])) conf.push(sAt[Math.min(m - 1, k * subSteps)]);
    const off = new Float32Array(m),
      nrm: number[][] = [];
    let ph = randomAt(cells[0], seed, 21) * Math.PI * 2,
      fl = -1;
    for (let i = 1; i < m - 1; i++) {
      const ch = terrainCells[cc[i]],
        alt = ALT[ch] ?? 1,
        flat = alt >= 7 ? 0.12 : alt >= 4 ? 0.45 : isMarsh(ch) ? 1.3 : 1;
      fl = fl < 0 ? flat : fl * 0.85 + flat * 0.15; // passage en douceur du torrent à la plaine
      const x = P[i][0],
        y = P[i][1],
        lam = bigCell * (1.7 + 0.9 * (wd[i] / drawScale)),
        nz = fractalNoise(x / (bigCell * 6), y / (bigCell * 6), bankSeed1),
        nz2 = fractalNoise(x / (bigCell * 4), y / (bigCell * 4), bankSeed2);
      ph += ((Math.PI * 2 * (sAt[i] - sAt[i - 1])) / lam) * (0.7 + 0.6 * nz);
      let env = Math.max(0, Math.min(1, sAt[i] / (0.6 * lam), (Ltot - sAt[i]) / (0.6 * lam)));
      for (const s0 of conf) env = Math.min(env, Math.abs(sAt[i] - s0) / (0.2 * lam));
      let A = Math.min(0.32 * lam, lam * 0.27 * windiness * fl * (0.5 + nz2)) * env;
      // pas plus ample que le rayon du virage du cours de base : sinon le tracé se retourne
      // sur lui-même (petite boucle, nœud)
      const a = P[Math.max(0, i - subSteps)],
        b = P[i],
        c = P[Math.min(m - 1, i + subSteps)],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        vx = c[0] - b[0],
        vy = c[1] - b[1],
        lu = Math.hypot(ux, uy),
        lv = Math.hypot(vx, vy),
        th = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv || 1))));
      if (th > 1e-3) A = Math.min(A, (0.45 * (lu + lv)) / 2 / th);
      const tx = P[i + 1][0] - P[i - 1][0],
        ty = P[i + 1][1] - P[i - 1][1],
        tl = Math.hypot(tx, ty) || 1;
      nrm[i] = [-ty / tl, tx / tl];
      off[i] = A * (Math.sin(ph) + 0.22 * Math.sin(2 * ph + 1)); // boucles légèrement dissymétriques
    }
    // un méandre ne déborde pas sur la mer (seule l'embouchure y entre), ni de la plaine sur
    // les collines ou les montagnes
    const meanderSpillsOver = (i: number) => {
      const x = P[i][0] + nrm[i][0] * off[i],
        y = P[i][1] + nrm[i][1] * off[i];
      return (!seaAt(P[i][0], P[i][1]) && seaAt(x, y)) || (!reliefAt(P[i][0], P[i][1]) && reliefAt(x, y));
    };
    for (let i = 1; i < m - 1; i++) if (meanderSpillsOver(i)) off[i] = 0;
    for (let pass = 0; pass < 2; pass++) {
      const o2 = Float32Array.from(off);
      for (let i = 2; i < m - 2; i++) o2[i] = (off[i - 1] + 2 * off[i] + off[i + 1]) / 4;
      off.set(o2);
    }
    for (let i = 1; i < m - 1; i++) if (meanderSpillsOver(i)) off[i] = 0;
    const pts = P.map((q, i) => (i > 0 && i < m - 1 ? [q[0] + nrm[i][0] * off[i], q[1] + nrm[i][1] * off[i]] : q));
    // position finale de chaque sommet du tracé : un affluent y arrive pile sur la rivière dessinée
    for (let k = 0; k < ks.length; k++) finalPos.set(ks[k], pts[k * subSteps]);
    const p: any = {
      id: newUniqueId(),
      t: 'riviere',
      pts: pts.map(([x, y]) => [round1(x), round1(y)]),
      wd: wd.map((v) => Math.round(v * 100) / 100),
      w: Math.round((wd[wd.length - 1] / 2.7) * 100) / 100,
      auto: 'river',
      taper: true,
    };
    if (into) p.into = into;
    appState.currentMap.paths.push(p);
    riversMade++;
    if (isMain) mainRivers.push({ p, acc: flow[cells[cells.length - 1]], cells });
    return p;
  };

  const joins: number[] = [], // confluences déjà posées
    joinSearchRadius = Math.round(4 * scale), // rayon de recherche (cases)
    minRiverGap = bigCell * 2.2; // deux rivières tracées ne se longent pas à moins de cette distance (pixels)
  while (queue.length) {
    const it = queue.shift();
    const seq = [it.start],
      pend: { start: number; end: number; at: number }[] = []; // affluents, posés une fois le tracé arrêté
    let cur = it.start,
      lastJoin = -1e9; // rang (dans seq) du dernier affluent reçu
    for (;;) {
      const ks = tributariesOf.get(cur);
      if (!ks || !ks.length) break;
      let main = ks[0];
      for (const k of ks) if (flow[k] > flow[main]) main = k;
      for (const k of ks) {
        // en plaine aussi, un affluent assez abondant rejoint la rivière même sans relief en amont
        if (
          k === main ||
          onSmallIsland(k) ||
          flow[k] < tributaryThreshold ||
          !(comesFromRelief(k, 1 / amountFactor) || flow[k] >= riverThreshold)
        )
          continue;
        // pas de « balai » : de petits affluents trop rapprochés ne sont pas tous gardés
        // « gros » affluent : comparable à la rivière qu'il rejoint (débit au moins 40 % du sien)
        const big = flow[k] >= 0.4 * flow[main];
        if (seq.length - lastJoin < 5 * scale && !big) continue;
        // dans une cuvette comblée (plaine sans pente) l'écoulement calculé rayonne en étoile
        // depuis l'exutoire : seuls les vrais gros affluents y sont gardés
        if (waterLevel[k] - elevation[k] > 0.3 * scale && !big) continue;
        // affluent en Y : il rejoint la rivière une case en aval de la confluence
        const d = flowsTo[cur],
          end = terrainCells[cur] === 'l' || d < 0 || isSea(terrainCells[d]) ? cur : d,
          ex = end % W,
          ey = (end / W) | 0;
        // pas d'éventail : une seule petite confluence par endroit, tous cours d'eau confondus
        if (!big && joins.some((j) => Math.hypot((j % W) - ex, ((j / W) | 0) - ey) < 4 * scale)) continue;
        joins.push(end);
        lastJoin = seq.length;
        pend.push({ start: k, end, at: seq.length - 1 });
      }
      cur = main;
      seq.push(cur);
    }
    seq.reverse(); // source → aval
    const n = seq.length,
      sourceAt = findRiverSource(seq, terrainCells, scale);
    // ce qui reste après une cuvette fermée est trop court pour faire une rivière
    if (sourceAt > 0 && n - sourceAt < MIN_COURSE_CELLS * scale) continue;
    // pas de rivières parallèles : si celle-ci vient longer une rivière déjà tracée (ailleurs qu'à
    // sa confluence), elle la rejoint là où elle s'en approche ; la partie parallèle disparaît
    let itEnd = it.end,
      itMain = it.main,
      cutAt = n - 1;
    for (let s = sourceAt; s < n && toolOptions.mergeCloseRivers !== false; s++) {
      if (n - 1 - s < 3.5 * scale) break; // l'approche finale, c'est la confluence normale
      const c = seq[s];
      if (terrainCells[c] === 'l') continue;
      const x = c % W,
        y = (c / W) | 0,
        [px, py] = cellToPoint(c);
      let tg = -1,
        td = Infinity;
      for (let dy = -joinSearchRadius; dy <= joinSearchRadius; dy++)
        for (let dx = -joinSearchRadius; dx <= joinSearchRadius; dx++) {
          if (dx * dx + dy * dy > joinSearchRadius * joinSearchRadius) continue;
          const j = (y + dy) * W + x + dx;
          if (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue;
          const q = finalPos.get(j);
          if (!q) continue;
          // distance mesurée sur la rivière telle qu'elle est dessinée (méandres compris)
          const d = Math.hypot(q[0] - px, q[1] - py);
          if (d < minRiverGap && d < td) {
            tg = j;
            td = d;
          }
        }
      if (tg < 0) continue;
      cutAt = s;
      itEnd = tg;
      itMain = false;
      break;
    }
    // presque tout le cours longe une autre rivière : on ne la trace pas
    if (cutAt < n - 1 && cutAt - sourceAt < MIN_COURSE_CELLS * scale) continue;
    // ses propres affluents, sur la partie gardée seulement
    for (const q of pend)
      if (n - 1 - q.at <= cutAt && n - 1 - q.at >= sourceAt) {
        keepCells.add(q.end);
        queue.push({ start: q.start, end: q.end, main: false });
      }
    const kept = seq.slice(sourceAt, cutAt + 1);
    // découpe aux lacs : la rivière entre dans le lac et en ressort
    let run: number[] = [];
    const endCh = terrainCells[itEnd],
      toLake = itEnd === it.end && terrainCells[itEnd] === 'l';
    for (let k = 0; k <= kept.length; k++) {
      const c = kept[k];
      if (k < kept.length && terrainCells[c] !== 'l') {
        if (!run.length && k > 0) run.push(kept[k - 1]); // sortie du lac
        run.push(c);
        continue;
      }
      if (run.length) {
        const last = k === kept.length;
        const end = last ? itEnd : c,
          into = last ? (itEnd !== it.end ? undefined : isWater(endCh) ? endCh : toLake ? 'l' : undefined) : 'l';
        emitRiver(run, end, into, itMain && last);
        run = [];
      }
    }
  }
  Object.assign(c, { seaAt, drawScale, subSteps, mainRivers, riversMade });
}

/** 5 bis. Un affluent finit sur la rivière qu'il rejoint, pas à quelques pixels d'elle. */
export function snapTributaries(c: RiverGen) {
  const { cellPx } = c;
  // 5 bis. un affluent finit sur la rivière qu'il rejoint, pas à quelques pixels d'elle
  const generatedRivers = appState.currentMap.paths.filter((p) => p.auto === 'river');
  for (const p of generatedRivers) {
    if (p.into) continue;
    const e = p.pts[p.pts.length - 1];
    let best: number[] = null,
      bd = Infinity;
    for (const q of generatedRivers) {
      if (q === p) continue;
      for (let k = 1; k < q.pts.length; k++) {
        const a = q.pts[k - 1],
          b = q.pts[k],
          vx = b[0] - a[0],
          vy = b[1] - a[1],
          l2 = vx * vx + vy * vy || 1,
          t = Math.max(0, Math.min(1, ((e[0] - a[0]) * vx + (e[1] - a[1]) * vy) / l2)),
          px = a[0] + vx * t,
          py = a[1] + vy * t,
          d = Math.hypot(e[0] - px, e[1] - py);
        if (d < bd) {
          bd = d;
          best = [px, py];
        }
      }
    }
    if (best && bd > 1 && bd < 4 * cellPx) p.pts[p.pts.length - 1] = [round1(best[0]), round1(best[1])];
  }
}
