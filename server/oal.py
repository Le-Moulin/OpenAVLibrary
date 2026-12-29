"""CLI and small same-origin HTTP service for Open AV Library."""

import argparse
from datetime import datetime, timezone
from decimal import Decimal
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import ipaddress
import json
from pathlib import Path
import shutil
import socket
import sqlite3
import sys
import threading
from urllib.parse import parse_qs, unquote, urlsplit

from market import Catalog, Market, MarketError, PRICE_KINDS, PRIVATE_EMBARGO_DAYS, SCHEMA, country_code

ROOT = Path(__file__).resolve().parent
DEFAULT_SITE = ROOT.parent / "site"
DEFAULT_DB = ROOT / ".private" / "market.sqlite3"
BODY_LIMIT = 4096
MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
    ".csv": "text/csv; charset=utf-8",
}
CSP = (
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
    "font-src 'self'; img-src 'self' data:; connect-src 'self'; "
    "form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
)
MODERATION = {
    "incoming": {
        "equipment": {
            "required": ["type", "manufacturer", "model", "category", "sourceUrl"],
            "optional": ["notes"],
        },
        "price": {
            "required": ["type", "id", "country", "kind", "currency", "amount", "tax", "date"],
            "optional": ["sourceUrl"],
            "rules": {
                "new": "Offre commerciale publique neuve, prix unitaire HT et URL HTTPS obligatoire.",
                "quote": "Devis neuf autorisé à l’usage, prix unitaire HT. URL publique facultative.",
                "paid": "Achat neuf réellement réglé, prix unitaire HT. URL publique facultative.",
                "used": "Transaction d’occasion réellement conclue. HT et TTC séparés. URL publique facultative.",
            },
        },
    },
    "approve": [
        "Confirmer le modèle et une unité de matériel comparable, hors transport, service, location ou lot.",
        "Vérifier la date, le prix, la devise et la fiscalité dans une source commerciale autorisée.",
        "Vérifier qu’un prix réglé correspond à une transaction conclue et qu’un devis est un devis.",
        "Rapprocher enseignes, revendeurs et domaines d’une même organisation. Ignorer les doublons.",
        "Pour une transaction privée, vérifier l’attestation de manière indépendante sans collecter de document ni d’identité.",
        "Refuser les relevés sans preuve, les offres privées non autorisées et toute donnée personnelle.",
    ],
    "indices": {
        kind: {"maxAgeDays": days, "minSources": minimum, "embargoDays": 0 if kind == "new" else PRIVATE_EMBARGO_DAYS}
        for kind, (days, minimum) in PRICE_KINDS.items()
    },
}


def no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate key")
        result[key] = value
    return result


class Server(ThreadingHTTPServer):
    daemon_threads = True
    block_on_close = False
    request_queue_size = 24

    def __init__(self, address, market, site, trusted_proxy=None):
        self.market = market
        self.site = Path(site).resolve()
        self.trusted_proxy = trusted_proxy
        self._workers = threading.BoundedSemaphore(24)
        super().__init__(address, Handler)

    def process_request(self, request, client_address):
        if not self._workers.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except Exception:
            self._workers.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self._workers.release()

    def handle_error(self, request, client_address):
        print("OAVL : échec réseau.", file=sys.stderr)


