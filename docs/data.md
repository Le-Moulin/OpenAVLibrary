# Equipment data implementation

[Fields and units](https://openavlibrary.org/docs#data/fields) · [Verify a snapshot](https://openavlibrary.org/docs#data/verify) · [Guide source](../site/guide/en/data.md)

Treat stable IDs as opaque. Pin the manifest used for a project and import new releases explicitly so a catalogue change cannot overwrite local measurements or change an existing plan silently.

## Changing a field

1. Edit the [base records](../catalog/) or [additional records](../additions/). Give each new fact a public source.
2. Update the [validator](../tools/check_catalog.py) and its [tests](../tools/test_check_catalog.py). Review consumers in the [SDK](../index.mjs), [calculations](../site/optics.mjs) and [API schema generator](../tools/openapi.mjs).
3. Document the field in the [handbook](../site/guide/en/data.md) and its translations. Follow the [rebuild instructions](https://openavlibrary.org/docs#data/rebuild).

## Derived geometry

The geometry helper exports `envelopeFor(item)` and `envelopeGLB(envelope)`. An entry with no complete size or dated source returns null. A generated GLB contains a rectangular clearance volume, not a manufacturer's mesh. The X/Y origin is centred on the front face. Z increases towards the back. A lens marker is a front-face centre and is not the optical nodal point. Dimensions do not establish rigging capacity. Some cited CAD links refer to entire series, so check the exact revision.

## Compact projector drawings

Nine EB-L projectors have a second, more detailed planning mesh. For the [standard lens family](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=7), the 304 mm body and 36 mm lens projection span 340 mm. The [short-throw family](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=9) spans 368 mm with a 64 mm lens projection. Both use a 440 mm width and a lens centre 78 mm above the foot plane. The front datum stays at zero. The clearance envelope remains independently available. Feet, finishes, radii, controls, glass, grille details and connector positions are illustrative. Do not use these meshes for machining, mounting or clearance certification.

## Planning meshes

Use [planning.mjs](../site/planning.mjs) with the full hardware record. The helper is independent of the web interface. The package exports it under `./planning`.

```js
import { fittedLenses, planningModel, planningGLB } from './site/planning.mjs'
import { writeFileSync } from 'node:fs'
import rows from './site/data/hardware.json' with { type: 'json' }

const body = rows.find(row => row.id === 'epson-eb-pu2213b')
const lens = 'epson-elplu03s'
if (fittedLenses(body).includes(lens)) {
  const mesh = planningModel(body, lens)
  writeFileSync('assembly.glb', planningGLB(mesh))
}
```

Check `hasPlanningModel(item)` before offering a mesh. Missing geometry returns null. The mesh contains vertex coordinates in metres and a display tuple `dimensions` in millimetres. An interchangeable lens uses the measured pair protrusion, with the lens in nominal position. Its GLB root records both IDs and references. Child markers identify the centre at the housing and the lens front. These markers cannot establish an optical nodal point.

LED sections preserve cabinet extents. Rear frames are illustrative. Trusses use the nominal section, length and main chord diameter. Modelled diagonals use `braceDiameter` where supplied, otherwise an illustrative fraction. Connector details and diagonal layout require separate manufacturer drawings. [Viewer guide](https://openavlibrary.org/docs#models/fitted)

## Equipment sheet exports

Run `node tools/export-sheets.mjs en /tmp/oavl-sheets-en` with a new directory to generate the English A4 sheets. Other locale codes are `fr`, `de` and `es`. The [browser export](https://openavlibrary.org/docs#catalog/sheet) also supports choosing a fitted lens and exporting SVG, CSV or JSON. All diagrams are generated from catalogue dimensions. No manufacturer files are embedded.

The [record formatter](../site/record.mjs) supplies both the detail view and document fields. The [vector writer](../site/vector.mjs) uses the standard PDF Helvetica fonts and Windows-1252 encoding. Review font coverage before adding another writing system. The SVG is a labelled presentation graphic with independent view scales. Use GLB for metre-scale geometry.

## External models and incomplete geometry

Run `node tools/geometry-coverage.mjs > coverage.csv` outside the public directory to reproduce the optical coverage report. Each row represents a catalogue ID. Several optical profiles can describe the same physical part. Measurements use the cited revision.

| Field | Intended use |
| --- | --- |
| `size` on a lens | Detached dimensions in metres. A documented circular diameter can supply both width and height. |
| `lensDiameter` on a lens | Detached barrel diameter in metres, when explicitly recorded. The procedural barrel is an approximation. |
| `lensProfiles[id].lensLength` on a projector | The lens projection from that particular housing, in metres. A hood can change this value. |
| `mountSource`, `cadScope` | Installation reference or assembly-only scope of an external CAD link. |
| `modelFiles[]` | Format, label, public URL and scope. `assembly` is a combined installation, `series` can include multiple configurations and `productModel` identifies an individual product listing. |
| `mountedCases` in record exports | Body, protrusion and total axial depth in mm, with the linked drawing. These are computed from the body and lens profile. |

The full dataset remains available through the original IDs. [Panasonic CAD](https://docs.connect.panasonic.com/projector/download/cad/index.html) and [lens downloads](https://docs.connect.panasonic.com/projector/download/cad/option.html) distinguish Revit families, STEP assemblies and lens drawings. The series label identifies the intended host. A matching lens on a different projector can have a different protrusion. STEP and Revit links point to the publisher. BIMobject links open catalogue listings and can require registration. No external model is bundled. Downloads have not been tested in every target CAD application.

For archival research, a missing standalone size is an open question. Never derive it by subtracting a chassis depth from an installed depth. A header or filename check cannot verify a fit.

## Projector lookup and calculation

Keep the primary hardware snapshot and the manufacturer's [identity extension](../site/data/projector-inventory.json) separate. The website and HTTP/MCP search expose the latter with `kind: projector` and `inventoryOnly: true`. These entries can be corrected but cannot be calculated. Use an existing ID when promoting it. A supplied zoom is marked `lensConfiguration: supplied`. This does not imply a built-in lens or compatibility with another zoom. Where available, `factSources` resolves field-level evidence and `lifecycleSource` supports discontinuation.

The optional [PJLink reference](../modules/pjlink/README.md) is descriptive only. Full equipment responses include `pjlink` when reviewed. Follow the source page for each capability. Absence of a profile means unknown. The LED field `nitsRange` gives a documented brightness interval. Its upper limit remains in `nits` for compatibility.
