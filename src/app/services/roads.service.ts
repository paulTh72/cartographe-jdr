/**
 * roads.service
 * Réseau de routes automatique : quels lieux relier entre eux. Le tracé de chaque liaison est dans road-tracing.
 */
import { appState } from '../core/state.js';
import { TOWN_RANK } from '../models/asset.model.js';
import { generateInfrastructure } from './placement.service.js';
import { startRoadNetwork, traceRoadLink } from './road-tracing.service.js';
import { linkRoadlessSettlements } from './roadless-settlements.service.js';
import type { MapItem } from '../models/map.model.js';
import { toast } from '../shared/toast.service.js';
import { toolOptions } from '../models/editor.model.js';
import { windAutomaticRoads } from './road-windiness.service.js';

/** Relie les lieux habités de la carte par des routes et des chemins ; remplace les routes automatiques déjà tracées. */
export function autoRoads(quiet) {
  const S = appState.currentMap.objs.filter((o) => TOWN_RANK[o.t] !== undefined);
  if (S.length < 2) {
    if (!quiet) toast("Posez d'abord au moins deux lieux habités");
    return false;
  }
  appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== true);
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const edges = [],
    keys = new Set(),
    addE = (a, b, t) => {
      const k = [a.id, b.id].sort().join('|');
      if (a === b || keys.has(k)) return;
      keys.add(k);
      edges.push([a, b, t]);
    };
  const towns = S.filter((o) => TOWN_RANK[o.t] >= 2);
  if (towns.length > 1) {
    const inT = [towns[0]],
      rest = towns.slice(1);
    while (rest.length) {
      let best = null,
        bd = 1e18,
        bi = -1;
      for (const a of inT)
        rest.forEach((b, i) => {
          const x = d(a, b);
          if (x < bd) {
            bd = x;
            best = [a, b];
            bi = i;
          }
        });
      addE(best[0], best[1], 'route');
      inT.push(rest.splice(bi, 1)[0]);
    }
    for (const a of towns) {
      const s2 = towns.filter((b) => b !== a).sort((x, y) => d(a, x) - d(a, y));
      if (s2[1] && d(a, s2[1]) < d(a, s2[0]) * 1.5) addE(a, s2[1], 'route');
    }
  }
  for (const o of S.filter((o) => TOWN_RANK[o.t] < 2)) {
    const cand = S.filter((b) => b !== o && TOWN_RANK[b.t] > TOWN_RANK[o.t]),
      pool = cand.length ? cand : S.filter((b) => b !== o);
    let best = null,
      bd = 1e18;
    for (const b of pool) {
      const x = d(o, b);
      if (x < bd) {
        bd = x;
        best = b;
      }
    }
    if (best) addE(o, best, 'chemin');
  }
  edges.sort(
    (a, b) => (a[2] === 'route' ? 0 : 1) - (b[2] === 'route' ? 0 : 1) || d(a[0], a[1]) - d(b[0], b[1]),
  );
  const network = startRoadNetwork((path) => path.auto === true);
  const linkedPlaces = new Set<MapItem>();
  let made = 0,
    skip = 0;
  for (const [a, b, t] of edges) {
    const link = traceRoadLink(network, a, b, t);
    if (link.kind === 'impossible') {
      skip++;
      continue;
    }
    linkedPlaces.add(a).add(b);
    if (link.newRoads.length) made++;
  }
  made += linkRoadlessSettlements(network, S, linkedPlaces);
  // après le réseau entier : les routes déjà raccordées les unes aux autres gardent leurs carrefours
  windAutomaticRoads(toolOptions.roadWindiness);
  generateInfrastructure('pont', true);
  if (!quiet)
    toast(
      made +
        ' liaison' +
        (made > 1 ? 's tracées' : ' tracée') +
        (skip ? ` · ${skip} liaison${skip > 1 ? 's' : ''} impossible${skip > 1 ? 's' : ''} (mer)` : ''),
    );
  return made > 0;
}
