# DnD · peint

**Identifiant :** `dnd_atlas` (nom affiché : « DnD · peint ») · **Mode d'icône :** `paint` · **Décor :** `dnd`

## Intention

Une carte de campagne peinte, comme les cartes vendues avec les scénarios de Donjons et Dragons. Référence fournie : « The Disputed Lands », plaines ocre, montagnes brun-rouge, mers turquoise, bordure rouge et or.

## Ambiance

- Couleurs chaudes et saturées, rendu peint avec ombre et lumière, sans noir dur.
- Contraste chaud/froid : terres ocre et brunes contre mers turquoise.
- Noms en capitales blanches cernées de brun, très lisibles sur le relief.

## Palette

| Élément | Couleur |
|---|---|
| Mer profonde / côtière | `#2f8e9e` / `#6cc6c6` |
| Prairies | dégradé `#d8b15c` (sèches) → `#b7ad62` → `#8a9f56` (verdoyantes) |
| Taïga | vert bleuté `#6f9070` |
| Désert | `#e4c47a` |
| Collines | `#c99a52` |
| Montagnes (éclairé / ombre) | `#c98a5c` / `#7a3f28` |
| Forêts | `#8aa54a` |
| Trait des montagnes | `#4a2414` |
| Bordure | `#6e1f1c` filetée d'or `#d6a84a` |

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : plaque de papier peint dans un cadre de bois fileté d'or, clous dorés aux coins ; échelle aux segments bois et or.
- **Rose des vents** (`drawing/compass/`) : branches d'or et de rouge sur un disque de bois cerclé d'or (par défaut), étoile bleu nuit sur un disque de laiton, ou étoile d'or à pointe rouge. On passe à la suivante en sélectionnant la rose, bouton *Autre aspect*.
- **Côtes :** large halo turquoise clair (eau peu profonde) et trait bleu-vert sombre ; côtes lissées.
- **Relief :** ombrage du relief très léger (0,3) : ce sont les montagnes peintes qui portent les ombres, pas le terrain.
- **Montagnes :** tapis de sommets peints très serrés (deux ou trois par case), sans contour noir : versant éclairé en dégradé rose-ocre avec reflets, versant à l'ombre brun-rouge avec ravines sombres, ombre portée au pied. Plus hauts au cœur des massifs ; neige en franges sur les grands sommets (`paintedPeak` dans `dnd-decor.ts`).
- **Collines :** petits reliefs bruns, en groupes séparés de vides, de tailles variées.
- **Prairies nuancées :** de l'ocre sec (`#d8b15c`) au vert (`#8a9f56`) en passant par un vert-jaune, des tons
  volontairement peu saturés. La teinte suit l'eau et le relief : les prairies verdissent au bord de la mer, des lacs,
  des marais et des rivières (un peu aussi au bord des bois), et sèchent en ocre au pied des collines et des montagnes ;
  deux bruits fixes cassent les cercles. Par-dessus, des touches de pinceau allongées un peu plus sèches ou plus vertes,
  puis un grain de toile léger. Réglage `meadow` du thème ; fichiers dans `drawing/meadow/` (`meadow-wetness.ts` pour
  l'humidité, `meadow-dabs.ts` pour les touches, `canvas-weave.ts` pour la toile). Pas d'herbe dessinée.
- **Forêts et jungles :** arbres de profil aux couleurs vives, cernés de vert sombre, dessinés pour ce style : chênes ronds, sapins bleu-vert, bouleaux dorés, peupliers ; en jungle, grands feuillus en fleurs, cocotiers, fougères arborescentes.
- **Taïga :** fond vert bleuté de conifères, sapins vert sombre.
- **Villes :** quatre architectures peintes (cité blanche, cité des dômes, cité en terrasses, cité du désert), du hameau à la capitale, au château et à la tour ; le bouton *Aspect* passe de l'une à l'autre.
- **Noms de lieux :** « Almendra » gras, blanc cerné de brun ; titres et capitales en « Almendra SC », mers et reliefs en « Almendra » italique.
- **Royaumes :** lavis léger ; nom en grandes capitales blanches, orienté et légèrement courbé.
- **Mise en page :** bordure rouge sombre filetée d'or (réglée en choisissant le thème).

## Fichiers

- Palette et réglages : `models/style.model.ts` (`dnd_atlas`).
- Décor : `drawing/dnd-decor.ts` (`paintedPeak`, `bushyTree`, `fir`, `palm` ; volcans via `range()` et la palette `VOLC`).
- Lieux habités : `drawing/settlements/` (`cities/painted-cities.ts`, `families/painted-families.ts`).

## À garder

- La chaleur des ocres et le turquoise des mers : c'est l'identité du thème.
- Pas de contour noir épais : les traits sont bruns et fins.

## Pistes

- Dégradé de profondeur plus marqué dans les mers (turquoise près des côtes, bleu profond au large).
- Oasis, obélisques et monuments peints comme points d'intérêt.
- Rivières plus larges et sinueuses, bleu clair cerné.
- Texture de toile légèrement visible sur les autres terrains (elle n'est posée que sur les prairies).
