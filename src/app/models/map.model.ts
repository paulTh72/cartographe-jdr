/**
 * map.model
 * Modèle de carte : création, sérialisation et validation.
 */
import { STYLES } from './style.model.js';
import { newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { CULTURES } from './culture.model.js';
import { DECORATIONS } from './deco.model.js';
import { ANNOTATION_COLORS } from './editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from './path.model.js';
import { RCODES, REALM_COLORS } from './realm.model.js';
import { DISTRICTS, CITY_TERRAINS, WORLD_TERRAINS } from './terrain.model.js';

/** Une carte (monde ou ville) telle qu'elle vit en mémoire. */
export interface MapData {
  id: string;
  name: string;
  kind: 'world' | 'city';
  w: number;
  h: number;
  cs: number;
  /** Une lettre de terrain par case. */
  cells: string[];
  /** Quartiers (cartes de ville) : un code par case. */
  dist: string[] | null;
  objs: any[];
  paths: any[];
  deco?: any[];
  zones?: any[];
  notes?: any[];
  realm?: string[];
  realms?: any[];
  culture?: string;
  parent?: string;
  dscale?: number;
  shade?: boolean;
  lay?: any;
  sample?: boolean;
  /** Versions enregistrées de la carte (voir services/versions.service.ts). */
  versions?: { id: string; name: string; at: number; data: string }[];
  /** Style de rendu (voir models/style.model.ts) ; aquarelle par défaut. */
  style?: string;
  /** Icônes des lieux : illustrées ('') ou en blason ('blason'). */
  icons?: string;
  /** Hauteur des montagnes : selon la chaîne ('') ou uniforme ('plat'). */
  relief?: string;
  created: number;
  updated: number;
  [key: string]: any;
}

export function newMap(kind, W, H, name, cs?): MapData {
  const now = Date.now();
  return {
    id: 'map-' + now.toString(36) + newUniqueId().slice(0, 5),
    name,
    kind,
    w: W,
    h: H,
    cs: kind === 'world' ? cs || 16 : 16,
    cells: Array(W * H).fill(kind === 'world' ? 'o' : 'g'),
    dist: kind === 'city' ? Array(W * H).fill('0') : null,
    objs: [],
    paths: [],
    created: now,
    updated: now,
  };
}

export const toPlain = (m) => ({
  id: m.id,
  parent: m.parent || '',
  name: m.name,
  kind: m.kind,
  w: m.w,
  h: m.h,
  cs: m.cs || 16,
  cells: m.cells.join(''),
  dist: m.dist ? m.dist.join('') : '',
  objs: m.objs,
  paths: m.paths,
  deco: m.deco || [],
  zones: m.zones || [],
  dscale: m.dscale || 1,
  realm: m.realm ? m.realm.join('') : '',
  realms: m.realms || [],
  notes: m.notes || [],
  culture: m.culture || '',
  shade: m.shade !== false,
  lay: m.lay || null,
  style: m.style || '',
  icons: m.icons || '',
  relief: m.relief || '',
  versions: m.versions || [],
  created: m.created || 0,
  updated: m.updated || 0,
  sample: !!m.sample,
});

export function fromPlain(d) {
  if (!d || (d.kind !== 'world' && d.kind !== 'city')) return null;
  const W = d.w | 0,
    H = d.h | 0;
  if (W < 8 || H < 8 || W > 400 || H > 400 || typeof d.cells !== 'string' || d.cells.length !== W * H)
    return null;
  const T = d.kind === 'world' ? WORLD_TERRAINS : CITY_TERRAINS;
  const cells = [...d.cells].map((ch) => (T[ch] ? ch : d.kind === 'world' ? 'o' : 'g'));
  const dist =
    d.kind === 'city'
      ? typeof d.dist === 'string' && d.dist.length === W * H
        ? [...d.dist].map((ch) => (DISTRICTS[ch] ? ch : '0'))
        : Array(W * H).fill('0')
      : null;
  const objs = (Array.isArray(d.objs) ? d.objs : [])
    .filter((o) => o && typeof o.x === 'number' && typeof o.y === 'number' && (o.t === 'text' || assetDefinition(o.t)))
    .map((o) => ({
      ...o,
      id: String(o.id || newUniqueId()),
      label: typeof o.label === 'string' ? o.label : '',
      note: typeof o.note === 'string' ? o.note : '',
      link: typeof o.link === 'string' ? o.link : '',
      text: typeof o.text === 'string' ? o.text : '',
    }));
  const paths = (Array.isArray(d.paths) ? d.paths : []).filter(
    (p) =>
      p &&
      Array.isArray(p.pts) &&
      p.pts.length > 1 &&
      (WORLD_PATH_TYPES[p.t] || CITY_PATH_TYPES[p.t]) &&
      p.pts.every((q) => Array.isArray(q) && typeof q[0] === 'number' && typeof q[1] === 'number'),
  );
  const deco = (Array.isArray(d.deco) ? d.deco : [])
    .filter((q) => Array.isArray(q) && DECORATIONS[q[0]] && typeof q[1] === 'number' && typeof q[2] === 'number')
    .slice(0, 8000);
  const zones = (Array.isArray(d.zones) ? d.zones : [])
    .filter(
      (z) =>
        z &&
        typeof z.link === 'string' &&
        Array.isArray(z.rect) &&
        z.rect.length === 4 &&
        z.rect.every((v) => typeof v === 'number'),
    )
    .map((z) => ({
      id: String(z.id || newUniqueId()),
      link: z.link,
      rect: z.rect,
      name: String(z.name || 'Région').slice(0, 80),
    }));
  const realm =
      typeof d.realm === 'string' && d.realm.length === W * H
        ? [...d.realm].map((ch) => (ch === '0' || RCODES.includes(ch) ? ch : '0'))
        : null,
    realms = (Array.isArray(d.realms) ? d.realms : [])
      .filter((r) => r && RCODES.includes(r.c))
      .map((r) => ({
        c: r.c,
        name: String(r.name || 'Royaume').slice(0, 50),
        col: /^#[0-9a-f]{6}$/i.test(r.col) ? r.col : REALM_COLORS[0],
        cul: CULTURES[r.cul] ? r.cul : 'generique',
      })),
    notes = (Array.isArray(d.notes) ? d.notes : [])
      .filter((n) => n && ['arrow', 'zone', 'circle', 'note'].includes(n.t))
      .map((n) => ({
        ...n,
        col: /^#[0-9a-f]{6}$/i.test(n.col) ? n.col : ANNOTATION_COLORS[0],
        text: typeof n.text === 'string' ? n.text.slice(0, 140) : '',
      }))
      .filter((n) =>
        n.t === 'circle' || n.t === 'note'
          ? typeof n.x === 'number' && typeof n.y === 'number'
          : Array.isArray(n.pts) && n.pts.every((q) => Array.isArray(q) && typeof q[0] === 'number'),
      );
  return {
    realm,
    realms,
    notes,
    culture: CULTURES[d.culture] ? d.culture : '',
    dscale: Math.max(1, Math.min(3, +d.dscale || 1)),
    zones,
    deco,
    shade: d.shade !== false,
    lay: d.lay && typeof d.lay === 'object' ? d.lay : null,
    parent: typeof d.parent === 'string' ? d.parent : '',
    id: String(d.id || 'map-' + newUniqueId()),
    name: String(d.name || 'Sans titre').slice(0, 80),
    kind: d.kind,
    w: W,
    h: H,
    cs: d.kind === 'world' && +d.cs === 8 ? 8 : 16,
    cells,
    dist,
    objs,
    paths,
    created: +d.created || Date.now(),
    updated: +d.updated || Date.now(),
    sample: !!d.sample,
    style: STYLES[d.style] ? d.style : '',
    icons: d.icons === 'blason' ? 'blason' : '',
    relief: d.relief === 'plat' ? 'plat' : '',
    versions: (Array.isArray(d.versions) ? d.versions : [])
      .filter((v) => v && typeof v.data === 'string')
      .slice(0, 12)
      .map((v) => ({ id: String(v.id || newUniqueId()), name: String(v.name || 'Version').slice(0, 60), at: +v.at || 0, data: v.data })),
  };
}

/** Sérialisation pour l'historique Annuler / Rétablir (sans les versions, trop lourdes). */
export const serializeForHistory = (m) => JSON.stringify({ ...toPlain(m), versions: [] });
