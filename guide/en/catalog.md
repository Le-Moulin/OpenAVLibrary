# Equipment catalogue

Use the [catalogue](./index.html#catalog) to identify an exact product variant, shortlist compatible equipment, and open the drawings and specifications behind each record.

## Find a reference {#search}

1. Press `/` to focus the search field. Enter `Epson PU2213B` to find the chassis, or `ELPLU03S` for the lens. Search ignores case, accents, hyphens and underscores in model IDs. All search terms must match.
2. Select a family and, on desktop, a brand to narrow the results. Typing into an empty search with no brand selected first searches **All** families. Select a family again to restrict the search.
3. Use **With dimensions** and **CAD link** in the desktop sidebar when you need dated geometry or a manufacturer file. Clear both filters when looking for an optic or another item with sparse physical data.
4. Open the model name. Use the **Source** link in the row for a quick look at the reference, or open **Sources** on the record to find the dimension drawing, optical data, and compatibility documentation where available.

Use **Highest light output** in Projectors to rank chassis ratings. For more rows, select **Show more equipment**. Share the record URL to keep the exact variant, such as [Epson EB-PU2213B](./index.html#detail/epson-eb-pu2213b).

Filter by light source, imaging technology, output resolution, format, light output and mass. A target throw ratio must fit at least one documented lens interval. Unknown status does not establish availability.

Photos appear in the catalogue and comparator. “Series” marks a shared illustration.

[View models with photos](./index.html?photos=1). Manufacturers, their image hosts or Wikimedia receive your IP address. Turn off “External photos” to stop these requests. A local photo takes priority.

## Read the record {#record}

Select **Calculate** beside a compatible lens or projector to load both models together.

Choose **With projection data** to hide partial projector records. A partial record links to the manufacturer and accepts corrections. It cannot be used for a projection. A discontinued model may still be rented.

Open **PJLink** on a supported record to review each function and its source. A missing section means that no review is available. The website sends no control commands.

Open a dated archive link when the original document is unavailable. On LED records, **LED Wall Configurator ↓** downloads a single cabinet. Save your existing layout before importing the file.

| Field | How to use it |
| --- | --- |
| Model, notes and power | Confirm the suffix, supply and documented operating mode. Similar commercial names can have distinct records. |
| Sources and checked date | Open the cited drawing or specification for the chosen variant. The date records when the source was checked. |
| Dimensions and construction | Read the dimension basis and mass before adding an optic, cage, connector clearance or other allowance. |
| Optics and compatible projectors | Follow a linked pair to the relevant record. Look for its specific flux and shift data in the calculator. |
| Em dash or **Not recorded** | The value is unknown. A missing compatibility link means the catalogue has no documented match. |

## From a chassis to a working shortlist {#shortlist}

1. Open [EB-PU2213B](./index.html#detail/epson-eb-pu2213b). The chassis rating is 13,000 lm. Under **Lenses for this projector**, find **ELPLU03S**, which shows a documented pair output of 11,300 lm.
2. Open that lens and select **Use in the calculator**. Pick EB-PU2213B in the compatible projector list. With a 15.40 m width at 7.70 m throw, compare throw, focus and shift against the [worked example](#calculator/epson-example).
3. Back on the projector record, open the accessory links. Compare the [Epson ELPMB59 frame](./index.html#detail/epson-elpmb59) with the [Tempest Cyclone 55.200.L outdoor enclosure](./index.html#detail/tempest-cyclone-55-200-l). Read the matching source and notes for the exact lens, installed orientation and configuration. See [frames and enclosures](#models/accessories) for what to take into the drawing.

## Take the data with you {#export}

The catalogue sidebar’s **JSON** download contains the main hardware table. [Accessories](./data/accessories.json) and [optical charts](./data/optics.json) are separate files. The [release manifest](./data/manifest.json) records the release, counts and checksums. See [Data and formats](#data) for reuse by ID, and [Contributing](#contribute) to propose a correction backed by a public source.

## Download an equipment sheet {#sheet}

Open a record and choose **Download → PDF sheet**. The A4 file includes the catalogue version, review date, specifications, diagrams and clickable references. For an [interchangeable lens](#models/fitted), select the lens in the 3D view first. Choose the body envelope for the chassis alone.

The **Download** menu provides an SVG diagram for layouts, a UTF-8 CSV with field paths and values for spreadsheets, and JSON with equipment, related IDs, sources and available optical data. These files are generated locally. [Release downloads](https://github.com/Le-Moulin/OpenAVLibrary/releases) include PDF collections by language, with interchangeable projectors shown as bare bodies.

Dimensions are in millimetres. Views use independent scales. If depth is unknown, the sheet shows only the front. When detached dimensions are unavailable, the graphic compares [documented assemblies](#models/external) or illustrates nominal throw for a 4 m image. Check the actual setup in the [calculator](#calculator) and verify dimensions and mounting against manufacturer drawings.

## From identifiers to wiring {#workshops}

Search by manufacturer part number (MPN), GTIN or seller SKU. Verify market and variant. In the [rack](./rack.html?lang=en), connect two sockets and check the signal format. JSON reopens the project. CSV lists connections. The [photo studio](./media.html?lang=en) rectifies a flat panel locally from its four corners. Keep the PNG and zone JSON.

In the photo tool, choose **Guide with 2 corners** and point to the top left and bottom right of the same flat face. Check the yellow outline before applying it. If the edges are unclear, adjust the four handles.
