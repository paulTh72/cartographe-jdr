/**
 * panel-button
 * Une famille de boutons du panneau, rangée en deux tables selon ce qu'il reste à redessiner.
 */

/** Le nom de chaque bouton (`data-act` dans le panneau), et ce qu'il fait de sa valeur (`data-v`). */
export type PanelButtonTable = Record<string, (value: string) => void>;

export interface PanelButtonFamily {
  /** Après ces boutons, le panneau et la carte sont à redessiner. */
  redrawing: PanelButtonTable;
  /** Ces boutons redessinent eux-mêmes ce qu'il faut. */
  selfDrawing: PanelButtonTable;
}

/**
 * Applique un bouton s'il est de cette famille. Renvoie true pour redessiner le panneau et la carte,
 * false si c'est déjà fait, undefined si le bouton n'est pas de cette famille.
 */
export function runPanelButton(family: PanelButtonFamily, buttonName: string, value: string): boolean | undefined {
  const needsRedraw = buttonName in family.redrawing;
  if (!needsRedraw && !(buttonName in family.selfDrawing)) return undefined;
  (needsRedraw ? family.redrawing : family.selfDrawing)[buttonName](value);
  return needsRedraw;
}
