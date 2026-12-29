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
