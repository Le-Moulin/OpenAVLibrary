# Fifth projector batch

From the repository root, run `python3 tools/build.py --check` to validate the combined catalogue and its checksums.

## Evidence and optical scope

- [Full records](full/) provide calculation inputs. [Minimal records](minimal/) stay outside hardware.json. [Lens profiles](lenses/) describe supported configurations. Select a lens through `catalog().pair()` whenever a lens list exists. Do not substitute the first body range for a lens choice.
- Each technical field points to a source through `factSources`. Resolve `url` and `source` on that row, or follow the direct HTTPS reference. Some product pages present several models. Check the exact model and market in the relevant column. Similar suffixes may indicate different hardware, lens packages or order codes.
- The [Barco calculator](https://lenscalculator.barco.com/) distinguishes the F80-Q9 revisions. The verified FLD configurations require an adapter. Use the UX column for UDX-U45LC. The [LW401](https://www.christiedigital.com/products/end-of-support/projectors/christie-lw401/) and [LW551i](https://www.christiedigital.com/products/end-of-support/projectors/christie-lw551i/) short zooms are described by range because the brochure and accessory lists disagree on part numbers.
- `throwRangeBasis` marks calculated reference ratios. The corresponding `throwChart` represents distance in centimetres as a function of diagonal in inches. Use the active raster, including the full 4096 × 2160 panel for the applicable JVC tables. A digital zoom setting or a mounting clearance does not establish an optical ratio.
- The [Casio XJ-A252 table](https://casio.jp/projector/products/xj_a252/spec/) gives only a wide distance at 300 inches. The modeled interval ends at 200 inches. The [InFocus IN13x and IN213x tables](https://cdn.infocus.com/2020/01/UM_IN13X_IN13XST_IN213X_English.pdf#page=19) likewise use complete rows for both zoom endpoints. Rounded installation tables provide estimates.
- `lumensBasis: LED` preserves the manufacturer's LED lumen rating. The optical evaluator returns no lux estimate for that basis. Consumers of the JSON bundle must apply the same restriction. Avoid passing such ratings to photometric tools that discard the basis. The `manufacturer` and `standard` labels do not imply an ANSI or ISO test. Check the selected lens, brightness mode and test conditions before comparing models.

Run `node --test tools/projectors-5.test.mjs` to verify catalogue integrity, optical round trips, variant handling, distance checkpoints and the LED illuminance safeguard.
