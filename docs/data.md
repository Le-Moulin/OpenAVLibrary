# Equipment data v1

Stable IDs are opaque and do not imply that products with the same model name are interchangeable. Files are UTF-8. Commit a version lock with the release manifest. Validate SHA-256 before import. Import new releases explicitly, preserving local modifications and existing projects.

| Key | Meaning |
| --- | --- |
| id, kind, brand, model | Identity, equipment family, manufacturer and commercial variant |
| url, checked | Public reference and ISO date of review |
| size, weight, power | Full XYZ dimensions in metres (Y up), kg, W. Straight catalogue truss uses the longitudinal X axis |
| resolution, matrixResolution | Output raster and physical matrix, width × height in pixels |
| `resolutionModes` | Documented output rasters. The list can include the primary raster. |
| `processingResolution` | Internal video processing raster. |
| `inputModes`, `inputSource` | Selected accepted signals with `resolution` and documented upper rate `maxHz`. Follow the timing source for connector and colour limits. |
| lenses | Compatible lens IDs on this chassis |
| lensProfiles | Per-lens overrides, including measured protrusion, nominal pair lumens and coupled shift limits when available |
| shiftRange, shiftAtLimit | Signed left, right, bottom and top travel in fractions of the full frame. Vertical interval at horizontal limit, respectively |
| shiftConvention | Display only. For a fraction of 0.1, full shows 10% and half shows 20% |
| throwRange, throwDistance, diagonalRange | Distance over image width, usable distance in metres, diagonal in inches |
| panelSize, pitch | Cabinet width and height in metres, pixel pitch in mm. Consult each panel's documented fields |
| geometrySource, cadUrl | External references, not a license to redistribute CAD |

The optical chart map is keyed by equipment ID. Only use a lens chart for a listed body and the recorded aspect ratio (default 16:10). Distance in centimetres is slope × diagonal in inches + intercept. A nominal chassis flux is not a measured pair flux. Do not combine independent shift maxima without a sourced envelope.

Use the entries in catalog/ as the baseline, and arrays in additions/ for new equipment. Rebuild with `python3 tools/build.py` and review the generated changes inside site/data/. Never put personal submissions or prices into the technical catalogue. Archived URL dates are independent of specification dates.

## Derived geometry

The geometry helper exports `envelopeFor(item)` and `envelopeGLB(envelope)`. An entry with no complete size or dated source returns null. A generated GLB contains a rectangular clearance volume, not a manufacturer's mesh. The X/Y origin is centred on the front face. Z increases towards the back. A lens marker is a front-face centre and is not the optical nodal point. Dimensions do not establish rigging capacity. Some cited CAD links refer to entire series, so check the exact revision.

## Compact projector drawings

Nine EB-L projectors have a second, more detailed planning mesh. For the [standard lens family](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=7), the 304 mm body and 36 mm lens projection span 340 mm. The [short-throw family](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=9) spans 368 mm with a 64 mm lens projection. Both use a 440 mm width and a lens centre 78 mm above the foot plane. The front datum stays at zero. The clearance envelope remains independently available. Feet, finishes, radii, controls, glass, grille details and connector positions are illustrative. Do not use these meshes for machining, mounting or clearance certification.
