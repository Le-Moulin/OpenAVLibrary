# HTTP API

Use the public JSON API for equipment lookup, documented compatibility and projection calculations. Read requests use HTTPS and require no API key. [OpenAPI 3.1](./openapi.json)

## First request {#first-request}

Send a descriptive User-Agent. This search returns the projector with ID `epson-eb-pu2213b`.

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/equipment?kind=projector&q=PU2213B&limit=5'
```

## Routes and pagination {#routes}

| GET path | Query and response |
| --- | --- |
| `/v1` | Snapshot version, counts by family, endpoints and traffic limits. |
| `/v1/equipment` | Optional `q`, `kind`, `brand`, `accessoryType`, `limit`, `offset`. Returns a page of equipment summaries. |
| `/v1/equipment/{id}` | Full equipment record in `equipment`, with its resource `uri`. |
| `/v1/equipment/{id}/compatibility` | Optional `limit`, `offset`. Each match includes `equipment`, `relationship` and `source`. |
| `/v1/projection` | Requires `projectorId`, `distance`, `width` and, for interchangeable optics, `lensId`. |

All words in `q` must match somewhere in the normalized record. Case, accents and punctuation are ignored. `brand` matches the full normalized name. Parameter names are case-sensitive. Equipment kinds are `projector`, `lens`, `led`, `truss`, `base` and `accessory`. Accessory types are `frame` and `enclosure`.

Paged results contain `items`, `total`, `limit` and `offset`. Supply `nextOffset` as `offset` with the same filters when present. The default `limit` is 20 and the maximum is 50. An empty compatibility page means the snapshot has no documented match for that record.

## Projection inputs and output {#projection}

```sh
curl -fsS -A 'oavl-integration-example/1.0' \
  'https://oavl.moulin-club.workers.dev/v1/projection?projectorId=epson-eb-pu2213b&lensId=epson-elplu03s&distance=7.7&width=15.4'
```

`distance` is optical throw along the nominal axis and `width` is displayed image width, both in metres. Shift values `x` and `y` default to zero and are fractions of the full displayed width and height, positive right and up. `orientation` defaults to `landscape`. In `portrait`, the lens envelope rotates with the raster. `efficiency` scales the applicable published flux by a factor from 0 to 1 and defaults to 1.

The example gives a 9.625 m image height, `optics.zoom` and `optics.shift.status` both `fit`, and about 76 lx from the documented 11,300 lm. Treat zoom and shift as separate checks. An `unknown` result indicates missing constraints. `optics.lux` may be absent when only the chassis reference flux is available. The average lux estimate assumes the entire frame and does not model screen reflectance or uniformity. [Projection calculator](./index.html#calculator)

`optics.pixelModes` lists each output mode. Read `resolution` in the selected orientation, `pixels` for the total, `ppm` for horizontal pixels per metre and `mm` for millimetres per pixel. The optional format name uses landscape dimensions. Optical and light estimates use the primary mode. [Compare output and input modes](#calculator/pixels)

## Responses and limits {#responses}

| Status | Meaning |
| --- | --- |
| `200` / `304` | JSON success or unchanged representation. Reuse the cached body on `304`. |
| `400` | Invalid, repeated or unknown query parameter, or a projection request with an invalid model or pairing. |
| `404` | Unknown path or equipment ID in an equipment route. |
| `405` / `414` | Unsupported method or URL longer than 2,048 characters. |
| `429` / `503` | Rate limit or temporary failure. |

HTTP errors return `{"error":"…"}`. Successful catalogue reads expose `X-OAVL-Version` and an `ETag`. Follow `Cache-Control` and use `If-None-Match` on refresh. The hosted service allows about 60 reads per minute per IP per Cloudflare location, with a combined location cap of 240 requests per minute across channels. On `429`, wait for `Retry-After` and apply backoff with jitter.

For bulk or reproducible use, import a versioned snapshot. The contribution and price endpoints use a separate service contract. [Data releases](#data) · [MCP](#mcp) · [Hosting and moderation](#hosting)
