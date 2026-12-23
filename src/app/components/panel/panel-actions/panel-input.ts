/**
 * panel-input
 * Ce que reçoit la réaction à un réglage du panneau (curseur, case à cocher, champ texte ou liste).
 */

/** La nouvelle valeur d'un réglage, sous la forme utile à chaque sorte de réglage. */
export interface PanelInput {
  /** Champ texte ou liste. */
  text: string;
  /** Curseur. */
  number: number;
  /** Case à cocher. */
  checked: boolean;
  /** Code du royaume, pour les champs de la liste des royaumes. */
  realmCode?: string;
}

/** Une famille de réglages : le nom de chacun (`data-act` dans le panneau), et ce qu'il change. */
export type PanelInputTable = Record<string, (input: PanelInput) => void>;
