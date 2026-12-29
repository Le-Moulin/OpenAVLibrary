# Daten und Veröffentlichungsformat

Die veröffentlichten UTF-8-JSON-Dateien eignen sich für Offline-Kataloge, Sammelimporte und reproduzierbare Berechnungen. Die technischen Daten stehen unter CC0-1.0. Behalten Sie stabile Kennungen bei und speichern Sie Ihre Projektdaten getrennt. [Versionsmanifest](./data/manifest.json) · [Markierte Releases](https://github.com/Le-Moulin/OpenAVLibrary/releases)

## Integration auswählen {#integrate}

Für einzelne Abfragen nutzen Sie die [öffentliche API](#api/first-request) ohne Schlüssel. Für ein Plugin liefern Sie eine feste Version der benötigten [JSON-Dateien](#data/files) mit. Für lokale Berechnungen gibt es [JavaScript-Module](#data/verify), für Assistenten [MCP](#mcp).

Freie und proprietäre Software kann die technischen Daten unter CC0 nutzen. Bei Weitergabe von Apache-2.0-Code sind Lizenz und relevante Hinweise beizulegen und geänderte Dateien zu kennzeichnen. Externe Medien und Preisdaten sind ausgenommen. Für die öffentliche API gibt es keine Verfügbarkeitsgarantie. [NOTICE](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/NOTICE) · [Apache-2.0](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/LICENSE)

## Offline-Import testen {#offline}

Speichern Sie [import_catalog.py](https://github.com/Le-Moulin/OpenAVLibrary/blob/f59e06dc6763ab7a76d39a19bfa3b29c89437063/examples/import_catalog.py) im aktuellen Arbeitsverzeichnis. Dieses Beispiel benötigt Python ab 3.11 ohne Zusatzpakete. Es prüft das Archiv und liest nur Manifest und Hauptkatalog. Erwartet werden Version 0.8.1 und 1233 Einträge.

~~~sh
curl -fL https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip -o data.zip
python3 import_catalog.py data.zip 00e827627f948280ab8faaec38b7fdea8f30a5dc70e3d4312daf77525f75acb6
~~~

## Ein bestehendes Projekt aktualisieren {#upgrade}

Speichern Sie die unveränderte ID und Version im Projekt. Halten Sie lokale Messungen getrennt. Prüfen Sie entfernte IDs und Änderungen vor dem Wechsel. Ignorieren Sie unbekannte optionale Felder und lehnen Sie unbekannte Formate ab. Bewahren Sie das vorige ZIP auf. Ergänzen Sie den Python-Befehl um --previous ALT.zip SHA256 für einen Vergleich des Hauptkatalogs. Prüfen Sie Erweiterungen separat.

## Bei Ausfall weiterarbeiten {#mirrors}

Eine geprüfte Version mit der Anwendung ausliefern. Das Python-Beispiel prüft zuerst den lokalen Cache, dann Cloudflare und GitHub Releases. Für beide Quellen gilt dieselbe Prüfsumme. Bei Ausfall nie die Version wechseln. Die öffentlichen Dienste bieten keine Verfügbarkeitsgarantie.

[Python](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/examples/fetch_catalog.py) · [Cloudflare ZIP](https://data.openavlibrary.org/releases/0.8.1/data.zip) · [GitHub ZIP](https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip) · [SHA-256](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/upstream/releases.json)

## Dateien eines Datenstands {#files}

| Datei | Inhalt |
| --- | --- |
| [manifest.json](./data/manifest.json) | Format `oavl-1`, Version, Lizenz, Anzahl der Geräte in der Haupttabelle und SHA-256-Prüfsummen. |
| [hardware.json](./data/hardware.json) | Array mit Projektoren, Objektiven, LED-Panels, Traversensegmenten und Bodenplatten. |
| [accessories.json](./data/accessories.json) | Erweiterungsarray für Rahmen und Gehäuse. `compatibleProjectors` verweist auf Gerätekennungen. |
| [projector-inventory.json](./data/projector-inventory.json) | Herstellerreferenzen ohne Berechnungsdaten. Die Suche kennzeichnet sie mit `inventoryOnly`. |
| [pjlink.json](./data/pjlink.json) | PJLink-Funktionen je Modell mit Bedingungen und Handbuchseiten. |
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
