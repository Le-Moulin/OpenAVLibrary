# Daten und Veröffentlichungsformat

Die veröffentlichten UTF-8-JSON-Dateien eignen sich für Offline-Kataloge, Sammelimporte und reproduzierbare Berechnungen. Die technischen Daten stehen unter CC0-1.0. Behalten Sie stabile Kennungen bei und speichern Sie Ihre Projektdaten getrennt. [Versionsmanifest](./data/manifest.json) · [Markierte Releases](https://github.com/Le-Moulin/OpenAVLibrary/releases)

## Dateien eines Datenstands {#files}

| Datei | Inhalt |
| --- | --- |
| [manifest.json](./data/manifest.json) | Format `oavl-1`, Version, Lizenz, Anzahl der Geräte in der Haupttabelle und SHA-256-Prüfsummen. |
| [hardware.json](./data/hardware.json) | Array mit Projektoren, Objektiven, LED-Panels, Traversensegmenten und Bodenplatten. |
| [accessories.json](./data/accessories.json) | Erweiterungsarray für Rahmen und Gehäuse. `compatibleProjectors` verweist auf Gerätekennungen. |
| [systems.json](./data/systems.json) | Maße, Rackbelegung, Buchsen und Quellen. |
| [optics.json](./data/optics.json) | Herstellerdiagramme zum Projektionsabstand je Objektivkennung bzw. je Projektor mit festem Objektiv, mit Quellen und den passenden Projektoren. |
| [archives.json](./data/archives.json) | Archivierte Quellen-URLs mit getrennten Archivierungs- und Prüfzeitpunkten. |
| [wording.json](./data/wording.json) | Übersetzungen für Hinweise und Bezeichnungen im Katalog. |

Legen Sie eine Kopie des Manifests zu den importierten Dateien. Fixieren Sie für einen exakten Datenstand den Git-Commit und prüfen Sie die Prüfsummen vor dem Einlesen. Lesen Sie `sha256[filename]` für Basisdateien und `extensions[filename].sha256` für Erweiterungen. `records` zählt die Geräte in der Haupttabelle. Jede Erweiterung enthält eine eigene Anzahl. Halten Sie Geräte und Zubehör getrennt, falls die Zielanwendung das Basisschema erwartet.

## Felder und Einheiten {#fields}

| Felder | Bedeutung |
| --- | --- |
| `id`, `kind`, `brand`, `model` | Stabile Kennung, Gerätegruppe, Hersteller und Handelsvariante. Eine Modellbezeichnung kann mehrere Varianten umfassen. |
| `url`, `checked`, `geometrySource`, `cadUrl` | Öffentliche Quelle, Prüfdatum im ISO-Format und optionale Links zu Maßzeichnung und externen CAD-Daten. |
| `size`, `weight`, `power` | XYZ-Abmessungen in m, Masse in kg, Leistung in W. Y zeigt nach oben. Gerade Traversen verlaufen entlang X. Beachten Sie, falls vorhanden, `dimensionBasis`. |
| `powerBasis`, `averagePower`, `scanRatio` | Art der Leistungsangabe, sofern bekannt. Bei LED steht der Mittelwert in W pro Modul neben dem Höchstwert. Das Scanverhältnis ist ein Bruch wie 1/8. |
| `resolution`, `matrixResolution` | Ausgaberaster und physische Matrix in Pixeln, jeweils Breite und Höhe. |
| `resolutionModes` | Dokumentierte Ausgaberaster. Das primäre Raster kann enthalten sein. |
| `processingResolution` | Raster der internen Videoverarbeitung. |
| `inputModes`, `inputSource` | Ausgewählte unterstützte Signale mit `resolution` und dokumentierter Obergrenze `maxHz`. Die Quelle zur Betriebsart nennt Anschluss- und Farbgrenzen. |
| `panelSize`, `pitch` | Breite und Höhe des LED-Moduls in m, Pixelabstand in mm. |
| `lenses`, `lensProfiles`, `lumens` | Kennungen kompatibler Objektive, belegte objektivspezifische Werte und Lichtstrom in lm. Gehäuselichtstrom und dokumentierter Lichtstrom der Kombination sind getrennte Größen. |
| `throwRange`, `throwDistance`, `diagonalRange` | Optischer Abstand geteilt durch Bildbreite, Abstandsbereich in m und Diagonalbereich in Zoll. |
| `shiftRange`, `shiftAtLimit` | Vorzeichenbehaftete Bruchteile der vollen Bildbreite oder -höhe nach links, rechts, unten und oben. Wenn dokumentiert, folgt der vertikale Bereich am horizontalen Anschlag. |

`shiftConvention` steuert die Anzeige. Ein gespeicherter Bruchteil von 0,1 erscheint bei `full` als 10 % oder bei `half` als 20 %. Verwenden Sie in Berechnungen Anteile des vollen Bilds. Projektionsdiagramme gelten für das dokumentierte Gehäuse und das angegebene Rasterseitenverhältnis. Bei einer Diagrammregel `[slope, intercept]` ergibt sich der Abstand in Zentimetern aus Steigung mal Diagonale in Zoll plus Achsenabschnitt. Fehlende Felder stehen für unbekannte Werte. Entnehmen Sie Maßbezugspunkte der jeweils angegebenen Zeichnung und prüfen Sie die gleichzeitige Objektivverschiebung anhand des dokumentierten Verstellbereichs. [Projektionsprüfung](#calculator) · [Planungsgeometrie](#models)

## Datenstand prüfen und einlesen {#verify}

Führen Sie dieses Skript im lokalen Repository mit Node.js aus. Es prüft die veröffentlichten JSON-Prüfsummen und fragt dann die für die Epson-Kombination dokumentierten 11.300 lm ab.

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

## Daten aus den Quellen neu erstellen {#rebuild}

Bearbeiten Sie die Quelldaten in `catalog/` und `additions/`. Führen Sie im Stammverzeichnis `python3 tools/build.py` aus, prüfen Sie die neuen Dateien unter `site/data/` und führen Sie `python3 tools/build.py --check` aus. Der Build prüft öffentliche Eingaben und Quellenreferenzen offline. Speichern Sie Preisbeobachtungen und private Beiträge außerhalb des technischen Datenbestands. [Ablauf für Beiträge](#contribute) · [Ein Feld im Repository ändern](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/data.md#changing-a-field)
