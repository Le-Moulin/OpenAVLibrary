# Hébergement et modération

Le catalogue et le calculateur fonctionnent sur un simple serveur HTTP. Pour les contributions, ajoutez Python et SQLite. Pour les requêtes REST et MCP, Node.js suffit. Vous pouvez aussi utiliser un service hébergé. Exécutez les commandes depuis la racine du dépôt.

## Catalogue statique {#static}

Servez le contenu de `site/` à la même adresse, y compris `data/` et `guide/`. En local, utilisez un serveur HTTP pour que le navigateur charge les modules et les données. Sur une copie statique autonome, l’export JSON du formulaire prépare les contributions.

GitHub Pages, Codeberg Pages, Netlify, Caddy ou nginx peuvent servir les fichiers. [Choisir son hébergement et son proxy HTTPS](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/hosting.md)

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Ouvrez `http://127.0.0.1:8080/` dans le navigateur. Au déploiement, publiez les fichiers publics issus du même commit pour garder le catalogue, le manifeste et les guides synchronisés. [Versions des données](#data)

## Service SQLite {#sqlite}

Utilisez Python 3.11 ou une version ultérieure avec SQLite. Le serveur fournit le site et les routes de contribution et de prix sur la même origine. Par défaut, il écoute sur `127.0.0.1:8080` et utilise la base `server/.private/market.sqlite3`.

```sh
python3 server/oal.py serve
curl -fsS 'http://127.0.0.1:8080/api/prices?id=panasonic-pt-rq25k&country=FR'
```

Lancez `curl` dans un second terminal. Une base neuve renvoie `indices: []`. Pour utiliser une autre base ou un autre dossier public, placez les options globales `--db` ou `--site` avant `serve`. Le catalogue est lu dans `data/hardware.json` sous le dossier public choisi. Gardez à l’extérieur la base SQLite, ses journaux WAL et ses sauvegardes.

```sh
docker build -f server/Dockerfile -t openavlibrary .
docker run --name openavlibrary -p 127.0.0.1:8080:8080 \
  -v oal-market:/var/lib/oal openavlibrary
```

Pour un accès public, placez un proxy inverse HTTPS devant le service, préservez `Host` et désactivez ou expurgez les journaux des URL de suivi privées. Réglez `serve --trusted-proxy ADRESSE_IP_DU_PROXY` uniquement pour un proxy de confiance qui remplace `X-Real-IP` par l’adresse vérifiée du client. Le serveur Python fournit les contributions et les indices de prix sous `/api/`. Pour les requêtes JSON du catalogue et le MCP distant, lancez `node server/catalog-http.mjs` avec Node.js 22 ou supérieur. Le service écoute sur `127.0.0.1:8090` et expose `/v1` et `/mcp`. [Référence du service SQLite](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md)

## Modération SQLite {#sqlite-review}

Utilisez un terminal privé et la base qui sert l’application. Remplacez le numéro d’exemple et le nom de l’organisation commerciale par ceux du dossier vérifié. Les domaines d’une même organisation partagent une clé de source.

```sh
python3 server/oal.py list
python3 server/oal.py show 42
python3 server/oal.py source-add retailer-group --host shop.example
python3 server/oal.py approve 42 --source retailer-group
python3 server/oal.py prune
```

Utilisez `approve 42` sans `--source` pour une proposition de matériel et intégrez les corrections acceptées dans le dépôt. Utilisez `reject 42` pour clore un dossier invérifiable ou retirer une observation de prix. Après modération, SQLite calcule les indices admissibles à partir des observations approuvées. Pour accéder à la base dans Docker, partez de `docker exec openavlibrary python server/oal.py --db /var/lib/oal/market.sqlite3 list` et substituez la commande de modération voulue. Planifiez `prune` sur la même base. [Procédure de contribution au dépôt](#contribute)

## Worker Cloudflare avec D1 {#worker}

Déployez `edge/worker.mjs` comme point d’entrée avec les modules ES du bundle. Le script vérifie les empreintes des données embarquées. Il produit un objet JSON associant les noms des modules à leur code pour l’envoi multipart, avec `edge/bundle.mjs` généré.

```sh
python3 tools/build.py --check
node tools/openapi.mjs --check
node tools/worker-bundle.mjs > oavl-worker-modules.json
```

Appliquez `edge/schema.sql` à une base D1 privée liée sous le nom `DB`. Configurez les limites `READ`, `RPC`, `WRITE` et `BURST` avec des identifiants de namespace distincts et une période de 60 secondes. Les limites déployées du projet sont respectivement de 60, 30, 5 et 240. Activez un Cron Trigger quotidien pour la rétention et supprimez ou expurgez les chemins des URL de suivi dans les journaux de requêtes.

Pour un domaine de site distinct, configurez ensemble l’adresse de l’API dans le site et les origines de navigateur autorisées dans le Worker. Le dépôt relie déjà le site officiel au Worker officiel. Les autres hôtes utilisent par défaut les routes de contribution de leur propre origine. [Exploitation du Worker](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/api.md#operations) · [API HTTP](#api) · [MCP distant](#mcp/hosted)

## Modération D1 {#d1-review}

Utilisez une session d’administration D1 privée. Consultez `review_queue` et renseignez ensemble `status`, `decided_at` et `payload = NULL` pour statuer sur un dossier en attente et encore valide. Une approbation actualise le suivi. Intégrez le matériel vérifié dans le dépôt. Calculez séparément les agrégats de prix admissibles et publiez-les dans `published_price_indices` selon les règles de seuil, d’embargo et d’expiration. Le Worker fournit ces séries et supprime les dossiers et indices expirés. [Exemples SQL et règles de publication D1](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/edge/review.md)

## Requêtes de contribution {#contributions}

Les deux services acceptent du JSON structuré jusqu’à 4 Kio via `POST /api/contributions`. Envoyez `Content-Type: application/json`. Une demande acceptée renvoie `202`, `status: "pending"` et un `trackingUrl` privé. Un GET sur cette URL renvoie uniquement le statut. Gardez le lien secret. `400` signale des données invalides, `403` une origine refusée, `404` un suivi inconnu ou expiré, `413` un corps trop volumineux et `429` une limite de trafic ou de file. Sur `429`, respectez `Retry-After` et évitez les renvois automatiques.

Les indices publics sont accessibles via `GET /api/prices?id=panasonic-pt-rq25k&country=FR`. Les montants sont en unités de devise et le pays est un code de deux lettres majuscules. Gardez les bases, les dossiers privés et les sauvegardes hors de l’arborescence publique. [Schéma des soumissions](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md#api) · [Regroupement des séries de prix](#market)
