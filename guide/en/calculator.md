# Projection calculator

Check whether a projector and lens can fill a flat image from a proposed position. The [calculator](./index.html#calculator) evaluates throw and lens shift separately and estimates average incident light where a rated output is available.

[Find and compare projectors](./find.html?lang=en&width=15.4&distance=7.7)

## Set up the projection {#setup}

Select the model to search by name or part number. Filter projectors by brand, resolution and brightness, or lenses by brand and throw ratio. The second choice shows documented matches. Discontinued models remain visible.

1. Choose **By projector** to see documented compatible lenses, or **By lens** to see documented compatible projectors. For an integrated lens the calculator uses the projector’s optical data.
2. Choose **Landscape** or **Portrait** and set **Lock** to **None**. Enter the full image width and optical throw distance in metres. Take the distance along the nominal optical axis, using the distance reference in the manufacturer’s drawing.
3. Enter horizontal and vertical lens shift as percentages of the full displayed width and height. Positive means right and up. Enter `10` for 10%. For a 15.40 m image, that is a 1.54 m horizontal offset from the centred position.
4. Read the status on **Projection** and on **H/V travel**. Open **Data and sources** to see the method, available ranges, the effective ratio based on native width, and links to the specifications.

## Test throw and zoom {#zoom}

Set **Lock** to **Width** to hold the image width and use **Optical zoom** to solve for throw distance. Lock **Throw distance** to hold the projector position and solve for image width. Enter your required dimension before locking it. `0%` is wide and `100%` is tele. Intermediate positions are interpolated between the two end stops. With **None**, edit both dimensions and read the inferred zoom when it falls within the optical range. A fixed-focal-length lens has no zoom adjustment.

The calculator uses a matching manufacturer chart when available, otherwise the documented throw ratio. The published distance and diagonal limits can further restrict a proposed setup. If one of the dimensions is outside its usable range, use the displayed range to choose a new position, image size or lens. **Undetermined** means the necessary throw data are unavailable.

## Worked example with Epson EB-PU2213B and ELPLU03S {#epson-example}

1. Open the [pair at 7.70 m](./index.html#calculator/epson-eb-pu2213b?lens=epson-elplu03s&width=15.4&distance=7.7&x=0&y=0&efficiency=100&orientation=landscape&lock=free). The landscape raster is 15.40 × 9.625 m (about 715 in diagonal). The published curve gives a throw range of 7.472–8.976 m for that width. The effective ratio is 0.500 and zoom is about 15.1% from wide.
2. Set **Lock** to **Width** and try `0`, `50` and `100` in **Optical zoom**. The calculated throw is about 7.472, 8.224 and 8.976 m respectively. Return to **None** and set the distance back to 7.70 m.
3. Enter `10` horizontal and `0` vertical. The point sits at the horizontal limit. Enter `1` vertical and **H/V travel** goes out of range even though the throw still fits. The maximum vertical travel at the horizontal end stop is zero for this pair.
4. With those offsets still entered, select **Portrait**. The raster becomes 9.625 × 15.40 m and the offsets become `+1%` horizontal and `−10%` vertical. Throw and area are unchanged. Return to **Landscape** to restore the original axes. Check the projector manual for permitted portrait mounting.
5. Reset both shifts to `0`. At **Light output used** `100%`, 11,300 lm over 148.225 m² gives about **76 lx**. At `80%` it gives about **61 lx**. The 13,000 lm rating on the projector entry is the chassis rating. The calculator uses the documented 11,300 lm rating for the pair.

The 715 in diagonal is within the recorded 80–1,000 in range. The calculator also surfaces Epson’s warning about possible loss of sharpness above 500 in. Check focus across the intended image in a trial at the proposed size.

## Interpret results and send a setup {#results}

The shaded shift diagram shows the combined travel where it is documented. When the calculator has separate axis limits only, the combined setting may be **Unknown**. Check the lens diagram before relying on movement in both axes. With a fixed optical offset, use the documented offset as well as any permitted adjustable shift.

Average illuminance assumes a uniform beam and a flat, perpendicular image. Surface reflectance, ambient light, tilted projection and overlap require separate checks. With an undocumented pair flux, the calculator can show chassis output for reference and leaves the lux result blank.

Select **Copy link** to share the pair, width, distance, orientation, lock, shifts and output setting. If clipboard access is blocked, copy the updated URL from the address bar. Return to the [catalogue](#catalog) to compare other documented combinations.

## Resolution, pixel density and pitch {#pixels}

Start with the displayed pixel dimensions when preparing content. To configure the media server, check the signals accepted by the projector and the entire video path. The term “4K” alone tells you neither the file height nor the available frame rates.

| Common name | Pixels W × H | Megapixels |
| --- | --- | --- |
| WXGA (one variant) | 1280 × 800 | 1.024 |
| Full HD / FHD | 1920 × 1080 | 2.074 |
| WUXGA | 1920 × 1200 | 2.304 |
| WQXGA | 2560 × 1600 | 4.096 |
| 4K UHD | 3840 × 2160 | 8.294 |
| 4K 16:10 / WQUXGA | 3840 × 2400 | 9.216 |
| DCI 4K | 4096 × 2160 | 8.847 |

These names describe raster dimensions. Compare the numbers when a manufacturer uses a different label. Centring an unscaled 3840 × 2160 UHD image inside a 3840 × 2400 frame leaves 120 unused rows above and below.

On the [Barco UDM-4K22](./index.html#detail/barco-udm-4k22), distinguish the physical 2560 × 1600 chip, the 3840 × 2400 output mode and the 5120 × 3200 processing grid. The [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b) accepts a UHD input and has a WUXGA panel. Check port, colour depth and chroma subsampling in the manufacturer's table. Records include selected timings only.

[Try both Barco modes](./index.html#calculator/barco-udm-4k22?lens=barco-tldplus-1-5-2-1&width=8&distance=14). Divide projected width in millimetres by horizontal pixels. At 8 m, pitch changes from **2.08 mm** at 3840 pixels to **3.125 mm** at 2560 pixels. Density drops from 480 to 320 px/m. Portrait swaps the axes. These estimates assume a flat image perpendicular to the beam. Optics, pixel shifting and focus also affect perceived detail.

For an LED wall, multiply the cabinet raster by the column and row counts. With 10 × 6 [BP2V2 cabinets](./index.html#detail/roe-visual-bp2v2) at 176 × 176 pixels each, prepare a **1760 × 1056 pixel** canvas for 5 × 3 m. The published 2.84 mm pitch is rounded. Configure the processor using actual cabinet pixel counts.
