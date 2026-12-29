# HTTP-API

Die öffentliche JSON-API dient zur Gerätesuche, zur Abfrage dokumentierter Kombinationen und zur Projektionsberechnung. Leseabfragen laufen über HTTPS und benötigen keinen API-Schlüssel. [OpenAPI 3.1](./openapi.json)

## Erste Abfrage {#first-request}

Senden Sie einen aussagekräftigen User-Agent. Diese Suche findet den Projektor mit der Kennung `epson-eb-pu2213b`.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/equipment?kind=projector&q=PU2213B&limit=5'
```

## Routen und Seitennavigation {#routes}

| GET-Pfad | Abfrage und Antwort |
| --- | --- |
| `/v1` | Datenstand, Anzahl je Gerätegruppe, Endpunkte und Anfragelimits. |
| `/v1/equipment` | Optional `q`, `kind`, `brand`, `accessoryType`, `limit`, `offset`. Liefert eine Seite mit Kurzfassungen von Geräteeinträgen. |
| `/v1/equipment/{id}` | Vollständiger Geräteeintrag in `equipment` mit der Ressourcenkennung `uri`. |
| `/v1/equipment/{id}/compatibility` | Optional `limit` und `offset`. Jeder Treffer enthält `equipment`, `relationship` und `source`. |
| `/v1/projection` | Erfordert `projectorId`, `distance`, `width` und bei Wechselobjektiven `lensId`. |

Alle Wörter aus `q` müssen im normalisierten Eintrag vorkommen. Groß- und Kleinschreibung, Akzente und Satzzeichen werden ignoriert. `brand` muss dem vollständigen normalisierten Namen entsprechen. Bei Parameternamen ist die Groß- und Kleinschreibung relevant. Die Gerätegruppen heißen `projector`, `lens`, `led`, `truss`, `base` und `accessory`. Die Zubehörarten sind `frame` und `enclosure`.

Seitenergebnisse enthalten `items`, `total`, `limit` und `offset`. Wenn `nextOffset` vorliegt, verwenden Sie den Wert bei gleichen Filtern als nächsten `offset`. Für `limit` gilt standardmäßig 20, höchstens 50. Eine leere Kompatibilitätsseite bedeutet, dass es im Datenstand keinen dokumentierten Treffer für das Modell gibt.

## Projektionsparameter und Ergebnis {#projection}

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/projection?projectorId=epson-eb-pu2213b&lensId=epson-elplu03s&distance=7.7&width=15.4'
```

`distance` ist der optische Abstand entlang der nominalen Achse, `width` die sichtbare Bildbreite, jeweils in Metern. Die Verschiebungen `x` und `y` sind Anteile der vollen sichtbaren Breite und Höhe. Sie sind standardmäßig null und bei Verschiebungen nach rechts bzw. oben positiv. Für `orientation` gilt standardmäßig `landscape`. Bei `portrait` dreht sich der Verstellbereich mit dem Bildraster. `efficiency` skaliert den für die Kombination veröffentlichten Lichtstrom mit einem Faktor zwischen 0 und 1. Standard ist 1.

Das Beispiel ergibt 9,625 m Bildhöhe, sowohl für `optics.zoom` als auch für `optics.shift.status` den Wert `fit` und bei den dokumentierten 11.300 lm etwa 76 lx. Prüfen Sie Zoom und Verschiebung getrennt. `unknown` steht für fehlende Grenzwerte. `optics.lux` kann fehlen, wenn nur der Referenzlichtstrom des Gehäuses vorliegt. Die mittlere Beleuchtungsstärke wird für die volle Bildfläche ohne Berücksichtigung von Reflexionsgrad und Gleichmäßigkeit berechnet. [Projektionsrechner](./index.html#calculator)

`optics.pixelModes` enthält alle Ausgabemodi. `resolution` berücksichtigt die gewählte Ausrichtung. `pixels` gibt die Gesamtzahl an, `ppm` die horizontale Pixeldichte pro Meter und `mm` die Millimeter pro Pixel. Der optionale Formatname bezieht sich auf das Querformat. Optik und Beleuchtungsstärke werden für den Hauptmodus berechnet. [Ausgabemodi und Eingangssignale vergleichen](#calculator/pixels)

## Antworten und Limits {#responses}

| Status | Bedeutung |
| --- | --- |
| `200` / `304` | Erfolgreiche JSON-Abfrage oder unveränderte Darstellung. Verwenden Sie bei `304` den gespeicherten Inhalt weiter. |
| `400` | Ungültiger, wiederholter oder unbekannter Abfrageparameter oder ein ungültiges Modell bzw. eine ungültige Kombination in einer Projektionsabfrage. |
| `404` | Unbekannter Pfad oder unbekannte Gerätekennung in einer Geräteroute. |
| `405` / `414` | Nicht unterstützte Methode oder URL länger als 2048 Zeichen. |
| `429` / `503` | Anfragelimit erreicht oder vorübergehende Störung. |

HTTP-Fehler liefern `{"error":"…"}`. Erfolgreiche Katalogabfragen enthalten `X-OAVL-Version` und ein `ETag`. Beachten Sie `Cache-Control` und verwenden Sie beim Aktualisieren `If-None-Match`. Der gehostete Dienst erlaubt ungefähr 60 Leseanfragen pro Minute und IP-Adresse je Cloudflare-Standort. Über alle Kanäle gilt pro Standort ein gemeinsames Limit von 240 Anfragen pro Minute. Warten Sie bei `429` entsprechend `Retry-After` und verlängern Sie Wiederholungsabstände mit einem Zufallsanteil.

Für größere oder reproduzierbare Importe nutzen Sie einen versionierten Datenstand. Für Beiträge und Preise gilt eine eigene Schnittstellenbeschreibung. [Datenstände](#data) · [MCP](#mcp) · [Hosting und Moderation](#hosting)
