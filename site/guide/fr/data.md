# Données et contrat de publication

Utilisez les fichiers JSON UTF-8 publiés pour un catalogue hors ligne, un import en masse ou des calculs reproductibles. Les données techniques sont disponibles sous CC0-1.0. Préservez les identifiants stables et stockez séparément vos données de projet. [Manifeste](./data/manifest.json) · [Versions balisées](https://github.com/Le-Moulin/OpenAVLibrary/releases)

## Fichiers publiés {#files}

| Fichier | Contenu |
| --- | --- |
| [manifest.json](./data/manifest.json) | Format `oavl-1`, version publiée, licence, nombre de fiches de base et empreintes SHA-256. |
| [hardware.json](./data/hardware.json) | Tableau des vidéoprojecteurs, optiques, dalles LED, structures et embases. |
| [accessories.json](./data/accessories.json) | Extension pour les cadres et caissons. `compatibleProjectors` référence les identifiants du matériel. |
| [systems.json](./data/systems.json) | Dimensions, occupation du rack, prises et sources. |
| [optics.json](./data/optics.json) | Abaques de recul constructeur indexés par identifiant d’objectif ou de vidéoprojecteur à optique fixe, avec sources et châssis concernés. |
| [archives.json](./data/archives.json) | Adresses archivées des sources avec dates distinctes de capture et de vérification. |
| [wording.json](./data/wording.json) | Traductions des notes et libellés du catalogue. |

Conservez le manifeste avec les fichiers importés. Pour figer un instantané, épinglez le commit Git et vérifiez les octets avant de lire le JSON. Consultez `sha256[filename]` pour les fichiers de base et `extensions[filename].sha256` pour ceux d’extension. `records` compte uniquement les fiches de matériel de base. Chaque extension a son propre effectif. Chargez séparément le matériel et les accessoires si votre application attend le schéma de base.

## Champs et unités {#fields}

| Champs | Interprétation |
| --- | --- |
| `id`, `kind`, `brand`, `model` | Identifiant stable, famille, fabricant et variante commerciale. Un même nom de modèle peut couvrir plusieurs versions. |
| `url`, `checked`, `geometrySource`, `cadUrl` | Référence publique, date ISO de vérification et liens éventuels vers le plan ou une CAO externe. |
| `size`, `weight`, `power` | Dimensions XYZ en m, masse en kg et puissance en W. Y est vertical. Une poutre droite s’étend suivant X. Consultez `dimensionBasis` si présent. |
| `powerBasis`, `averagePower`, `scanRatio` | Type de puissance lorsqu’il est documenté. La moyenne LED est en W par dalle et accompagne le maximum. Le balayage est une fraction, par exemple 1/8. |
| `resolution`, `matrixResolution` | Image affichée et matrice physique, largeur et hauteur en pixels. |
| `resolutionModes` | Modes de sortie documentés, dont le mode principal peut faire partie. |
| `processingResolution` | Définition interne du traitement vidéo. |
| `inputModes`, `inputSource` | Sélection de signaux acceptés avec dimensions `resolution` et fréquence maximale documentée `maxHz`. [Lire les définitions](#calculator/pixels). |
| `panelSize`, `pitch` | Largeur et hauteur du module LED en m, pas de pixel en mm. |
| `lenses`, `lensProfiles`, `lumens` | Identifiants d’optiques compatibles, données sourcées par optique et flux lumineux en lm. Le flux du châssis et celui du couple documenté sont distincts. |
| `throwRange`, `throwDistance`, `diagonalRange` | Rapport du recul optique à la largeur d’image, plage de recul en m et plage de diagonale en pouces. |
| `shiftRange`, `shiftAtLimit` | Fractions signées du cadre entier vers la gauche, la droite, le bas et le haut, puis intervalle vertical restant en butée horizontale si documenté. |

`shiftConvention` règle l’affichage. Une fraction stockée de 0,1 apparaît à 10 % en `full` ou 20 % en `half`. Conservez les fractions du cadre entier dans les calculs. Utilisez un abaque uniquement pour le châssis et le rapport d’image documentés. Pour une règle `[pente, constante]`, le recul en centimètres vaut la pente multipliée par la diagonale en pouces, plus la constante. Une valeur manquante est inconnue. Vérifiez les références des cotes sur le plan cité et le décentrement simultané dans une enveloppe documentée. [Contrôles de projection](#calculator) · [Géométrie de préimplantation](#models)

## Vérifier et lire une version {#verify}

Depuis le dépôt, exécutez ce script avec Node.js. Il vérifie les empreintes des fichiers JSON publiés avant de lire les 11 300 lm documentés pour le couple Epson.

```sh
node --input-type=module <<'JS'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { catalog } from './index.mjs'

const read = file => readFileSync('site/data/' + file)
const manifest = JSON.parse(read('manifest.json'))
const digests = { ...manifest.sha256 }
for (const [file, extension] of Object.entries(manifest.extensions ?? {})) {
  digests[file] = extension.sha256
}
for (const [file, expected] of Object.entries(digests)) {
  if (createHash('sha256').update(read(file)).digest('hex') !== expected) {
    throw new Error('Checksum mismatch: ' + file)
  }
}
const db = catalog(JSON.parse(read('hardware.json')))
console.log(db.pair('epson-eb-pu2213b', 'epson-elplu03s').pairLumens)
JS
```

## Reconstruire depuis les sources {#rebuild}

Modifiez les entrées dans `catalog/` et `additions/`. Depuis la racine du dépôt, lancez `python3 tools/build.py`, relisez les fichiers régénérés dans `site/data/`, puis lancez `python3 tools/build.py --check`. Le script valide hors ligne les données publiques et leurs références. Gardez les observations commerciales et les propositions privées hors du catalogue technique. [Procédure de contribution](#contribute) · [Modifier un champ dans le dépôt](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/data.md#changing-a-field)
