"""Private partner review inbox. Standalone, loopback only, no outbound requests."""
import argparse
import hashlib
from html import escape
import json
import os
import re
import secrets
import sqlite3
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlencode, urlsplit

HERE = Path(__file__).resolve().parent
CATALOG = HERE.parent / "site/data/hardware.json"
KINDS = ("projector", "lens", "led", "truss", "base", "accessory")
SCOPES = ("correction", "new", "media")
USES = ("store", "thumbnail", "display", "download", "modify", "redistribute", "commercial")
DAY = 86400


def check(ok):
    if not ok:
        raise ValueError("Invalid or unavailable")


def clean(value, size=240):
    check(isinstance(value, str) and 0 < len(value.strip()) <= size)
    check(all(c.isprintable() or c in "\n\r" for c in value))
    return value.strip()


def https(value):
    url = urlsplit(clean(value, 1200))
    check(url.scheme == "https" and url.hostname and "@" not in url.netloc and
          not url.query and not re.search(r'[\s\\]', value))
    return value


def catalog():
    return {item["id"]: item for item in json.loads(CATALOG.read_text(encoding="utf-8"))}


def connect(path):
    path = Path(path).expanduser().resolve()
    check(HERE.parent not in path.parents)
    path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
    db = sqlite3.connect(path)
    os.chmod(path, 0o600)
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT, created INTEGER, state TEXT, brief TEXT,
        mandate TEXT, expires INTEGER, digest TEXT UNIQUE, receipt TEXT, proposal TEXT)""")
    columns = {row["name"] for row in db.execute("PRAGMA table_info(cases)")}
    with db:
        for name, kind in (("public_ref", "TEXT"), ("review", "TEXT"), ("submitted", "INTEGER")):
            if name not in columns:
                db.execute(f"ALTER TABLE cases ADD COLUMN {name} {kind}")
        db.execute("CREATE UNIQUE INDEX IF NOT EXISTS unique_public_ref ON cases(public_ref)")
        for row in db.execute("SELECT id FROM cases WHERE public_ref IS NULL").fetchall():
            db.execute("UPDATE cases SET public_ref=? WHERE id=?", (public_ref(), row["id"]))
    return db


def public_ref():
    return "OAVL-" + secrets.token_hex(8).upper()


def issue_link(brief, reference):
    # Never derive a URL from a private revision, user response, ID or credential.
    check(re.fullmatch(r"OAVL-[A-F0-9]{16}", reference))
    brand = brief["brand"]
    if not any(item["brand"] == brand for item in catalog().values()):
        return None  # An unpublished brand may contain private information.
    topic = {"new": "New product", "correction": "Record check",
             "media": "Public source"}[brief["scope"]]
    title = f"[Catalog] {brand} · {topic} · {reference}"
    return "https://github.com/Le-Moulin/OpenAVLibrary/issues/new?" + urlencode(
        {"template": "equipment.yml", "title": title})


def decide(db, number, outcome, reviewer, reason):
    check(outcome in ("accepted", "declined"))
    review = dict(reviewer=clean(reviewer, 80), reason=clean(reason, 1000),
                  decided=int(time.time()), outcome=outcome)
    with db:
        check(db.execute("""UPDATE cases SET state=?, review=?
            WHERE id=? AND state='pending' AND review IS NULL""",
            (outcome, json.dumps(review), number)).rowcount == 1)


def draft(db, scope, brand, product, revision, questions, model=None):
    check(scope in SCOPES)
    brand = clean(brand, 90)
    if scope == "new":
        check(not product and not questions)
        if model is not None:
            model = clean(model, 140)
            check(not any(item["brand"] == brand and item["model"].casefold() == model.casefold()
                          for item in catalog().values()))
    else:
        check(model is None)
        item = catalog().get(product)
        check(item and item["brand"] == brand)
    check((1 <= len(questions) <= 16) if scope == "correction" else not questions)
    brief = dict(scope=scope, brand=brand, product=product, model=model, revision=clean(revision),
                 questions=[clean(q, 400) for q in questions])
    with db:
        return db.execute("INSERT INTO cases(created,state,brief,public_ref) VALUES(?, 'draft', ?, ?)",
                          (int(time.time()), json.dumps(brief), public_ref())).lastrowid


def digest(token, code):
    check(isinstance(token, str) and re.fullmatch(r'[\w-]{43}', token))
    check(isinstance(code, str) and re.fullmatch('[0-9]{10}', code))
    return hashlib.sha256(f"{token}:{code}".encode()).hexdigest()


def activate(db, number, mandate, days):
    check(1 <= days <= 30)
    token = secrets.token_urlsafe(32)
    code = f"{secrets.randbelow(10**10):010d}"
    with db:
        result = db.execute("""UPDATE cases SET state='active', digest=?, mandate=?, expires=?
            WHERE id=? AND state='draft'""",
            (digest(token, code), clean(mandate), int(time.time()) + days * DAY, number))
        check(result.rowcount == 1)
    return token, code


def revoke(db, number):
    with db:
        check(db.execute("""UPDATE cases SET state='revoked', digest=NULL
            WHERE id=? AND state IN ('active','draft')""", (number,)).rowcount == 1)


def validate(brief, data):
    check(isinstance(data, dict) and data.get("confirm") is True)
    required = {"confirm", "source", "reference"}
    https(data.get("source"))
    clean(data.get("reference"), 500)
    if brief["scope"] == "new":
        required.update(("model", "category", "specs"))
        check(data.get("category") in KINDS)
        clean(data.get("specs"), 3000)
        model = clean(data.get("model"), 140).casefold()
        check(not brief.get("model") or model == brief["model"].casefold())
        check(not any(item["brand"] == brief["brand"] and item["model"].casefold() == model
                      for item in catalog().values()))
    elif brief["scope"] == "correction":
        required.add("answers")
        answers = data.get("answers")
        check(isinstance(answers, list) and len(answers) == len(brief["questions"]))
        for answer in answers:
            check(isinstance(answer, dict) and set(answer) == {"choice", "note"})
            check(answer["choice"] in ("confirm", "correct", "variant", "unknown"))
            if answer["choice"] in ("correct", "variant") or answer["note"] != "":
                clean(answer["note"], 900)
    else:
        required.update(("holder", "uses", "terms"))
        clean(data.get("holder"))
        clean(data.get("terms"), 2000)
        uses = data.get("uses")
        check(isinstance(uses, list) and len(uses) <= len(USES) and all(u in USES for u in uses))
    check(set(data) == required)


def process(db, action, data):
    check(isinstance(data, dict) and action in ("open", "submit"))
    key = digest(data.get("token"), data.get("code"))
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("""SELECT id, brief, expires, public_ref FROM cases
            WHERE digest=? AND state='active' AND expires>?""", (key, int(time.time()))).fetchone()
        check(row)
        brief = json.loads(row["brief"])
        if action == "open":
            return dict(brief=brief, expires=row["expires"],
                        issue=issue_link(brief, row["public_ref"]))
        proposal = data.get("proposal")
        validate(brief, proposal)
        receipt = secrets.token_hex(10)
        db.execute("""UPDATE cases SET state='pending', digest=NULL, receipt=?, proposal=?, submitted=?
                      WHERE id=?""", (receipt, json.dumps(proposal), int(time.time()), row["id"]))
        return dict(status="pending", receipt=receipt)


class Inbox(HTTPServer):
    def __init__(self, port, db):
        self.db = db
        self.requests = deque()
        super().__init__(("127.0.0.1", port), Handler)
        self.origin = f"http://127.0.0.1:{self.server_port}"

    def allow(self):
        now = time.monotonic()
        while self.requests and self.requests[0] <= now - 60:
            self.requests.popleft()
        if len(self.requests) >= 30:
            return False
        self.requests.append(now)
        return True

    def handle_error(self, request, client_address):
        print("Partner request failed")


class Handler(BaseHTTPRequestHandler):
    timeout = 5

    def log_message(self, *args):
        pass  # No IPs, URLs, credentials or form fields.

    def reply(self, status, body=b"", mime="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'self'; "
                         "style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; "
                         "form-action 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        files = {"/": ("partners.html", "text/html"), "/partners.js": ("partners.js", "text/javascript")}
        if self.path not in files:
            return self.reply(404)
        name, mime = files[self.path]
        self.reply(200, (HERE / name).read_bytes(), mime)

    def do_POST(self):
        if not self.server.allow():
            return self.reply(429)
        if self.headers.get("Origin") != self.server.origin:
            return self.reply(403)
        try:
            check(self.path in ("/open", "/submit"))
            check(self.headers.get_content_type() == "application/json")
            size = int(self.headers.get("Content-Length", "0"))
            check(0 < size <= 65536)
            data = json.loads(self.rfile.read(size).decode("utf-8"))
            result = process(self.server.db, self.path[1:], data)
        except (ValueError, RecursionError):
            return self.reply(400)
        self.reply(202 if self.path == "/submit" else 200, json.dumps(result).encode())


def export_preview(db, output, ids):
    """Write a self-contained, read-only operator preview without access data."""
    path = Path(output).expanduser().resolve()
    check(HERE.parent not in path.parents and path.suffix == ".html")
    cards = []
    items = catalog()
    for number in ids:
        row = db.execute("SELECT brief, public_ref FROM cases WHERE id=? AND state='draft'",
                         (number,)).fetchone()
        check(row)
        brief = json.loads(row["brief"])
        item = items.get(brief["product"], {})
        model = brief.get("model") or item.get("model", "Modèle à renseigner / Model to supply")
        brand = brief["brand"]
        title = {"new": "Nouveau produit / New product",
                 "correction": "Vérification / Record check",
                 "media": "Droits sur un fichier / Media permissions"}[brief["scope"]]
        if brief["scope"] == "correction":
            fields = "".join(f"<li>{escape(q)}</li>" for q in brief["questions"])
            fields = f"""<ol>{fields}</ol>
            <p>Pour chaque point, confirmer, corriger, préciser la variante ou indiquer une inconnue.
            Donner la valeur et son unité si elle change.</p>
            <p lang="en">Confirm, correct, specify a variant or mark unknown for each item.
            Include units for any changes.</p>"""
        elif brief["scope"] == "new":
            fields = """<p>Fournir la famille, les caractéristiques avec unités et les variantes.
            Vérifier les doublons avant de retenir la référence. Prix et fichiers exclus.</p>
            <p lang="en">Supply category, specifications with units and variants.
            Check for duplicate records. Exclude pricing and files.</p>"""
        else:
            fields = """<p>Identifier le fichier, le titulaire et le mandat. Préciser licence,
            crédit, durée et restrictions pour chaque usage autorisé. Par défaut, lien seul.</p>
            <p lang="en">Identify the asset, rights holder and authority. Specify licence, attribution,
            duration and restrictions for each permitted use. Link only by default.</p>
            <ul><li>Conservation / Storage</li><li>Miniatures / Thumbnails</li>
            <li>Affichage / Display</li><li>Téléchargement / Download</li>
            <li>Modification / Editing</li><li>Redistribution / Redistribution</li>
            <li>Usage commercial / Commercial use</li></ul>"""
        issue = issue_link(brief, row["public_ref"])
        links = ""
        if item:
            detail = "https://le-moulin.github.io/OpenAVLibrary/?lang=fr#detail/" + item["id"]
            links += f'<a href="{escape(detail)}">Fiche publique</a>'
        if issue:
            links += f'<a href="{escape(issue)}">Préparer une issue GitHub · source publique seule</a>'
        cards.append(f"""<article><small>{len(cards)+1:02d} · {title}</small>
            <h2>{escape(brand)} · {escape(model)}</h2>
            <p class="brief">{escape(brief["revision"])}</p>{fields}
            <p><b>Justificatif demandé / Required evidence</b><br>
            Source officielle HTTPS, révision et page ou référence du fichier.
            <br>Official HTTPS source, revision and page or file reference.</p>
            <footer>{links}<code>{row["public_ref"]}</code></footer></article>""")
    html = """<!doctype html><html lang="fr"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
    <meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">
    <title>Open AV Library · Invitations en préparation</title>
    <style>
    body{margin:0 auto;max-width:48rem;padding:2rem 1rem;background:#edf2f0;color:#163431;font:17px/1.5 system-ui}
    article{background:white;border-radius:1rem;margin:1.75rem 0;padding:clamp(1rem,4vw,2rem);break-inside:avoid}
    small,code{font-weight:bold;color:#176359}h1,h2{line-height:1.2;margin:.6rem 0}li{margin-bottom:.4rem}
    .brief{white-space:pre-line;font-weight:600}footer{display:flex;flex-wrap:wrap;gap:1rem;border-top:1px solid #c6d5d0;padding-top:1rem}
    a{color:#135f80}p[lang=en]{color:#465f5c}ul{columns:2;font-size:.95rem}@media(max-width:520px){ul{columns:1}}
    </style><main><small>OPEN AV LIBRARY · DOCUMENT PRIVÉ</small>
    <h1>Invitations à relire</h1>
    <p>Brouillons sans accès actif. Aucun envoi. Vérifier le mandat par un canal officiel
    avant activation. Chaque réponse fera l’objet d’une décision manuelle.</p>
    <p>Les liens GitHub préparent un titre public avec la marque et une référence indépendante.
    Réserver les réponses privées, les coordonnées et les autorisations au circuit privé.</p>
    """ + "".join(cards) + "</main></html>"
    with path.open("x", encoding="utf-8") as file:
        file.write(html)


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", default="~/.local/share/oavl-partners/inbox.sqlite3")
    commands = parser.add_subparsers(dest="cmd", required=True)
    add = commands.add_parser("draft")
    add.add_argument("scope", choices=SCOPES)
    add.add_argument("--brand", required=True)
    add.add_argument("--product")
    add.add_argument("--model", help="Limit a new product invitation to this exact model")
    preview = commands.add_parser("preview")
    preview.add_argument("output")
    preview.add_argument("ids", type=int, nargs="+")
    review = commands.add_parser("decide")
    review.add_argument("id", type=int)
    review.add_argument("outcome", choices=("accepted", "declined"))
    review.add_argument("--reviewer", required=True)
    review.add_argument("--reason", required=True)
    add.add_argument("--revision", required=True)
    add.add_argument("--question", action="append", default=[])
    commands.add_parser("list")
    for command in ("show", "revoke", "activate", "delete"):
        sub = commands.add_parser(command)
        sub.add_argument("id", type=int)
        if command == "activate":
            sub.add_argument("--verified-mandate", required=True)
            sub.add_argument("--days", type=int, default=7)
            sub.add_argument("--port", type=int, default=8091)
    commands.add_parser("serve").add_argument("--port", type=int, default=8091)
    args = parser.parse_args()
    db = connect(args.db)
    if args.cmd == "draft":
        print(draft(db, args.scope, args.brand, args.product, args.revision, args.question, args.model))
    elif args.cmd == "preview":
        export_preview(db, args.output, args.ids)
    elif args.cmd == "decide":
        decide(db, args.id, args.outcome, args.reviewer, args.reason)
    elif args.cmd == "activate":
        check(1 <= args.port <= 65535)
        token, code = activate(db, args.id, args.verified_mandate, args.days)
        print(f"http://127.0.0.1:{args.port}/#{token}\nSeparate channel: {code}")
    elif args.cmd == "revoke":
        revoke(db, args.id)
    elif args.cmd == "delete":
        with db:
            check(db.execute("DELETE FROM cases WHERE id=?", (args.id,)).rowcount)
    elif args.cmd == "serve":
        with Inbox(args.port, db) as inbox:
            print(inbox.origin, flush=True)
            inbox.serve_forever()
    elif args.cmd == "list":
        for row in db.execute("SELECT id,state,expires FROM cases ORDER BY id"):
            expired = row["state"] == "active" and row["expires"] <= time.time()
            print(row["id"], "expired" if expired else row["state"])
    else:
        row = db.execute("SELECT * FROM cases WHERE id=?", (args.id,)).fetchone()
        check(row)
        case = dict(row)
        del case["digest"]
        for field in ("brief", "proposal", "review"):
            if case[field]:
                case[field] = json.loads(case[field])
        case["issue"] = issue_link(case["brief"], case["public_ref"])
        print(json.dumps(case, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except ValueError:
        raise SystemExit("Check case, scope, path outside the repository and arguments.")
