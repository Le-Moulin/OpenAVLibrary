# Source health and price updates

## Check technical sources

The [weekly job](../.github/workflows/source-health.yml) runs every Tuesday. URLs are assigned to stable rotating groups. Check unarchived sources every four weeks when they are the only reference for a record or cover at least five records. Check other technical sources every eight weeks and archive or documentation links every twelve weeks. A new source or changed reference still needs review at contribution time.

Identical PDF references share one request regardless of page number. The job checks catalogue records, optics, accessory data, archived snapshots, Markdown links in the guides and documentation, and literal HTML links. Runtime links created in JavaScript and private submissions are outside this inventory.

```sh
python3 tools/source_health.py --output inventory.json
python3 tools/source_health.py --online --prioritize --output health.json
python3 tools/find_archives.py --limit 20 --output candidates.jsonl
```

The first command works offline. Omit `--prioritize` for one complete online pass. The report lists affected IDs and potential document changes when an HTTP Last-Modified date is newer than the review date. A server may omit or reset this field. Check the actual model, revision, units, variant and applicable chart before editing. A successful response may be a replacement page or a login.

The checker uses up to five hosts concurrently, pauses between requests to a host and stops that host on HTTP 429. It requests headers first and uses a small range request on 404, 405 or 501. Treat redirects, denied requests and timeouts as review items. The read-only workflow has a 14-minute timeout and retains small JSON reports for 90 days. Check the [last run](https://github.com/Le-Moulin/OpenAVLibrary/actions/workflows/source-health.yml) periodically. [Inactive repositories can lose scheduled runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).

### Reading the report

`soleFor` lists equipment IDs with no other technical URL. A second URL on a record may support a different fact. Review the document and its revision before treating two links as interchangeable. A missing status means the URL was outside this batch or the run was offline. The `verified` date in the archive index records a check of the capture link. It does not certify that every embedded asset is available or that every specification remains current.

### Recover a source

1. Confirm a failure manually. Follow the manufacturer's navigation to the exact model and compare the replacement document. Retain the old citation when it is the evidence for a historical specification.
2. The lookup script queries the Internet Archive availability service for already public technical URLs. It requests existing captures only. Review each candidate against the original URL, capture date, model, content and relevant page before adding a dated entry to `catalog/archives.json`. Use `--start` to continue a batch on an unchanged inventory.
3. Rebuild with `python3 tools/build.py` and check `node --test tools/archives.test.mjs`. Archive links keep PDF fragments. Availability can vary by time and region. No third-party manual or model is bundled as a mirror.
4. For durable reuse, pin an OAVL release, verify SHA-256 digests and retain a second copy of the technical snapshot. A Git mirror protects the library history. It cannot restore a manufacturer's deleted document.

## Release backups and redistribution

Keep a Git bundle, the release files and their checksums outside the published tree. A bundle stores Git history. Separately uploaded [release assets](https://github.com/Le-Moulin/OpenAVLibrary/releases) require a separate backup. For a trusted release tag, run these commands from a checkout using a fresh backup directory.

```sh
tag=v0.3.2
backup="$HOME/oavl-backups/$tag"
mkdir -p "$backup"
git bundle create "$backup/source.bundle" --all
git bundle verify "$backup/source.bundle"
gh release download "$tag" --dir "$backup"
(cd "$backup" && shasum -a 256 -c SHA256SUMS.txt)
```

Only distribute files covered by the [project notices](../NOTICE) or separately cleared for redistribution. Keep manufacturer PDFs, CAD files, photos, copies of web pages and private feeds outside the repository. Record public references, page numbers and factual checks. A Wayback link points to an external capture. It grants no reuse rights. Delete temporary review copies when the check is complete. The [distribution guard](../tools/check_distribution.py) checks tracked file extensions and a few binary signatures. Contributors must still review provenance, licensing and text content. A second download host would serve the same OAVL release files and checksums. Consider one if consumers depend on live downloads during GitHub outages.

## Refresh price indices

Use the [optional private research CLI](research.md) to discover candidate offers with your own API key. It is independent of the public website and the scheduled link checker.

Keep dealer URLs, amounts, quotes and source verification evidence in private storage. Use authorized feeds or individual current offers. Record the manufacturer SKU, variant, country, currency, tax treatment, availability and observation date. Exclude ambiguous listings, services, shipping and bundles. Reject a previously seen price with a new date unless the listing was checked again.

[Review observations](../server/README.md) before publication. Group domains by independent commercial organization. Recalculate listings weekly and check the oldest included date. Use monthly review for quotes and paid purchases. Expiry applies even when the job does not run. The eligibility rules are in [market.py](../server/market.py).

```sh
python3 server/oal.py --db /private/market.sqlite3 export-prices --country FR --sparse
```

This command returns only eligible aggregates. It first looks up products with recent approved observations. This avoids opening a database connection per empty catalogue record. For a service using the [edge schema](../edge/schema.sql), run the following in a private environment from the repository root.

```sh
PYTHONPATH=server python3 - <<'PY'
from pathlib import Path
from market import Market, Catalog
from publication import publications
import json
market = Market(Path('/private/market.sqlite3'), Catalog(Path('site/data/hardware.json')))
for job in publications(market, 'FR'):
    print(json.dumps(job))
PY
```

Check the proposed statements and bind their parameters in the administrator session. These statements insert or update current series only. A rerun with the same timestamp has no effect. If a source is withdrawn or disqualified, explicitly delete the affected aggregate and recalculate it. An empty export leaves a previous publication in place until expiry. Avoid storing administrator credentials in the public workflow.
