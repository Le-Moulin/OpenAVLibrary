# PJLink reference for projector comparison

The only consumer file is [pjlink.json](pjlink.json). Run `python3 modules/pjlink/check.py` from the repository root. The site build includes this extension for equipment pages and MCP lookups. See the [evidence and exclusions](evidence.md) for the additional profiles.

Look up an exact hardware ID in `models`, then use that key in `profiles`. Missing IDs have no assessment. Never infer support from a family name, PJLink class, physical connector or neighbouring model. The review date applies to this snapshot. Source keys resolve through `sources`. Use the source URL with the printed page number for each fact. The firmware floor applies to the cited manual, with null for unspecified scope. It establishes no minimum operating version.

- `documented` means the manufacturer lists the specific capability.
- `conditional` requires the stated board. Show the condition next to the feature.
- `unsupported` means the source excludes that use or restricts it to the other listed models.
- `unknown` means no conclusion. Never display this as a negative.

Power status does not establish standby wake. Video-only mute is independent of combined mute or physical shutter operation. Electrical SDI excludes optical SDI. Freeze refers to image hold. Hours concern the light source. None of these entries certifies a software pairing or a field test.

The [Panasonic manual](https://bizpartner.panasonic.net/public/ppr/file_view/208536#page=315) covers four named projectors from firmware 4.00. Page 316 qualifies the optional input board. The [Epson specification](https://files.support.epson.com/pdf/specs/specifications_ebpu2220series_en_r103.pdf#page=67) limits SDI selection to three B variants and explicitly excludes independent video mute on page 68. Only original factual summaries are included. Rights to linked publications remain with their respective owners.
