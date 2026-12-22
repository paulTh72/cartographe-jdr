/**
 * city-wall-gaps
 * Une enceinte s'ouvre souvent là où passe une rivière, au bord de la mer, devant un ravin ou par une brèche.
 * Ce fichier retrouve ces ouvertures, pour que le pot de peinture distingue quand même le dedans du dehors.
 * On relie de proche en proche les bouts de muraille les plus voisins, jusqu'à refermer l'enceinte.
 */

/** Une enceinte se referme sur elle-même si l'ouverture est plus courte que cette part de sa longueur. */
const LARGEST_OPENING_SHARE = 0.7;

/** Une ouverture : la ligne droite qui la ferme, du bout d'une muraille à l'autre. */
export type WallGap = [start: number[], end: number[]];

/** Des morceaux de muraille mis bout à bout : leurs deux extrémités et leur longueur totale. */
interface WallChain {
  ends: number[][];
  length: number;
}

/** Une façon de relier deux bouts : les deux suites de murailles (ou deux fois la même) et le bout de chacune. */
interface GapCandidate {
  chains: [WallChain, WallChain];
  endIndexes: [number, number];
  distance: number;
}

const distanceBetween = ([x1, y1]: number[], [x2, y2]: number[]) => Math.hypot(x1 - x2, y1 - y2);

/** Les ouvertures entre des morceaux de muraille, de la plus étroite à la plus large. */
export function findWallGaps(walls: number[][][]): WallGap[] {
  const chains = walls.filter((points) => points.length > 1).map(chainOf),
    gaps: WallGap[] = [];
  for (let gap = narrowestGap(chains); gap; gap = narrowestGap(chains)) {
    const [first, second] = gap.chains,
      [firstEnd, secondEnd] = gap.endIndexes;
    gaps.push([first.ends[firstEnd], second.ends[secondEnd]]);
    chains.splice(chains.indexOf(first), 1);
    // une enceinte refermée n'a plus de bout libre : elle sort de la liste
    if (first === second) continue;
    chains.splice(chains.indexOf(second), 1, {
      ends: [first.ends[1 - firstEnd], second.ends[1 - secondEnd]],
      length: first.length + second.length + gap.distance,
    });
  }
  return gaps;
}

function chainOf(points: number[][]): WallChain {
  const length = points.slice(1).reduce((sum, point, i) => sum + distanceBetween(points[i], point), 0);
  return { ends: [points[0], points[points.length - 1]], length };
}

/** L'ouverture la plus étroite qu'on peut encore fermer. */
function narrowestGap(chains: WallChain[]): GapCandidate | null {
  let narrowest: GapCandidate | null = null;
  chains.forEach((first, i) => {
    for (const second of chains.slice(i))
      for (const candidate of gapCandidates(first, second))
        if (!narrowest || candidate.distance < narrowest.distance) narrowest = candidate;
  });
  return narrowest;
}

/** Les façons de relier deux suites de murailles, sans les ouvertures trop larges pour en être une. */
function gapCandidates(first: WallChain, second: WallChain): GapCandidate[] {
  const isSameChain = first === second,
    endPairs: [number, number][] = isSameChain
      ? [[0, 1]]
      : [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ],
    largestGap = isSameChain ? first.length * LARGEST_OPENING_SHARE : first.length + second.length;
  return endPairs
    .map(
      (endIndexes): GapCandidate => ({
        chains: [first, second],
        endIndexes,
        distance: distanceBetween(first.ends[endIndexes[0]], second.ends[endIndexes[1]]),
      }),
    )
    .filter(({ distance }) => distance < largestGap);
}
