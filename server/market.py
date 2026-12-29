"""Private moderation records and public market indices."""

from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import hashlib
import hmac
from ipaddress import ip_address, ip_network
import json
import math
from pathlib import Path
import re
import secrets
import sqlite3
import statistics
import threading
import time
from urllib.parse import unquote, urlsplit, urlunsplit

CATEGORIES = ("projector", "lens", "led", "truss", "base", "accessory")
PRICE_KINDS = {"new": (14, 3), "quote": (90, 5), "paid": (180, 5), "used": (365, 5)}
PRIVATE_EMBARGO_DAYS = 14
COUNTRIES = set("""
AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO
BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ
DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP
GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG
KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML
MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE
PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL
SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM
US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
""".split())
ID = re.compile(r"[a-z0-9][a-z0-9_-]{0,127}\Z")
ORG = re.compile(r"[a-z0-9][a-z0-9_-]{2,63}\Z")
SECRET = re.compile(r"[A-Za-z0-9_-]{43}\Z")
DOMAIN = re.compile(r"(?=.{1,253}\Z)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\Z")
EMAIL_OR_PHONE = re.compile(r"[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?<!\w)\+?\d(?:[ ().-]?\d){8,}(?!\w)", re.I)
PRIVATE_PATH = re.compile(
    r"(?i)(?:^|[/_.-])(?:invoices?|factures?|documents?|receipts?|factura|account|private|checkout|drive|login)(?:$|[/_.-])"
    r"|\.(?:pdf|docx?|xlsx?|odt|ods|zip|jpe?g|png|heic|gif|webp)(?:/|$)"
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sources (id TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS source_hosts (
    host TEXT PRIMARY KEY,
    source TEXT NOT NULL REFERENCES sources(id)
);
CREATE TABLE IF NOT EXISTS contributions (
    number INTEGER PRIMARY KEY,
    token_hash BLOB UNIQUE NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('equipment', 'price')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
    payload TEXT NOT NULL,
    received INTEGER NOT NULL,
    decided INTEGER,
    product TEXT,
    country TEXT,
    kind TEXT,
    currency TEXT,
    tax TEXT,
    amount_cents INTEGER,
    observed TEXT,
    source TEXT REFERENCES sources(id)
);
CREATE INDEX IF NOT EXISTS price_lookup ON contributions
    (product, country, observed DESC) WHERE status = 'approved' AND type = 'price';
CREATE INDEX IF NOT EXISTS moderation_queue ON contributions (status, received);
CREATE TABLE IF NOT EXISTS limits (
    bucket INTEGER NOT NULL,
    subject BLOB NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (bucket, subject)
);
"""


class MarketError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def utc_today():
    return datetime.now(timezone.utc).date()


def host_name(value):
    try:
        hostname = value.rstrip(".").encode("idna").decode("ascii").lower()
    except (UnicodeError, AttributeError):
        raise MarketError("Invalid commercial host.") from None
    if not DOMAIN.fullmatch(hostname) or hostname.endswith((".local", ".localhost", ".internal")):
        raise MarketError("Invalid commercial host.")
    return hostname


def source_url(value, *, required, equipment=False):
    if value is None and not required:
        return None
    if not isinstance(value, str) or len(value) > 1024:
        raise MarketError("Invalid source.")
    if not value.strip() and not required:
        return None
    try:
        url = urlsplit(value.strip())
        if url.scheme != "https" or not url.netloc or "@" in url.netloc or url.port is not None:
            raise ValueError
        hostname = host_name(url.hostname)
    except ValueError:
        raise MarketError("Use a public HTTPS source.") from None
    try:
        path = unquote(url.path, errors="strict")
    except UnicodeError:
        raise MarketError("Invalid source URL.") from None
    # Allow public specification URLs, never fetch a submitted document.
    pdf = equipment and path.lower().endswith(".pdf")
    check_path = path[:-4] if pdf else path
    if (any(ord(char) < (32 if equipment else 33) or ord(char) == 127 for char in path)
            or any(char in path for char in ("\\", "@", "?", "#", "%"))
            or PRIVATE_PATH.search(check_path)):
        raise MarketError("Use a public page without personal information.")
    page = url.fragment if pdf and re.fullmatch(r"page=[1-9][0-9]{0,4}",url.fragment) else ""
    return urlunsplit(("https", hostname, url.path.rstrip("/") or "/", "", page))


def short_text(body, key, *, max_length, optional=False):
    value = body.get(key, "") if optional else body.get(key)
    if not isinstance(value, str) or len(value) > max_length:
        raise MarketError(f"Invalid {key} field.")
    if any(ord(char) < 32 or ord(char) == 127 for char in value) or EMAIL_OR_PHONE.search(value):
        raise MarketError("Remove contact details and personal information.")
    value = value.strip()
    if not value and not optional:
        raise MarketError(f"Missing {key} field.")
    return value


def check_fields(body, allowed):
    if body.keys() - allowed:
        raise MarketError("Unexpected fields. Attachments and personal information are not accepted.")


def country_code(value):
    if not isinstance(value, str) or value not in COUNTRIES:
        raise MarketError("Use a two-letter uppercase ISO country code.")
    return value


def product_id(value):
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise MarketError("Invalid equipment identifier.")
    return value


def validate(body, catalog, today):
    if not isinstance(body, dict):
        raise MarketError("Submit a JSON object.")
    kind = body.get("type")
    if kind == "equipment":
        check_fields(body, {"type", "manufacturer", "model", "category", "sourceUrl", "notes"})
        category = body.get("category")
        if not isinstance(category, str) or category not in CATEGORIES:
            raise MarketError("Unknown equipment category.")
        prefix = re.match(r"Correction [(]([a-z0-9-]{1,127})[)]\. ", str(body.get("notes", "")))
        original = catalog.model_for(prefix[1], body.get("manufacturer")) if prefix else None
        return dict(
            type=kind, category=category,
            manufacturer=short_text(body, "manufacturer", max_length=80),
            model=original if original and original == body.get("model") else short_text(body, "model", max_length=100),
            sourceUrl=source_url(body.get("sourceUrl", ""), required=True, equipment=True),
            notes=short_text(body, "notes", max_length=240, optional=True),
        )
    if kind != "price":
        raise MarketError("Unknown contribution type.")
    check_fields(body, {"type", "id", "country", "kind", "currency", "amount", "tax", "date", "sourceUrl"})
    product = product_id(body.get("id"))
    if product not in catalog.ids():
        raise MarketError("Unknown equipment.", 404)
    observation_kind = body.get("kind")
    if not isinstance(observation_kind, str) or observation_kind not in PRICE_KINDS:
        raise MarketError("Invalid price category.")
    country = country_code(body.get("country"))
    tax = body.get("tax")
    if tax not in ("excl", "incl") or (tax == "incl" and observation_kind != "used"):
        raise MarketError("Enter a pre-tax amount for new offers, quotes and purchases.")
    currency = body.get("currency")
    if not isinstance(currency, str) or not re.fullmatch(r"[A-Z]{3}", currency):
        raise MarketError("Invalid currency code.")
    amount = body.get("amount")
    if type(amount) is int:
        amount = Decimal(amount)
    if (not isinstance(amount, Decimal) or not amount.is_finite()
            or not Decimal("0.01") <= amount <= Decimal("100000000")
            or amount * 100 != (amount * 100).to_integral_value()):
        raise MarketError("Invalid unit price. Use up to two decimal places.")
    try:
        observed = date.fromisoformat(body.get("date"))
    except (TypeError, ValueError):
        raise MarketError("Use a valid YYYY-MM-DD date.") from None
    max_age, _ = PRICE_KINDS[observation_kind]
    if body["date"] != observed.isoformat() or not today - timedelta(days=max_age) <= observed <= today:
        raise MarketError(f"Observation outside the allowed window of {max_age} days.")
    return dict(
        type=kind, id=product, country=country, kind=observation_kind, currency=currency,
        tax=tax, amount=int(amount * 100) / 100, date=observed.isoformat(),
        sourceUrl=source_url(body.get("sourceUrl", ""), required=observation_kind == "new"),
    )


class Catalog:
    def __init__(self, path):
        self.path = Path(path)
        self._lock = threading.Lock()
        self._version = None
        self._ids = frozenset()

    def model_for(self, identifier, brand):
        self.ids()
        item = self._models.get(identifier)
        return item[1] if item and item[0] == brand else None

    def ids(self):
        with self._lock:
            try:
                info = self.path.stat()
                extra = self.path.with_name("accessories.json")
                version = info.st_ino, info.st_size, info.st_mtime_ns, extra.stat().st_mtime_ns if extra.exists() else None
                if version != self._version:
                    items = json.loads(self.path.read_text(encoding="utf-8"))
                    if not isinstance(items, list):
                        raise ValueError
                    if extra.is_file():
                        items = items + json.loads(extra.read_text(encoding="utf-8"))
                    self._ids = frozenset(item["id"] for item in items if isinstance(item, dict))
                    self._models = {item["id"]: (item.get("brand"), item.get("model")) for item in items if isinstance(item, dict)}
                    self._version = version
            except (OSError, ValueError, TypeError, KeyError):
                if self._version is None:
                    raise MarketError("Catalogue temporarily unavailable.", 503) from None
            return self._ids


def network_key(value):
    addr = ip_address(value)
    if addr.version == 4:
        return str(addr)
    if addr.ipv4_mapped:
        return str(addr.ipv4_mapped)
    return str(ip_network(f"{addr}/64", strict=False))


def token_hash(token):
    return hashlib.sha256(token.encode("ascii")).digest()


class Market:
    def __init__(self, db_path, catalog, *, today=utc_today, now=time.time):
        self.path = Path(db_path)
        self.catalog = catalog
        self.today = today
        self.now = now

    @contextmanager
    def connect(self):
        conn = sqlite3.connect(self.path, timeout=5)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        try:
            with conn:
                yield conn
        finally:
            conn.close()

    def init(self):
        self.path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.path.touch(mode=0o600, exist_ok=True)
        self.path.chmod(0o600)
        with self.connect() as conn:
            conn.execute("PRAGMA journal_mode = WAL")
            conn.executescript(SCHEMA)
            conn.execute(
                "INSERT OR IGNORE INTO metadata VALUES ('rate_key', ?)", (secrets.token_hex(32),),
            )

    def charge(self, client):
        bucket = int(self.now()) // 3600
        with self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            key = bytes.fromhex(conn.execute("SELECT value FROM metadata WHERE key='rate_key'").fetchone()[0])
            digest = hmac.new(key, f"{bucket}/{network_key(client)}".encode(), "sha256").digest()
            conn.execute("DELETE FROM limits WHERE bucket < ?", (bucket - 1,))
            for subject, limit in ((b"global", 200), (digest, 12)):
                stored = conn.execute(
                    "SELECT count FROM limits WHERE bucket=? AND subject=?", (bucket, subject),
                ).fetchone()
                if stored and stored["count"] >= limit:
                    raise MarketError("Submission limit reached. Try later.", 429)
                conn.execute(
                    "INSERT INTO limits VALUES (?, ?, 1) "
                    "ON CONFLICT(bucket, subject) DO UPDATE SET count=count+1",
                    (bucket, subject),
                )

    def submit(self, body):
        payload = validate(body, self.catalog, self.today())
        secret = secrets.token_urlsafe(32)
        with self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            pending = conn.execute("SELECT count(*) FROM contributions WHERE status='pending'").fetchone()[0]
            if pending >= 2000:
                raise MarketError("Moderation queue full. Try later.", 503)
            conn.execute(
                "INSERT INTO contributions (token_hash, type, payload, received) VALUES (?, ?, ?, ?)",
                (token_hash(secret), payload["type"], json.dumps(payload, ensure_ascii=False), int(self.now())),
            )
        return secret

    def track(self, secret):
        if not SECRET.fullmatch(secret):
            raise MarketError("Tracking link not found.", 404)
        with self.connect() as conn:
            row = conn.execute("SELECT status FROM contributions WHERE token_hash=?", (token_hash(secret),)).fetchone()
        if row is None:
            raise MarketError("Tracking link not found.", 404)
        return row["status"]

    def add_source(self, organization, hosts):
        if not ORG.fullmatch(organization):
            raise MarketError("Use an organization key of 3 to 64 characters.")
        with self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            conn.execute("INSERT OR IGNORE INTO sources VALUES (?)", (organization,))
            for value in hosts:
                hostname = host_name(value)
                for row in conn.execute("SELECT host, source FROM source_hosts"):
                    if row["source"] != organization and (
                        hostname == row["host"] or hostname.endswith("." + row["host"])
                        or row["host"].endswith("." + hostname)
                    ):
                        raise MarketError("The domain overlaps a registered source.")
                conn.execute("INSERT OR IGNORE INTO source_hosts VALUES (?, ?)", (hostname, organization))

    def list_sources(self):
        with self.connect() as conn:
            rows = conn.execute("SELECT id, host FROM sources LEFT JOIN source_hosts ON id=source ORDER BY id, host")
            result = {}
            for row in rows:
                hosts = result.setdefault(row["id"], [])
                if row["host"]:
                    hosts.append(row["host"])
        return result

    def queue(self, status, limit):
        with self.connect() as conn:
            return [dict(row) for row in conn.execute(
                "SELECT number, type, status, received FROM contributions "
                "WHERE status=? ORDER BY number LIMIT ?", (status, limit),
            )]

    def show(self, number):
        with self.connect() as conn:
            row = conn.execute(
                "SELECT number, type, status, payload, received, decided, source, product, country, kind, currency, "
                "tax, amount_cents, observed FROM contributions WHERE number=?",
                (number,),
            ).fetchone()
        if row is None:
            raise MarketError("Unknown contribution.", 404)
        result = dict(row)
        result["payload"] = json.loads(result["payload"])
        return result

    def decide(self, number, status, organization=None):
        with self.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT type, status, payload FROM contributions WHERE number=?", (number,)).fetchone()
            if row is None:
                raise MarketError("Unknown contribution.", 404)
            if row["status"] == status:
                return
            if row["status"] != "pending" and status != "rejected":
                raise MarketError("A decision has already been made on this contribution.")
            if status == "rejected":
                conn.execute("UPDATE contributions SET status=?, decided=?, payload='{}' WHERE number=?",
                             (status, int(self.now()), number))
                return
            payload = json.loads(row["payload"], parse_float=Decimal)
            info = validate(payload, self.catalog, self.today())
            if row["type"] == "equipment":
                if organization:
                    raise MarketError("Organization keys apply only to price submissions.")
                conn.execute("UPDATE contributions SET status=?, decided=? WHERE number=?",
                             (status, int(self.now()), number))
                return
            if not organization or not conn.execute("SELECT 1 FROM sources WHERE id=?", (organization,)).fetchone():
                raise MarketError("Register and specify the independent commercial organization.")
            if info["sourceUrl"]:
                hostname = urlsplit(info["sourceUrl"]).hostname
                hosts = (row["host"] for row in conn.execute(
                    "SELECT host FROM source_hosts WHERE source=?", (organization,),
                ))
                if not any(hostname == host or hostname.endswith("." + host) for host in hosts):
                    raise MarketError("The URL does not match an allowed host for that organization.")
            conn.execute(
                "UPDATE contributions SET status=?, decided=?, product=?, country=?, kind=?, currency=?, "
                "tax=?, amount_cents=?, observed=?, source=?, payload='{}' WHERE number=?",
                (
                    status, int(self.now()), info["id"], info["country"], info["kind"], info["currency"], info["tax"],
                    int(Decimal(str(info["amount"])) * 100), info["date"], organization, number,
                ),
            )

    def prune(self):
        today = self.today()
        retain = int(self.now()) - 90 * 86400
        with self.connect() as conn:
            removed = conn.execute(
                "DELETE FROM contributions WHERE (status='pending' AND received < ?) "
                "OR (status='rejected' AND decided < ?) "
                "OR (type='equipment' AND status='approved' AND decided < ?)",
                (retain, retain, retain),
            ).rowcount
            for kind, (days, _) in PRICE_KINDS.items():
                expire = (today - timedelta(days=days + 90)).isoformat()
                removed += conn.execute("DELETE FROM contributions WHERE kind=? AND observed < ?", (kind, expire)).rowcount
            conn.execute("DELETE FROM limits WHERE bucket < ?", (int(self.now()) // 3600 - 1,))
        return removed

    def export_country(self, country, sparse=False):
        """One indexed inventory query. Unobserved equipment needs no price lookup."""
        country_code(country)
        with self.connect() as conn:
            active = {r[0] for r in conn.execute(
                "SELECT DISTINCT product FROM contributions WHERE type='price' "
                "AND status='approved' AND country=? AND observed>=?",
                (country, (self.today()-timedelta(days=max(v[0] for v in PRICE_KINDS.values()))).isoformat()))}
        result = []
        for product in sorted(self.catalog.ids()):
            if product in active:
                row = self.prices(product, country)
                if not sparse or row["indices"]:
                    result.append(row)
            elif not sparse:
                result.append(dict(id=product, country=country, indices=[]))
        return result

    def prices(self, product, country):
        product_id(product)
        country_code(country)
        if product not in self.catalog.ids():
            raise MarketError("Unknown equipment.", 404)
        today = self.today()
        earliest = today - timedelta(days=max(days for days, _ in PRICE_KINDS.values()))
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT kind, currency, tax, source, amount_cents, observed FROM contributions "
                "WHERE type='price' AND status='approved' AND product=? AND country=? AND observed BETWEEN ? AND ? "
                "AND (kind='new' OR decided<=?) ORDER BY observed DESC, decided DESC, number DESC",
                (product, country, earliest.isoformat(), today.isoformat(), int(self.now()) - PRIVATE_EMBARGO_DAYS * 86400),
            )
            groups = {}
            for row in rows:
                kind, currency, tax = row["kind"], row["currency"], row["tax"]
                max_age, _ = PRICE_KINDS[kind]
                if row["observed"] < (today - timedelta(days=max_age)).isoformat():
                    continue
                groups.setdefault((kind, currency, tax), {}).setdefault(
                    row["source"], (row["amount_cents"], row["observed"]),
                )
        indices = []
        for (kind, currency, tax), values in sorted(groups.items()):
            observations = robust_observations(values.values())
            count = len(observations)
            if count < PRICE_KINDS[kind][1]:
                continue
            amounts = [cents / 100 for cents, _ in observations]
            dates = [observed for _, observed in observations]
            index = dict(
                kind=kind, tax=tax, currency=currency, median=public_round(statistics.median(amounts)),
                samples=count, nSources=count, oldest=min(dates), asOf=max(dates),
            )
            if count >= 10:
                q1, _, q3 = statistics.quantiles(amounts, n=4, method="inclusive")
                index.update(q1=public_round(q1), q3=public_round(q3))
            indices.append(index)
        return dict(id=product, country=country, indices=indices)


def robust_observations(values):
    observations = list(values)
    if not observations:
        return observations
    logs = [math.log(amount) for amount, _ in observations]
    middle = statistics.median(logs)
    deviation = statistics.median(abs(amount - middle) for amount in logs)
    tolerance = max(math.log(2), min(math.log(4), 4.5 * deviation))
    return [
        observation for observation, log_amount in zip(observations, logs)
        if abs(log_amount - middle) <= tolerance + 1e-12
    ]


def public_round(amount):
    precision = min(2, 2 - math.floor(math.log10(amount)))
    return round(amount, precision)
