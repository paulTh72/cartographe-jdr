# DnD · encre

**Identifiant :** `dnd_encre` · **Mode d'icône :** `ink`

## Intention

La carte d'un manuel du joueur ou d'un module d'aventure : encre noire sur parchemin, dessin net et sobre, faite pour être imprimée et photocopiée.

## Ambiance

- Parchemin clair, encre presque noire, pas d'autre couleur.
- Ombres par hachures, jamais par aplats sombres.
- Lisible même petite et en noir et blanc.

## Palette

| Élément | Couleur |
|---|---|
| Mer | `#cfd2c4` |
| Terres | `#ece0bf` (parchemin) et ses variantes |
| Encre | `#241a12` |
| Lignes d'eau | `rgba(36,26,18,.32)` |

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : cadre gravé (bande hachurée entre deux filets, coins carrés, volutes et fronton), ombre hachurée ; échelle en damier gravé, le premier segment coupé en cinq.
- **Rose des vents** (`drawing/compass/`) : seize pointes gravées, faces à l'ombre hachurées (par défaut), trente-deux pointes autour d'un soleil, ou fleur de lys dans une couronne hachurée. On en choisit une autre en sélectionnant la rose, bouton *Aspect*.
- **Formes :** aplat parchemin, contour à l'encre (mode `ink` de `fillShapeInMapStyle()`).
- **Côtes :** trait d'encre et quatre lignes d'eau parallèles côté mer.
- **Montagnes :** gravure ancienne (`mountains: 'engraving'`, dans `ink-mountains.ts`) : silhouettes variées (pic, double sommet, épaulée, dôme) à la crête crantée, seule la crête est encrée, des contreforts en descendent, hachures courtes et serrées côté ombre, pied ouvert.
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
