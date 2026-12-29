# Open AV Library contribution service

The service requires Python 3.11+ and SQLite, with no additional runtime dependencies. It serves the site and API at the same address. Run these commands from the repository root.

```sh
python3 server/oal.py serve
```

Open [the local site](http://127.0.0.1:8080/). The database defaults to `server/.private/`. Pass `--db /private/path/market.sqlite3` **before** the subcommand to use the same path for serving and moderation. To serve another public directory, put `--site /path/to/site` before `serve`. The catalog is loaded from `site/data/hardware.json`.

## Moderation

```sh
python3 server/oal.py schema
python3 server/oal.py list
python3 server/oal.py show 42
python3 server/oal.py source-add retailer-group --host shop.example --host other-brand.example
python3 server/oal.py approve 42 --source retailer-group
python3 server/oal.py reject 42
python3 server/oal.py prune
```

The moderation terminal and database are private. `schema` displays the contract and validation criteria. `schema --sql` shows the SQLite schema. For equipment, `approve 42` approves the record for manual editorial integration into the catalog. For prices, the moderator finds the business organization behind the seller and registers its public domains. Domains owned by the same organization share one source key. An organization without a domain may corroborate an authorized private transaction after independent verification.

Record the unit price of the same equipment, excluding delivery, installation, rental, bundles, trade-ins and accessories. Verify the observation type, date, currency and permission to use the information. Confirm that used and paid prices reflect completed transactions. Reject unverifiable information, uncorroborated statements and personal data. The form accepts structured JSON only. A source URL must point to a public HTTPS commercial page for a price observation. The server strips query parameters and fragments from price URLs. Equipment proposals can reference public PDFs with page numbers. The server does not download user-submitted links. For private corroboration, keep only the organization's internal key. Exclude contact names, details and documents from the register.

`reject` closes a submission and immediately removes its observation, if present. Run `prune` regularly to apply retention. Pending cases, equipment proposal decisions and rejected cases are kept for 90 days. Approved observations are kept for 90 days beyond their eligibility period. A price submission's payload is cleared after approval, leaving the normalized fields needed for the index.

## API

Send `POST /api/contributions` with `Content-Type: application/json` from the same origin in a browser. The service accepts bodies up to 4 KiB.

```json
{"type":"equipment","manufacturer":"Example","model":"X1","category":"projector","sourceUrl":"https://manufacturer.example/x1"}
```

```json
{"type":"price","id":"panasonic-pt-rq25k","country":"FR","kind":"new","currency":"EUR","amount":12500,"tax":"excl","date":"2026-12-22","sourceUrl":"https://reseller.example/pt-rq25k"}
```

The equipment categories are `projector`, `lens`, `led`, `truss`, `base` and `accessory`. An equipment proposal can include an optional `notes` field for technical specifications. Amounts are in currency units with up to two decimal places. Use a three-letter currency code and an uppercase ISO 3166-1 alpha-2 country code. Submit new offers, quotes and completed purchases of new equipment excluding tax. Used transactions with and without tax are tracked separately. A public source is required for a new offer and optional for a quote or completed transaction.

A successful submission returns HTTP 202 and `{"status":"pending","trackingUrl":"/api/contributions/<secret>"}`. A GET to that URL returns only `status`, which becomes `approved` or `rejected` after moderation. Keep the link private. It expires when the submission is pruned. Errors use `{"error":"…"}`.

`GET /api/prices?id=panasonic-pt-rq25k&country=FR` returns `{id,country,indices:[]}` when no index is eligible. Each index includes `kind`, `tax`, `currency`, `median`, `samples`, `nSources`, `oldest` and `asOf`. It can include `q1` and `q3` when at least ten organizations are counted. The `oldest` and `asOf` fields give the dates of the oldest and newest observations included.

| Observation | Value | Maximum observation age | Minimum organizations | Embargo after approval |
|---|---|---|---|---|
| Public offer for new equipment, excluding tax | `new` | 14 days | 3 | 0 days |
| Quote excluding tax | `quote` | 90 days | 5 | 14 days |
| Completed purchase of new equipment, excluding tax | `paid` | 180 days | 5 | 14 days |
| Completed used equipment transaction | `used` | 365 days | 5 | 14 days |

Series are independent by model, country, observation type, currency and tax treatment. The newest observation per organization is eligible. The median is computed after excluding the amounts furthest from the median on a logarithmic scale. The tolerance is 4.5 median absolute deviations, bounded by price ratios of 2 and 4. The minimum number of organizations applies after filtering. Statistics are rounded to at most three significant figures. The service performs no currency conversion and exposes no individual transaction prices.

To export a public price file for a static site, run `python3 server/oal.py export-prices --country FR > prices-fr.json`. This writes `{country,generatedAt,items}` with the same public data by model, including zero or more indices for each model. Regenerate the file to apply observation expiry.

## Self-hosting

```sh
docker build -f server/Dockerfile -t openavlibrary .
docker run --name openavlibrary -p 127.0.0.1:8080:8080 -v oal-market:/var/lib/oal openavlibrary
docker exec openavlibrary python server/oal.py --db /var/lib/oal/market.sqlite3 list
```

Place an HTTPS reverse proxy in front of the service and use a backend address the proxy can reach. Preserve `Host`, rate-limit requests at the proxy and disable or redact access logs for `/api/contributions/<secret>`. Keep the database and backup volume private. The service enforces an hourly global limit and a limit per source network. To distinguish request sources behind the proxy, set `serve --trusted-proxy PROXY_IP_ADDRESS` and configure the proxy to **replace** `X-Real-IP` with the verified client address. Without that setting, the service ignores the header and counts the proxy as a single origin. This address is used for rate limiting. The site selects its language and market using browser preferences.

```sh
python3 -m unittest discover -s server -v
```

## Incremental price publication

Run `python3 server/oal.py export-prices --country FR --sparse` to skip empty records. The exporter looks up observed IDs first. Rejected, unreviewed and expired samples cannot become a price index. See the [maintenance guide](../docs/maintenance.md) for private publication, expiry and withdrawal.
