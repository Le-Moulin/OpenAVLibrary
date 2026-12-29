# Equipment data implementation

[Fields and units](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/fields) · [Verify a snapshot](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/verify) · [Guide source](../site/guide/en/data.md)

Treat stable IDs as opaque. Pin the manifest used for a project and import new releases explicitly so a catalogue change cannot overwrite local measurements or change an existing plan silently.

## Changing a field

1. Edit the [base records](../catalog/) or [additional records](../additions/). Give each new fact a public source.
2. Update the [validator](../tools/check_catalog.py) and its [tests](../tools/test_check_catalog.py). Review consumers in the [SDK](../index.mjs), [calculations](../site/optics.mjs) and [API schema generator](../tools/openapi.mjs).
3. Document the field in the [handbook](../site/guide/en/data.md) and its translations. Follow the [rebuild instructions](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/rebuild).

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

LED sections preserve cabinet extents. Rear frames are illustrative. Trusses use the nominal section, length and main chord diameter. Modelled diagonals use `braceDiameter` where supplied, otherwise an illustrative fraction. Connector details and diagonal layout require separate manufacturer drawings. [Viewer guide](https://le-moulin.github.io/OpenAVLibrary/docs.html#models/fitted)

## Equipment sheet exports

Run `node tools/export-sheets.mjs en /tmp/oavl-sheets-en` with a new directory to generate the English A4 sheets. Other locale codes are `fr`, `de` and `es`. The [browser export](https://le-moulin.github.io/OpenAVLibrary/docs.html#catalog/sheet) also supports choosing a fitted lens and exporting SVG, CSV or JSON. All diagrams are generated from catalogue dimensions. No manufacturer files are embedded.

The [record formatter](../site/record.mjs) supplies both the detail view and document fields. The [vector writer](../site/vector.mjs) uses the standard PDF Helvetica fonts and Windows-1252 encoding. Review font coverage before adding another writing system. The SVG is a labelled presentation graphic with independent view scales. Use GLB for metre-scale geometry.
