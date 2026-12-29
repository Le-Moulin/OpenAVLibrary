# Embedding the Open AV Library MCP server

[Hosted connection](https://openavlibrary.org/docs#mcp/hosted) · [Local setup](https://openavlibrary.org/docs#mcp/local) · [Guide source](../site/guide/en/mcp.md)

## Tools

Discover the available tools with `tools/list`. The [tool declarations](../mcp/server.mjs) define the input schemas. The [catalogue module](../mcp/catalog.mjs) implements the lookups shared with HTTP. See the [tool guide](https://openavlibrary.org/docs#mcp/tools) for examples and pagination.

## Resources

See [resource URIs and errors](https://openavlibrary.org/docs#mcp/resources). When implementing a transport, check the resources it advertises against the ones it can actually serve. For example, the [hosted adapter](../edge/api.mjs) excludes the full hardware array.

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

[Protocol lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) · [Transport reference](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

## Projection card and public links

All tools return JSON in both `structuredContent` and text. Equipment summaries and the top level of `get_equipment` include `libraryUrl`. The existing `url` points to the source and `uri` identifies an MCP resource. Links target the live public catalogue. When embedding a private or modified dataset, IDs and values may differ from that catalogue.

`calculate_projection` returns `calculatorUrl`. Its fragment contains the projector, optional interchangeable lens, displayed width and throw in metres, orientation, free lock, shift and efficiency. The last three numeric fractions (X, Y and efficiency) become percentages. Right and up are positive in the displayed frame, including portrait. Avoid a second rotation. The optional MCP argument `mode` selects a documented device raster before rotation, such as `2560x1600`. It affects `optics.selectedPixels` and the calculator's pixel density, leaving the optical model unchanged. If a dimension or absolute percentage reaches 100000, the site would discard that field. The server returns `calculatorLinkWarning` instead of a misleading link. A link preserves inputs and can also describe an infeasible installation. Read zoom and shift independently.

The [MCP Apps UI](https://modelcontextprotocol.io/extensions/apps/overview) is optional. Read the URI in `_meta.ui.resourceUri` with `resources/read` and serve the returned `text/html;profile=mcp-app` document in the host sandbox. The [ChatGPT integration](https://developers.openai.com/plugins/build/chatgpt-ui) uses the same bridge. The tool also declares the compatibility alias `openai/outputTemplate`. The card uses the [2026-01-26 UI protocol](https://apps.extensions.modelcontextprotocol.io/api/variables/app.LATEST_PROTOCOL_VERSION.html) independently of the MCP transport version.

The document requests no remote assets or data. After `ui/initialize` and `ui/notifications/initialized`, it consumes `ui/notifications/tool-result`. Switching units and expanding limits are local operations. Only explicit clicks request `ui/open-link` for the public calculator or equipment pages. Hosts that suppress links or UI can use the URLs in the JSON directly. The card does not store a project or submit the calculation to a separate service.

## Planning and human review

Use `find_projection_setups` for a shortlist, then pass two to four exact projector and lens IDs to `compare_projection_setups` with the same geometry. For integrated optics omit lensId. The web finder uses fractions for shift and efficiency in the URL and percentages in its controls. A single calculator URL uses percentages for both. Prefer the returned links over constructing them manually.

`prepare_equipment_proposal` returns a local form URL with the draft in its fragment. Read the draft before sending it through the ordinary website review queue. Never include contact details, credentials or private sources. The link content is visible to the client and anyone who receives it. Opening it does not submit a proposal. `prepare_panel_photo` also returns only a link. The image stays on the user's device.

The LED and equipment-list tools compute quantities. Structural allowances, electrical design, currency conversion, taxes and inferred market prices are excluded. The route checker uses the systems extension. Its review state means that the physical roles pass preliminary checks. Check actual signals and equipment modes separately.
