# Open AV Library

[Handbook](https://le-moulin.github.io/OpenAVLibrary/docs.html?lang=en) · [French](https://le-moulin.github.io/OpenAVLibrary/docs.html?lang=fr) · [Spanish](https://le-moulin.github.io/OpenAVLibrary/docs.html?lang=es) · [German](https://le-moulin.github.io/OpenAVLibrary/docs.html?lang=de) · [HTTP API](https://le-moulin.github.io/OpenAVLibrary/docs.html#api) · [MCP, remote and offline](https://le-moulin.github.io/OpenAVLibrary/docs.html#mcp) · [Projector frames and enclosures](docs/accessories.md) · [Moderation](edge/review.md)

[Catalog in English](https://le-moulin.github.io/OpenAVLibrary/?lang=en) · [French](https://le-moulin.github.io/OpenAVLibrary/?lang=fr) · [Spanish](https://le-moulin.github.io/OpenAVLibrary/?lang=es) · [German](https://le-moulin.github.io/OpenAVLibrary/?lang=de) · [Fields and units](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/fields) · [Contribution guide](CONTRIBUTING.md) · [Contribution and price service](server/README.md)

An open equipment catalog for projection and live events. Look up projectors, lenses, LED panels, truss, bases, frames and enclosures. Compare documented matches and explore projection geometry. The technical catalog and calculator run from a local checkout without an account or a vendor API.

The site remembers the language and market you select in your browser. A language or market specified in the URL takes precedence. The site uses browser language and region settings as defaults and does not use IP lookup or geolocation to choose either setting. A language alone does not determine the market.

Browse [related open-source projects and technical references](docs/resources.md) for multi-projector blending, LED layouts, fixture definitions, scene exchange and 3D validation.

[Export a projector and lens library for Blend Calc](docs/blend-calc.md) · [Equipment sheets](https://le-moulin.github.io/OpenAVLibrary/docs.html#catalog/sheet) · [Compare hosting options](docs/hosting.md) · [Source checks and price updates](docs/maintenance.md)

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

Technical data use [CC0-1.0](licenses/CC0-1.0.txt) and code uses [Apache-2.0](LICENSE). Product names, cited documents and third-party resources remain with their respective owners. See [NOTICE](NOTICE). Maintained by Le Moulin Computer Club.

## Equipment planning

Try the [rack and patch editor](https://le-moulin.github.io/OpenAVLibrary/rack.html) or the [local photo studio](https://le-moulin.github.io/OpenAVLibrary/media.html). Read about [physical sockets](docs/systems.md), [media rights and coordinates](docs/media.md), [identifier provenance and upstream review](docs/upstream.md) and the [optional local partner inbox](docs/partners.md).
