# Open AV Library API v1

The public endpoint at [oavl.moulin-club.workers.dev/v1](https://oavl.moulin-club.workers.dev/v1) returns JSON over HTTPS without API keys. Only the public catalog is searchable. The read API and [MCP tools](mcp.md) cannot submit changes, modify data, access projects or read the moderation queue.

## Read the catalogue

| HTTP GET path | Parameters |
| --- | --- |
| [Summary](https://oavl.moulin-club.workers.dev/v1) | Counts, version, limits and links |
| [Equipment](https://oavl.moulin-club.workers.dev/v1/equipment?kind=projector&brand=Epson&limit=5) | Optional q, kind, brand, accessoryType, offset and limit |
| [Single model](https://oavl.moulin-club.workers.dev/v1/equipment/epson-eb-pu2213b) | Stable equipment ID in the path |
| [Compatibility](https://oavl.moulin-club.workers.dev/v1/equipment/epson-elpmb59/compatibility) | Stable equipment ID, optional offset and limit |
| [Projection](https://oavl.moulin-club.workers.dev/v1/projection?projectorId=epson-eb-pu2213b&lensId=epson-elplu03s&width=15.4&distance=7.7) | projectorId, width and distance (m). Supply lensId when interchangeable. Optional x, y (full-frame fractions), efficiency (0–1) and orientation (landscape or portrait) |

Search terms are combined with AND. Kind is projector, lens, led, truss, base or accessory. The accessory filter accepts frame or enclosure. Search and compatibility pages return items, total, limit, offset and, where applicable, nextOffset. Limit defaults to 20 with a maximum of 50. Parameters are case sensitive. Unknown or repeated parameters return 400. A missing resource returns 404. Calculations use the selected lens chart or a nominal throw range. A missing optical constraint is not evidence that a setup fits. Check installation manuals, mounting, focus and ventilation separately.

## Choose a transport

- Use GET for an occasional lookup. Send an identifying User-Agent from your software. Some generic HTTP clients can be blocked at the edge. Respect Cache-Control and use If-None-Match with the ETag.
- For software and bulk use, download the [version manifest](https://le-moulin.github.io/OpenAVLibrary/data/manifest.json) once and refresh only changed files. For a reproducible snapshot pin a Git commit of site/data. The manifest contains separate extension checksums so legacy software can read the original four files.
- For assistants, use the [local stdio server](mcp.md) offline or connect a Streamable HTTP client to `https://oavl.moulin-club.workers.dev/mcp`. The hosted endpoint uses JSON responses and POST only. It supports non-browser clients and the official site origin. Use the static download for the full hardware collection.

## Traffic policy

No registration for reads. The pilot allows up to 60 GET requests, 30 MCP messages and five submissions per minute per connecting IP at one Cloudflare location, with a combined burst guard of 240 per minute per location. These are approximate traffic limits, not guaranteed capacity. The edge can also enforce its own platform limits. A throttled client receives HTTP 429. Honor Retry-After, retry with backoff and jitter, and avoid automatic retries of submissions. The [moderation queue](../edge/review.md) has its own global limits. There is no authenticated quota upgrade. The site, downloadable data and local MCP remain usable independently of the Worker.

## Operations

For a portable read-only service use [the Node.js adapter](hosting.md) on any loopback host.

For the managed deployment, deploy the ESM entry point edge/worker.mjs with the modules emitted by `node tools/worker-bundle.mjs`, after applying edge/schema.sql to a private D1 database bound as DB. Use unique rate-limit namespace IDs for READ, RPC, WRITE and BURST with a 60-second period. Install a daily Cron Trigger for retention. Disable invocation and trace logs for paths containing private tracking links. Never expose the database, raw submissions, logs or credentials through static hosting. Rebuild and deploy the snapshot and the site together.

[OpenAPI 3.1 description](https://le-moulin.github.io/OpenAVLibrary/openapi.json) · [Offline bundles](https://github.com/Le-Moulin/OpenAVLibrary/releases)

## Pixel geometry

Projection responses expose `optics.pixelModes` for the primary and alternate output rasters. Each entry gives the oriented `resolution`, pixel count, landscape format label when available, horizontal `ppm` (pixels per metre) and `mm` (millimetres per pixel) for the requested image width. Optical and flux estimates use the primary mode. Look up `inputModes` on the equipment record for selected accepted timings. The absence of a timing is inconclusive.
