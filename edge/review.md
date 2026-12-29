# Worker moderation and published price indices

The Worker uses a private D1 binding named `DB`. Apply [schema.sql](schema.sql) to the bound database. The router caps request bodies at 4 KiB and applies the browser origin, HTTP method and network rate limits before calling `review(request, env, tools)`. The catalog lookup used by the module is `tools.item(id)`.

## Browser API

- `POST /api/contributions` accepts structured equipment proposals and price observations. Field names and value rules follow the [Python service contract](../server/README.md#api). A successful submission returns HTTP 202 with `{"status":"pending","trackingUrl":"/api/contributions/<secret>"}`. Equipment references may point to a public manufacturer specification PDF with a page number. Price links should point to public commercial pages. The Worker discards URL query parameters, rejects common private and file-sharing paths, and never opens a submitted URL.
- `GET /api/contributions/<secret>` returns only the submission status. Keep the link private. The database holds only the SHA-256 digest of the random bearer token. Disable or redact request-path logging for this route.
- `GET /api/prices?id=panasonic-pt-rq25k&country=FR` returns the independently published series for that model and market. With no current publication, it returns an empty `indices` array. The response includes no submission payloads or individual prices.

The submission route accepts at most 200 stored proposals per rolling hour and up to 2,000 unexpired pending items. Both checks and the insert run in a single D1 statement. Reaching either limit returns HTTP 429. Pending items expire 90 days after receipt. A moderation decision extends the status lookup for 90 days from the decision. Wire the scheduled Worker handler to `prune(env)` for daily cleanup. [D1 transactions and conditional updates](https://developers.cloudflare.com/d1/sql-api/sql-statements/#transactions)

## Private moderation

Use the D1 dashboard or a D1 administrator session. Leave contact details and private documents out of the queue and any exported review records. Text and URL checks can flag common forms of personal information. A moderator verifies the technical or commercial source and rejects private or uncorroborated material.

Inspect the pending items by receipt date.

```sql
SELECT number, type, received_at, payload
  FROM review_queue
 WHERE status = 'pending' AND received_at > unixepoch() - 90 * 86400
 ORDER BY received_at, number
 LIMIT 50;
```

Record an approval after review or a rejection if the facts cannot be verified. Set the decision timestamp and clear the submitted payload in the same statement. The example uses queue item 42.

```sql
UPDATE review_queue
   SET status = 'rejected', decided_at = unixepoch(), payload = NULL
 WHERE number = 42 AND status = 'pending' AND received_at > unixepoch() - 90 * 86400;
```

Approval changes only the tracking status. An accepted equipment correction goes through the repository contribution workflow. An accepted price observation can be reviewed privately before approval clears the payload. Maintain any authorized analysis records in a separate private process.

## Publish an aggregate price index

Only a D1 administrator can write to `published_price_indices`. The table takes one precomputed aggregate per equipment ID, country, observation type, tax treatment and currency. Use the same cohort, outlier, rounding and embargo rules as the [Python service](../server/README.md#api), then publish the median, retained count, oldest and newest observation dates, and optional quartiles. Observe a minimum of three distinct organizations for `new` and five for other kinds. Use one retained observation per organization and omit quartiles below ten organizations.

`published_at` and `expires_at` are Unix seconds. Set `expires_at` no later than the date when the oldest included observation becomes ineligible. The read route also suppresses future publications, expired publications and any series with an oldest observation beyond the allowed age. Delete or replace a publication through the D1 administrator session if its source changes.

Tests use SQLite through the D1 binding shape and run without a Cloudflare account.

```sh
node --test edge/review.test.mjs
```
