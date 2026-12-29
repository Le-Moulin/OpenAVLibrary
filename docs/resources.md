# Related projects and recommended resources

These independent projects complement [Open AV Library](../README.md). The [Blend Calc exporter](blend-calc.md) produces an import file. The LED catalogue exports individual panels for LED Wall Configurator. Other examples use manual handoffs. A listing does not imply a tested integration or endorsement.

## Projection and LED walls

| Project | When to use it | Code license |
| --- | --- | --- |
| [Blend Calc](https://github.com/stoatworks-labs/blend-calc) | Estimate overlap, effective canvas resolution and lens requirements across a flat or curved projector array. The author flags the bundled equipment data as unverified. Check the exact projector and lens against manufacturer charts. | MIT |
| [MapMap](https://github.com/mapmapteam/mapmap) | Warp video onto physical surfaces. Start with a grid at the chosen output resolution to check alignment before loading content. | GPL v3 |
| [LED Wall Configurator](https://github.com/ItzMorphineTime/LED_Configurator) · [Browser demo](https://itzmorphinetime.github.io/LED_Configurator/) | Lay out flat or curved wall sections and generate panel IDs. Enter each cabinet’s dimensions and pixel count from its record. | Apache-2.0 |

For physical alignment, [Splash and Calimiro](https://sat-mtl.gitlab.io/documentation/splash/en/tutorials/calimiro_calibration.html) describe calibrating cameras and projectors against a scene.

**Try an LED cabinet.** Open [ROE Visual BP2V2](https://le-moulin.github.io/OpenAVLibrary/#detail/roe-visual-bp2v2), choose **LED Wall Configurator ↓** and save your current design in the other application before importing. A flat 1 × 1 section replaces the current layout. Set the rows and columns after import. Developers can call `ledWall(item,10,6)` from [led-wall.mjs](../site/led-wall.mjs) for a pre-sized section. [Upstream format tested](https://github.com/ItzMorphineTime/LED_Configurator/blob/cd3fd3f45b55597297dc8d235d2cb70b4442cd8c/index.html#L4941-L5009).

**How many unique pixels are left after blending?** Two 1920 × 1200 outputs sharing 192 horizontal pixels provide a nominal 3648 × 1200 canvas at 1:1 scale before geometric correction. Count the shared strip once. Check the [output mode](https://le-moulin.github.io/OpenAVLibrary/docs.html?lang=en#calculator/pixels) before sizing the media.

## Fixture libraries and scene exchange

| Project | When to use it | Code license |
| --- | --- | --- |
| [Open Fixture Library](https://github.com/OpenLightingProject/open-fixture-library) · [Browse fixtures](https://open-fixture-library.org/) | Find a DMX personality, compare modes or contribute a correction. For catalog developers, the [fixture format](https://github.com/OpenLightingProject/open-fixture-library/blob/master/docs/fixture-format.md) and [submission API](https://github.com/OpenLightingProject/open-fixture-library/blob/master/docs/rest-api.md) show how one community maintains structured definitions. | MIT |
| [pyGDTF](https://github.com/open-stage/python-gdtf) | Inspect device geometry, DMX modes and channel definitions in a GDTF file with Python. | MIT |
| [pyMVR](https://github.com/open-stage/python-mvr) | Read scene objects, placements and fixture references in an MVR exchange file with Python. | MIT |
| [BlenderDMX](https://github.com/open-stage/blender-dmx) | Visualize lighting fixtures in Blender and inspect how a rig appears in a 3D scene. | GPL v3 |

**Where should a correction go?** Send an equipment dimension or lens pairing to [OAVL](../CONTRIBUTING.md). Send a channel mapping error in an OFL profile to [OFL](https://open-fixture-library.org/about). Include the fixture revision, mode and manual page so the maintainer can reproduce the issue.

## Technical references and open data

- **Device or scene?** Read the [GDTF specification](https://gdtf.eu/gdtf/prologue/introduction/) for a device definition and the [MVR specification](https://gdtf.eu/mvr/prologue/introduction/) for instances of devices arranged in a scene.
- **Checking a 3D export?** Use the [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) for units and axes, then run the [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) (Apache-2.0) on the GLB. Compare dimensions and mounting points separately against the manufacturer drawing.
- **Investigating a display mode?** The [Linux Hardware EDID repository](https://github.com/linuxhw/EDID) (CC BY 4.0) contains decoded monitor reports. Use them to study advertised input timings. A timing alone cannot establish the physical panel resolution.

## Suggest a resource

[Suggest an edit on GitHub](https://github.com/Le-Moulin/OpenAVLibrary/edit/main/docs/resources.md) with a canonical link, a specific AV task, a license reference and any important limitation. Prefer upstream projects over mirrors. Disclose your involvement and use direct links without referral codes.

Code licenses in the tables apply to the software. Check separate terms for fixture definitions, models, measurements and documentation before redistributing them. Linking a resource here does not place its contents under OAVL’s CC0 dedication.
