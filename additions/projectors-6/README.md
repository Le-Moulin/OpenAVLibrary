# Sixth projector batch

Run `python3 tools/build.py --check` from the repository root. The build validates the previous records, checks dependencies, then applies this batch before writing the catalogue.

## Applying the delta

1. Check [requires](requires.json) against the target. Reused profiles must retain the specified format, optical data and article number where given. A translated Barco display label is allowed if the exact article remains present.
2. Add [lens profiles](lenses.json) and [projectors](projectors.json). Only IDs in `requires.inventory` move from the minimal inventory. Preserve their identity and market status. Append [new minimal records](inventory.json) without enabling calculations.
3. Append the [lens links](links.json) to their named chassis. Preserve the existing first lens, order and all previous technical fields. Each attachment carries its own evidence. Do not replace an earlier projector record with a copy from this preview.
4. Keep [designation evidence](designations.json) separate from automatic resolution. A search hint is not a hardware equivalence. The regional and series entries require confirmation before selection. [Pending optics](pending.json) document a native format only. They are excluded from active lens counts and calculations.

## Measurement limits

Resolve each technical field through `factSources` and the selected lens record. A single physical lens may have different imaging-format profiles. The initial range on an interchangeable-lens body is a compatibility field. Require an explicit selection. Nominal ranges do not replace the manufacturer’s distance equations or dimensions.

- [HDX-W20 FLEX](https://assets.barco.com/m/2a7cc1ec7df0d6e7/original/HDX-W20-FLEX-en-Spec-sheet.pdf#page=2) and [HDX-4K20 FLEX](https://assets.barco.com/m/64c478b50e0913bf/original/HDX-4K20-FLEX-en-Spec-sheet.pdf#page=2) have center measurements. The latter uses 17,500 center lumens at 3840 × 2400. The WQXGA rating is different. The [Barco calculator](https://lenscalculator.barco.com/) entry R9008605 supplies an unqualified UDX-4K22 rating and separate 4K lens labels. All three are geometry-only configurations. Never use their reference values to calculate lux or compare area-averaged brightness. Exclude these records from any photometric export that discards this distinction.
- For RLM-W12 use R9006320 and the WU lens ratios. The [body sheet](https://assets.barco.com/m/583576490234220/original/RLM-W12-en-Spec-sheet.pdf#page=3) distinguishes 10,500 ANSI lumens from 11,500 center lumens. The commercial lens names are not the effective WU ranges.
- The [PT-DZ12000E manual](https://www.panasonic.com/content/dam/Panasonic/support_manual/Projectors/English/pt-d12000e_usermanual_pt-d_dz12000instructions_1627651833_.pdf#page=25) provides the 16:10 lens table. Confirm the shared brightness cell on page 120 before promotion. Do not import the adjacent PT-D12000E 4:3 profiles.
- The UK EB-L20000U and EB-L30000U records preserve their regional designations. Do not merge them automatically with Pro models carrying the NL suffix. The [EB-L30000U equations](https://files.support.epson.com/pdf/specs/specification_l30000useries_v120_en.pdf#page=16) vary by aspect ratio.
