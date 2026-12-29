# Hosting and moderation

Serve the catalogue and calculator on any static host. Add Python and SQLite for contributions, or Node.js for REST and MCP. Managed hosting is optional. Run the commands from the repository root.

## Static catalogue {#static}

Serve the contents of `site/` under one URL, including `data/` and `guide/`. Use an HTTP server for local testing so the browser can load the modules and data files. For contributions on a standalone copy, use the form’s JSON export.

GitHub Pages, Codeberg Pages, Netlify, Caddy or nginx can serve these files. [Compare hosting options and HTTPS proxies](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/hosting.md)

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open `http://127.0.0.1:8080/` in your browser. On deployment, publish all public files from the same commit to keep the catalogue, manifest and guides in sync. [Versioned data](#data)

## SQLite service {#sqlite}

Use Python 3.11 or later with SQLite. The server serves the site and same-origin contribution and price routes. The default listen address is `127.0.0.1:8080` and the default database is `server/.private/market.sqlite3`.

```sh
python3 server/oal.py serve
curl -fsS 'http://127.0.0.1:8080/api/prices?id=panasonic-pt-rq25k&country=FR'
```

Run the `curl` command in another terminal. A clean database returns `indices: []`. To use an alternate database or site directory, set the global `--db` or `--site` flag before `serve`. The catalog is loaded from `data/hardware.json` in the selected public directory. Keep the SQLite database, WAL and backups outside it.

```sh
docker build -f server/Dockerfile -t openavlibrary .
docker run --name openavlibrary -p 127.0.0.1:8080:8080 \
  -v oal-market:/var/lib/oal openavlibrary
```

For public access, place an HTTPS reverse proxy in front, preserve `Host`, and suppress or redact logs for private tracking URLs. Set `serve --trusted-proxy PROXY_IP_ADDRESS` only for a trusted proxy that replaces `X-Real-IP` with the verified client address. The Python service serves contributions and price indices under `/api/`. For JSON catalogue queries and remote MCP, run `node server/catalog-http.mjs` with Node.js 22 or later. This serves `/v1` and `/mcp` at `127.0.0.1:8090`. [SQLite service reference](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md)

## SQLite moderation {#sqlite-review}

Use a private terminal and the database serving the application. Substitute a real queue number and the independently verified seller organization. Domains for one organization share a source key.

```sh
python3 server/oal.py list
python3 server/oal.py show 42
python3 server/oal.py source-add retailer-group --host shop.example
python3 server/oal.py approve 42 --source retailer-group
python3 server/oal.py prune
```

Use `approve 42` without `--source` for equipment and integrate accepted corrections through the repository. Use `reject 42` to close an unverifiable proposal or withdraw a price observation. After moderation, the SQLite service computes eligible price indices from approved observations. To run these commands against the Docker instance, use `docker exec openavlibrary python server/oal.py --db /var/lib/oal/market.sqlite3 list` and substitute the moderation command. Schedule `prune` against the same database. [Repository contribution workflow](#contribute)

## Cloudflare Worker with D1 {#worker}

Deploy `edge/worker.mjs` as the entry point with the ES modules from the bundle script. It verifies the embedded snapshot’s digests. The script emits a filename-to-module-source JSON map for multipart upload, including the generated `edge/bundle.mjs`.

```sh
python3 tools/build.py --check
node tools/openapi.mjs --check
node tools/worker-bundle.mjs > oavl-worker-modules.json
```

Apply `edge/schema.sql` to a private D1 database and bind it as `DB`. Configure rate-limit bindings `READ`, `RPC`, `WRITE` and `BURST` with separate namespace IDs and a 60-second period. The project’s deployed limits are 60, 30, 5 and 240 respectively. Enable a daily Cron Trigger for retention and redact or disable request-path logs for tracking links.

For a separate frontend domain, configure its API base and the Worker’s allowed browser origins together. The checkout already wires the official site origin to the official Worker, and other hosts use same-origin contribution paths by default. [Worker API operations](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/api.md#operations) · [HTTP API](#api) · [Remote MCP](#mcp/hosted)

## D1 moderation {#d1-review}

Use a private D1 administrator session. Inspect `review_queue` and set `status`, `decided_at` and `payload = NULL` together when deciding an unexpired pending case. Approval updates tracking only. Integrate verified equipment through the repository. Compute eligible price aggregates separately and publish them into `published_price_indices` using the stated minimum cohort, embargo and expiry rules. The Worker serves the resulting series and prunes expired records. [D1 SQL examples and index publication rules](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/edge/review.md)

## Contribution requests {#contributions}

Both services accept structured JSON up to 4 KiB via `POST /api/contributions`. Send `Content-Type: application/json`. A successful request returns `202` with `status: "pending"` and a private `trackingUrl`. A GET to that URL returns only status. Treat the URL as a bearer secret. `400` signals invalid data, `403` a rejected origin, `404` an unknown or expired tracking link, `413` a body over the limit and `429` a traffic or queue limit. Follow `Retry-After` on `429` and avoid automatic resubmissions.

Public indices are available via `GET /api/prices?id=panasonic-pt-rq25k&country=FR`. Prices use currency units and market queries use a two-letter uppercase country code. Keep database contents, private records and backup files out of the public tree. [Submission schema](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/server/README.md#api) · [How price series are grouped](#market)
