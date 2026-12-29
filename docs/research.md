# Optional price research with your own API key

Run this CLI on a trusted operator machine from a reviewed checkout. A separate private runner with persistent storage also works. The static site, public Worker, contribution server and repository workflows have no access to the key. No provider is needed for routine source checks or for reviewing prices by hand.

## Set up OpenAI

1. Check the [API credit benefit](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions) and the [receiving organization's credit grants](https://platform.openai.com/settings/organization/billing/credit-grants). A ChatGPT login does not authenticate this CLI. Check the receiving organization, remaining grant and expiry. Paid charges can apply after the grant is exhausted.
2. Create a dedicated project and [project API key](https://platform.openai.com/api-keys). Grant only the access needed for Responses and, for the optional model check, read access to models. Do not share a personal key with other operators.
3. On macOS, use a local interactive terminal. The Keychain prompt hides the value. Run setup again to replace the key.

```sh
python3 server/research.py setup
python3 server/research.py status
python3 server/research.py check
```

Elsewhere, inject `OAVL_OPENAI_API_KEY` through your secret manager. This dedicated environment variable takes precedence over the macOS Keychain entry (service `org.openavlibrary.research.openai`, account `oavl`). The CLI ignores unrelated OpenAI credentials. Never enter a secret in a chat, a GitHub issue, a browser form on the catalogue, a command argument or a tracked file. Revoke a compromised key in the provider console. To disconnect locally, remove the entry in Keychain Access and unset the variable.

`status` checks local configuration. `check` requests model metadata without running inference. Neither checks billing, tool support or the remaining balance.

## Review a listing

Use Python 3.11 or later. This example only prints the request target and makes no network call.

```sh
python3 server/research.py search epson-elplm08 --sku V12H004M08 --country FR
```

Append `--live` after confirming the budget. The default [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) request uses the [Responses web search tool](https://developers.openai.com/api/docs/guides/tools-web-search) and a strict JSON schema. The CLI sends public catalogue ID, make, model, manufacturer SKU, country and currency. Use only a public SKU. No quote, invoice, account record, review queue, user submission or previous offer goes into the prompt. The request sets `store: false`. Check the provider's [data controls](https://developers.openai.com/api/docs/guides/your-data) separately.

The CLI keeps up to four leads with matching identifiers, currency, country and URLs present in the search source list. URLs are untrusted. The script does not open them. Verify the exact offer, tax treatment, availability, date and independent seller on the original page. Search snippets can be stale. Use the existing [moderation workflow](maintenance.md#refresh-price-indices) only after verification. An empty result says nothing about availability.

## Limits and privacy

- One live request per product and country in 24 hours, two overall in 24 hours and ten in 30 rolling days on this account and device. Each request allows two hosted tool calls and 1,600 output tokens. Failed attempts consume a reservation. No automatic retries.
- These limits control volume. They cannot guarantee a currency ceiling or prevent the provider from using paid credits. Check [usage](https://platform.openai.com/usage) and billing before scheduling. Use a single private runner to avoid multiplying the limits.
- A private SQLite ledger under `~/.local/state/openavlibrary/research.sqlite3` stores reservations, usage counts and provisional offers. The next live run clears candidate data after 14 days and call records after 31 days. Restrict access to stdout and the ledger. Deleting the ledger resets the local counters.
- This module cannot approve, import or publish prices. It has no publication credentials.

## Other providers

An explicit HTTPS `--provider https://provider.example/v1` uses only `OAVL_PROVIDER_KEY`. Supply `--model` before the command. The alternative provider must support the Responses endpoint, hosted web search with source URLs and the structured output schema. Check the provider's own billing and retention policy. There is no automatic failover. A chat-completions-only service is insufficient.

```sh
python3 server/research.py --provider https://provider.example/v1 --model example search epson-elplm08 --sku V12H004M08 --country FR
```
