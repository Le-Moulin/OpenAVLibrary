# Serveur de contributions Open AV Library

Python 3.11+ et SQLite, sans dépendance d’exécution supplémentaire. Le site et l’API sont servis à la même adresse. Les commandes ci-dessous partent de la racine du dépôt.

```sh
python3 server/oal.py serve
```

Ouvrir [le site local](http://127.0.0.1:8080). La base par défaut est dans `server/.private/`. Utiliser `--db /chemin/prive/market.sqlite3` **avant** la sous-commande pour choisir le même emplacement en service et en modération. `--site` permet d’indiquer un autre dossier public. Le catalogue est lu dans `site/data/hardware.json`.

## Modération

```sh
python3 server/oal.py schema
python3 server/oal.py list
python3 server/oal.py show 42
python3 server/oal.py source-add groupe-revendeur --host magasin.example --host autre-enseigne.example
python3 server/oal.py approve 42 --source groupe-revendeur
python3 server/oal.py reject 42
python3 server/oal.py prune
```

Le terminal de modération et la base sont privés. `schema` affiche le contrat et les critères de contrôle. `schema --sql` donne le schéma SQLite. Pour un équipement, `approve 42` valide la fiche pour intégration éditoriale manuelle au catalogue. Pour un prix, le modérateur rapproche chaque enseigne de son organisation commerciale réelle et enregistre ses domaines publics. Les domaines de la même organisation partagent une seule clé. Une organisation sans domaine peut corroborer une transaction privée autorisée après vérification indépendante.

Relever le prix unitaire du même matériel, hors livraison, installation, location, lot, reprise et accessoires. Vérifier la nature du relevé, sa date, sa devise et le droit d’utiliser l’information. Pour l’occasion et les prix payés, confirmer que la transaction est conclue. Refuser les informations invérifiables, les attestations sans corroboration et les données personnelles. Le formulaire ne reçoit que du JSON structuré. Toute source éventuelle désigne une page commerciale publique HTTPS. Le serveur retire les paramètres et fragments des liens de prix. Pour les fiches techniques, les liens vers un PDF public avec numéro de page sont acceptés. Aucun lien soumis n’est téléchargé par le serveur. Pour une corroboration privée, garder seulement la clé interne de l’organisation. Le registre ne doit contenir ni nom de contact, ni coordonnées, ni document.

`reject` clôt une soumission et retire immédiatement son éventuel relevé. Exécuter `prune` régulièrement pour appliquer la rétention. Les dossiers en attente sont conservés 90 jours, de même que les décisions sur les propositions de matériel et les dossiers refusés. Les relevés approuvés sont conservés 90 jours au-delà de leur période d’éligibilité. Le contenu soumis d’un prix est effacé de la fiche après acceptation, qui conserve les champs normalisés nécessaires à l’indice.

## API

`POST /api/contributions` avec `Content-Type: application/json`, même origine dans le navigateur, corps jusqu’à 4 Kio.

```json
{"type":"equipment","manufacturer":"Exemple","model":"X1","category":"projector","sourceUrl":"https://fabricant.example/x1"}
```

```json
{"type":"price","id":"panasonic-pt-rq25k","country":"FR","kind":"new","currency":"EUR","amount":12500,"tax":"excl","date":"2026-12-22","sourceUrl":"https://revendeur.example/pt-rq25k"}
```

Les catégories sont `projector`, `lens`, `led`, `truss`, `base` et `accessory`. La proposition de matériel accepte un champ facultatif `notes` consacré aux caractéristiques techniques. Le montant est exprimé en unités monétaires, avec au plus deux décimales. Saisir une devise en code à trois lettres et un pays ISO 3166-1 alpha-2 en majuscules. Le neuf, les devis et les achats neufs réglés sont saisis HT. Les transactions d’occasion HT et TTC sont séparées. La source publique est exigée pour une offre neuve et facultative pour un devis ou une transaction.

Le statut 202 renvoie `{"status":"pending","trackingUrl":"/api/contributions/<secret>"}`. Un GET à cette URL renvoie seulement `status`, qui devient `approved` ou `rejected` après modération. Garder ce lien privé. Il expire lors de la purge de la contribution. Les erreurs utilisent `{"error":"…"}`.

`GET /api/prices?id=panasonic-pt-rq25k&country=FR` renvoie `{id,country,indices:[]}` quand aucun indice n’est éligible. Chaque indice contient `kind`, `tax`, `currency`, `median`, `samples`, `nSources`, `oldest`, `asOf`. Il peut inclure `q1` et `q3` à partir de dix organisations retenues. `oldest` et `asOf` sont les dates des observations retenues la plus ancienne et la plus récente.

| Nature | Valeur | Âge max. du relevé | Organisations min. | Embargo après approbation |
|---|---|---|---|---|
| Offre publique neuve HT | `new` | 14 j | 3 | 0 j |
| Devis HT | `quote` | 90 j | 5 | 14 j |
| Achat neuf réglé HT | `paid` | 180 j | 5 | 14 j |
| Transaction d’occasion conclue | `used` | 365 j | 5 | 14 j |

Les séries sont indépendantes par modèle, pays, nature, devise et fiscalité. Une organisation dispose d’un seul relevé, le plus récent dans la série. La médiane est calculée après exclusion des montants très éloignés de la médiane sur une échelle logarithmique. La tolérance est de 4,5 écarts absolus médians, bornée par des rapports de prix entre 2 et 4. Le seuil d’organisations s’applique après ce filtre. Les statistiques sont arrondies à trois chiffres significatifs au maximum. Il n’y a ni conversion de devise ni prix de transaction individuel exposé.

Pour un site statique, `python3 server/oal.py export-prices --country FR > prix-fr.json` écrit `{country,generatedAt,items}` avec les mêmes données publiques par modèle, zéro ou plusieurs indices chacun. Générer ce fichier à nouveau pour appliquer la péremption des observations.

## Auto-hébergement

```sh
docker build -f server/Dockerfile -t openavlibrary .
docker run --name openavlibrary -p 127.0.0.1:8080:8080 -v oal-market:/var/lib/oal openavlibrary
docker exec openavlibrary python server/oal.py --db /var/lib/oal/market.sqlite3 list
```

Placer un proxy HTTPS devant le service depuis une adresse accessible à celui-ci. Préserver `Host`, limiter également le débit au niveau du proxy et désactiver ou expurger les journaux d’accès des liens `/api/contributions/<secret>`. La base et le volume de sauvegarde restent privés. Le service utilise une limite horaire globale et une limite par réseau d’origine. Pour distinguer les utilisateurs derrière le proxy, renseigner explicitement `serve --trusted-proxy ADRESSE_IP_DU_PROXY` et configurer le proxy pour **remplacer** `X-Real-IP` par l’adresse validée du client. Sans cette option, le serveur ignore cet en-tête et comptabilise le proxy comme une seule origine.

```sh
python3 -m unittest discover -s server -v
```
