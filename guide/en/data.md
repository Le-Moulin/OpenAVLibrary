# Data and release contract

Use the published UTF-8 JSON files for an offline catalogue, bulk import or repeatable calculations. Technical data are available under CC0-1.0. Preserve stable IDs and keep your own project data separate. [Release manifest](./data/manifest.json) · [Tagged releases](https://github.com/Le-Moulin/OpenAVLibrary/releases)

## Choose an integration {#integrate}

For occasional searches, try the [public API](#api/first-request) without a key. For a plugin, ship a versioned JSON snapshot. Include only the [files](#data/files) your application needs. To calculate locally, use the [JavaScript modules](#data/verify). For assistants, choose [MCP](#mcp).

Open-source and proprietary products can use the technical data under CC0. Redistributing Apache-2.0 code requires the licence, relevant notices and identification of modified files. Third-party media and market feeds remain separate. The public API has no uptime guarantee. [NOTICE](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/NOTICE) · [Apache-2.0](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/LICENSE)

## Try an offline import {#offline}

Save [import_catalog.py](https://github.com/Le-Moulin/OpenAVLibrary/blob/f59e06dc6763ab7a76d39a19bfa3b29c89437063/examples/import_catalog.py) beside your terminal’s working files. The example uses Python 3.11+ with no dependencies. It checks the archive and reads only the manifest and hardware. Expect version 0.8.1 and 1233 records.

~~~sh
curl -fL https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip -o data.zip
python3 import_catalog.py data.zip 00e827627f948280ab8faaec38b7fdea8f30a5dc70e3d4312daf77525f75acb6
~~~

## Upgrade an existing project {#upgrade}

Store the opaque ID and version with the design. Keep local measurements separate. Review missing IDs and changed values before switching. Ignore unfamiliar optional fields and stop on unknown formats. Keep the previous ZIP for rollback. Run the example with --previous OLD.zip SHA256 to compare hardware only. Check optional extensions separately.

## Keep working during an outage {#mirrors}

Bundle a verified snapshot with your application. The Python example checks the local cache first, then Cloudflare and GitHub Releases. Both sources must match the same digest. Never change versions in response to an outage. Public services have no uptime guarantee.

[Python](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/examples/fetch_catalog.py) · [Cloudflare ZIP](https://data.openavlibrary.org/releases/0.8.1/data.zip) · [GitHub ZIP](https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip) · [SHA-256](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/upstream/releases.json)

## Snapshot files {#files}

| File | Contents |
| --- | --- |
| [manifest.json](./data/manifest.json) | Format `oavl-1`, release version, license, main hardware count and SHA-256 digests. |
| [hardware.json](./data/hardware.json) | Array of projectors, lenses, LED panels, trusses and bases. |
| [accessories.json](./data/accessories.json) | Extension array for frames and enclosures. `compatibleProjectors` references hardware IDs. |
| [projector-inventory.json](./data/projector-inventory.json) | Verified model names without calculation inputs. Search results flag these records with `inventoryOnly`. |
| [pjlink.json](./data/pjlink.json) | Model-specific PJLink capabilities, conditions and manual references. |
| [systems.json](./data/systems.json) | Dimensions, rack occupancy, sockets and sources. |
| [optics.json](./data/optics.json) | Manufacturer throw charts keyed by lens or fixed-lens projector ID, with sources and applicable bodies. |
| [archives.json](./data/archives.json) | Archived source URLs and separate capture and verification dates. |
| [wording.json](./data/wording.json) | Translations for catalogue notes and labels. |

Keep a copy of the manifest with your imported files. For an exact snapshot, pin the Git commit and verify the bytes before parsing. Read `sha256[filename]` for base files and `extensions[filename].sha256` for extension files. `records` counts hardware only. Each extension has its own count. Keep the hardware and accessories inputs separate for consumers that expect the base schema.

## Fields and units {#fields}

| Fields | Interpretation |
| --- | --- |
| `id`, `kind`, `brand`, `model` | Stable identity, family, manufacturer and commercial variant. A model label alone can cover several versions. |
| `url`, `checked`, `geometrySource`, `cadUrl` | Public reference, ISO date of review, and optional drawing and external CAD links. |
| `size`, `weight`, `power` | XYZ dimensions in m, mass in kg, power in W. Y is up. Straight truss spans the X axis. Read `dimensionBasis` when available. |
| `powerBasis`, `averagePower`, `scanRatio` | Power basis where documented. LED average power is in W per cabinet and accompanies maximum power. Scan ratio is a fraction such as 1/8. |
| `resolution`, `matrixResolution` | Output raster and physical matrix, width and height in pixels. |
| `resolutionModes` | Documented output rasters. The list can include the primary raster. |
| `processingResolution` | Internal video processing raster. |
| `inputModes`, `inputSource` | Selected accepted signals with `resolution` and documented upper rate `maxHz`. Follow the timing source for connector and colour limits. |
| `panelSize`, `pitch` | LED cabinet width and height in m, pixel pitch in mm. |
| `lenses`, `lensProfiles`, `lumens` | Compatible lens IDs, sourced per-lens overrides and luminous flux in lm. Chassis flux and documented pair flux are separate. |
| `throwRange`, `throwDistance`, `diagonalRange` | Optical distance divided by image width, distance range in m and diagonal range in inches. |
| `shiftRange`, `shiftAtLimit` | Signed left, right, bottom and top fractions of the full frame, followed by the available vertical interval at the horizontal limit when documented. |

`shiftConvention` controls display. A stored fraction of 0.1 appears as 10% under `full` or 20% under `half`. Keep full-frame fractions in calculations. Use a throw chart only for its documented body and raster aspect. For a chart rule `[slope, intercept]`, distance in centimetres equals slope times the diagonal in inches plus intercept. Treat missing fields as unknown. Follow the cited drawing for dimensional datums and verify simultaneous lens shift against a documented envelope. [Projection checks](#calculator) · [Planning geometry](#models)

## Verify and read a snapshot {#verify}

From a checkout, run this script in Node.js. It verifies all published JSON digests before looking up the documented 11,300 lm Epson pairing.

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

## Rebuild from source {#rebuild}

Edit the inputs in `catalog/` and `additions/`. Run `python3 tools/build.py` from the repository root, review the regenerated `site/data/` files and run `python3 tools/build.py --check`. The build validates the public inputs and references offline. Keep commercial observations and private submissions out of the technical snapshot. [Contribution workflow](#contribute) · [Changing a field in the repository](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/data.md#changing-a-field)
