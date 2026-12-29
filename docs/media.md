# Local photo studio

Serve the site over HTTP and open [media.html](../site/media.html?lang=en). An optional `id` query parameter fills the exact product ID. Use a public identifier in the URL. As with any page address, the hosting server can see the query. The studio never looks up the product or fetches a source URL.

To explore without a photo, choose **Try a synthetic 2U rack** before opening a file. The workshop draws a fictional audio panel locally with its corners already selected. Try full frame, realign the corners, or mark inputs. Its JSON declares `synthetic: true` and uses the reserved demonstration ID `synthetic-demo-2u`. Opening a real photo restores the prior product identity.

1. Open a JPEG, PNG or WebP from the device. Keep your original separately. The studio works on decoded pixels in browser memory and clears the working image when the page closes. Input is limited to 24 megapixels and 16,384 pixels per side. Memory limits may be lower on phones.
2. Select front, rear or other and identify the product and revision. For an ordinary equipment photo keep the full frame. For an elevation, place corners 1–4 at the top left, top right, bottom right and bottom left of the same flat panel. Arrow keys move a focused handle by one source pixel, Shift by ten.
3. Enter the width and height of that panel in millimetres or a known proportional pair. For a full frame without supplied dimensions, the initial pair is the source pixel size. When the link proposes corners without dimensions the fields stay empty until you supply a pair. The nominal 19-inch rack shortcuts use 482.6 mm × 44.45 mm per U. Use actual face dimensions when available. A perspective transform corrects a plane only. It cannot infer the aspect from a single oblique photo, show hidden ports, correct lens distortion or flatten projecting controls.
4. Optionally drag rectangles on the corrected preview and enter connector labels and port IDs. Check these zones again after moving the corners. The rectangles stay fixed relative to the output, and never appear in the PNG.
5. Record the credited author, source URL if available, rights basis, license and conditions. Download **both** the PNG and JSON after the final adjustment. Replacing the source clears zones and credits. Reloading clears the draft. The photo and form data are never uploaded. The language selector uses the site's shared language preference.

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

Link directly to the official product page when rights are unknown. No hotlink proxy, archive cache or automated rehosting. [NetBox](https://github.com/netbox-community/devicetype-library) keeps elevation images in its repository. For OAVL, keep the core download small. Consider [Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/en) on a per-file basis and [Open Icecat](https://iceclog.com/open-content-license/) under its own terms. A project's data licence does not establish authority over every image.

Before publishing, verify exact model, variant, face, ownership, licence, credit and permission for each of storage, display, modification and redistribution. Preserve a rights record and review withdrawals. A future media manifest should identify the revision, SHA-256, source, pixel dimensions, transformations, attribution and permitted uses. Store approved files separately on portable object storage such as R2 or S3. Keep restricted originals and grants private. Ship only redistributable assets in optional offline packs with attribution. Never include third-party media under the catalogue's blanket CC0 declaration.

## Public previews

The [preview registry](../site/public-photos.mjs) is distinct from the CC0 catalogue and the [manufacturer links](../site/manufacturer-photos.mjs). Only reviewed photographs may be displayed. Record the exact model, author, source, permission or licence, and approved image URLs. Do not treat a product page, a shared series photograph or a social preview as a grant. Do not bypass framing or access restrictions.

The browser requests Wikimedia thumbnails directly with anonymous CORS and no referrer. The host still receives the visitor's network address. Both thumbnail hosts belong to Wikimedia. A failed request switches once to the other host. If neither works the preview is hidden. A personal image overrides the public version in the same browser. No pixels are copied into data releases, PDF exports or MCP responses.

- Epson EB-U04 [front](https://commons.wikimedia.org/wiki/File:Epson_EB-U04-5357.jpg) and [three-quarter view](https://commons.wikimedia.org/wiki/File:Epson_EB-U04-5358.jpg) © Raimond Spekking / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) via Wikimedia Commons.
- [Epson EX3280](https://commons.wikimedia.org/wiki/File:Epson_EX3280_Projector.jpg) © TaurusEmerald / [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) via Wikimedia Commons.

For a new manufacturer, verify written display permission and the allowed origin, check the exact variant, anonymous CORS, dimensions, redirects and attribution. Record any expiry or removal instructions. Mirroring requires separate copy and transformation rights where applicable. A withdrawn image must be removed from both URL choices and any cache under our control. Test the direct display, local override, recovery and missing-image cases before deployment.

## Field photographs

Planned, with no public upload enabled yet. A field photo should explain something a studio shot cannot show, such as a fitted optic, connector clearance, rack depth or the scale of a cabinet. Keep a separate optional gallery per product and revision. Never substitute a field shot for a measured elevation or evidence of safe installation.

Pilot one owned or explicitly licensed image. Request model, configuration, what the view teaches, author credit, permitted uses and confirmation that the venue allows publication. Allow a non-identifying credit. Remove GPS and EXIF metadata from derivatives. Check faces, screens, serial numbers, QR codes, addresses, client branding and unreleased productions before publication. Reject sensitive material or obtain an approved redacted image. Require a separate moderation queue, constrained image decoding, size limits, duplicate detection and a withdrawal path. Link the record to a rights decision. Keep unapproved material out of Git, mirrors and offline exports.
