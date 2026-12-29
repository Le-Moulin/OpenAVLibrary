# Editing the handbook

Start with the [English chapters](../site/guide/en) and the [French](../site/guide/fr), [Spanish](../site/guide/es) and [German](../site/guide/de) translations. Each page on the website links to its source and to the GitHub editor. Submit edits through a pull request. Keep the same filename and section identifiers in all languages so existing links continue to work.

## Preview a change

Run these commands from the repository root in separate terminals.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

```sh
node --test tools/guide.test.mjs
```

Open [the English lesson](http://127.0.0.1:8080/docs.html?lang=en#start/try) and switch language. Try a narrow viewport and check the section still opens. For a calculator change, also follow the link to the calculator and compare the figures. Use a disposable local database for contribution examples.

## Article format

Use one title, a short introduction and task-oriented sections. Keep each paragraph or list item on a single line. The renderer accepts simple lists, tables with a header, fenced code blocks, inline code, bold text and links. HTML is treated as text.

```md
# Choose a lens

Measure the available throw from the manufacturer's reference point.

## Verify the throw {#throw}

1. Enter the image width in metres.
2. Check the [zoom range](#calculator/zoom).
```

Links beginning with `./` resolve from the published site root. Use `#chapter/section` for handbook links and HTTPS for external sources. Check units, product identifiers and example outputs against the published data. Keep API keys, real tracking links and personal information out of examples.

Register new chapters in [guide.mjs](../site/guide.mjs) and add all navigation labels and the group in [docs.js](../site/docs.js). The tests check translation coverage, stable headings, internal links and the first projection example.
