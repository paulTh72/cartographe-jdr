/**
 * world-generator.service
 * Génération procédurale d’un monde.
 */
import { applyClimate, riverMask } from './climate.js';
import { INK } from '../../core/constants.js';
import { appState } from '../../core/state.js';
import { fractalNoise, pickRandom, round1, shuffle, newUniqueId } from '../../core/utils/math.util.js';
import { newMap } from '../../models/map.model.js';
import { NEIGHBORS_8, isWater } from '../../models/terrain.model.js';
import { nameWithDe, randomName } from '../names.service.js';
import { autoRivers, withTemporaryMap } from '../rivers.service.js';
import { autoRoads } from '../roads.service.js';
import { autoDepths } from '../sea.service.js';

/**
 * Petites eaux enclavées : une flaque de quelques cases devient de la terre, une mare plus
 * grande devient un lac. Sinon les rivières les prennent pour la mer et semblent finir au
 * milieu des terres, dans une eau à peine visible.
 */
function inlandWaters(C: string[], E: Float32Array, W: number, H: number, f: number) {
  const seen = new Uint8Array(W * H);
  for (let s = 0; s < W * H; s++) {
    if (seen[s] || !isWater(C[s])) continue;
    const q = [s];
    seen[s] = 1;
    let edge = false;
    for (let h = 0; h < q.length; h++) {
      const i = q[h],
        x = i % W,
        y = (i / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
      for (const [dx, dy] of NEIGHBORS_8) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!seen[j] && isWater(C[j])) {
          seen[j] = 1;
          q.push(j);
        }
      }
    }
    if (edge || q.length >= 12 * f * f) continue;
    const fill = q.length < 3 * f * f;
    for (const i of q) {
      C[i] = fill ? 'p' : 'l';
      if (fill) E[i] = 0.52;
    }
    // la plage d'une flaque comblée redevient de la prairie
    if (fill)
      for (const i of q) {
        const x = i % W,
          y = (i / W) | 0;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx,
              ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H || C[ny * W + nx] !== 'b') continue;
            let wet = false;
            for (let ey = -2; ey <= 2 && !wet; ey++)
              for (let ex = -2; ex <= 2; ex++) {
                const bx = nx + ex,
                  by = ny + ey;
                if (bx >= 0 && by >= 0 && bx < W && by < H && isWater(C[by * W + bx])) {
                  wet = true;
                  break;
                }
              }
            if (!wet) C[ny * W + nx] = 'p';
          }
      }
  }
}

