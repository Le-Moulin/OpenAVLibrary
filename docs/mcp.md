# Open AV Library MCP

For a remote read-only connection, use Streamable HTTP at `https://oavl.moulin-club.workers.dev/mcp`. See [traffic policy](api.md). For high-volume use, run the local server below.

The local MCP server reads the generated catalogue with Node.js 22 or later. It uses standard input and output and needs no package installation, credentials or network connection.

From the repository, run `node mcp/stdio.mjs`. For clients that configure MCP subprocesses with JSON, use the absolute path to the script. The server resolves its data paths relative to the script, so the client's working directory can be anywhere.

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

Use the absolute path to the Node executable if the client starts subprocesses with a restricted PATH. Restart the server after rebuilding the catalogue. It loads `site/data/hardware.json`, `site/data/optics.json` and `site/data/accessories.json` at startup. The accessory collection is empty when its file is absent.

The stdio server negotiates MCP revisions `2025-11-25` and `2025-06-18`. Its stdout contains newline-delimited protocol messages and diagnostics go to stderr. [MCP initialization](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) · [MCP stdio transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

## Tools

| Name | Arguments | Result |
| --- | --- | --- |
| `search_catalog` | Optional `query`, `kind`, `brand`, `accessoryType`, `limit`, `offset` | Page of equipment summaries with stable IDs, source URLs and resource URIs |
| `get_equipment` | `id` | Full catalogue record with model and source references |
| `get_compatibility` | `id`, optional `limit`, `offset` | Page of documented relationships, each with a source and the compatible equipment. Accepts a projector, lens or accessory ID |
| `calculate_projection` | `projectorId`, `distance`, `width`, optional `lensId`, `x`, `y`, `efficiency`, `orientation` | Optical fit, shift envelope, dimensions, and illuminance where the flux is documented for the selected equipment |

Search requires all query words, in any order, and ignores case, accents and punctuation. The optional brand filter matches the full normalized manufacturer name. Equipment kinds are `projector`, `lens`, `led`, `truss`, `base` and `accessory`. Accessory types are `frame` and `enclosure`.

Paged results contain `items`, `total`, `limit` and `offset`. Pass `nextOffset` as `offset` with the same filters to continue. The default page size is 20 and the maximum is 100. An empty compatibility page means the catalogue has no documented matches for that item. Follow the cited manufacturer's information when selecting equipment.

Projection distance is measured along the nominal optical axis in metres. Width is the displayed image width in metres. A projector with interchangeable lenses requires `lensId`. Shift values `x` and `y` are fractions of the entire displayed width and height, positive to the right and up. Both default to zero. Orientation is `landscape` by default. In `portrait`, the lens envelope rotates by a quarter turn with the displayed frame. Efficiency is a fraction between zero and one and defaults to one. Lux is an average over the projected image when a documented flux applies. The response distinguishes it from a nominal chassis flux and preserves an unknown status when the source data cannot resolve a constraint.

Example arguments for the documented Epson pair follow. The nominal calculation gives about 76 lx and a 15.4 × 9.625 m landscape image.

```json
{
  "projectorId": "epson-eb-pu2213b",
  "lensId": "epson-elplu03s",
  "distance": 7.7,
  "width": 15.4
}
```

## Resources

- `openav://catalog/index` lists equipment counts and data collection URIs.
- `openav://catalog/hardware`, `openav://catalog/optics` and `openav://catalog/accessories` return the corresponding data as JSON.
- `openav://catalog/equipment/{id}` returns a single dated equipment record.

## Embedding

The catalogue and protocol modules use standard JavaScript APIs and can run in a Worker. Load the public release data in the host, then create the handler. For a stateful transport, create a handler per connection. For a transport that manages initialization outside the handler, set `requireInitialization: false`.

```js
import { createCatalogTools } from './mcp/catalog.mjs'
import { createMcpHandler } from './mcp/server.mjs'

const catalogue = createCatalogTools({ hardware, optics, accessories })
const handle = createMcpHandler({ catalogue, requireInitialization: false })
const message = handle(parsedJsonRpcMessage)
```

The handler accepts a parsed JSON-RPC message and returns a response object or `undefined` for a notification. An HTTP host implements the transport separately. [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http)

Run the local protocol and catalogue tests with `node --test tools/mcp.test.mjs`.
