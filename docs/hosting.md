# Portable hosting

Choose the smallest set of processes that fits the installation. Keep one release of the site, data and API together. An offline reader can use the [release archives](https://github.com/Le-Moulin/OpenAVLibrary/releases) without an account.

| Need | Serve | Storage |
| --- | --- | --- |
| Catalogue, documentation, calculator | Publish the contents of `site/` over HTTP. GitHub Pages, [Codeberg Pages](https://docs.codeberg.org/codeberg-pages/), Netlify, an object store with a CDN, Caddy and nginx are options. | Read-only files |
| Local assistant | `node mcp/stdio.mjs` on Node.js 22+ | Read-only checkout |
| Public or LAN queries | `node server/catalog-http.mjs` for REST and Streamable HTTP MCP | Read-only checkout |
| Contributions and price indices | [Python 3.11+ and SQLite](../server/README.md), directly or as a container with a persistent volume | Private database, journal and backups |
| Managed edge deployment | [Worker, D1 and rate limits](../edge/review.md) | Provider-specific bindings |

## Serve the catalogue API on a small machine

From the checkout, start the following processes in separate terminals. The first can serve the complete site, including contributions. Use the static server from the [README](../README.md) instead if you only need read access.

```sh
python3 server/oal.py serve
```

```sh
OAVL_SITE=http://127.0.0.1:8080/ PORT=8090 node server/catalog-http.mjs
```

```sh
curl -fsS http://127.0.0.1:8090/v1
curl -fsS -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' http://127.0.0.1:8090/mcp
```

The Node service listens on IPv4 loopback, checks the release hashes on startup and exposes only the read API and MCP. Restart after updating the snapshot. Its fixed windows allow 60 reads, 30 MCP calls and 90 combined requests per minute **per process**. Configure per-client limits at the reverse proxy for shared use. The CLI and downloadable JSON avoid the HTTP limits for bulk jobs.

## Publish behind HTTPS

For a single domain, set `OAVL_SITE=https://av.example.org/` with the trailing slash. This determines download links and the browser origin allowed for MCP. Use routes like these in a Caddyfile, substituting your domain.

```caddyfile
av.example.org {
    @catalog path /v1 /v1/* /mcp
    handle @catalog {
        reverse_proxy 127.0.0.1:8090 {
            header_up Host 127.0.0.1:8090
        }
    }
    handle {
        reverse_proxy 127.0.0.1:8080 {
            header_up X-Real-IP {remote_host}
        }
    }
}
```

Run the Python service with `serve --trusted-proxy 127.0.0.1` only when that local proxy replaces the client address and untrusted clients cannot reach the backend. Preserve the public Host for Python. Exclude tracking URLs from access logs. For nginx or another proxy, apply the same route split, request body limits and header rules. [Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) · [nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

Keep SQLite on a persistent local volume with one service owner. Use SQLite's backup API for live backups, test recovery offline and run `python3 server/oal.py prune` daily against the same database. A systemd timer, cron or a container scheduler can do this. Never serve the checkout root. Static hosts must serve ES modules with a JavaScript MIME type and preserve the JSON, Markdown and license files.

## Hosting support and independence

- [GitHub Actions](https://docs.github.com/en/actions/concepts/billing-and-usage) covers standard hosted runners for public repositories. Prefer periodic checks and release artifacts. Review [Pages usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) before adding commercial services.
- [Netlify’s open-source plan](https://www.netlify.com/legal/open-source-policy/) requires attribution and noncommercial eligibility. [Codeberg](https://docs.codeberg.org/faq/) is a community forge for free software. Discuss sustained large transfers with the host.
- [GitLab for Open Source](https://about.gitlab.com/solutions/open-source/join/) is an option if moving CI becomes useful. [OSU Open Source Lab](https://osuosl.org/services/hosting/policy/) is a potential partner for persistent infrastructure. [Project Alexandria](https://www.cloudflare.com/en-gb/lp/project-alexandria/) offers credits for qualifying nonprofit projects. These are applications, not committed capacity.
- [GitHub Sponsors](https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors) can support maintenance. A sponsor may fund translation, testing, bandwidth or loan hardware. Disclose support separately from equipment records. Never trade ranking, coverage, price inclusion or moderation access for support.

Check provider terms before adding affiliate links. Keep price observations, user submissions and sponsor records outside the CC0 equipment snapshot.
