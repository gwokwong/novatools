# NovaTools — AI toolbox with credit billing (Creem)

8 AI tools behind one credit system, targeting overseas (English) users:

| Tool | Route | Cost |
|---|---|---|
| Background Remover | `/remove-background` | 1 credit / image |
| Marketplace Image Checker (Amazon/eBay/Etsy/Shopify) | `/ecommerce-image-compliance` | 1 credit / check, 1 / fix |
| AI Business Headshot (LoRA training) | `/ai-headshot` | 100 credits / 8 images |
| AI Content Detector | `/ai-content-detector` | 1 credit / 1k words |
| AI Humanizer | `/humanize-text` | 2 credits / 1k words |
| Marketing Copy Generator | `/marketing-copy-generator` | 1 credit / run |
| Resume & ATS Optimizer | `/resume-optimizer` | 10 credits / run |
| Privacy Policy & Terms Generator | `/privacy-policy-generator` | 5 credits / both |

New users get **15 free credits**. One-time credit packs: $5.9/100, $14.9/400, $39/1500.
Failed tool runs refund credits automatically.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind 4 + shadcn-style UI
- SQLite (better-sqlite3) + Drizzle ORM — append-only credit ledger, idempotent grants
- Auth: email+password (bcrypt) + JWT httpOnly cookie
- Text AI: OpenAI-compatible (`OPENAI_BASE_URL` → OpenAI/DeepSeek/Qwen…)
- Image AI: Replicate (bg removal + flux LoRA headshot training)
- Payments: Creem (Merchant of Record) — checkout API + signed webhooks

**Mock mode**: without API keys, text/image tools return clearly-labelled mock
results and checkout returns a clean "not configured" error — the whole flow
(credits, ledger, webhooks) runs locally for free.

## Run locally

```bash
pnpm install
cp .env.example .env.local   # fill what you have; everything works without keys
pnpm dev                     # http://localhost:3000
```

Test the money path without real Creem keys:

```bash
# sign a fake webhook (evt + HMAC-SHA256 hex of raw body with CREEM_WEBHOOK_SECRET)
BODY='{"id":"evt_1","eventType":"checkout.completed","object":{"id":"ch_1","metadata":{"userId":"<uuid>","packId":"pro","credits":400}}}'
SIG=$(node -e "console.log(require('crypto').createHmac('sha256',process.argv[1]).update(process.argv[2]).digest('hex'))" "$SECRET" "$BODY")
curl -X POST localhost:3000/api/webhooks/creem -H "creem-signature: $SIG" -d "$BODY"
```

## Going live with Creem

1. Create a Creem account, switch API to **live**, copy the API key.
2. Create 3 products matching the packs (Starter $5.9, Pro $14.9, Business $39) —
   put their product ids into `CREEM_PRODUCT_*`.
3. Add a webhook endpoint in the Creem dashboard pointing to
   `https://YOUR-DOMAIN/api/webhooks/creem`, subscribed to at least
   `checkout.completed` and `refund.created`. Copy the signing secret into
   `CREEM_WEBHOOK_SECRET`.
4. Set `CREEM_TEST_MODE=false`, `AUTH_SECRET=$(openssl rand -base64 32)`,
   `NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN`.
5. Run a $0.01-equivalent test in Creem test mode first (same env, test key,
   `CREEM_TEST_MODE=true`) — verify credits land exactly once, including on
   webhook replay.

## Deploy (VPS + Docker)

```bash
pnpm build && pnpm start     # behind nginx/caddy with HTTPS
```

- Persist the `data/` directory (SQLite + uploads). Back it up.
- Or set `DATA_DIR=/var/lib/novatools`.
- To move to Postgres later: swap `drizzle-orm/better-sqlite3` for the pg driver
  and change column types (`text` timestamps → `timestamp`); the schema and
  queries stay the same.

## Architecture notes

- `src/lib/credits.ts` — single source of truth for balances. All movements go
  through an append-only ledger with a unique `(reason, ref_key)` index:
  purchases are idempotent per Creem event id; refunds idempotent per spend id;
  signup bonus idempotent per user. Spends check-then-deduct inside a SQLite
  transaction (single-writer, so no races).
- `src/app/api/webhooks/creem/route.ts` — verifies `creem-signature`
  (HMAC-SHA256 of the raw body), records event ids in `webhook_events` for
  dedup across retries. `refund.created` claws back the credits of the matching
  purchase; balances may go negative (flag for manual handling).
- `src/lib/pricing.ts` — all credit costs and packs in one file.
- `src/lib/site.ts` — brand name/copy in one place (placeholder: NovaTools).
- Headshot jobs: credit charged upfront, training polled via
  `GET /api/tools/headshot/[id]`; 2 images generated per poll to stay under
  request timeouts; full refund if training fails or nothing was produced.

## MVP limitations (iterate later)

Subscriptions / recurring credits, email verification & transactional email,
multi-language UI, admin panel, rate limiting beyond per-IP in-memory,
programmatic SEO pages, upload cleanup cron.
