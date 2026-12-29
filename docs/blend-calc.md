# Projector and lens library for Blend Calc

[Blend Calc](https://github.com/stoatworks-labs/blend-calc) plans edge blends on flat and cylindrical screens. Export the Open AV Library equipment data to its existing library format with a local Node.js command.

```sh
node tools/blend-export.mjs > blend-calc-library.json
```

Run the command from an OAVL checkout with Node.js 22 or later. It reads `site/data` and checks `hardware.json` and `optics.json` against their release manifest. Use `--data-dir /path/to/data` to export another unpacked OAVL release with those three files together. The exporter works offline and reads equipment data only.

1. In Blend Calc, open **Edit library**. Use **Export JSON** to back up your existing library. **Import JSON** replaces that library, including your custom entries.
2. Select `blend-calc-library.json` with **Import JSON**, then click **Done**. Reselect **Brand** and **Model** for the current design. A design that refers to a previous library’s projector ID needs a model from the new library.
3. Pick one of the model’s listed lenses. Blend Calc can add its own generic lens classes when it reloads. Generic classes are placeholders for planning.

[Download the ready-to-import JSON](https://github.com/Le-Moulin/OpenAVLibrary/releases/latest/download/blend-calc-library.json) from the latest release. Back up your custom library first.

## Equipment fields and estimates

From 0.9.0-rc.3, the exporter skips centre-only ratings, perceived LED lumens and the unqualified UDX-4K22 rating. The target requires a numeric output and cannot preserve their measurement constraints. LED sources with ANSI or ISO measurements remain eligible. The OAVL catalogue retains the geometry of the excluded models.

Starting with OAVL 0.3.1, the export leaves every projector marked unverified in Blend Calc. A source date alone cannot confirm settings in another application. Check the raster, lens, shift and light output before marking a model verified.

Each projector has a dedicated lens series. The series includes only its OAVL pairings, or the integrated optic if the projector has a built-in lens. The notes retain source URLs, dates, and optical limits from OAVL where available.

| Field | What the export contains |
| --- | --- |
| Raster | Published output dimensions for the pixel budget. `--raster matrix` uses the physical matrix where OAVL records it and the published output otherwise. The projector’s notes give both values when known. |
| Throw | Nominal wide and tele ratios. Blend Calc uses constant ratios. Consult any linked distance chart for the screen size and distance datum you plan to use. |
| Lens shift | Symmetric travel available on each side, in percent of the full image dimensions. A locked mechanism exports zero travel. Unknown travel is left blank. Signed limits, couplings and fixed offsets are recorded in lens notes where available. Check the combined shift in OAVL or the manufacturer’s chart. |
| Light | The chassis’s published lumens for Blend Calc’s luminance estimate. The lens notes give published pair lumens where OAVL has them. Review this value for the selected lens before estimating on-screen brightness. |

The export uses the `projectors` and `lensSeries` arrays accepted by the [Blend Calc library editor](https://github.com/stoatworks-labs/blend-calc/blob/b260c66b7bd3ad240af56192a899dadaeb395d1b/src/components/LibraryEditor.tsx). OAVL’s data license is [CC0 1.0](../licenses/CC0-1.0.txt).
