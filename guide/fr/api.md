# API HTTP

L’API JSON publique permet de rechercher du matériel, de consulter ses compatibilités documentées et de calculer une projection. Les lectures passent par HTTPS sans clé d’API. [OpenAPI 3.1](./openapi.json)

## Première requête {#first-request}

Envoyez un User-Agent qui identifie votre logiciel. Cette recherche renvoie le vidéoprojecteur d’identifiant `epson-eb-pu2213b`.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/equipment?kind=projector&q=PU2213B&limit=5'
```

## Routes et pagination {#routes}

| Route GET | Paramètres et réponse |
| --- | --- |
| `/v1` | Version des données, effectifs par famille, routes et limites de trafic. |
| `/v1/equipment` | `q`, `kind`, `brand`, `accessoryType`, `limit`, `offset` facultatifs. Renvoie une page de fiches résumées. |
| `/v1/equipment/{id}` | Fiche complète dans `equipment` et URI de ressource dans `uri`. |
| `/v1/equipment/{id}/compatibility` | `limit` et `offset` facultatifs. Chaque correspondance comprend `equipment`, `relationship` et `source`. |
| `/v1/projection` | `projectorId`, `distance` et `width` requis. Ajoutez `lensId` pour une optique interchangeable. |

Tous les mots de `q` doivent correspondre à un élément de la fiche normalisée. La recherche ignore la casse, les accents et la ponctuation. `brand` correspond au nom complet normalisé. Les noms des paramètres respectent la casse. Les familles sont `projector`, `lens`, `led`, `truss`, `base` et `accessory`. Les types d’accessoires sont `frame` et `enclosure`.

Les réponses paginées comprennent `items`, `total`, `limit` et `offset`. Pour poursuivre, envoyez `nextOffset` dans `offset` en gardant les mêmes filtres. Par défaut, `limit` vaut 20. Son maximum est 50. Une page de compatibilités vide signifie que cette version du catalogue ne documente aucune correspondance pour cette fiche.

## Entrées et résultats de projection {#projection}

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/projection?projectorId=epson-eb-pu2213b&lensId=epson-elplu03s&distance=7.7&width=15.4'
```

`distance` mesure le recul optique sur l’axe nominal et `width` la largeur affichée, en mètres. Les décentrements `x` et `y` valent zéro par défaut. Ils s’expriment en fractions de la largeur et de la hauteur totales, positifs vers la droite et le haut. `orientation` vaut `landscape` par défaut. En `portrait`, l’enveloppe de décentrement tourne avec l’image. `efficiency` est un facteur de 0 à 1 appliqué au flux publié pour la configuration. Il vaut 1 par défaut.

L’exemple donne une image de 9,625 m de haut, `optics.zoom` et `optics.shift.status` à `fit`, et environ 76 lx à partir des 11 300 lm documentés. Vérifiez le zoom et le décentrement séparément. `unknown` signale des contraintes insuffisamment documentées. `optics.lux` peut manquer si seul le flux indicatif du châssis est connu. L’éclairement moyen est calculé sur l’image entière, sans modéliser la réflectance ni l’uniformité de l’écran. [Calculateur de projection](./index.html#calculator)

`optics.pixelModes` décrit chaque mode de sortie. `resolution` tient compte de l’orientation choisie. `pixels` donne le total, `ppm` la densité horizontale en pixels par mètre et `mm` le pas en millimètres par pixel. Le nom éventuel du format suit les dimensions en paysage. Les estimations optiques et lumineuses utilisent le mode principal. [Comparer les modes de sortie et les signaux acceptés](#calculator/pixels)

## Réponses et limites {#responses}

| Statut | Signification |
| --- | --- |
| `200` / `304` | Réponse JSON ou représentation inchangée. Réutilisez le contenu en cache sur `304`. |
| `400` | Paramètre invalide, répété ou inconnu, ou modèle ou couple incompatible dans le calcul. |
| `404` | Route inconnue ou identifiant inconnu dans une route matériel. |
| `405` / `414` | Méthode non acceptée ou URL de plus de 2 048 caractères. |
| `429` / `503` | Limite de trafic ou indisponibilité temporaire. |

Les erreurs HTTP renvoient `{"error":"…"}`. Les lectures réussies incluent `X-OAVL-Version` et un `ETag`. Respectez `Cache-Control` et utilisez `If-None-Match` à la revalidation. Le service hébergé accepte environ 60 lectures par minute par IP et par emplacement Cloudflare, avec un plafond combiné de 240 requêtes par minute par emplacement. Sur `429`, respectez `Retry-After` et espacez les tentatives suivantes avec une part d’aléa.

Pour traiter le catalogue en masse ou reproduire un calcul, importez une version figée. Les routes de contribution et de prix ont un contrat distinct. [Versions de données](#data) · [MCP](#mcp) · [Hébergement et modération](#hosting)
