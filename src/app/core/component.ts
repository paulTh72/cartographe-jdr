/**
 * component.ts
 * Mini-système de composants inspiré d'Angular :
 * chaque composant déclare un sélecteur, un template HTML, des styles et une méthode init().
 * bootstrap() injecte les styles, remplace chaque balise <app-…> par son template,
 * puis appelle les init() dans l'ordre (une fois tout le DOM en place).
 */
export interface ComponentDef {
  /** Balise hôte remplacée par le template, par exemple 'app-header' (null = pas de template). */
  selector: string | null;
  /** Template HTML du composant. */
  template: string | null;
  /** Styles CSS propres au composant. */
  styles: string | null;
  /** Branche les événements une fois le DOM monté. */
  init?: () => void;
}

export function bootstrap(components: ComponentDef[]): void {
  for (const c of components) {
    if (c.styles) {
      const style = document.createElement('style');
      style.textContent = c.styles;
      document.head.appendChild(style);
    }
    if (c.selector && c.template) {
      const host = document.querySelector(c.selector);
      if (!host) throw new Error(`Hôte introuvable pour le composant <${c.selector}>`);
      host.outerHTML = c.template;
    }
  }
  for (const c of components) c.init?.();
}