class Handler(BaseHTTPRequestHandler):
    server_version = "OAVL"
    sys_version = ""

    def setup(self):
        self.request.settimeout(8)
        super().setup()

    def log_message(self, fmt, *args):
        # Do not log request URLs, tracking secrets, inputs or network addresses.
        pass

    def version_string(self):
        return self.server_version

    def target(self):
        try:
            url = urlsplit(self.path)
            if url.scheme or url.netloc or url.fragment:
                raise ValueError
            path = unquote(url.path, errors="strict")
        except (ValueError, UnicodeError):
            raise MarketError("Chemin invalide.") from None
        return path, url.query

    def headers_for(self, status, content_type, length, *, private=True):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cache-Control", "no-store" if private else "no-cache")
        if status == 429:
            self.send_header("Retry-After", "3600")
        self.end_headers()

    def respond(self, status, data):
        body = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
        self.headers_for(status, "application/json; charset=utf-8", len(body))
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_error(self, code, message=None, explain=None):
        self.close_connection = True
        self.respond(code, {"error": "Requête HTTP non acceptée."})

    def do_GET(self):
        self.dispatch(self.read)

    def do_HEAD(self):
        self.dispatch(self.read)

    def do_POST(self):
        self.dispatch(self.contribute)

    def dispatch(self, action):
        try:
            action(*self.target())
        except MarketError as exc:
            self.respond(exc.status, {"error": str(exc)})
        except (BrokenPipeError, ConnectionResetError, TimeoutError, socket.timeout):
            self.close_connection = True
        except sqlite3.Error:
            self.respond(503, {"error": "Service temporairement indisponible."})

    def read(self, path, query):
        if path == "/api/prices":
            try:
                params = parse_qs(query, keep_blank_values=True, max_num_fields=2, strict_parsing=True)
            except ValueError:
                raise MarketError("Paramètres de recherche invalides.") from None
            if params.keys() != {"id", "country"} or any(len(value) != 1 for value in params.values()):
                raise MarketError("Les paramètres id et country sont requis.")
            self.respond(200, self.server.market.prices(params["id"][0], params["country"][0]))
        elif path.startswith("/api/contributions/") and not query:
            status = self.server.market.track(path.removeprefix("/api/contributions/"))
            self.respond(200, {"status": status})
        elif path == "/api" or path.startswith("/api/"):
            raise MarketError("Route inconnue.", 404)
        else:
            self.static(path)

    def static(self, path):
        if path == "/":
            path = "/index.html"
        parts = path.split("/")[1:]
        if not path.startswith("/") or not parts or any(
            not part or part.startswith(".") or "\\" in part or any(ord(char) < 32 for char in part)
            for part in parts
        ):
            raise MarketError("Fichier introuvable.", 404)
        public = self.server.site
        try:
            file = public.joinpath(*parts).resolve(strict=True)
            allowed = file.is_relative_to(public) and not any(
                part.startswith(".") for part in file.relative_to(public).parts
            )
            mime = MIME.get(file.suffix)
            if not allowed or not mime or not file.is_file():
                raise FileNotFoundError
            handle = file.open("rb")
        except (FileNotFoundError, OSError, ValueError, RuntimeError):
            raise MarketError("Fichier introuvable.", 404) from None
        with handle:
            self.headers_for(200, mime, file.stat().st_size, private=False)
            if self.command != "HEAD":
                shutil.copyfileobj(handle, self.wfile, length=64 * 1024)

    def client_ip(self):
        peer = ipaddress.ip_address(self.client_address[0])
        if peer == self.server.trusted_proxy:
            values = self.headers.get_all("X-Real-IP", [])
            if len(values) != 1:
                raise MarketError("Métadonnée réseau du proxy manquante.", 503)
            try:
                peer = ipaddress.ip_address(values[0].strip())
            except ValueError:
                raise MarketError("Métadonnée réseau du proxy invalide.", 503) from None
        return str(peer)

    def contribute(self, path, query):
        if path != "/api/contributions" or query:
            raise MarketError("Route inconnue.", 404)
        origin = self.headers.get("Origin")
        if self.headers.get("Sec-Fetch-Site") == "cross-site":
            raise MarketError("Origine non autorisée.", 403)
        if origin is not None:
            try:
                url = urlsplit(origin)
                valid = url.scheme in ("https", "http") and url.netloc.casefold() == self.headers["Host"].casefold()
                valid = valid and not (url.path or url.query or url.fragment or "@" in url.netloc)
            except (ValueError, AttributeError):
                valid = False
            if not valid:
                raise MarketError("Origine non autorisée.", 403)
        lengths = self.headers.get_all("Content-Length", [])
        if (len(lengths) != 1 or self.headers.get("Transfer-Encoding") is not None
                or len(lengths[0]) > 12 or not lengths[0].isascii() or not lengths[0].isdigit()):
            raise MarketError("Taille de contenu invalide.", 411)
        length = int(lengths[0])
        if not 1 <= length <= BODY_LIMIT:
            raise MarketError("Taille de contenu dépassée.", 413)
        if self.headers.get_content_type() != "application/json":
            raise MarketError("Envoyez un objet JSON.", 415)
        self.server.market.charge(self.client_ip())
        raw = self.rfile.read(length)
        try:
            if len(raw) != length:
                raise ValueError
            body = json.loads(raw.decode("utf-8"), parse_float=Decimal, object_pairs_hook=no_duplicate_keys)
        except (ValueError, UnicodeError, RecursionError, ArithmeticError):
            raise MarketError("JSON invalide.") from None
        secret = self.server.market.submit(body)
        self.respond(202, {"status": "pending", "trackingUrl": f"/api/contributions/{secret}"})


