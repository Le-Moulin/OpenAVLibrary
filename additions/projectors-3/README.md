# Third projector batch

The standard build promotes matching identities and validates each lens association. Run `python3 tools/build.py --check` and `node --test tools/projectors-3.test.mjs`.

[Projector records](full/) replace minimal identities in the published snapshot. [Lens records](lenses/) describe supported optical configurations. Some historical tables identify an option only by its ratio. Those profiles have a body-specific name and no invented order code. A single physical lens may have different profiles across imaging formats. Counts of profiles and pairings cannot be used as counts of physical lenses.

## Using the calculations

- Resolve each technical field through `factSources`. The tokens `url` and `source` refer to fields on that record. For compatibility, check both the projector reference and the selected lens profile. A list can be partial.
- When `lenses` is present, require a valid selection through `catalog().pair()`. The body ratio mirrors the first profile for format compatibility. The list order does not indicate a supplied lens. For a supplied zoom the record explicitly identifies that configuration.
- The range describes nominal optics. Verify the measurement datum, especially for folded lenses. The [ViewSonic LS832WU](https://www.viewsonic.com/global/products/sheet/LS832WU) specifies a ratio of 0.253 and a separate 28 cm clearance for a 100-inch image. Never substitute one measurement for the other. Missing shift limits remain unknown.
- A flux basis of `manufacturer` preserves an explicitly stated lumen rating with no confirmed measurement standard. Do not treat it as ANSI or ISO. A body rating is not a measured result for every compatible lens.
- The [TITAN comparison](https://www.digitalprojection.com/ja/projectors/titan-laser-wuxga-4k-uhd/) gives 31,000 and 25,000 lumens for the 33000 and 26000 models. Its column links identify the corresponding lens tables. The [E-Vision Laser 15000 WU sheet](https://www.digitalprojection.com/projector-spec-new.php?id=874) separates ANSI and ISO figures and lists eight lenses.

## Designations and regional scope

The following US product and support pages use two names for the same US order code. This evidence does not establish that a European package with a different code is interchangeable.

| US product | US support designation | Order code |
|---|---|---|
| [PowerLite 775F](https://epson.com/For-Work/Projectors/Classroom/PowerLite-775F-1080p-3LCD-Ultra-Short-Throw-Lamp-Free-Laser-Display/p/V11HA83120) | [PowerLite EB-775F](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-775F/s/SPT_V11HA83120) | V11HA83120 |
| [PowerLite 800F](https://epson.com/For-Work/Projectors/Classroom/PowerLite-800F-Full-HD-1080p-Ultra-Short-Throw-Laser-Projector-for-Classrooms/p/V11H923520) | [PowerLite EB-800F](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-800F/s/SPT_V11H923520) | V11H923520 |
| [PowerLite 810E](https://epson.com/For-Work/Projectors/Classroom/PowerLite-810E-3LCD-Extreme-Short-Throw-Lamp-Free-Laser-Display-with-4K-Enhancement/p/V11HA99020) | [PowerLite EB-810E](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-810E/s/SPT_V11HA99020) | V11HA99020 |
| [PowerLite 815E](https://epson.com/For-Work/Projectors/Classroom/PowerLite-815E-3LCD-Extreme-Short-Throw-Lamp-Free-Laser-Display-with-4K-Enhancement/p/V11HA99120) | [PowerLite EB-815E](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-815E/s/SPT_V11HA99120) | V11HA99120 |
| [PowerLite L210SF](https://epson.com/For-Work/Projectors/Classroom/PowerLite-L210SF-Wireless-1080p-3LCD-Short-Throw-Lamp-Free-Laser-Display/p/V11HA75020) | [PowerLite EB-L210SF](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-L210SF/s/SPT_V11HA75020) | V11HA75020 |
| [PowerLite L265F](https://epson.com/For-Work/Projectors/Classroom/PowerLite-L265F-1080p-3LCD-Lamp-Free-Laser-Display-with-Built-In-Wireless/p/V11HA72120) | [PowerLite EB-L265F](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-L265F/s/SPT_V11HA72120) | V11HA72120 |
| [PowerLite L790SE](https://epson.com/For-Work/Projectors/Classroom/PowerLite-L790SE-7%2C000-Lumen-Short-Throw-3LCD-Laser-Projector-with-4K-Enhancement/p/V11HB26020) | [PowerLite EB-L790SE](https://epson.com/Support/Projectors/PowerLite-Series/Epson-PowerLite-EB-L790SE/s/SPT_V11HB26020) | V11HB26020 |

[Fujifilm's announcement](https://newsroom-us.fujifilm.com/press-releases/press-release-details/2026/Fujifilm-Launches-FUJIFILM-PROJECTOR-ZUH12000-55bb3897f/default.aspx) uses ZUH12000 and FP-ZUH12000 for one model. Keep the FP designation. The [Panasonic installation instructions](https://eu.connect.panasonic.com/sites/default/files/media/document/2018-07/et-pkd100s_manual_de.pdf#page=1) group PT-D10000U and PT-D10000E for mounting. Do not transfer electrical or optical data on that basis. The [Korus lens table](https://www.christiedigital.com/globalassets/resources/public/020-104045-01-christie-lit-tech-ref-korus-series-ltr.pdf) explicitly covers the TAA model 4K1000A-KS. Its earlier mention in the base model's variant list is not a third projector.
