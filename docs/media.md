# Local photo studio

Serve the site over HTTP and open [media.html](../site/media.html?lang=en). An optional `id` query parameter fills the exact product ID. Use a public identifier in the URL. As with any page address, the hosting server can see the query. The studio never looks up the product or fetches a source URL.

To explore without a photo, choose **Try this example** before opening a file. The workshop draws a fictional audio panel locally with its corners already selected. Try full frame, realign the corners, or mark inputs. Its JSON declares `synthetic: true` and uses the reserved demonstration ID `synthetic-demo-2u`. Opening a real photo restores the prior product identity.

1. Open a JPEG, PNG or WebP from the device. Keep your original separately. The studio works on decoded pixels in browser memory and clears the working image when the page closes. Input is limited to 24 megapixels and 16,384 pixels per side. Memory limits may be lower on phones.
2. For an ordinary equipment photo keep the full frame. For an elevation, place corners 1–4 at the top left, top right, bottom right and bottom left of the same flat panel. Arrow keys move a focused handle by one source pixel, Shift by ten.
   - **Guide with 2 corners** uses the top left and bottom right of the same panel. If the edges are unclear, mark the other corners manually. Move the yellow points by touch or arrow keys. The preview follows the proposal. Switch to **Applied** to compare the previous crop. Switch back to **Proposed** to edit or apply. Cancel or Escape restores the previous crop. Exports are disabled until you apply or cancel. Dimensions are shared by both views.
3. Enter the width and height of that panel in millimetres or a known proportional pair. For a full frame without supplied dimensions, the initial pair is the source pixel size. When the link proposes corners without dimensions the fields stay empty until you supply a pair. The nominal 19-inch rack shortcuts use 482.6 mm × 44.45 mm per U. Use actual face dimensions when available. A perspective transform corrects a plane only. It cannot infer the aspect from a single oblique photo, show hidden ports, correct lens distortion or flatten projecting controls.
4. Choose **Export PNG** for a local image without metadata fields. To mark connectors, expand **Connector markers** and drag rectangles on the applied preview. Enter labels and port IDs. The rectangles stay fixed relative to the output. They are hidden on a proposal, preserved when you cancel or apply and excluded from the PNG. Check alignment after applying.
5. For a sidecar, expand **Device, credits and JSON**. Identify the product, view and revision. Record the credited author, source URL if available, rights basis, license and conditions. Keep the final JSON with its corresponding PNG. Replacing the source clears zones and credits. Reloading clears the draft. The photo and form data are never uploaded. The language selector uses the site's shared language preference.

## Preparing a studio link

An agent can prepare a suggestion for an operator by calling the pure helper in `site/photo-handoff.mjs` with the local catalogue. For example, with `hardware` and `accessories` already loaded:

```js
const {studioUrl} = preparePanel({hardware, accessories}, {
  id: 'panasonic-pt-rq25k', view: 'rear'
})
```

- Supply the exact public equipment or accessory ID and `view` (`front`, `rear` or `other`). The helper checks membership. The static page only checks syntax, so verify product, revision and view yourself.
- Optional `widthMm` and `heightMm` must be supplied together as numbers from 0.001 through 1,000,000. The aspect must render at least one pixel per side at the default 2,048 px resolution. Use verified panel dimensions only. Chassis bounds, rack size and observed corner distances do not establish panel size.
- Optional `corners` is one string such as `0.1,0.2,0.9,0.2,0.9,0.8,0.1,0.8`. Use eight comma-separated unsigned decimals in [0,1] without spaces or exponents, up to 64 characters each. Use the same oriented image and order as the sidecar. Crossed, reversed and degenerate quadrilaterals fail validation. A valid shape can still frame the wrong panel.
- The result echoes the supplied fields with `studioUrl` and `publicationApproved: false`. There is no photo argument, URL fetch, inferred size or automatic download. Only include public information. Query values may appear in hosting logs, browser history and the agent conversation. Use a private local studio for sensitive geometry.
- Follow the link and choose a file locally. The ID and view are editable. Each real import reapplies the proposed dimensions and corners, so check the match on replacement or open a fresh studio for unrelated files. The demonstration uses its own settings. Malformed proposals are ignored in full with a warning. A plain ID link still works.

Run `node --test tools/photo-handoff.test.mjs` to check the link contract.

## Sidecar contract

The UTF-8 JSON uses schema `oavl.media.v1`. Its fields are:

