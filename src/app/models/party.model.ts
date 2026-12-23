/**
 * party.model
 * Le groupe de joueurs sur la carte : son pion, l'aspect de son chemin, et tout ce qu'il a parcouru.
 */

/** Les pions, dans l'ordre du panneau. Ces valeurs sont enregistrées dans les cartes : ne jamais les changer. */
export const PARTY_TOKENS = {
  compagnie: 'La compagnie',
  cavalier: 'Le cavalier',
  chariot: 'Le chariot',
  etendard: 'L’étendard',
  piece: 'La pièce de jeu',
} as const;

/** Les aspects du chemin, dans l'ordre du panneau. Enregistrés dans les cartes : ne jamais les changer. */
export const PARTY_TRAILS = {
  pas: 'Pas et feux de camp',
  tirets: 'Tirets et croix',
  sabots: 'Sabots et tentes',
  fil: 'Fil cousu et épingles',
  cailloux: 'Cailloux et cairns',
} as const;

/** Les façons de voyager : ce sont les durées de la règle de voyage. Enregistrées elles aussi. */
export const PARTY_TRANSPORTS = { pied: 'À pied', cheval: 'À cheval', chariot: 'En chariot' } as const;

export type PartyToken = keyof typeof PARTY_TOKENS;
export type PartyTrail = keyof typeof PARTY_TRAILS;
export type PartyTransport = keyof typeof PARTY_TRANSPORTS;

/** Un point du chemin : x, y, puis 1 si le groupe s'y est arrêté (une étape), 0 s'il n'a fait qu'y passer. */
export type PartyPoint = [number, number, 0 | 1];

/** Le groupe d'une carte. */
export interface MapParty {
  token: PartyToken;
  trail: PartyTrail;
  transport: PartyTransport;
  /** Le chemin depuis le départ ; le pion est sur le dernier point, qui est toujours une étape. */
  course: PartyPoint[];
  /** Le brouillard se lève-t-il autour du pion quand il avance ? */
  liftsFog: boolean;
  /** Rayon levé autour du pion, en cases. */
  fogRadius: number;
}

/** Rayon levé autour du pion, en cases : le plus petit, le plus grand et celui du départ. */
export const PARTY_FOG_RADIUS = { smallest: 1, largest: 15, initial: 4 };

const isKeyOf = <T extends object>(names: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.hasOwn(names, key);

export const isPartyToken = (key: unknown): key is PartyToken => isKeyOf(PARTY_TOKENS, key);
export const isPartyTrail = (key: unknown): key is PartyTrail => isKeyOf(PARTY_TRAILS, key);
export const isPartyTransport = (key: unknown): key is PartyTransport => isKeyOf(PARTY_TRANSPORTS, key);

/** Un groupe qui vient d'être posé en (x, y). */
export const newParty = (x: number, y: number): MapParty => ({
  token: 'compagnie',
  trail: 'pas',
  transport: 'pied',
  course: [[x, y, 1]],
  liftsFog: false,
  fogRadius: PARTY_FOG_RADIUS.initial,
});

/** Relit un point enregistré ; `null` s'il est abîmé. */
function readPoint(point: unknown): PartyPoint | null {
  if (!Array.isArray(point) || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
  return [point[0], point[1], point[2] ? 1 : 0];
}

/** Relit un groupe enregistré ; `undefined` s'il n'y en a pas ou s'il n'a plus aucun point lisible. */
export function readParty(plain: unknown): MapParty | undefined {
  if (!plain || typeof plain !== 'object') return undefined;
  const { token, trail, transport, course, liftsFog, fogRadius } = plain as Partial<Record<keyof MapParty, unknown>>,
    points = (Array.isArray(course) ? course : []).map(readPoint).filter((point) => point !== null);
  if (!points.length) return undefined;
  points[points.length - 1][2] = 1;
  const { smallest, largest, initial } = PARTY_FOG_RADIUS,
    party = newParty(0, 0);
  return {
    token: isPartyToken(token) ? token : party.token,
    trail: isPartyTrail(trail) ? trail : party.trail,
    transport: isPartyTransport(transport) ? transport : party.transport,
    course: points,
    liftsFog: liftsFog === true,
    fogRadius: Math.max(smallest, Math.min(largest, Number(fogRadius) || initial)),
  };
}
