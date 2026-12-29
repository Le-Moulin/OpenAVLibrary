# Open AV Library

[Français](docs/fr.md) · [Data contract](docs/data.md) · [Contribution guide](CONTRIBUTING.md) · [Price service](server/README.md)

An open equipment catalogue for projection and live events. Look up projectors, lenses, LED panels, truss and bases, compare compatible lenses and explore projection geometry. Works from a local checkout, without accounts, vendor APIs or calls to an external pricing service.

## Use the data

Take [hardware.json](site/data/hardware.json) and optionally [optics.json](site/data/optics.json). [The manifest](site/data/manifest.json) identifies the release and exact checksums. No package registry required.

```js
import { catalog } from './index.mjs'
import data from './site/data/hardware.json' with {type:'json'}
const db = catalog(data)
const pair = db.pair('epson-eb-pu2213b', 'epson-elplu03s')
console.log(pair.pairLumens, pair.shiftAtLimit) // 11300, [0, 0]
```

A missing value is unknown. A pairing is a cited configuration, not an assurance of a complete product range or mechanical safety. Check dates, drawings, variants, power settings and lens-specific limits before specifying equipment. Some dimensions are approximate. Source links can change.

## Run locally

Use Python 3.11+ and Node.js 24. No package installation is required.

```sh
python3 tools/build.py --check
python3 -m unittest discover -s tools
python3 -m unittest discover -s server
node --test tools/*.test.mjs
python3 server/oal.py serve
```

Open http://127.0.0.1:8080/ . The static site in [site/](site/) also works on GitHub Pages. On that host proposals are local files. Run the server for private review, submission tracking and aggregate indices. Data are never automatically sent to a central service. Keep the moderation database outside the served tree.

[CC0-1.0](licenses/CC0-1.0.txt) for technical data and [Apache-2.0](LICENSE) for code. See [NOTICE](NOTICE). Maintained by Le Moulin Computer Club.
