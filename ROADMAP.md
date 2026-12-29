# Open AV Library · scope and roadmap

OAVL is the common equipment catalogue maintained by Le Moulin Computer Club. A technician can verify a setup, a contributor can improve the underlying facts and a developer can build a competing or complementary application using the same public interfaces. Keep the technical dataset usable without our website, accounts, prices or infrastructure.

## Where a feature belongs

| Question | Owner and acceptance criterion |
| --- | --- |
| Does the fact remain true when the device changes venue? | Catalogue. Store a model or variant, scoped identifiers, units, evidence and unknowns. Keep each optional module independently downloadable. |
| Does it help someone document a product? | Contribution tools. Keep source material local until rights and review allow publication. |
| Can multiple applications reuse the calculation? | A standalone module with documented inputs, test vectors, limitations and no mandatory hosted service. |
| Can a user answer a bounded question and export the result? | A catalogue tool. Provide an immediately useful example, editable inputs, visible assumptions and a portable output. |
| Does it require customer projects, an editable canvas, revision history or collaborative production? | A separate application consuming the public catalogue. Projects own their instances, cables, custom devices, stock and measurements. |

If a feature remains valuable without the catalogue, evaluate it as an independent product. A new tool should identify a real task, an existing alternative, data gaps it can uncover, a maintainer and an exit path into a specialist tool. Prioritise accuracy, not the number of tools.

## Delivery sequence

1. **Foundation and adoption.** Keep stable IDs, data snapshots, provenance and local import examples. Verify releases on independent hosts. Publish field coverage separately from accuracy, a change policy and migration notes. Keep the handbook as the multilingual source of usage instructions. Track [external handoffs](docs/directory.md) separately from applications that consume OAVL directly.
2. **Equipment views.** Start with a rights-cleared front and rear pair. Bind measured connector zones to stable port IDs. Keep envelope, technical drawing, photo, schematic symbol and detailed mesh distinct. [Field photography](docs/media.md#field-photographs) is a separate contribution type. Never infer hidden sockets. Test two revisions of the same model.
3. **Signals.** Model connector, direction, protocol, bandwidth, signal format, colour depth, simultaneous port modes, conversion and routing. A reusable checker should distinguish documented compatibility, conditional support, required conversion, incompatibility and missing evidence. Return the reason and source per hop. Test RJ45 control versus LED, 12G to 3G, HDCP and shared outputs. Current rack checks remain preliminary.
4. **Quick tools.** Projection covers one surface, optical limits, pivot, pixels, brightness and solution comparison. LED covers cabinet counts, raster, mass, power, viewing distance and documented controller limits. Rack covers known units, depth, available ports, exported connections and eventually an automatically laid-out diagram. Lighting covers fixture modes and a single beam. Truss covers documented dimensions and geometric fit. Do not certify load capacity or structural safety.
5. **Handoff.** Start with a read-only automatic signal diagram from the portable patch file. Offer orientation, grouping, unused-port filtering and SVG/PDF/JSON export. Check round trips without losing custom IDs. Evaluate a specialist diagram editor separately before adding drawing controls.

## Boundaries for specialist projects

Keep multi-projector venue simulation, occlusion, calibration, full LED processor assignment, rigging calculations, show control and installation documents in dedicated software. A professional diagram editor could own manual routing, multiple sheets, groups, multipairs, cable lengths and labels, VLANs, redundancy, revisions, title blocks and teamwork. It must remain useful without a hosted OAVL account.

## Stewardship

Technical evidence takes precedence over sponsorship. Publish corrections through review, separate market data from facts and maintain offline recovery. Preserve versioned snapshots and disclose missing specifications. Give third-party tools the same data and export contracts as our own. Revisit priorities when a real integration or repeated task exposes a gap.
