# MCP-Leitfaden für die Entwicklung

Verbinden Sie einen MCP-Client mit dem öffentlichen Katalog, um Geräte zu suchen, dokumentierte Kombinationen abzurufen und Projektionsgeometrien zu berechnen. Die Werkzeuge stellen die veröffentlichten technischen Daten für den Lesezugriff bereit. [HTTP-API](#api)

## Gehostetes MCP {#hosted}

Fügen Sie `https://api.openavlibrary.org/mcp` als Remote-Server mit Streamable HTTP hinzu. Der Endpunkt akzeptiert eine JSON-RPC-Nachricht pro POST, liefert JSON und erfordert keinen Schlüssel. Browseranfragen werden vom Ursprung des Workers und vom offiziellen Website-Ursprung akzeptiert. Verwenden Sie für andere Ursprünge einen nativen MCP-Client oder den lokalen Server.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  'https://api.openavlibrary.org/mcp'
```

Der gehostete Endpunkt ist zustandslos und unterstützt die Revisionen `2025-11-25` und `2025-06-18`. Angenommene Benachrichtigungen erhalten `202` mit leerem Inhalt. Anfragen sind auf 16 KiB und etwa 30 Nachrichten pro Minute und IP je Cloudflare-Standort beschränkt. Pro Standort gibt es ein gemeinsames Limit über alle Kanäle. Warten Sie bei `429` entsprechend `Retry-After`.

## Lokales MCP über stdio {#local}

Klonen oder entpacken Sie das Repository und verwenden Sie Node.js 22 oder neuer. Führen Sie im lokalen Repository `node mcp/stdio.mjs` aus oder tragen Sie den absoluten Skriptpfad im Client ein. Sie brauchen keine Pakete zu installieren. Bei einem eingeschränkten PATH des Clients geben Sie als `command` den absoluten Pfad zur Node-Programmdatei an.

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

Der Server lädt `hardware.json`, `optics.json` und gegebenenfalls `accessories.json` aus `site/data/`, relativ zum Skript. Er läuft offline. Starten Sie ihn nach einer Datenaktualisierung neu. Bei direkter Anbindung sendet ein Client eine JSON-RPC-Nachricht pro Zeile, liest die Antworten aus stdout und sendet nach der Antwort auf `initialize` die Nachricht `notifications/initialized`. Diagnosemeldungen gehen an stderr.

## Werkzeuge und Ergebnisse {#tools}

| Werkzeug | Argumente |
| --- | --- |
| `search_catalog` | Optional `query`, `kind`, `brand`, `accessoryType`, `limit`, `offset`. Liefert eine Seite mit Kurzfassungen und stabilen Kennungen. |
| `get_equipment` | `id`. Liefert den vollständigen Eintrag mit Datum und URI. |
| `get_compatibility` | `id`, optional `limit` und `offset`. Liefert dokumentierte Kombinationen mit Quellen. |
| `calculate_projection` | `projectorId`, `distance`, `width`, optional `lensId`, `x`, `y`, `efficiency`, `orientation`. Geben Sie bei Wechselobjektiven `lensId` an. |
| `find_projection_setups` | Passende Kombinationen suchen `width, distance · minLux, minPixels, x, y, orientation, efficiency, includeUnknown, brand, projectorId, lensId, limit (1–20), offset → searchUrl` |
| `compare_projection_setups` | 2–4 Kombinationen vergleichen `width, distance, choices[{projectorId, lensId?}] · x, y, orientation, efficiency → comparisonUrl` |
| `prepare_equipment_proposal` | Entwurf zur Prüfung ohne Versand. Nur öffentliche Daten. `sourceUrl, notes, (id / manufacturer + model + category), lang? → reviewUrl` |
| `prepare_panel_photo` | Lokalen Zuschnitt ohne Bildübertragung vorbereiten. `id, view · widthMm + heightMm, corners → studioUrl` |
| `calculate_led_wall` | Abmessungen, Pixel, Modulmasse und Leistung. `id, columns, rows` |
| `prepare_equipment_list` | Stückzahlen und optionale eigene Stückpreise. `lines[{id, quantity, unitPrice?}], currency` |
| `check_signal_route` | Buchsenfunktion prüfen. Signalformat separat prüfen. `fromId, toId, fromPort, toPort` |

Die Suche berücksichtigt alle normalisierten Wörter. `brand` muss dem vollständigen normalisierten Herstellernamen entsprechen. Eine Seite enthält standardmäßig 20 und höchstens 100 Einträge. Wiederholen Sie für die Folgeseite dieselben Parameter und setzen Sie `offset` auf `nextOffset`. Nutzen Sie die genaue Gerätekennung aus der Suche.

Erfolgreiche Werkzeugaufrufe geben `structuredContent` und eine Textkopie des JSON aus. Geben Sie bei Projektionsberechnungen den optischen Abstand und die sichtbare Bildbreite in Metern, Verschiebungen als Anteile des vollen Bilds und die Effizienz zwischen 0 und 1 an. Prüfen Sie wie bei der API die Statuswerte für Zoom und Verschiebung getrennt. [Projektionsbeispiel und Einheiten](#api/projection)

## Ressourcen und Fehler {#resources}

Mit `resources/list` und `resources/templates/list` ermitteln Sie verfügbare Ressourcen. Mit `resources/read` lesen Sie JSON. Die Sammlungen sind `openav://catalog/index`, `openav://catalog/hardware`, `openav://catalog/optics` und `openav://catalog/accessories`. Einzelne Einträge haben die URI `openav://catalog/equipment/{id}`. Verwenden Sie für das vollständige Gerätearray lokales stdio oder den [statischen Download](./data/hardware.json).

Prüfen Sie zuerst `error` in JSON-RPC und dann `isError` im Werkzeugergebnis, um ungültige Angaben oder unbekannte Geräte und Kombinationen zu erkennen. Beispiele sind `-32602` für fehlerhafte RPC-Parameter oder ein unbekanntes Werkzeug, `-32002` für eine nicht verfügbare Ressource oder eine nicht initialisierte lokale Verbindung und `-32700` für nicht lesbares JSON. Der Remote-Transport kann HTTP `403` bei abgelehntem Ursprung, `405` bei Methoden außer POST und OPTIONS, `406` bei einem inkompatiblen Accept-Header, `413` bei zu großem Inhalt und `415` bei einem nicht unterstützten Inhaltstyp zurückgeben.

Führen Sie im lokalen Repository `node --test tools/mcp.test.mjs` aus, um den lokalen Katalog und den Protokollcode zu prüfen. Details zum Einbinden des Handlers stehen in der [MCP-Dokumentation im Repository](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/mcp.md).

## Interaktives Projektionsergebnis {#widget}

In Clients mit Unterstützung für MCP Apps, darunter auch einige ChatGPT-Sitzungen, kann `calculate_projection` eine Karte anzeigen. Wechseln Sie zwischen Metern und Fuß oder klappen Sie die optischen Grenzen auf. Prüfen Sie Zoom und Objektivversatz getrennt. Lassen Sie ungeprüfte Werte vom Hersteller bestätigen.

Öffnen Sie `calculatorUrl`, um dieselben Einstellungen im öffentlichen Rechner anzupassen. Ein positiver Versatz weist nach rechts und oben, auch im Hochformat. Der optionale Parameter `mode` verwendet die Geräteauflösung vor der Drehung, etwa `2560x1600`. Er ändert nur die Pixeldichte. Erreicht ein Maß in Metern oder der Betrag eines Prozentwerts 100000, erklärt `calculatorLinkWarning`, warum der Rechner diesen Wert nicht übernehmen kann.

Mit `libraryUrl` öffnen Sie die Geräteseiten. Clients ohne Karte erhalten dieselben Links im JSON und im Text. Die Links verwenden den aktuellen öffentlichen Katalog.
