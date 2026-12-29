# Private manufacturer inbox

This optional local prototype uses Python and SQLite, independently of the public site, contributions API and GitHub. It serves only 127.0.0.1. It sends no email, fetches no submitted file and cannot publish or change the catalog. No account or badge is issued. Do not send a loopback link to a remote manufacturer.

## Prepare a case

Run from the checkout root. The default private database lives at `~/.local/share/oavl-partners/inbox.sqlite3`. Use `--db /private/path/inbox.sqlite3` before the command to select another private location outside the checkout. Keep contacts and mandate evidence in a separate restricted register. Use opaque internal references for evidence and no personal data in CLI arguments.

```sh
python3 server/partners.py draft correction --brand Epson --product epson-eb-pu2213b --revision "Review A" --question "Mounted depth / Profondeur montée (mm) ?"
python3 server/partners.py draft new --brand Example --revision "Projector range 2026"
python3 server/partners.py draft media --brand Epson --product epson-eb-pu2213b --revision "Rear view / Vue arrière"
python3 server/partners.py list
python3 server/partners.py show 1
```

Drafting stores no access secret. Specify the exact catalog brand and product ID for a correction or a rights proposal. Repeat `--question` up to 16 times. Write the brief in the recipient's language or both languages. Each invitation covers one brand, one scope and one submission. Use a fresh case per new model or media file. For new products the operator fixes the brand. Check model aliases and variants manually.

## Verify and test locally

Confirm authority through a separately sourced official manufacturer channel. Record the role, date, product scope, verification channel, reviewer and evidence privately. A domain or a link alone does not establish authority. For rights, check the holder's mandate separately. Only after verification, use a private terminal without output logging. Replace the ID and evidence reference below. Use synthetic data for local tests.

```sh
python3 server/partners.py activate 1 --verified-mandate TEST-001 --days 7
python3 server/partners.py serve
```

Activation prints a fragment URL and a ten-digit code once. Only a combined digest is stored. Keep the two credentials on independent channels. Never post either to GitHub. Open the complete local link in the test browser and enter the code. The page removes the fragment from the address bar. Reload by reopening the original link. A preview GET cannot redeem access. Opening a brief does not consume it. A confirmed submission consumes it atomically and returns a private receipt. Lost credentials require revocation and a new draft. Default lifetime is seven days, maximum thirty. Recheck mandates before each activation.

```sh
python3 server/partners.py revoke 2
python3 server/partners.py show 1
python3 server/partners.py delete 1
python3 -m unittest discover -s server -p test_partners.py
```

Review pending proposals in a private terminal. Treat free text and URLs as untrusted. Verify brand, scope, revision, units, authoritative source, variant and reuse rights. Require a second reviewer for sensitive values. Decline pricing, competitor claims and unsupported changes. Empty media permissions mean link only. Even explicit selections are proposals pending independent evidence. Resolve cases in the private register and delete unnecessary data, including expired invitations and backups per your retention schedule. Deletion is manual. Never copy a receipt, private case number, notes or credentials into a public issue. Generate a separate unrelated public reference and include only publishable evidence.

## Operational limits

This single-process local demo accepts 30 POSTs per rolling minute in total and bodies up to 64 KiB. No request URLs or bodies are logged. Rate counters reset on restart. SQLite is not encrypted by the app. Use a protected account and encrypted storage. The fragment and code are bearer credentials. They do not prove the submitter's identity. Confirm the receipt independently before attributing a response. Before any remote use, provide a dedicated HTTPS origin and matching origin validation, production HTTP handling, individual authentication, persistent throttling, private secret delivery, deletion policy and privacy notice. Disable request and response capture on the infrastructure. The local server and its printed URLs are deliberately unsuitable for public hosting.

## Preview, public references and private decisions

A new-product draft can optionally include `--model "Example X1"` to restrict the submission to a specific model. To inspect drafts without activation, use an output path outside the source tree. The preview refuses to overwrite an existing file. It has no scripts or submission controls. It includes the private brief and must stay private.

```sh
python3 server/partners.py preview "$HOME/partner-review.html" 1 2 3
```

Drafts receive a random public reference independent of all access credentials. For a brand already present in the public catalog, the preview and form offer a GitHub issue link. Only the public catalog brand, generic topic and random public reference enter the prefilled title. No private response, product brief, operator identity or access material goes into the URL. The media link is for public source references only. Never put permissions or confidential responses on GitHub. A link prepares a draft and creates no issue by itself.

After inspecting the pending submission with `show`, record one final private decision. Use an internal reviewer key and a short reason reference, with sensitive evidence held separately. Choose one outcome per case.

```sh
python3 server/partners.py decide 1 accepted --reviewer review-A --reason evidence-42
python3 server/partners.py decide 2 declined --reviewer review-B --reason missing-revision
```

Only pending cases can be decided. The timestamp, reviewer reference, reason and result are available in `show`. Acceptance records the operator's review only. It grants no permissions and has no publishing effect. A subsequent correction requires a new case.