- `productId` (required operator input, no automatic match), `revision`, `view` (`front`, `rear`, `other`), `author`, `sourceUrl`.
- `rights.status` (`unknown`, `own`, `licensed`, `permission`), `rights.license`, `rights.notes`. These are unverified declarations. `publicationApproved` is always false. Check attribution and permission for derivatives and redistribution separately before sharing. Catalogue licensing does not extend to imported photographs.
- `source.width` and `source.height` are dimensions after image orientation. `corners` contains four normalized source-edge coordinate pairs in the order above. Coordinates run from 0 to 1 from the top left, X right and Y down.
- `outputToSource` is the row-major 3 × 3 inverse homography. Multiply the normalized output pixel centre [(x+0.5)/width, (y+0.5)/height, 1] by this matrix as a column, divide X and Y by the resulting third component and sample the oriented source bilinearly. `ratio` stores the input pair without claiming measured dimensions. `output` contains the suggested file name, width and height in pixels.
- `zones` is a list of rectangles with normalized `x`, `y`, `width`, `height` in the corrected output and optional `label` and `portId`. A downstream tool should resolve IDs against the exact product and revision.

The PNG is rendered from pixels, without copying original EXIF data. The JSON is a standalone record for downstream tools and does not embed the original. Store it privately with the source and output. No automatic publication or catalogue change occurs.

Run `node --test tools/media*.test.mjs` to check geometry, sampling, sidecars and language coverage.

## Media distribution policy

The open repository ships code and [manufacturer URLs](../site/official-photos.json). Third-party photographs remain with their publishers, outside the CC0 catalogue, offline packs, PDFs and MCP responses. Listing a URL or displaying an image does not grant reuse rights. Manufacturer previews may appear before explicit permission is obtained. Check publisher terms, restrictions and requests individually. Do not circumvent access controls or use an archive proxy.

For any future hosted collection, record separate rights for storage, display, transformations and redistribution. Keep grants and restricted originals private. Use portable object storage with versioned keys, checksums and purge support. Distribute only cleared assets with attribution.

## Public previews

The catalogue, comparison and equipment pages use [licensed site thumbnails](../site/commons/credits.txt) first. These remain available when external requests are off. When enabled, external requests load manufacturer previews and provide a Wikimedia fallback. The host sees the visitor's network address. Requests omit the referrer. External photos can be disabled in the catalogue or comparator for this browser. A personal picture takes precedence. A series label indicates a shared illustration.

Check the model, variant, publisher, origin allowlist and both renditions before adding a URL. An alternative URL may share the same provider. If both fail, the product stays visible. The monthly HEAD report identifies URLs for manual browser review. It never replaces images automatically.

[Request a correction or removal](https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=photo.yml) using a product URL only. This is a public form. Keep private evidence off GitHub.

Maintainers can preview a change with `node tools/withdraw-photo.mjs record panasonic-pt-rq25k`. Use `image URL` to cover all linked variants and fallbacks or `host NAME` for a publisher. Append `--apply` after review, run `node --test tools/official-photos.test.mjs`, publish both site copies, purge the registry cache and verify in a fresh browser. Keep exclusions on refresh. Existing browser caches are outside our control.

- Epson EB-U04 [front](https://commons.wikimedia.org/wiki/File:Epson_EB-U04-5357.jpg) and [three-quarter view](https://commons.wikimedia.org/wiki/File:Epson_EB-U04-5358.jpg), [rear](https://commons.wikimedia.org/wiki/File:Epson_EB-U04-5362.jpg) and [top](https://commons.wikimedia.org/wiki/File:Epson_EB-U04-5363.jpg) © Raimond Spekking / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) via Wikimedia Commons.
- [Epson EX3280](https://commons.wikimedia.org/wiki/File:Epson_EX3280_Projector.jpg) © TaurusEmerald / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) via Wikimedia Commons.

## Field photographs

Planned, with no public upload enabled yet. A field photo should explain something a studio shot cannot show, such as a fitted optic, connector clearance, rack depth or the scale of a cabinet. Keep a separate optional gallery per product and revision. Never substitute a field shot for a measured elevation or evidence of safe installation.

Pilot one owned or explicitly licensed image. Request model, configuration, what the view teaches, author credit, permitted uses and confirmation that the venue allows publication. Allow a non-identifying credit. Remove GPS and EXIF metadata from derivatives. Check faces, screens, serial numbers, QR codes, addresses, client branding and unreleased productions before publication. Reject sensitive material or obtain an approved redacted image. Require a separate moderation queue, constrained image decoding, size limits, duplicate detection and a withdrawal path. Link the record to a rights decision. Keep unapproved material out of Git, mirrors and offline exports.
