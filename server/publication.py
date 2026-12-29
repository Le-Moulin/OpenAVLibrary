"""Generate bound aggregate writes for the optional edge schema. Never read unreviewed feeds."""
from datetime import date, datetime, timedelta, timezone
from market import PRICE_KINDS

INSERT = """INSERT INTO published_price_indices
(product,country,kind,tax,currency,median,samples,n_sources,oldest,as_of,q1,q3,published_at,expires_at)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
ON CONFLICT(product,country,kind,tax,currency) DO UPDATE SET
 median=excluded.median,samples=excluded.samples,n_sources=excluded.n_sources,
 oldest=excluded.oldest,as_of=excluded.as_of,q1=excluded.q1,q3=excluded.q3,
 published_at=excluded.published_at,expires_at=excluded.expires_at
WHERE excluded.published_at>published_price_indices.published_at
 AND excluded.as_of>=published_price_indices.as_of"""

def publications(market, country):
    now = int(market.now())
    for item in market.export_country(country, sparse=True):
        for row in item["indices"]:
            days, minimum = PRICE_KINDS[row["kind"]]
            end = date.fromisoformat(row["oldest"]) + timedelta(days=days+1)
            expires = int(datetime.combine(end,datetime.min.time(),tzinfo=timezone.utc).timestamp())
            if expires <= now or row["nSources"] < minimum:
                continue
            yield {"sql": INSERT, "params": [item["id"], country, row["kind"], row["tax"],
                row["currency"], row["median"], row["samples"], row["nSources"], row["oldest"],
                row["asOf"], row.get("q1"), row.get("q3"), now, expires]}
