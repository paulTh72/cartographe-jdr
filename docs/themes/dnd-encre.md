# DnD · encre

**Identifiant :** `dnd_encre` · **Mode d'icône :** `ink`

## Intention

La carte d'un manuel du joueur ou d'un module d'aventure : encre noire sur parchemin, dessin net et sobre, faite pour être imprimée et photocopiée.

## Ambiance

- Parchemin clair, encre presque noire, et une teinte légère pour chaque royaume.
- En option, papier blanc et encre noire, sans aucune couleur (*Apparence*, onglet *Couleurs*, *Papier*).
- Ombres par hachures, jamais par aplats sombres.
- Lisible même petite et en noir et blanc.

## Palette

| Élément | Couleur |
|---|---|
| Mer | `#cfd2c4` |
| Terres | `#ece0bf` (parchemin) et ses variantes |
| Encre | `#241a12` |
| Mer gravée | `#241a12` |

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : cadre gravé (bande hachurée entre deux filets, coins carrés, volutes et fronton), ombre hachurée ; échelle en damier gravé, le premier segment coupé en cinq.
- **Rose des vents** (`drawing/compass/`) : seize pointes gravées, faces à l'ombre hachurées (par défaut), trente-deux pointes autour d'un soleil, ou fleur de lys dans une couronne hachurée. On en choisit une autre en sélectionnant la rose, bouton *Aspect*.
- **Formes :** aplat parchemin, contour à l'encre (mode `ink` de `fillShapeInMapStyle()`).
- **Côtes :** trait d'encre et mer gravée : des traits horizontaux serrés contre la côte, qui se perdent vers le large (`drawing/coast/engraved-sea.ts`) ; en option, quatre lignes d'eau parallèles à la place.
- **Frontières :** tirets noirs bordés de hachures d'un seul côté (`drawing/border-marks.ts`).
- **Montagnes :** gravure (`engraved-drawing.ts` dans `drawing/mountains/models/`) : pics pointus aux flancs évasés, longs traits serrés qui descendent du sommet côté ombre, quelques plis au soleil, arêtes secondaires avec leur paquet de traits, pied ouvert. La neige est laissée blanche, avec peu de traits.
- **Champs :** longues lanières gravées (`drawing/world-fields/strip-fields.ts`) : bandes un peu courbes, tour à tour ombrées de tailles courtes, à longs traits ou nues, dans une haie appuyée à l'ombre.
- **Forêts et jungles :** arbres de profil à la plume, dessinés pour ce style et regroupés en bosquets : vieux chênes tordus, pins frangés d'aiguilles, bouleaux aux feuilles une par une, peupliers ; en jungle, grands feuillus à lianes, cocotiers, fougères arborescentes.
- **Routes et rivières :** à l'encre, rivières en double trait.
- **Blasons :** rondache, pierre levée, bouclier long et peau tendue ; la couleur du royaume est une teinture passée, mêlée à l'encre.
- **Noms :** lettres gravées : titres et capitales en « Playfair Display SC » gras, lieux, mers et reliefs en « Playfair Display » italique, encre sur halo parchemin.

## À garder

- Une seule encre, des hachures, rien de flou.

## Pistes

- Décor dédié (`decor: 'encre'`) : forêts en masses cernées.
- Villes en plan vu du dessus (symboles de manuel).
- Grille hexagonale optionnelle pour les déplacements.
