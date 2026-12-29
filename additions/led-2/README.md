# LED cabinet additions

The four files below add 32 LED cabinets.

| File | Records | Main distinction |
|---|---:|---|
| phocea-gemini.json | 8 | Two indoor and six outdoor configurations |
| absen-polaris.json | 9 | V10 and V2, with separate sizes and scan variants |
| roe-panels.json | 13 | Diamond, Black Marble, Ruby, Topaz and Vanish variants |
| infiled-cabinets.json | 2 | Exact GXmk2 and DBmk2 product suffixes |

## Units and interpretation

- Dimensions are in metres, ordered width, height and depth. The active face is in `panelSize`. The two INFiLED pages give only the face dimensions, so these records omit the three-axis envelope.
- Resolution counts native pixels across and down. Pitch is in millimetres. When rounded marketing values exceed the geometry tolerance, the record uses the horizontal face width divided by pixel count and explains the nominal pitch in English. This applies to Gemini P1.9, Vanish V8, V8S, V8T and V4ST.
- Power is in watts per cabinet. For Phocéa and Absen, multiply each published power density by the cabinet face area. Preserve fractional watts. For example, a 500 × 500 mm PL3.9 Pro V2 uses 267 × 0.25 = 66.75 W average and 800 × 0.25 = 200 W maximum. Absen specifies a ±15% tolerance. The ratings are product data and do not determine circuit capacity.
- Brightness uses cd/m². Where a range is published, `nitsRange` retains both endpoints and `nits` holds the upper endpoint. No power supply nameplate is substituted for average or maximum consumption.
- Each source URL identifies the manufacturer's technical table. Page anchors refer to the PDF page. Product documentation remains with its respective rights holders.

## Revision checks

The [Gemini technical sheet](https://www.phocealight.fr/wp-content/uploads/2024/07/Fiche-technique-Gamme-GEMINI.pdf#page=6) covers the indoor variants on page 6 and the outdoor variants on page 7. A 250 mm module occurs twice across and two or four times vertically. The indoor records use only the 500 mm square cabinet. Indoor IP30 and outdoor IP66 values remain separate.

The Absen North American specification sheets distinguish several variants with the same marketing name. Use the specified version, size and scan settings. The 3,840 Hz PL2.5 Pro V10 weight is unset because two sheets disagree. Verify the installed revision before relying on electrical or mechanical data.

Ruby F specifications use the [online model comparison](https://www.roevisual.com/ruby). The [July 2024 brochure](https://www.roevisual.com/uploads/files/Product%20File/Ruby/ruby-1.5fand1.9fand2.6f-vp-brochure-july.-15-2024.pdf#page=6) lists different power for RB1.5F. The Vanish V8 family follows the December 2022 specification table. The model name alone does not uniquely establish the installed hardware revision.
