# HTTP API implementation

[User guide](https://le-moulin.github.io/OpenAVLibrary/docs.html#api) · [Guide source](../site/guide/en/api.md) · [OpenAPI contract](../site/openapi.json)

## Read the catalogue

Use the [route and pagination reference](https://le-moulin.github.io/OpenAVLibrary/docs.html#api/routes). For a new endpoint, change the [request handler](../edge/api.mjs), update [the schema generator](../tools/openapi.mjs) and run `node tools/openapi.mjs`. Commit the generated contract with the change.

## Choose a transport

The [HTTP examples](https://le-moulin.github.io/OpenAVLibrary/api.html) exercise the public deployment. For other clients see [MCP](https://le-moulin.github.io/OpenAVLibrary/docs.html#mcp) or [versioned snapshots](https://le-moulin.github.io/OpenAVLibrary/docs.html#data/files).

## Traffic policy

Check [hosted read limits](https://le-moulin.github.io/OpenAVLibrary/docs.html#api/responses) and the [submission queue](../edge/review.md). Public limits can differ from those of a self-hosted process.

## Operations

[Portable deployments and reverse proxy](hosting.md) · [Managed deployment](https://le-moulin.github.io/OpenAVLibrary/docs.html#hosting/worker) · [D1 moderation](../edge/review.md)

Deploy the site and API from the same commit. Check the API version against the [release manifest](../site/data/manifest.json) and run `node --test tools/edge.test.mjs tools/portable.test.mjs` to exercise both HTTP adapters.

## Pixel geometry

See [projection results and units](https://le-moulin.github.io/OpenAVLibrary/docs.html#api/projection). The [catalogue handler](../mcp/catalog.mjs) adds pixel modes to optical results for HTTP and MCP using the [shared raster helper](../site/pixels.mjs).
