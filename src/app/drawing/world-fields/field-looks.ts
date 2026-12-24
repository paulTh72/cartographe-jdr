/**
 * field-looks
 * La manière de peindre les champs dans chaque style : à plat en couleur, au lavis, en lanières gravées ou à la plume.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { FieldParcel } from './field-parcel-shapes.js';
import { fieldTonesForCurrentStyle } from './field-tones.js';
import { drawFlatCrops } from './flat-crops.js';
import { WASH_BORDER, drawInkWashFields } from './ink-wash-fields.js';
import { QUILL_INK, drawRopedFields } from './roped-fields.js';
import { ENGRAVING_INK, drawStripFields } from './strip-fields.js';

/** Comment un style peint ses champs. */
export interface FieldLook {
  drawParcels: (c: CanvasRenderingContext2D, parcels: FieldParcel[]) => void;
  /** Trait qui borde les champs le long d'une route. */
  roadsideColor: string;
}

/** Styles qui ont leur propre dessin, par identifiant de style. */
const OWN_LOOKS: Record<string, FieldLook> = {
  brigandine: { drawParcels: drawInkWashFields, roadsideColor: WASH_BORDER },
  dnd_encre: { drawParcels: drawStripFields, roadsideColor: ENGRAVING_INK },
  pirate: { drawParcels: drawRopedFields, roadsideColor: QUILL_INK },
};

/** La manière de peindre les champs dans le style courant. */
export function fieldLookForCurrentStyle(): FieldLook {
  const ownLook = OWN_LOOKS[activeMapStyle.current.id];
  if (ownLook) return ownLook;
  const tones = fieldTonesForCurrentStyle();
  return { drawParcels: (c, parcels) => drawFlatCrops(c, parcels, tones), roadsideColor: tones.hedge };
}
