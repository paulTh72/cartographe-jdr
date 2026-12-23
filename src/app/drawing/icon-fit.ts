/**
 * icon-fit
 * Certaines icônes de la carte du monde montent plus haut que leur rayon (tours, falaises, bannières) : pour les
 * montrer entières dans une case (vignette, légende), on les réduit et on les descend.
 */

/** Ce qu'une icône occupe au-dessus et au-dessous de son centre ; absent pour celles qui tiennent dans leur rayon. */
interface IconReach {
  above?: number;
  below?: number;
}

/**
 * Échelle et décalage vertical du centre pour montrer une icône entière dans une case de hauteur `boxHeight`.
 * Null pour les icônes qui tiennent dans leur rayon.
 */
export function fitTallIconInBox({ above, below }: IconReach, boxHeight: number, largestScale: number) {
  if (above === undefined || below === undefined) return null;
  const scale = Math.min(largestScale, boxHeight / (above + below));
  return { scale, centerOffset: ((above - below) / 2) * scale };
}
