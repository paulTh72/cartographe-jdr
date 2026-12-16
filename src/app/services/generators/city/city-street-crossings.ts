/**
 * city-street-crossings
 * Le même test pour toutes les rues, ruelles et venelles d'une ville : un nouveau pas de rue coupe-t-il
 * une rue déjà tracée ? Si oui, la rue s'arrête sur elle (carrefour en T) au lieu de passer dessus.
 */

/** Un pas qui commence à moins de cette distance d'une rue ne la « coupe » pas : il en part. */
const START_TOLERANCE = 3;

/** Le point où le segment a–b coupe le segment c–d, ou null. */
function segmentCrossing(a: number[], b: number[], c: number[], d: number[]): number[] | null {
  const abX = b[0] - a[0],
    abY = b[1] - a[1],
    cdX = d[0] - c[0],
    cdY = d[1] - c[1],
    denominator = abX * cdY - abY * cdX;
  if (!denominator) return null;
  const alongAb = ((c[0] - a[0]) * cdY - (c[1] - a[1]) * cdX) / denominator,
    alongCd = ((c[0] - a[0]) * abY - (c[1] - a[1]) * abX) / denominator;
  if (alongAb <= 0 || alongAb > 1 || alongCd < 0 || alongCd > 1) return null;
  return [a[0] + abX * alongAb, a[1] + abY * alongAb];
}

/**
 * Le premier point où le pas de `from` à `to` coupe l'une des lignes (les plus proches de `from` d'abord),
 * ou null. Un croisement à moins de START_TOLERANCE de `from` ne compte pas : la rue part de là.
 */
export function findFirstCrossing(from: number[], to: number[], lines: number[][][]): number[] | null {
  let best: number[] | null = null,
    bestDistance = Infinity;
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const crossing = segmentCrossing(from, to, line[i - 1], line[i]);
      if (!crossing) continue;
      const distance = Math.hypot(crossing[0] - from[0], crossing[1] - from[1]);
      if (distance > START_TOLERANCE && distance < bestDistance) {
        best = crossing;
        bestDistance = distance;
      }
    }
  return best;
}
