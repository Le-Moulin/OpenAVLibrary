# Sixth batch · PJLink addendum

Reviewed 2026-12-29 against the 19 projector records in additions/projectors-6/projectors.json at 3b59b124. Only the seven additions are in scope. This is a documentary lookup. No equipment, credentials, command strings or copied manuals are involved.

## UDX-4K22 decision

**Accept barco-udx-4k22 for R9008605 under the existing barcoUdx profile.** The part restriction is in notesEn in batch 6, not a structured order-code field. The official support page identifies the article. The command evidence refers to the model. There is no separate per-article conformance test or claim of compatibility with an arbitrary firmware.

1. [Barco product support](https://www.barco.com/en/support/udx-4k22) identifies UDX-4K22 as R9008605, discontinued. UDM-4K22 is its replacement and remains a different ID.
2. [Barco R5906112 version history](https://www.barco.com/en/support/docs/r5906112) lists UDX-4K22 and edition 21 dated July 2024. The [edition 21 model index, p. 75](https://www.manualslib.com/manual/3651216/Barco-Udx-Series.html?page=75) locates this model at p. 84. The [edition 25 manufacturer index](https://www.barco.com/manuals/R5906112/index) and [A.5](https://www.barco.com/manuals/R5906112/nw607jqo2w3i.html) explicitly name UDX-4K22.
3. [D.1 on Barco's site](https://www.barco.com/manuals/R5906112/zweecd1065fw.html) confirms the findings of the paginated guide, [pp. 130](https://www.manualslib.com/manual/3651216/Barco-Udx-Series.html?page=130) and [131](https://www.manualslib.com/manual/3651216/Barco-Udx-Series.html?page=131). Class 2, power status and video-only mute are documented. Video mute requires On or Ready. Error reporting covers only the general “other” category. Freeze and source-hour retrieval are explicitly unavailable over PJLink. Electrical SDI and HDMI selection remain unknown because source order depends on installed boards.
4. No minimum firmware was established. The history describes an internal release in connection with Pulse 2.4.x. This is insufficient to identify a public minimum. No class-based inheritance to HDX, UDM, FLEX or another article.

## Six further admissions

| Exact model | Class | Reference and boundary |
| --- | --- | --- |
| Epson EB-L20000U | 2 | [413702000EN](https://files.support.epson.com/pdf/specs/specification_l20000useries_en.pdf#page=51), pp. 3, 12, 29, 51–52. The PJLink list identifies slots rather than a fixed HDMI input. The supplied interface board alone does not establish an HDMI selection. Electrical SDI is a separate BNC input. |
| Epson EB-L30000U | 2 | [413986702EN](https://files.support.epson.com/pdf/specs/specification_l30000useries_v120_en.pdf#page=46), pp. 3–4, 13, 32, 46–47. HDMI and electrical SDI documented. A lens firmware note on p. 20 is unrelated to PJLink. Both Epson references explicitly exclude independent video-only mute. |
| Panasonic PT-RZ12K | 1 | [TQBJ0904-1](https://www.projectorcentral.com/pdf/projector_manual_9144.pdf#page=192), pp. 1, 192, 214. Named chassis, two SDI inputs, separate source counters. |
| Panasonic PT-RZ570 | 1 | [TQBJ0945-1](https://www.projectorcentral.com/pdf/projector_manual_9222.pdf#page=156), pp. 1, 156. Independent picture blanking is listed. Do not equate it with a mechanical shutter. No transfer to RZ575. |
| Panasonic PT-RZ670 | 1 | [TQBJ0712-1](https://www.cpl.tech/wp-content/uploads/2018/10/Panasonic-PT-RZ670-User-Guide.pdf#page=165), pp. 1, 165, 181. The SDI row is restricted to RZ670 in this shared manual. |
| Panasonic PT-RZ770 | 1 | [DPQP1064ZA](https://www.projectorcentral.com/pdf/projector_manual_9492.pdf#page=183), pp. 1, 183, 204, cross-checked against [Panasonic DPQP1064ZD](https://eu.connect.panasonic.com/sites/default/files/media/document/2025-08/rz770_rz660_manual_en.pdf#page=186), pp. 1, 186. Includes the B/W configurations in batch 6. |

All six document power status, error status and light-source hours. No PJLink firmware floor is given for these six profiles. Panasonic PDF links point to manufacturer manuals hosted on third-party mirrors. Keep these links under review. Existing catalogue order-code and optical limits remain unchanged.

## Exclusions from this delta

- **HDX-W20 FLEX, HDX-4K20 FLEX and RLM-W12** are outside R5906112. Neither a similar name nor a control port establishes coverage.
- **PT-DZ13K and PT-DZ10K** are candidates for a regional follow-up. The [U manual](https://www.projectorcentral.com/pdf/projector_manual_7595.pdf#page=169) and [E manual](https://www.projectorcentral.com/pdf/projector_manual_9912.pdf#page=169) cover main firmware 4.04 onward, pp. 1 and 169. The regional models differ in SDI input count between chassis. No broadening to unconstrained suffixes.
- **PT-DZ870, PT-EX12K and PT-RZ470** remain region-specific leads. The [DZ870U manual](https://eu.connect.panasonic.com/sites/default/files/media/document/2024-04/PT-DZ870U_E_1409674553.pdf#page=167) covers main firmware 3.00 onward. The [EX12K network guide](https://na.panasonic.com/ns/4243_PT-EX12K_Network_Operation_Manual.pdf#page=23) names E and U. The [RZ470 guide](https://www.projectorcentral.com/pdf/projector_manual_9936.pdf#page=124) names EK and EW, with source-time inquiry unavailable on that scope.
- **EB-535W, MW550, EH330UST and VPL-FHZ65** lack an exact, sufficiently detailed class and capability table in this review. Their absence means unknown.
- The five identity-only additions and any accessory or designation records are outside the 19 full projector rows.