export function genWorld(W, H, cs) {
  cs = cs || 8;
  const pCS = appState.cellSize;
  appState.cellSize = cs;
  const f = 16 / cs,
    m = newMap('world', W, H, '', cs),
    sd = (Math.random() * 1e5) | 0,
    E = new Float32Array(W * H),
    C = m.cells,
    R0 = Math.random,
    O = m.objs,
    P = m.paths;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        dx = (x / W - 0.5) * 2,
        dy = (y / H - 0.5) * 2,
        d = Math.hypot(dx * 0.9, dy),
        X = x / f,
        Y = y / f;
      const e = fractalNoise(X / 15, Y / 15, sd) + 0.13 - 0.46 * d * d;
      E[i] = e;
      // la terre reçoit son biome plus bas, une fois les rivières creusées
      C[i] = e < 0.44 ? 'o' : e < 0.5 ? 'e' : e < 0.515 ? 'b' : 'p';
    }
  inlandWaters(C, E, W, H, f);
  const kingdom = randomName(R0() < 0.4 ? 3 : 2);
  m.name = 'Royaume ' + nameWithDe(kingdom);
  const ctr = (x, y) => [round1((x + 0.5) * appState.cellSize), round1((y + 0.5) * appState.cellSize)];
  const srcs = [];
  for (let i = 0; i < W * H; i++) if (!isWater(C[i]) && E[i] > 0.65 && R0() < 0.04 / (f * f)) srcs.push(i);
  shuffle(srcs);
  let nr = 0;
  for (const s0 of srcs) {
    if (nr >= Math.round((W * H) / 1000 / (f * f))) break;
    let i = s0;
    const seen = new Set([i]),
      path = [i];
    let ok = false;
    for (let k = 0; k < 160 * f; k++) {
      const x = i % W,
        y = (i / W) | 0;
      let best = -1,
        bv = 1e9;
      for (const [dx, dy] of NEIGHBORS_8) {
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (seen.has(j)) continue;
        const v = E[j] + R0() * 0.012;
        if (v < bv) {
          bv = v;
          best = j;
        }
      }
      if (best < 0 || bv > E[i] + 0.004) break;
      seen.add(best);
      path.push(best);
      i = best;
      if (isWater(C[i])) {
        ok = true;
        break;
      }
    }
    if (
      ok &&
      path.length >= 6 * f &&
      !P.some((p) =>
        p.pts.some((q) => Math.hypot(q[0] - ((s0 % W) + 0.5) * appState.cellSize, q[1] - (((s0 / W) | 0) + 0.5) * appState.cellSize) < 48),
      )
    ) {
      const pts = path
        .filter((j, k) => k % f === 0 || k === path.length - 1)
        .map((j) => {
          const [x, y] = ctr(j % W, (j / W) | 0);
          return [round1(x + (R0() - 0.5) * 5), round1(y + (R0() - 0.5) * 5)];
        });
      P.push({ id: newUniqueId(), t: 'riviere', pts, w: path.length > 18 * f ? 1.25 : 1 });
      nr++;
    }
  }
  // biomes selon le climat (une seconde passe, plus bas, tient compte des rivières définitives)
  applyClimate({ C, E, W, H, f, sd, keepBeach: true });
  const land = [],
    mg = 3 * f;
  for (let y = mg; y < H - mg; y++)
    for (let x = mg; x < W - mg; x++) if ('pftbh'.includes(C[y * W + x])) land.push([x, y]);
  shuffle(land);
  const placed = [],
    far = (x, y, d) => placed.every((p) => Math.hypot(p[0] - x, p[1] - y) >= d * f);
  const coastal = (x, y) => {
    for (let dy = -f; dy <= f; dy++)
      for (let dx = -f; dx <= f; dx++) if (isWater(C[(y + dy) * W + x + dx])) return true;
    return false;
  };
  const add = (t, x, y, label, s?) => {
    const [px, py] = ctr(x, y);
    O.push({ id: newUniqueId(), t, x: px, y: py, r: 0, s: s || 1, v: R0(), label: label || '' });
    placed.push([x, y]);
  };
  const take = (n, dist, filter, fn) => {
    let c = 0;
    for (const [x, y] of land) {
      if (c >= n) break;
      if (!filter(x, y) || !far(x, y, dist)) continue;
      fn(x, y);
      c++;
    }
  };
  const A = (W * H) / (f * f);
  const cap = [...land]
    .filter(([x, y]) => C[y * W + x] !== 'b' && !coastal(x, y))
    .sort((a, b) => Math.hypot(a[0] - W / 2, a[1] - H / 2) - Math.hypot(b[0] - W / 2, b[1] - H / 2))[
    Math.floor(R0() * 8)
  ];
  const towns = [];
  if (cap) {
    add('capitale', cap[0], cap[1], randomName(2), 1.05);
    towns.push(cap);
  }
  take(
    Math.round(A / 1500),
    11,
    (x, y) => C[y * W + x] !== 'b',
    (x, y) => {
      add('ville', x, y, randomName(2));
      towns.push([x, y]);
      if (coastal(x, y)) {
        for (const [dx, dy] of [
          [2, 0],
          [-2, 0],
          [0, 2],
          [0, -2],
          [2, 2],
          [-2, -2],
          [3, 0],
          [-3, 0],
        ]) {
          const nx = x + dx * f,
            ny = y + dy * f;
          if (nx > 1 && ny > 1 && nx < W - 2 && ny < H - 2 && isWater(C[ny * W + nx])) {
            const [px, py] = ctr(nx, ny);
            O.push({ id: newUniqueId(), t: 'navire', x: px, y: py, r: 0, s: 0.75, v: R0(), label: '' });
            break;
          }
        }
      }
    },
  );
  const vill = [];
  take(
    Math.round(A / 700),
    6,
    (x, y) => 'pfb'.includes(C[y * W + x]),
    (x, y) => {
      add('village', x, y, randomName(2));
      vill.push([x, y]);
    },
  );
  take(
    2,
    6,
    (x, y) => C[y * W + x] === 'h',
    (x, y) => add('chateau', x, y, 'Fort ' + randomName(2)),
  );
  take(
    2,
    6,
    (x, y) => 'hf'.includes(C[y * W + x]),
    (x, y) => add('ruine', x, y, 'Ruines ' + nameWithDe(randomName(2))),
  );
  take(
    1,
    5,
    (x, y) => 'pf'.includes(C[y * W + x]),
    (x, y) => add('tour', x, y, 'Tour ' + nameWithDe(randomName(2))),
  );
  take(
    1,
    5,
    (x, y) => NEIGHBORS_8.some(([dx, dy]) => C[(y + dy * f) * W + x + dx * f] === 'm'),
    (x, y) => add('grotte', x, y, 'Antre ' + nameWithDe(randomName(2))),
  );
  take(
    1,
    6,
    (x, y) => 'ph'.includes(C[y * W + x]),
    (x, y) => add('temple', x, y, 'Temple ' + nameWithDe(randomName(2))),
  );
  take(
    1,
    5,
    (x, y) => C[y * W + x] === 'f',
    (x, y) => add('camp', x, y, ''),
  );
  const road = (a, b, t) => {
    const [ax, ay] = ctr(a[0], a[1]),
      [bx, by] = ctr(b[0], b[1]),
      L = Math.hypot(bx - ax, by - ay) || 1,
      n = Math.max(2, Math.round(L / 48)),
      nx = -(by - ay) / L,
      ny = (bx - ax) / L,
      amp = (R0() - 0.5) * L * 0.18,
      pts = [];
    for (let i = 0; i <= n; i++) {
      const t2 = i / n,
        o = Math.sin(t2 * Math.PI) * amp + (i && i < n ? (R0() - 0.5) * 13 : 0);
      pts.push([round1(ax + (bx - ax) * t2 + nx * o), round1(ay + (by - ay) * t2 + ny * o)]);
    }
    P.push({ id: newUniqueId(), t, pts, w: 1, auto: true });
  };
  if (cap) for (const t of towns.slice(1)) road(cap, t, 'route');
  for (const v of vill) {
    let best = null,
      bd = 1e9;
    for (const t of towns) {
      const d = Math.hypot(t[0] - v[0], t[1] - v[1]);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    if (best && bd < W * 0.45) road(v, best, 'chemin');
  }
  const T = (text, x, y, size, font, col?) =>
    O.push({ id: newUniqueId(), t: 'text', x: round1(x), y: round1(y), r: 0, text, size, font, col: col || INK });
  const Wc = W / f;
  let sx = 0,
    sy = 0,
    n = 0;
  for (const [x, y] of land) {
    sx += x;
    sy += y;
    n++;
  }
  if (n)
    T(
      kingdom.toUpperCase(),
      (sx / n + 0.5) * appState.cellSize,
      (sy / n - 4 * f) * appState.cellSize,
      Math.round(Wc / 3.4),
      'titre',
      '#5a2a22',
    );
  const dist = new Int32Array(W * H).fill(-1),
    q = [];
  for (let i = 0; i < W * H; i++)
    if (!isWater(C[i])) {
      dist[i] = 0;
      q.push(i);
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (dist[j] < 0) {
        dist[j] = dist[i] + 1;
        q.push(j);
      }
    }
  }
  let bi = -1,
    bv = 0;
  for (let y = 4 * f; y < H - 4 * f; y++)
    for (let x = 8 * f; x < W - 8 * f; x++) {
      const i = y * W + x;
      if (isWater(C[i]) && dist[i] > bv) {
        bv = dist[i];
        bi = i;
      }
    }
  if (bi >= 0 && bv > 3 * f)
    T(
      'Mer ' + nameWithDe(randomName(2)),
      ((bi % W) + 0.5) * appState.cellSize,
      (((bi / W) | 0) + 0.5) * appState.cellSize,
      Math.round(Wc / 4.5),
      'plume',
      '#284f7a',
    );
  const mc = [];
  for (let i = W * f + f; i < W * H - W * f - f; i++)
    if (C[i] === 'm' && NEIGHBORS_8.filter(([dx, dy]) => C[i + dy * W * f + dx * f] === 'm').length > 4) mc.push(i);
  if (mc.length) {
    const i = pickRandom(mc);
    T('Monts ' + randomName(2), ((i % W) + 0.5) * appState.cellSize, (((i / W) | 0) + 0.5) * appState.cellSize + 35, 15, 'plume');
    // nom de chaîne : il disparaît si ses montagnes sont effacées
    O[O.length - 1].auto = 'range';
  }
  const fc = [];
  for (let i = W * f + f; i < W * H - W * f - f; i++)
    if (C[i] === 'f' && NEIGHBORS_8.every(([dx, dy]) => C[i + dy * W * f + dx * f] === 'f')) fc.push(i);
  if (fc.length) {
    const i = pickRandom(fc);
    T('Forêt ' + nameWithDe(randomName(2)), ((i % W) + 0.5) * appState.cellSize, (((i / W) | 0) + 0.5) * appState.cellSize, 14, 'plume');
  }
  O.push({ id: newUniqueId(), t: 'rose', x: W * appState.cellSize - 96, y: H * appState.cellSize - 96, r: 0, s: 0.9, v: 0.5, label: '' });
  withTemporaryMap(m, () => {
    appState.currentMap.paths = appState.currentMap.paths.filter((p) => !['riviere', 'route', 'chemin'].includes(p.t));
    autoRivers(true);
    // vallées : les rivières creusent le relief et humidifient leurs rives
    const rm = riverMask(appState.currentMap.paths, W, H, cs);
    for (let i = 0; i < W * H; i++) {
      if (!rm[i]) continue;
      const x = i % W,
        y = (i / W) | 0;
      for (let dy = -f; dy <= f; dy++)
        for (let dx = -f; dx <= f; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (!isWater(C[j])) E[j] = Math.max(0.52, E[j] - (dx || dy ? 0.025 : 0.05));
        }
    }
    applyClimate({ C, E, W, H, f, sd, river: rm, keepBeach: true });
    // le marais d'embouchure posé par les rivières survit à la seconde passe de climat
    for (const p of appState.currentMap.paths)
      if (p.auto === 'river' && Array.isArray(p.marsh))
        for (const e of p.marsh)
          if (!isWater(C[e[0]]) && C[e[0]] !== 'b') {
            e[1] = C[e[0]];
            C[e[0]] = 'w';
          }
    autoRoads(true);
  });
  // fonds marins : haute mer et abysses au large
  autoDepths(C, W, H, cs, sd + 7);
  appState.cellSize = pCS;
  return m;
}
