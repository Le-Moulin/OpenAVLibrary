# Availability and recovery

For production, ship a known release or store a verified copy locally. User projects select the catalogue version. No remote endpoint is required to reopen a design. The association offers public services on a best-effort basis without an uptime contract.

| Need | Primary | Alternative |
| --- | --- | --- |
| Exact data release | [Static ZIP](https://data.openavlibrary.org/releases/0.8.1/data.zip) | [GitHub release asset](https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v0.8.1/OpenAVLibrary-0.8.1-data.zip) |
| Current metadata | [Data manifest](https://data.openavlibrary.org/v1/manifest.json) | [GitHub Pages manifest](https://le-moulin.github.io/OpenAVLibrary/data/manifest.json) |
| Catalogue interface | [OAVL](https://openavlibrary.org/) | [Pages](https://le-moulin.github.io/OpenAVLibrary/) or a local checkout |
| Lookups and calculations | [API and MCP](https://openavlibrary.org/api) | [Local services](https://openavlibrary.org/docs#hosting) |

The two data ZIPs are independent copies. A mirror outage does not require the other host to proxy it. The API and its historical workers.dev address share infrastructure. Neither provides failover for the other. The two archives also share a publisher, so verify against a digest pinned independently in the consumer release. Do not retry private writes against another server.

## Consumer example

Copy [fetch_catalog.py](../examples/fetch_catalog.py) and [import_catalog.py](../examples/import_catalog.py) into one directory. Run `python3 fetch_catalog.py ./cache`. It validates the local file first, then tries each host with a timeout. It verifies the ZIP digest, manifest, format, licence and hardware before atomically installing it. A corrupted download cannot replace a known version. A fresh install with neither source available needs a bundled snapshot. The example reads hardware only. Verify each optional module before loading it.

The code uses the same pin for both hosts. Review [the pins](../upstream/releases.json) with each upgrade. Digests detect byte changes and do not authenticate a publisher by themselves. Never resolve a floating latest URL in the middle of a project. No previous release is assumed to be protected by GitHub release immutability.

## Release procedure

1. Build the public data, run tests and stage the release archive. Preserve prior IDs. Download and hash the exact release asset, review the digest and append it to the pin file. Never regenerate an old ZIP under the same name.
2. Run `python3 tools/data-mirror.py /path/to/empty-stage`. It checks every archive and verifies the current released files against the public checkout. Host that directory on any static server. Allow public GET and HEAD with CORS. Cache versioned ZIPs for a year and current JSON for five minutes. Preserve old versions on rollback. A failed stage leaves the deployed copy intact.
3. For Cloudflare Static Assets, `node tools/mirror-bundle.mjs /path/to/empty-stage` emits the data upload manifest and payloads. Serve existing assets first on the data hostname. The web router uses `node tools/portal-bundle.mjs`, its ASSETS binding and worker-first routing to enforce the short-domain allowlist. Publish the exact site tree to GitHub Pages as well. The API uses a separate deployment and database. Do not add tokens, private review files or market submissions to the assets.
4. Run `python3 tools/verify-public.py --all` after publication. The scheduled job checks the current release daily. Confirm the old and new endpoints, restore a previous reviewed build on a critical regression and publish a corrected version for a bad snapshot. Compare the public short-code list before dropping or reassigning an ID.
5. Keep GitHub Pages for browsing and light fallback. Use [release assets](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) for distribution. Review [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and [Cloudflare limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) periodically. Never poll the full catalogue per search or per session.

## Web media

Only explicitly licensed JPEG thumbnails belong under `site/commons/`. Check attribution, source and digest in `credits.txt` before merging. Keep these out of equipment data and package downloads. Portal assets marked with `encoding: "base64"` already contain encoded bytes. Pass those bodies unchanged to a base64 upload, or decode once for a raw upload.
