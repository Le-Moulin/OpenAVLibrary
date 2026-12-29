# Guide développeur MCP

Connectez un client MCP au catalogue public pour rechercher du matériel, consulter les associations documentées et calculer une géométrie de projection. Les outils donnent accès aux données techniques publiées en lecture seule. [API HTTP](#api)

## MCP hébergé {#hosted}

Ajoutez `https://api.openavlibrary.org/mcp` comme serveur distant Streamable HTTP. Le point d’accès accepte un message JSON-RPC par POST, renvoie du JSON et fonctionne sans clé. Depuis un navigateur, il accepte l’origine du Worker et celle du site officiel. Pour une autre origine, utilisez un client MCP natif ou le serveur local.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  'https://api.openavlibrary.org/mcp'
```

Le serveur hébergé est sans état et prend en charge les révisions `2025-11-25` et `2025-06-18`. Une notification acceptée reçoit une réponse `202` vide. La limite est de 16 Kio par requête et d’environ 30 messages par minute par IP et par emplacement Cloudflare, avec un plafond combiné pour tous les canaux. Sur `429`, respectez `Retry-After`.

## MCP local sur stdio {#local}

Clonez ou extrayez le dépôt et utilisez Node.js 22 ou une version ultérieure. Exécutez `node mcp/stdio.mjs` depuis le dépôt ou configurez votre client avec le chemin absolu du script. Aucune installation de paquet n’est requise. Si le PATH du client est restreint, indiquez le chemin absolu de l’exécutable Node dans `command`.

```json
{
  "mcpServers": {
    "open-av-library": {
      "command": "node",
      "args": ["/absolute/path/to/OpenAVLibrary/mcp/stdio.mjs"]
    }
  }
}
```

Le serveur charge `hardware.json`, `optics.json` et, s’il est présent, `accessories.json` dans `site/data/`, à partir du chemin du script. Il fonctionne hors ligne. Redémarrez-le après une mise à jour des fichiers. Un client manuel écrit un message JSON-RPC par ligne, lit les réponses sur stdout et envoie `notifications/initialized` après la réponse à `initialize`. Les diagnostics sont écrits sur stderr.

## Outils et résultats {#tools}

| Outil | Arguments |
| --- | --- |
| `search_catalog` | `query`, `kind`, `brand`, `accessoryType`, `limit`, `offset` facultatifs. Renvoie une page de résumés avec identifiants stables. |
| `get_equipment` | `id`. Renvoie la fiche complète datée et son URI. |
| `get_compatibility` | `id`, `limit` et `offset` facultatifs. Renvoie les correspondances documentées avec leurs sources. |
| `calculate_projection` | `projectorId`, `distance`, `width`, `lensId`, `x`, `y`, `efficiency`, `orientation` facultatifs sauf les trois premiers. Indiquez `lensId` pour une optique interchangeable. |
| `find_projection_setups` | Rechercher des couples selon la géométrie `width, distance · minLux, minPixels, x, y, orientation, efficiency, includeUnknown, brand, projectorId, lensId, limit (1–20), offset → searchUrl` |
| `compare_projection_setups` | Comparer 2 à 4 couples `width, distance, choices[{projectorId, lensId?}] · x, y, orientation, efficiency → comparisonUrl` |
| `prepare_equipment_proposal` | Préparer un brouillon à relire. Aucun envoi. Informations publiques uniquement. `sourceUrl, notes, (id / manufacturer + model + category), lang? → reviewUrl` |
| `prepare_panel_photo` | Préparer le cadrage local sans transmettre de photo. `id, view · widthMm + heightMm, corners → studioUrl` |
| `calculate_led_wall` | Dimensions, pixels, masse et puissance des dalles. `id, columns, rows` |
| `prepare_equipment_list` | Quantités et prix unitaires facultatifs fournis par vous. `lines[{id, quantity, unitPrice?}], currency` |
| `check_signal_route` | Vérifier le rôle des prises. Confirmer le format du signal séparément. `fromId, toId, fromPort, toPort` |

Tous les mots normalisés de la requête doivent correspondre. `brand` correspond au nom complet normalisé du fabricant. Les pages contiennent 20 fiches par défaut et 100 au maximum. Répétez les mêmes arguments avec `offset` réglé sur `nextOffset` pour poursuivre. Utilisez l’identifiant exact donné par la recherche.

Une réponse d’outil réussie comprend `structuredContent` et une copie du JSON en texte. Pour la projection, indiquez le recul optique et la largeur affichée en mètres, le décentrement en fractions de l’image entière et le rendement de 0 à 1. Comme via l’API, vérifiez séparément le zoom et le décentrement. [Exemple de projection et unités](#api/projection)

## Ressources et erreurs {#resources}

Utilisez `resources/list` et `resources/templates/list` pour découvrir les ressources, puis `resources/read` pour lire leur JSON. Les URI des collections sont `openav://catalog/index`, `openav://catalog/hardware`, `openav://catalog/optics` et `openav://catalog/accessories`. Une fiche utilise `openav://catalog/equipment/{id}`. Pour obtenir tout le matériel, utilisez le serveur local ou le [téléchargement statique](./data/hardware.json).

Vérifiez d’abord `error` dans la réponse JSON-RPC, puis `isError` dans le résultat de l’outil pour les arguments invalides ou les fiches et couples introuvables. `-32602` indique par exemple des paramètres RPC mal formés ou un outil inconnu, `-32002` une ressource indisponible ou une connexion locale non initialisée, et `-32700` un JSON illisible. Le transport distant peut renvoyer les statuts HTTP `403` pour une origine refusée, `405` pour une méthode autre que POST ou OPTIONS, `406` pour un en-tête Accept incompatible, `413` pour un corps trop volumineux et `415` pour un type de contenu autre que JSON.

Exécutez `node --test tools/mcp.test.mjs` depuis le dépôt pour vérifier le protocole et le catalogue locaux. Pour intégrer le gestionnaire dans un serveur, consultez la [documentation MCP du dépôt](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/mcp.md).

## Résultat de projection interactif {#widget}

Dans un client compatible avec MCP Apps, y compris certaines sessions ChatGPT, `calculate_projection` peut afficher une carte. Passez des mètres aux pieds ou dépliez les limites optiques. Vérifiez séparément le zoom et le décentrement. Une valeur non vérifiée reste à confirmer auprès du fabricant.

Ouvrez `calculatorUrl` pour modifier les mêmes réglages dans le calculateur public. Le décentrement est positif vers la droite et vers le haut, même en portrait. Le paramètre facultatif `mode` utilise la résolution de l’appareil avant rotation, par exemple `2560x1600`. Il change uniquement la densité de pixels. Si une dimension en mètres ou un pourcentage en valeur absolue atteint 100000, `calculatorLinkWarning` explique pourquoi le calculateur ne peut pas rétablir cette valeur.

Utilisez `libraryUrl` pour les fiches du matériel. Les clients sans carte reçoivent les mêmes liens dans le JSON et le texte. Les liens utilisent le catalogue public actuel.
