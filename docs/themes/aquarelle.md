# Aquarelle

**Identifiant :** `aquarelle` · **Mode d'icône :** `wash` · **Thème par défaut**

## Intention

Une carte illustrée à la main, douce et lumineuse, comme une aquarelle de carnet de voyage : couleurs naturelles, lavis qui débordent légèrement, trait d'encre fin. C'est le style d'origine de l'app, et la référence pour tous les dessins d'icônes.

## Ambiance

- Lumineux, chaleureux, lisible de loin.
- Rien n'est noir pur : l'encre est brun sombre (`#3a2c22`).
- Les formes ont un « bord mouillé » (bord plus foncé) et un léger décalage de couleur, comme un lavis.

## Palette

| Élément | Couleur |
|---|---|
| Océan / eaux côtières | `#5c8da6` / `#88b4c0` |
| Prairie | `#b3cc84` |
| Forêt | `#8aaa6c` |
| Montagnes (sol) | `#c6b793` |
| Désert | `#f0d78f` |
| Encre | `#3a2c22` |

Les couleurs de référence sont celles du catalogue (`models/terrain.model.ts`) : le thème ne redéfinit que le sol des montagnes.

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : rouleau de papier lavé entre deux rouleaux, fleurons à la plume ; l'échelle est posée sur un petit rouleau.
- **Rose des vents** (`drawing/compass/`) : huit vents lavés de sépia et de bleu (par défaut), seize vents sur une couronne graduée, ou étoile à fleur de lys et croix à l'est. On en choisit une autre en sélectionnant la rose, bouton *Aspect*.
- **Terrain :** lavis flou entre les cases, ombrage du relief à pleine force.
- **Côtes :** liseré blanc translucide et trait gris-bleu.
- **Montagnes :** vingt modèles à la roche ocre clair (`drawing/mountains/models/`) : arêtes ramifiées, versant à l'ombre ; les plus grandes sont au cœur de la chaîne. La neige est blanche au soleil, bleutée à l'ombre, et descend en doigts ou couvre tout un côté (`mountain-snow.ts`).
- **Neige au sol :** congères dessinées (trois formes : ombre bleutée, crête effilée, rehaut, rides du vent) sur le lavis blanc (`drawing/snow-field/`).
- **Forêts et jungles :** arbres vus de profil, en lavis sans trait d'encre, sur un voile vert léger, regroupés en bosquets : chênes et peupliers en taches mouillées, pins en petits coups de pinceau, bouleaux jaunes ou verts ; en jungle, grands feuillus à lianes, cocotiers et fougères arborescentes (`drawing/forest/trees/`). La chênaie, la pinède, la boulaie et la peupleraie n'ont qu'une essence.
- **Monstres marins :** lavis de couleurs franches (`drawing/sea-monsters/styles/watercolor/`) : auréoles, bord mouillé, trait de plume léger et interrompu, écume blanche ; le bas du corps se fond dans l'eau.
- **Champs :** parcelles irrégulières avec sillons et haies.
- **Lieux :** icônes illustrées détaillées (villes, châteaux, temples, mines…), avec variations ; option blasons (écu à devise, pavois, targe, ovale aux lauriers).
- **Noms :** italique « IM Fell English » brun sur halo crème ; capitale en Cinzel.
- **Royaumes :** lavis léger de la couleur du royaume, bord plus marqué.

## À garder

- Les icônes de référence se dessinent dans ce thème : un nouveau dessin doit d'abord être beau ici.
- La douceur : pas de contours épais, pas de noir.

## Pistes

- Variante « croquis » : trait de plume libre sur lavis décalé.
- Taches et coulures d'aquarelle sur le papier.
