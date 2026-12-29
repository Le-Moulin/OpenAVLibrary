# Open AV Library

**Build AV tools without maintaining your own equipment catalogue.** Open AV Library (OAVL) provides sourced technical data for projectors, lenses, LED cabinets and stage hardware. Use a single record, ship an offline catalogue or run the calculation tools yourself.

[Browse equipment](https://le-moulin.github.io/OpenAVLibrary/) · [Integration guide](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/integrate) · [Releases](https://github.com/Le-Moulin/OpenAVLibrary/releases) · [Report a correction](CONTRIBUTING.md)

## Choose an integration

| You need | Start here | Runtime dependency |
| --- | --- | --- |
| One lookup in a web app | [Try a real API response](https://oavl.moulin-club.workers.dev/v1/equipment/epson-eb-pu2213b) · [OpenAPI](site/openapi.json) | HTTPS, no key, [usage limits](https://le-moulin.github.io/OpenAVLibrary/docs.html#api) |
| Equipment search in a desktop app or plugin | [Download a data release](https://github.com/Le-Moulin/OpenAVLibrary/releases) and read `hardware.json` · [Python example](examples/import_catalog.py) | Any JSON reader, offline |
| Lens selection or projection planning | [JavaScript example](#download-the-data) · [Fields and units](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/fields) | Local ES modules, no registry or service |
| An assistant or a shared internal service | [Local or hosted MCP](https://le-moulin.github.io/OpenAVLibrary/docs.html#mcp) · [Self-hosting](https://le-moulin.github.io/OpenAVLibrary/docs.html#hosting) | Choose your own infrastructure or the public endpoint |

## Can I ship this in my product?

Yes, including in commercial and closed-source software. The [technical data](licenses/CC0-1.0.txt) are CC0. Credit is welcome. If you redistribute our [Apache-2.0 code](LICENSE), include the licence, preserve applicable notices from [NOTICE](NOTICE) and mark modified files. Third-party photos, manuals, trademarks, CAD files and market feeds are outside this grant.

Le Moulin Computer Club maintains the catalogue. Our aim is to let tools share verifiable equipment facts while each project keeps control of its own measurements, prices and customer files. Contributions are optional. [Inspect a source conflict](docs/upstream.md) or [review the validation workflow](https://github.com/Le-Moulin/OpenAVLibrary/actions/workflows/validate.yml).

**For production**, pin a release and store the equipment ID and version with each design. Review changes before upgrading. The public service has no guaranteed uptime. The project is still pre-1.0. Check the [upgrade procedure](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/upgrade) before adopting a new snapshot.

## Download the data

Use the JSON download in the catalog or take [hardware.json](site/data/hardware.json) and optionally [accessories.json](site/data/accessories.json) and [optics.json](site/data/optics.json) from the repository. [The manifest](site/data/manifest.json) identifies the release and exact checksums. No package registry is required.

```js
import { catalog } from './index.mjs'
import data from './site/data/hardware.json' with {type:'json'}
const db = catalog(data)
const pair = db.pair('epson-eb-pu2213b', 'epson-elplu03s')
console.log(pair.pairLumens, pair.shiftAtLimit) // 11300, [0, 0]
```

A missing value is unknown. A projector and lens pairing records a particular configuration from the cited source. The same lens can have different projection ranges for different imaging formats. The calculator uses the formulas available for the selected configuration. Check source dates, drawings, variants, power settings and lens-specific limits before specifying equipment. Confirm accessory compatibility and mounting requirements with the manufacturer. Some dimensions are approximate and source links can change.

## Run locally or host the site

Clone or download the repository. Serve [site/](site/) from any static web server, including GitHub Pages. To run a self-contained static copy locally, use Python 3.11+ from the repository root.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open [the local catalog](http://127.0.0.1:8080/). On a standalone static copy the contribution form downloads a JSON proposal for you to review and share. An installation configured with the [contribution service](server/README.md) can accept proposals, issue private tracking links and publish aggregate price indices. The technical catalog contains no price records. A new server starts with an empty price dataset. Public offers, quotes, paid purchases and used transactions have separate series.

To run the site and API together, stop the static server and use the following command. Keep the moderation database outside the served tree.

```sh
python3 server/oal.py serve
```

## Developer references

[Changing equipment fields](docs/data.md) · [API implementation](docs/api.md) · [Embedding MCP](docs/mcp.md#embedding) · [Documentation workflow](docs/handbook.md)

## Verify a checkout

Use Python 3.11+ and Node.js 24. No package installation is required.

```sh
python3 tools/build.py --check
python3 -m unittest discover -s tools
python3 -m unittest discover -s server
node --test tools/*.test.mjs edge/*.test.mjs
```

[Handbook](https://le-moulin.github.io/OpenAVLibrary/docs.html) · [Blend Calc export](docs/blend-calc.md) · [Related projects](docs/resources.md) · [Hosting options](docs/hosting.md) · [Maintenance](docs/maintenance.md) · [Moderation](edge/review.md) · [Frames and enclosures](docs/accessories.md)

## Equipment planning

Try the [rack and patch editor](https://le-moulin.github.io/OpenAVLibrary/rack.html) or the [local photo studio](https://le-moulin.github.io/OpenAVLibrary/media.html). Read about [physical sockets](docs/systems.md), [media rights and coordinates](docs/media.md), [identifier provenance and upstream review](docs/upstream.md) and the [optional local partner inbox](docs/partners.md).
