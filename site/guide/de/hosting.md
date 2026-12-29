# Hosting und Moderation

Katalog und Projektionsrechner können auf einem statischen HTTP-Server bereitgestellt werden. Für Beiträge und Preisindizes unter derselben Adresse gibt es den portablen Python-Dienst mit SQLite. Ein Cloudflare Worker mit D1 bietet außerdem eine Möglichkeit für öffentliche API, Remote-MCP und eine private Warteschlange zur Prüfung. Führen Sie die folgenden Befehle im Stammverzeichnis des Repositorys aus. [Bereitstellungsoptionen im Repository](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/hosting.md)

## Statischer Katalog {#static}

Stellen Sie den Inhalt von `site/` einschließlich `data/` und `guide/` unter derselben URL bereit. Verwenden Sie einen eigenen HTTP-Server oder einen Dienst für statische Websites wie GitHub Pages, Codeberg Pages oder Netlify. Veröffentlichen Sie alle Dateien aus demselben Commit, damit Katalog, Manifest und Leitfäden zusammenpassen. Auf einer eigenständigen statischen Kopie können Sie Beiträge aus dem Formular als JSON exportieren.

Testen Sie die Kopie lokal über HTTP, damit der Browser Module und Datendateien laden kann.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Öffnen Sie `http://127.0.0.1:8080/` im Browser. [Versionierte Daten](#data)

## SQLite-Dienst {#sqlite}

Verwenden Sie Python 3.11 oder neuer mit SQLite. Der Dienst läuft auf einem Rechner mit diesen Voraussetzungen oder in einem Container. Er bietet Website, Beiträge und Preise unter demselben Ursprung an. Die Standardadresse ist `127.0.0.1:8080`. Die Datenbank liegt standardmäßig unter `server/.private/market.sqlite3`.

```sh
python3 server/oal.py serve
curl -fsS 'http://127.0.0.1:8080/api/prices?id=panasonic-pt-rq25k&country=FR'
```

Führen Sie `curl` in einem anderen Terminal aus. Eine leere Datenbank liefert `indices: []`. Für eine andere Datenbank oder ein anderes öffentliches Verzeichnis geben Sie die globale Option `--db` bzw. `--site` vor `serve` an. Der Katalog wird aus `data/hardware.json` im ausgewählten öffentlichen Verzeichnis geladen. Bewahren Sie Datenbank, WAL und Sicherungen auf einem dauerhaften Speicher außerhalb dieses Verzeichnisses auf.

```sh
docker build -f server/Dockerfile -t openavlibrary .
docker run --name openavlibrary -p 127.0.0.1:8080:8080 \
  -v oal-market:/var/lib/oal openavlibrary
```

Schalten Sie für den öffentlichen Zugriff einen HTTPS-Reverse-Proxy wie Caddy oder Nginx vor. Erhalten Sie den ursprünglichen Header `Host` und unterdrücken oder bereinigen Sie Protokolle privater Status-URLs. Setzen Sie `serve --trusted-proxy PROXY_IP_ADDRESS` nur für einen vertrauenswürdigen Proxy, der `X-Real-IP` durch die geprüfte Clientadresse ersetzt. Der Python-Dienst stellt Beiträge und Preisindizes unter `/api/` bereit. [Dokumentation zum SQLite-Dienst](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md)

Für die REST-API und Remote-MCP im Eigenbetrieb starten Sie im Stammverzeichnis mit Node.js 22 oder neuer `node server/catalog-http.mjs`. Der eigenständige Katalogdienst bietet `/v1` und `/mcp` standardmäßig unter `http://127.0.0.1:8090` an. Beiträge und Preise betreiben Sie bei Bedarf separat über den Python-Dienst. Setzen Sie für öffentlichen Zugriff `OAVL_SITE` auf die öffentliche Website-URL mit abschließendem Schrägstrich. Der HTTPS-Reverse-Proxy sendet `Host: 127.0.0.1:8090` an den Node-Dienst. [Bereitstellungsoptionen](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/hosting.md) · [Lokales MCP über stdio](#mcp/local)

## Moderation mit SQLite {#sqlite-review}

Verwenden Sie ein privates Terminal und die Datenbank der laufenden Anwendung. Ersetzen Sie die Beispielnummer durch die tatsächliche Ticketnummer und die Händlergruppe durch das unabhängig geprüfte Unternehmen. Domains derselben Organisation teilen sich einen Quellenschlüssel.

```sh
python3 server/oal.py list
python3 server/oal.py show 42
python3 server/oal.py source-add retailer-group --host shop.example
python3 server/oal.py approve 42 --source retailer-group
python3 server/oal.py prune
```

Verwenden Sie für Geräteeinträge `approve 42` ohne `--source` und übernehmen Sie genehmigte Änderungen über das Repository. Schließen Sie mit `reject 42` einen nicht überprüfbaren Vorschlag oder ziehen Sie eine Preisbeobachtung zurück. Der SQLite-Dienst berechnet die dafür qualifizierten Preisindizes aus freigegebenen Beobachtungen. Für die Docker-Instanz verwenden Sie `docker exec openavlibrary python server/oal.py --db /var/lib/oal/market.sqlite3 list` und ersetzen `list` durch den gewünschten Moderationsbefehl. Planen Sie `prune` für dieselbe Datenbank ein. [Ablauf für Beiträge](#contribute)

## Cloudflare Worker mit D1 {#worker}

Stellen Sie `edge/worker.mjs` als Einstiegspunkt gemeinsam mit den vom Bündelskript vorbereiteten ES-Modulen bereit. Der Worker prüft die Prüfsummen des eingebetteten Datenstands. Das Skript erzeugt für den mehrteiligen Upload eine JSON-Zuordnung von Dateinamen zu Modulquelltexten und enthält darin die generierte Datei `edge/bundle.mjs`.

```sh
python3 tools/build.py --check
node tools/openapi.mjs --check
node tools/worker-bundle.mjs > oavl-worker-modules.json
```

Wenden Sie `edge/schema.sql` auf eine private D1-Datenbank an und binden Sie sie als `DB` ein. Konfigurieren Sie die Anfragelimits `READ`, `RPC`, `WRITE` und `BURST` mit eigenen Namespace-IDs und einem Intervall von 60 Sekunden. Im bereitgestellten Projekt gelten die Werte 60, 30, 5 und 240. Aktivieren Sie einen täglichen Cron Trigger zur Datenbereinigung und unterdrücken oder bereinigen Sie Pfadprotokolle für Statuslinks.

Wenn das Frontend eine eigene Domain nutzt, stimmen Sie API-Basisadresse und zugelassene Browserursprünge des Workers aufeinander ab. Das Repository verbindet den offiziellen Website-Ursprung bereits mit dem offiziellen Worker. Andere Websites nutzen standardmäßig Beitragsrouten am eigenen Ursprung. [Betrieb der Worker-API](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/api.md#operations) · [HTTP-API](#api) · [Remote-MCP](#mcp/hosted)

## Moderation mit D1 {#d1-review}

Verwenden Sie eine private D1-Administrationssitzung. Prüfen Sie `review_queue` und setzen Sie bei der Entscheidung über einen offenen, noch gültigen Fall `status`, `decided_at` und `payload = NULL` in einem Schritt. Die Freigabe aktualisiert den Statuslink. Übernehmen Sie geprüfte Gerätedaten über das Repository. Berechnen Sie die zulässigen Preisaggregate separat und veröffentlichen Sie sie in `published_price_indices` nach den Regeln für Mindestanzahl an Quellen, Sperrfrist und Gültigkeit. Der Worker liefert die Preisreihen aus und bereinigt abgelaufene Einträge. [D1-SQL-Beispiele und Regeln für Preisindizes](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/edge/review.md)

## Beitragsanfragen {#contributions}

Beide Beitragsdienste akzeptieren strukturierte JSON-Daten bis 4 KiB über `POST /api/contributions`. Senden Sie `Content-Type: application/json`. Eine angenommene Anfrage liefert `202` mit `status: "pending"` und einer privaten `trackingUrl`. Ein GET auf diesen Link liefert den Status. Bewahren Sie den Link vertraulich auf, da er allein zum Statusabruf berechtigt. `400` steht für ungültige Daten, `403` für einen abgelehnten Ursprung, `404` für einen unbekannten oder abgelaufenen Statuslink, `413` für zu große Anfragedaten und `429` für ein Anfrage- oder Warteschlangenlimit. Warten Sie bei `429` entsprechend `Retry-After` und vermeiden Sie automatisches erneutes Einreichen.

Öffentliche Indizes sind über `GET /api/prices?id=panasonic-pt-rq25k&country=FR` verfügbar. Preise werden in der jeweiligen Währung angegeben. Marktabfragen verwenden einen zweistelligen Ländercode aus Großbuchstaben. Halten Sie Datenbankinhalte, private Einträge und Sicherungsdateien außerhalb des öffentlichen Verzeichnisses. [Schema für Beiträge](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md#api) · [Gruppierung der Preisreihen](#market)
