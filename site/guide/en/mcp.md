# MCP developer guide

Connect an MCP client to the public catalogue to search for equipment, read documented pairings and calculate projection geometry. The tools expose the published technical data as read-only resources. [HTTP API](#api)

## Hosted MCP {#hosted}

Add `https://api.openavlibrary.org/mcp` as a remote Streamable HTTP server. The endpoint accepts one JSON-RPC message per POST, returns JSON, and requires no key. For browser requests it accepts the Worker’s own origin and the official site origin. Use a native MCP client or the local server with other origins.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  'https://api.openavlibrary.org/mcp'
```

The hosted endpoint is stateless and supports revisions `2025-11-25` and `2025-06-18`. Notifications accepted by the endpoint return `202` with an empty body. Requests are capped at 16 KiB and about 30 messages per minute per IP per Cloudflare location, with a combined location cap across all channels. On `429`, wait for `Retry-After`.

## Local MCP over stdio {#local}

Clone or extract the repository and use Node.js 22 or later. Run `node mcp/stdio.mjs` from the checkout, or configure a client with the absolute script path. There is no package installation step. For a restricted client PATH, give the absolute path to the Node executable as `command`.

```json
{
  "mcpServers": {
    "open-av-library": {
      "command": "node",
      "args": ["/absolute/path/to/OpenAVLibrary/mcp/stdio.mjs"]
    }
  }
}
```

The server loads `hardware.json`, `optics.json` and, when present, `accessories.json` from `site/data/`, relative to the script. It runs offline. Restart it after refreshing the data. A manual client writes one JSON-RPC message per line, reads replies from stdout and, after the response to `initialize`, sends `notifications/initialized`. Diagnostics go to stderr.

## Tools and results {#tools}

| Tool | Arguments |
| --- | --- |
| `search_catalog` | Optional `query`, `kind`, `brand`, `accessoryType`, `limit`, `offset`. Returns a page of summaries with stable IDs. |
| `get_equipment` | `id`. Returns the full dated record and its URI. |
| `get_compatibility` | `id`, optional `limit`, `offset`. Returns documented matches and their sources. |
| `calculate_projection` | `projectorId`, `distance`, `width`, optional `lensId`, `x`, `y`, `efficiency`, `orientation`. Supply `lensId` for interchangeable optics. |
| `find_projection_setups` | Find setups for a screen `width, distance · minLux, minPixels, x, y, orientation, efficiency, includeUnknown, brand, projectorId, lensId, limit (1–20), offset → searchUrl` |
| `compare_projection_setups` | Compare 2–4 combinations `width, distance, choices[{projectorId, lensId?}] · x, y, orientation, efficiency → comparisonUrl` |
| `prepare_equipment_proposal` | Create a review link. No submission. Use public facts only. `sourceUrl, notes, (id / manufacturer + model + category), lang? → reviewUrl` |
| `prepare_panel_photo` | Prepare a local crop without sending an image. `id, view · widthMm + heightMm, corners → studioUrl` |
| `calculate_led_wall` | Flat wall dimensions, pixels, cabinet mass and power. `id, columns, rows` |
| `prepare_equipment_list` | Quantities and optional user-supplied unit prices. `lines[{id, quantity, unitPrice?}], currency` |
| `check_signal_route` | Check socket roles. Signal formats require separate review. `fromId, toId, fromPort, toPort` |

Search matches all normalized words. `brand` matches the entire normalized manufacturer name. Pages default to 20 items with a maximum of 100. Repeat the same arguments with `offset` set to `nextOffset` to continue. Target equipment by the exact ID returned from search.

Successful tool calls return `structuredContent` plus a text copy of the JSON. For projection, use metres for the optical throw and displayed width, full-frame fractions for shift, and 0–1 for efficiency. As with the API, read the zoom and shift statuses separately. [Projection example and units](#api/projection)

## Resources and errors {#resources}

Use `resources/list` and `resources/templates/list` to discover resources, and `resources/read` to read JSON. The collection URIs are `openav://catalog/index`, `openav://catalog/hardware`, `openav://catalog/optics` and `openav://catalog/accessories`. A single record uses `openav://catalog/equipment/{id}`. For the full hardware array use local stdio or the [static download](./data/hardware.json).

Check JSON-RPC `error` first, then tool result `isError` for invalid arguments or unresolved equipment and pairings. Examples include `-32602` for malformed RPC parameters or an unknown tool, `-32002` for an unavailable resource or an uninitialized local connection, and `-32700` for unparseable JSON. The remote transport can return HTTP `403` for a rejected origin, `405` for a method other than POST or OPTIONS, `406` for an incompatible Accept header, `413` for an oversized body and `415` for a non-JSON content type.

Run `node --test tools/mcp.test.mjs` from the checkout to verify the local catalogue and protocol code. For embedding the handler, see the [repository MCP documentation](https://github.com/Le-Moulin/OpenAVLibrary/blob/main/docs/mcp.md).

## Interactive projection result {#widget}

In a client with MCP Apps support, including compatible ChatGPT sessions, `calculate_projection` can display a card. Switch between metres and feet or expand the optical limits. Check zoom and shift separately. An unverified value needs confirmation from the manufacturer.

Open `calculatorUrl` to adjust the same inputs in the public calculator. Positive shift goes right and up, including in portrait. The optional `mode` uses the device raster before rotation, such as `2560x1600`, and changes pixel density only. If a dimension in metres or an absolute percentage reaches 100000, `calculatorLinkWarning` explains why the calculator cannot restore it.

Use `libraryUrl` for equipment pages. Clients without a card receive the same links in the JSON and text. The links use the current public catalogue.
