# Add or correct a record

You can submit a proposal without a GitHub account. A reviewer checks the information before publication. Keep private documents, personal details and confidential prices out of every field.

## Correct a specification {#equipment}

1. [Search the catalogue](./index.html#catalog) by manufacturer code. Check voltage, region, lens and variant to avoid a duplicate.
2. Open the item and choose the correction action. If it is missing, [start a new record](./index.html#contribute).
3. Supply the manufacturer, exact model, category and a public HTTPS source. A public specification PDF can include a page anchor such as `#page=9`. Put the page number in the note too.
4. Give the value, unit, reference point and document revision. Separate measurements from estimates and identify any conflict.

Example note for a projector with a protruding lens: **304 mm body depth, 368 mm including the lens. Front to back, drawing on page 9.** Cite the corresponding [manufacturer drawing](https://files.support.epson.com/pdf/pleb690e_/pleb690e_specifications_eb-l890e_en_rev01.pdf#page=9). Published factual contributions use CC0.

## Report a price {#price}

Open [Prices](./market.html) and select the item, market and [observation type](#market/series) before typing the amount. Changing those selections clears the entry to prevent assigning a price to the wrong product.

Enter a single unit, excluding freight, installation, bundles and special discounts. For used equipment, select the correct tax basis and include only a completed sale of a working standard unit. Confirm you can share the value. Only a public listing requires a public URL. Never submit an invoice, a private quote link or a customer name.

## Submit and track {#tracking}

**Download JSON draft** saves a local file. It sends nothing. A static mirror may offer this option alone. On the hosted site use **Submit for review** for a private submission. Save the returned tracking link immediately. It reveals the status to anyone who has it. Do not post it in a public issue.

Pending submissions expire after 90 days. A decision clears the submitted content and keeps the status available for 90 days from that decision. An accepted correction still requires a catalogue release. An approved price still needs a sufficient cohort.

If a request fails, check the URL, date and required fields. For HTTP 429 wait for the stated retry period. After an uncertain network response, avoid repeatedly resubmitting the same proposal.

## Work on GitHub {#github}

Use the [equipment issue form](https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=equipment.yml) for public technical corrections. To propose code or data changes, follow the [contribution guide](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/CONTRIBUTING.md). Use the private price form for market observations.
