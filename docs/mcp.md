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
