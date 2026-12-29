-- SPDX-License-Identifier: Apache-2.0

CREATE TABLE IF NOT EXISTS review_queue (
    number INTEGER PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE CHECK(length(token_hash) = 64),
    type TEXT NOT NULL CHECK(type IN ('equipment', 'price')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
    payload TEXT,
    received_at INTEGER NOT NULL,
    decided_at INTEGER,
    CHECK (
        (status = 'pending' AND payload IS NOT NULL AND decided_at IS NULL)
        OR (status <> 'pending' AND payload IS NULL AND decided_at IS NOT NULL AND decided_at >= received_at)
    )
);

CREATE INDEX IF NOT EXISTS review_received ON review_queue (received_at);
CREATE INDEX IF NOT EXISTS review_status_received ON review_queue (status, received_at);

CREATE TABLE IF NOT EXISTS published_price_indices (
    product TEXT NOT NULL,
    country TEXT NOT NULL CHECK(country GLOB '[A-Z][A-Z]'),
    kind TEXT NOT NULL CHECK(kind IN ('new', 'quote', 'paid', 'used')),
    tax TEXT NOT NULL CHECK(tax = 'excl' OR (tax = 'incl' AND kind = 'used')),
    currency TEXT NOT NULL CHECK(currency GLOB '[A-Z][A-Z][A-Z]'),
    median REAL NOT NULL CHECK(median > 0),
    samples INTEGER NOT NULL,
    n_sources INTEGER NOT NULL CHECK(n_sources >= CASE WHEN kind = 'new' THEN 3 ELSE 5 END AND n_sources = samples),
    oldest TEXT NOT NULL CHECK(date(oldest, '+0 days') IS oldest),
    as_of TEXT NOT NULL CHECK(date(as_of, '+0 days') IS as_of AND as_of >= oldest),
    q1 REAL,
    q3 REAL,
    published_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL CHECK(expires_at > published_at),
    CHECK (
        (q1 IS NULL AND q3 IS NULL)
        OR (n_sources >= 10 AND q1 IS NOT NULL AND q3 IS NOT NULL AND 0 < q1 AND q1 <= median AND median <= q3)
    ),
    PRIMARY KEY (product, country, kind, tax, currency)
);

CREATE INDEX IF NOT EXISTS published_price_expiry ON published_price_indices (expires_at);
