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
| Prairies | dégradé `#dcb45a` (sèches) → `#bdb85a` → `#86a94a` (verdoyantes) |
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
- **Prairies en dégradé :** de l'ocre sec (`#dcb45a`) au vert verdoyant (`#86a94a`) en passant par un vert-jaune. Elles verdissent près de l'eau, des forêts et des marais, avec de grandes nappes irrégulières ; quelques buissons dans les zones vertes. Réglage `meadow` du thème, calcul dans `meadowWetness()` (`terrain-render.service.ts`). Pas d'herbe dessinée, seulement un léger grain de peinture.
- **Forêts et jungles :** arbres de profil aux couleurs vives, cernés de vert sombre, aux essences variées (chênes, pins, bouleaux, peupliers ; grands feuillus, fromagers, palmiers, fougères arborescentes).
- **Taïga :** conifères vert sombre.
- **Villes :** point noir cerclé de blanc, double cercle pour les grandes villes. Les autres lieux (temples, ruines…) gardent leur icône peinte.
- **Noms de lieux :** « Almendra » gras, blanc cerné de brun ; titres et capitales en « Almendra SC », mers et reliefs en « Almendra » italique.
- **Royaumes :** lavis léger ; nom en grandes capitales blanches, orienté et légèrement courbé.
- **Mise en page :** bordure rouge sombre filetée d'or (réglée en choisissant le thème).

## Fichiers

- Palette et réglages : `models/style.model.ts` (`dnd_atlas`).
- Décor : `drawing/dnd-decor.ts` (`paintedPeak`, `bushyTree`, `fir`, `palm` ; volcans via `range()` et la palette `VOLC`).
- Points des villes : `townDot()` dans `services/scene.service.ts`.

## À garder

- La chaleur des ocres et le turquoise des mers : c'est l'identité du thème.
- Pas de contour noir épais : les traits sont bruns et fins.

## Pistes

- Dégradé de profondeur plus marqué dans les mers (turquoise près des côtes, bleu profond au large).
- Oasis, obélisques et monuments peints comme points d'intérêt.
- Rivières plus larges et sinueuses, bleu clair cerné.
- Texture de toile ou de papier légèrement visible.
