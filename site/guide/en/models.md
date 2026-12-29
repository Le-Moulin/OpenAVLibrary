# 3D models and clearance envelopes

Bring equipment into a venue plan at the right scale, then reserve space for lenses, mounts, cabling and access. Open the equipment record in the [catalogue](./index.html#catalog) to see which geometry and drawings are available.

## Choose the geometry {#choose-geometry}

| Resource | What it contains |
| --- | --- |
| **3D clearance envelope** | A rectangular volume built from the full dimensions in the record. It needs three positive dimensions, a dated record and a reference. Use the record’s dimension basis to see what the volume includes. |
| **3D model** | Planning meshes for supported projectors, LED cabinets and straight trusses. Dimensions follow the linked references. Details such as vents, rear frames and bracing are schematic. |
| **Manufacturer CAD file** | An external file or download page under **Sources** when available. Verify the exact variant, units, drawing revision and terms of reuse. Some links cover a whole series. |

Drag the preview to rotate it, or focus it and use the arrow keys. Press `Home` or choose **Reset view** to return to the initial view. If the record has neither a complete volume nor a model, check the manufacturer’s drawing.

## Export at the right scale {#export}

1. Open [Epson EB-L890E](./index.html#detail/epson-eb-l890e). The optic is included in the default **3D model** view, which shows 440 × 138 × 340 mm. Select **Model GLB** to download it.
2. Select **Body envelope** to see a 304 mm depth from the front of the housing. Choose **Download envelope GLB (m)** for that volume. The installed optical assembly protrudes 36 mm in the detailed model. The short-throw [EB-L690SE](./index.html#detail/epson-eb-l690se) has a 368 mm installed depth, including a 64 mm lens projection.
3. Import the GLB in metres and check a known dimension, such as the EB-L890E’s 0.440 m width. Check the target app’s axis conversion before positioning it on a plan.

For equipment with a housing, local `X` and `Y` are centred across the front face, `Y` points up and `Z` increases towards the back. The detailed mesh keeps the front of the housing at `Z = 0`, with the protruding lens at negative `Z`. Where provided, **Reference point coordinates** lists the lens centre and mounting markers in millimetres. Envelope GLBs carry them as named nodes in metres. The lens marker is a front-face location. Use the manufacturer’s optical-distance reference for the [throw calculation](#calculator/setup).

## Frames and enclosures {#accessories}

Open the accessory from a projector record and check the matching source before placing its volume. The [Epson ELPMB59 frame](./index.html#detail/epson-elpmb59) has published dimensions of 722 × 354 × 642 mm and a mass of 13.5 kg for the complete frame. The [Tempest Cyclone 55.200.L outdoor enclosure](./index.html#detail/tempest-cyclone-55-200-l) lists 860 × 460 × 860 mm and 46 kg in its landscape configuration. The ordering guide names the Epson EB-PU22xx series as typical. Confirm the exact projector, lens and ordered variant.

Place the accessory and projector as separate objects. The envelope represents the outside dimensions. Check the usable opening, adjustment range, vent paths, access doors, tails and working space on the installation drawing. Use the manufacturer’s documented mounting hardware and clearances for the selected orientation. A frame or enclosure’s own weight is only one part of the installed assembly.

## Truss, base plates and LED {#truss-led}

For a straight truss section, local `X` is longitudinal. The [Prolyte VER-H30V-L025](./index.html#detail/prolyte-ver-h30v-l025) envelope is 250 mm along `X` with a nominal 290 × 290 mm cross-section. Place [base plates](./index.html#detail/global-truss-f14base) separately and use the exact series, connectors and supplier drawings to check the assembled geometry. Use the manufacturer’s load tables and the project’s rigging design for capacity and mounting decisions.

LED panel dimensions describe cabinet width and height. The envelope adds cabinet depth. For a test layout, place four [ROE Visual BP2V2](./index.html#detail/roe-visual-bp2v2) cabinets across by two high. At 500 × 500 mm and 176 × 176 px per cabinet, the nominal array is **2 × 1 m** and **704 × 352 px**, with 90 mm of cabinet depth. Check the accumulated footprint including mounting, rear access and cable clearance. Consult the cabinet and processor specifications for a usable build.

## Fit a lens and export the assembly {#fitted}

Use the **3D model** filter on desktop. On the [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b), choose **ELPLU03S** under **Fitted lens**. The 492 mm housing plus 60 mm of protrusion gives 552 mm in depth. Compare the body envelope and the fitted model before exporting. Changing the lens here affects the preview and GLB only.

Only compatible lenses with a documented projection beyond the housing and diameter appear in the 3D selector. Folded optics need separate drawings. The model uses the nominal position without optical shift. The centre marker is a mechanical reference. Check the throw datum in the lens chart.

Try the [triangular truss](./index.html#detail/prolyte-h30d-l200) and [LED cabinet](./index.html#detail/roe-visual-bp2v2). The truss uses the published section and main tube diameter. Bracing layout and rear cabinet details are illustrative. Obtain assembly drawings and load data separately.

## Find drawings and external 3D files {#external}

On desktop, **External 3D file** filters records with STEP, Revit or BIMobject links. Check the stated scope. A series archive may cover several configurations. An assembly can include both projector and lens. Files stay with their publishers and may require an account or licence.

Use **Detached lens** dimensions for transport. For installation, add the documented protrusion to the housing depth. The [Epson ELPLU03S](./index.html#detail/epson-elplu03s) is 240 mm long. On the EB-PU2213B, 60 mm extends beyond the 492 mm body, giving **552 mm** overall.

The [BenQ LS1ST4](./index.html#detail/benq-ls1st4) drawing gives the installed depth on the LU9800. Detached length is unknown. Use OAVL diagrams for planning and check mounts, travel and clearances on the original drawing.
