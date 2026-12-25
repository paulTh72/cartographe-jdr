# Carte de pirate

**Identifiant :** `pirate` · **Mode d'icône :** `ink`

## Intention

Une carte au trésor : vieux parchemin jauni, bords roussis, encre brune, routes et trajets marqués de pointillés rouges. Pour les campagnes maritimes et les chasses au trésor.

## Ambiance

- Papier ancien, taché et bruni sur les bords.
- Une seule encre brune, et le rouge réservé aux trajets.
- Mers de la même teinte que le papier, séparées par les lignes d'eau.

## Palette

| Élément | Couleur |
|---|---|
| Mer | `#dcc488` |
| Terres | `#e2cf96` et ses variantes |
| Encre | `#3a2414` |
| Accent (routes, trajets maritimes) | `#a8322a` |
| Bords roussis | `rgba(92,52,18,…)` |

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : parchemin déchiré et roussi entre deux rouleaux hachurés, titre en rouge ; l'échelle est une règle hachurée avec un compas à pointes sèches.
- **Rose des vents** (`drawing/compass/`) : rose de portulan à trente-deux pointes, fleur de lys rouge (par défaut), rose à lignes de rhumb, ou étoile sur un parchemin roussi. On en choisit une autre en sélectionnant la rose, bouton *Aspect*.
- **Formes :** encre brune sur parchemin (mode `ink`).
- **Côtes :** trait brun et trois lignes d'eau.
- **Royaumes :** pas de couleur de fond ; une bande de lavis brun et des points bruns le long des frontières.
- **Montagnes :** pains de sucre étroits et penchés des vieilles cartes marines (`sugarloaves` dans `drawing/mountains/models/mountain-looks.ts`, dessins dans `sugarloaf-models.ts` et `sugarloaf-drawing.ts`) : crête épaisse au pinceau, versant droit au lavis brun, plis hachurés. Ils existent aussi enneigés, et avec une grotte ou des ruisseaux là où naît une rivière.
- **Champs :** sillons courbes à la plume sur un papier taché (`drawing/world-fields/roped-fields.ts`), dans une clôture de piquets reliés par une corde.
- **Fontaines :** une coquille Saint-Jacques où un poulpe sculpté crache l'eau, et un vieux canon sur son affût (`drawing/street-furniture/style-sets/`). Les étals gardent le dessin commun.
- **Monstres marins :** « bêtes de carte marine » (`drawing/sea-monsters/styles/sea-chart/`), comme les bois gravés des vieilles cartes : corps parchemin, contour épais au pinceau, hachures en bas à droite, crocs, épines et regard noir.
- **Routes, chemins, routes maritimes :** pointillés rouges (`accent`).
- **Bords :** vignette roussie (`vignette`) et cadre aux bords brûlés et déchirés, posé en choisissant le style (`drawing/map-frames/pirate-frames.ts`).
- **Noms :** écriture à la plume : titres et capitales en « Pirata One », lieux, mers et reliefs en « Fondamento » italique, encre brune pour tous, royaumes compris.

## À garder

- Une carte à plat, dessinée sur le papier : ni lignes de rhumb dans la mer, ni lavis sombre au bord des terres. Essayés le 24 décembre 2026, ils faisaient paraître les continents posés au-dessus d'un fond.
- Le rouge uniquement pour les trajets : c'est ce qui raconte le voyage.

## Pistes

- Croix « X » du trésor comme élément à placer.