def parser():
    cli = argparse.ArgumentParser(description="Serveur et modération privée Open AV Library")
    cli.add_argument("--db", type=Path, default=DEFAULT_DB)
    cli.add_argument("--site", type=Path, default=DEFAULT_SITE)
    actions = cli.add_subparsers(dest="action", required=True)
    actions.add_parser("init", help="Initialise la base privée")
    schema = actions.add_parser("schema", help="Affiche le contrat et les critères de modération")
    schema.add_argument("--sql", action="store_true", help="Affiche le schéma SQLite")
    server = actions.add_parser("serve", help="Démarre le site et l’API")
    server.add_argument("--host", default="127.0.0.1")
    server.add_argument("--port", type=int, default=8080)
    server.add_argument("--trusted-proxy", type=ipaddress.ip_address, help="IP du proxy qui remplace X-Real-IP")
    listing = actions.add_parser("list", help="Affiche la file de modération")
    listing.add_argument("--status", choices=("pending", "approved", "rejected"), default="pending")
    listing.add_argument("--limit", type=int, choices=range(1, 201), default=30, metavar="1..200")
    show = actions.add_parser("show", help="Affiche une contribution dans le terminal privé")
    show.add_argument("number", type=int)
    approve = actions.add_parser("approve", help="Approuve après les vérifications de schema")
    approve.add_argument("number", type=int)
    approve.add_argument("--source", help="Organisation indépendante utilisée pour les relevés de prix")
    reject = actions.add_parser("reject", help="Efface le contenu soumis et retire son éventuel relevé de l’indice")
    reject.add_argument("number", type=int)
    sources = actions.add_parser("sources", help="Affiche le registre privé des organisations")
    register = actions.add_parser("source-add", help="Enregistre une organisation et les domaines publics autorisés")
    register.add_argument("organization")
    register.add_argument("--host", action="append", default=[], help="Domaine commercial autorisé, option répétable")
    actions.add_parser("prune", help="Supprime les contributions hors durée de conservation")
    export = actions.add_parser("export-prices", help="Écrit les indices publics au format JSON sur stdout")
    export.add_argument("--country", default="FR")
    return cli


def dump(value):
    print(json.dumps(value, ensure_ascii=False, indent=2))


def main(argv=None):
    cli = parser()
    args = cli.parse_args(argv)
    if args.action == "schema":
        if args.sql:
            print(SCHEMA)
        else:
            dump(MODERATION)
        return 0
    if args.db.resolve().is_relative_to(args.site.resolve()):
        cli.error("Placez la base et sa réplique SQLite hors du dossier public.")
    catalog = Catalog(args.site / "data" / "hardware.json")
    market = Market(args.db, catalog)
    try:
        market.init()
        if args.action == "serve":
            catalog.ids()
            if not (args.site / "index.html").is_file():
                raise MarketError("Page d’accueil introuvable.")
            with Server((args.host, args.port), market, args.site, args.trusted_proxy) as server:
                print(f"OAVL écoute sur {args.host}:{server.server_port}.", file=sys.stderr)
                server.serve_forever()
        elif args.action == "list":
            dump(market.queue(args.status, args.limit))
        elif args.action == "show":
            dump(market.show(args.number))
        elif args.action == "approve":
            market.decide(args.number, "approved", args.source)
        elif args.action == "reject":
            market.decide(args.number, "rejected")
        elif args.action == "sources":
            dump(market.list_sources())
        elif args.action == "source-add":
            market.add_source(args.organization, args.host)
        elif args.action == "prune":
            dump({"removed": market.prune()})
        elif args.action == "export-prices":
            country = country_code(args.country)
            dump({
                "country": country,
                "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                "items": [market.prices(product, country) for product in sorted(catalog.ids())],
            })
        return 0
    except KeyboardInterrupt:
        return 0
    except (MarketError, OSError, sqlite3.Error) as exc:
        print(f"OAVL : {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
