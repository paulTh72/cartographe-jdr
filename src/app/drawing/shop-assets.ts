/**
 * shop-assets
 * Commerces et artisans des plans de ville : enseignes à poser sur la carte, avec l'objet du métier. L'enseigne reste
 * toujours droite, même tournée, et son dessin est propre à chaque style de carte (dossier `trade-signs/`).
 */
import type { MapItem } from '../models/map.model.js';
import { drawTradeSign } from './trade-signs/trade-sign-image.js';

/** Place prise par l'enseigne, en unités du plan (une maison fait 22 × 16). */
const SIGN_RADIUS = 9.5;

type Shop = { n: string; r: number; d: (context: CanvasRenderingContext2D, item?: Partial<MapItem>) => void };

/** Nom et couleur de fond de chaque métier. Les clés sont enregistrées dans les cartes : elles ne se renomment jamais. */
const TRADES: Record<string, { name: string; color: string }> = {
  e_forgeron: { name: 'Forgeron', color: '#4a5560' },
  e_magasin: { name: 'Magasin général', color: '#8a6a3c' },
  e_herboriste: { name: 'Herboristerie', color: '#3f6d40' },
  e_cuir: { name: 'Travailleur du cuir', color: '#7a4a2c' },
  e_bottier: { name: 'Bottier', color: '#6b4a7a' },
  e_taverne: { name: 'Taverne', color: '#9a4f2a' },
  e_auberge: { name: 'Auberge', color: '#3f5f86' },
  e_alchimiste: { name: 'Alchimiste', color: '#2f6a63' },
  e_boulanger: { name: 'Boulangerie', color: '#8a5a28' },
  e_boucher: { name: 'Boucherie', color: '#8a322c' },
  e_armurier: { name: 'Armurerie', color: '#4f5568' },
  e_tailleur: { name: 'Tailleur', color: '#84405f' },
  e_ecurie: { name: 'Écurie', color: '#7a5a34' },
  e_orfevre: { name: 'Orfèvre', color: '#5a4a7a' },
  e_changeur: { name: 'Changeur', color: '#62622f' },
  e_libraire: { name: 'Libraire, scribe', color: '#44567a' },
  e_poissonnier: { name: 'Poissonnerie', color: '#2f5f80' },
  e_tonnelier: { name: 'Tonnelier', color: '#6d4d30' },
  e_charpentier: { name: 'Charpentier', color: '#7d5b3a' },
  e_mage: { name: 'Mage', color: '#34346a' },
};

/** Clés des enseignes, dans l'ordre du catalogue. */
export const SHOP_KEYS = Object.keys(TRADES);

/** Clés préfixées « e_ » pour ne pas se confondre avec les bâtiments (forge, taverne…). */
export const SHOPS: Record<string, Shop> = Object.fromEntries(
  SHOP_KEYS.map((key, rank) => [
    key,
    {
      n: TRADES[key].name,
      r: SIGN_RADIUS,
      d: (context, item) => {
        context.save();
        context.rotate(-(item?.r || 0));
        drawTradeSign(context, { key, rank, color: TRADES[key].color });
        context.restore();
      },
    },
  ]),
);
