# Brigandine

**Identifiant :** `brigandine` · **Mode d'icône :** `paint` + `mono`

## Intention

Une carte de campagne en noir et blanc, peinte et gravée à la fois, d'après la carte de **Thalios** (référence fournie). On doit lire d'un coup d'œil les royaumes, les chaînes et les villes, comme sur une carte de jeu de stratégie.

## Ambiance

- Niveaux de gris uniquement : rien de coloré, ni à l'écran ni dans les exports.
- Contraste fort : mers presque blanches, terres grises peintes, montagnes sombres.
- Typographie monumentale : capitales très espacées pour les royaumes.

## Palette

| Élément | Couleur |
|---|---|
| Mer | `#f4f4f2` (presque blanc) |
| Plaines | `#a3a3a0` |
| Forêts | `#8e8e8b` |
| Montagnes (éclairé / ombre) | `#dededa` / `#858582` |
| Encre | `#1c1c1c` |
| Noms | blanc cerné de `rgba(24,24,24,.92)` |

## Éléments

- **Cartouche et échelle** (`drawing/cartouche/`) : le ruban gris, qui ne se pose pas sur le coin de l'échelle ni sur celui de la légende ; échelle en damier noir et blanc sur deux lignes, dans un cadre noir épais.
- **Rose des vents** (`drawing/compass/`) : huit branches grises dans une couronne en damier (par défaut), quatre branches sur un cercle gradué, ou disque à moitié hachuré. On en choisit une autre en sélectionnant la rose, bouton *Aspect*.
- **Monstres marins :** encre de Chine (`drawing/sea-monsters/styles/ink/`) : grands coups de lavis gris où l'on voit les poils du pinceau, noir rare.
- **Relief des terres :** lavis peint (`drawing/painted-wash/`) au lieu de l'ombrage flou : flaques de gris par paliers, au bord irrégulier et plus foncé là où le lavis a séché, puis touches de pinceau légères qui suivent les courbes du relief (grises à l'ombre, blanches au soleil, lumière en haut à gauche).
- **Côtes :** trait noir, large liseré blanc, puis fine ligne grise au large (double contour des îles de Thalios). Côtes lissées et découpées.
- **Montagnes :** encre de Chine (`ink-wash-drawing.ts` dans `drawing/mountains/models/`) : pics pointus, papier blanc au soleil, grands coups de lavis gris à l'ombre où l'on voit les poils du pinceau, crête au pinceau chargé, pied perdu dans la brume. Sur un pic enneigé, le haut reste blanc. Plus hautes au cœur des massifs ; les grands sommets s'alignent sur la crête.
- **Champs :** lavis d'encre (`drawing/world-fields/ink-wash-fields.ts`) : un gris fondu par parcelle, quelques passages de pinceau sec, un trait clair entre les parcelles.
- **Forêts et jungles :** arbres de profil en gris, cernés de noir, dessinés pour ce style : chênes trapus, épicéas étroits, bouleaux sans feuilles, peupliers en flamme ; en jungle, banians, palmiers à éventails, fougères arborescentes.
- **Taïga :** les épicéas étroits de la pinède, un peu plus espacés · **Collines :** croupes grises aux plis hachurés (`drawing/biomes/hills.ts`).
- **Villes :** trois architectures gravées en gris (place forte aux tours carrées, ville sous l'éperon, cité dans son enceinte), du hameau à la capitale, au château et à la tour ; le bouton *Aspect* les montre toutes.
- **Fontaines et étals :** gothiques (`drawing/street-furniture/style-sets/`) : bassin en rosace d'église autour d'une flèche, petite fontaine à six pans et contreforts, étals à toit d'ardoise entre deux pignons à redents.
- **Ponts :** sur la carte du monde (`drawing/world-bridges/gothic-bridge-designs.ts`), arches en ogive entre des contreforts à flèche, et bois noir avec un porche d'ardoise à chaque bout ; sur les plans de ville (`drawing/city-bridges/`), pont de pierre à flèches et rosace de pavés, pont de bois fortifié entre deux palissades. Les autres ponts sont communs à tous les styles.
- **Noms de lieux :** « Spectral SC » gras, blanc cerné de noir, sous l'icône (titres et capitales aussi en « Spectral SC »).
- **Royaumes :** pas de lavis ; frontières en pointillés blancs automatiques ; nom en grandes capitales espacées, orienté et un peu courbé selon la forme.
- **Mers :** noms en noir (écriture à la plume). Aucun navire n'est dessiné d'office : on les pose à l'étape *Décoration*.
- **Mise en page :** cadre en damier noir et blanc, ruban de titre gris avec la rose des vents, grain de papier.

## Fichiers

- Palette et réglages : `models/style.model.ts` (`brigandine`).
- Montagnes : `drawing/mountains/models/ink-wash-*.ts`. Arbres : `drawing/forest/trees/brigandine-trees.ts`, et `jungle/` à côté.
- Ruban, grain : `drawing/brigandine-extras.drawing.ts`.
- Lieux habités : `drawing/settlements/` (`cities/brigandine-cities.ts`, `families/brigandine-families.ts`).
- Lavis peint du relief : `drawing/painted-wash/` (`relief.ts`, `wash-puddles.ts`, `brush-strokes.ts`), activé par `paintedWash` dans la palette.

## À garder

- Le noir et blanc strict, y compris dans les aperçus du panneau.
- Les côtes à double contour et les pointillés blancs : ce sont les signatures du thème.

## Pistes

- Montagnes encore plus serrées et chevauchantes dans les grands massifs.
- Petites îles avec palmiers automatiques.
