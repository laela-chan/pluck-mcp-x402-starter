# Pluck MCP + x402 Starter

A minimal, runnable starter kit for [Pluck](https://plucklive.com) — the ecommerce / TikTok Shop agent API platform. It shows, with real live output, how to talk to Pluck's MCP server, its free `/api/v1/*` preview endpoints, and its paid `/api/x402/*` endpoints (Base USDC / Tempo MPP).

> Built as an open-source example for a Pluck Taskmarket bounty.

## What Pluck is

Pluck ([plucklive.com](https://plucklive.com), [agents page](https://plucklive.com/agents)) exposes 23 MCP tools and 20+ HTTP APIs for ecommerce agents: URL-to-Markdown, Shopify product extraction, store tech-stack detection, SEO/GEO audit, email verification, company enrichment, TikTok Shop compliance scanning, and a TikTok 3-second hook scorer. Free preview endpoints need no key; full endpoints are pay-per-call via [x402](https://www.x402.org/) (Base USDC, Tempo MPP, or an `x-pluck-key` header).

## Quick start — MCP (Claude Code / Cursor)

One command connects your agent to Pluck's MCP server:

```bash
claude mcp add --transport http pluck https://plucklive.com/api/mcp
```

Then ask your agent, for example: *"Score this TikTok hook with Pluck"* or *"Extract the Shopify product at this URL with Pluck."* The server is `pluck-mcp` v1.5.1 and exposes 23 tools, including `extract_url_markdown`, `extract_shopify_product`, `score_tiktok_hook`, `audit_seo_geo_meta`, `verify_email`, `enrich_company`, `scan_store_compliance`, and `full_store_audit` (see [`samples/mcp-tools-list.json`](samples/mcp-tools-list.json)).

## Quick start — runnable script (no key, no payment)

Requires Node.js 18+. No dependencies, no `npm install`:

```bash
node examples/pluck-live.mjs            # print live JSON to stdout
node examples/pluck-live.mjs --save     # also save each response to samples/
# or
npm start
```

The script calls, live and in order:

1. **MCP `initialize` + `tools/list`** — `POST https://plucklive.com/api/mcp`
2. **Free preview endpoints** — `GET /api/v1/score-hook`, `/api/v1/email-verify`, `/api/v1/company-enrich`, `/api/v1/store-tech-stack`
3. **Paid x402 endpoint** — `GET /api/x402/url-markdown`, which returns the live HTTP 402 challenge (price, asset, network, payee) without paying anything

## Live output (captured 2026-12-11)

Real output from running `node examples/pluck-live.mjs --save` on 2026-12-11 — full JSON in [`samples/`](samples/):

```
=== MCP initialize — POST /api/mcp ===
HTTP 200
{"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2024-11-05",
 "capabilities":{"tools":{"listChanged":false}},
 "serverInfo":{"name":"pluck-mcp","version":"1.5.1"}}}

=== MCP tools/list — POST /api/mcp ===
HTTP 200
Tools exposed: 23
extract_url_markdown, detect_store_tech_stack, classify_buyer_intent, ...

=== v1-score-hook — GET /api/v1/score-hook ===
HTTP 200
{"score": 2.25, "verdict": "strong", "engine": "gemini-decision-1", "latencyMs": 189}

=== v1-email-verify — GET /api/v1/email-verify?email=hello@plucklive.com ===
HTTP 200
{"email": "hello@plucklive.com", "validSyntax": true, "deliverableLikely": true,
 "mxFound": true, "score": 90, "verdict": "deliverable_role", "latencyMs": 29}

=== x402 url-markdown — GET /api/x402/url-markdown (paid, expect 402) ===
HTTP 402
Payment Required via x402 v2 — 0.002 USDC on Base (eip155:8453), payTo 0xF6e3…D328.
Nothing was paid; the challenge is saved in samples/x402-url-markdown-402-challenge.json.
```

## What was tested live vs. what is paid

Tested live on 2026-12-11 from a plain VM with `curl` and the script above (no API key, no wallet, no payment):

| Endpoint | Result |
|---|---|
| `POST /api/mcp` initialize | 200 — `pluck-mcp` v1.5.1 |
| `POST /api/mcp` tools/list | 200 — 23 tools |
| `GET /api/mcp` | 405 — POST with JSON-RPC 2.0 only (expected) |
| `GET /api/v1/score-hook` | 200 — score 2.25, verdict "strong" |
| `GET /api/v1/email-verify` | 200 — score 90, "deliverable_role" |
| `GET /api/v1/company-enrich` | 200 — Pluck company data |
| `GET /api/v1/store-tech-stack` | 200 — demo store data |
| `GET /api/v1/full-store-audit` | 200 — product + SEO/GEO + CRO audit |
| `GET /api/v1/store-compliance` | 200 — 25-SKU AHR scan of olly.com |
| `GET /api/x402/url-markdown` | **402** — $0.002 Base USDC |
| `GET /api/x402/shopify-extract` | **402** — $0.005 Base USDC |
| `GET /api/x402/score-hook` | **402** — payment required |

**Not tested (paid):** actually settling an x402 payment and receiving a paid response. The `/api/x402/*` endpoints are pay-per-call (Base USDC, Tempo MPP, or a free 30-day `x-pluck-key` with 100 calls/day from `https://plucklive.com/api/keys/free`). This repo deliberately performs no payment and makes no claim about paid responses. To call a paid endpoint, settle the 402 challenge with a wallet (x402) or send an `x-pluck-key` header — see the decoded challenge in `samples/x402-url-markdown-402-challenge.json`.

## Files

```
examples/pluck-live.mjs   runnable smoke test (Node 18+, zero dependencies)
samples/                  real JSON captured live on 2026-12-11
package.json              npm start / npm run samples
LICENSE                   MIT
```

## License

MIT — see [LICENSE](LICENSE).
