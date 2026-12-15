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
| Mer | `#c9bb8a` |
| Terres | `#e2cf96` et ses variantes |
| Encre | `#3a2414` |
| Accent (routes, trajets maritimes) | `#a8322a` |
| Bords roussis | `rgba(92,52,18,…)` |

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : parchemin déchiré et roussi entre deux rouleaux hachurés, titre en rouge ; l'échelle est une règle hachurée avec un compas à pointes sèches.
- **Rose des vents** (`drawing/compass/`) : rose de portulan à trente-deux pointes, fleur de lys rouge (par défaut), rose à lignes de rhumb, ou étoile sur un parchemin roussi. On passe à la suivante en sélectionnant la rose, bouton *Autre aspect*.
- **Formes :** encre brune sur parchemin (mode `ink`).
- **Côtes :** trait brun et trois lignes d'eau.
- **Montagnes :** crêtes dentelées (`mountains: 'jaggedCrests'`, dans `ink-mountains.ts`) : silhouettes variées (pic, double sommet, épaulée, dôme) à la crête crantée, contour fermé, versant à l'ombre teinté et hachuré le long de la pente.
- **Routes, chemins, routes maritimes :** pointillés rouges (`accent`).
- **Bords :** vignette roussie et liseré brûlé (`vignette`).
- **Noms :** écriture à la plume : titres et capitales en « Pirata One », lieux, mers et reliefs en « Fondamento » italique, encre brune.

## À garder

- Le rouge uniquement pour les trajets : c'est ce qui raconte le voyage.

## Pistes

- Croix « X » du trésor comme élément à placer.
- Rose des vents et monstres marins dessinés à l'ancienne.
- Bords déchirés et brûlés irréguliers au lieu d'une simple vignette.
