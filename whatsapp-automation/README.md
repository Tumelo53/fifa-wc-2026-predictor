# whatsapp-automation

Multi-tenant WhatsApp Business automation on the Meta Cloud API. One deployment
serves many client businesses; each client gets FAQ auto-reply, appointment
booking and in-chat ordering on their own WhatsApp number.

Built for running this as a service: tenants are rows in a database, not
redeploys, and each tenant's Cloud API token is encrypted at rest.

## What it does

| Flow | What the customer does | What you get |
|---|---|---|
| **FAQ auto-reply** | Asks a question in their own words | Keyword match against the tenant's FAQ list; anything unmatched goes to Claude, grounded strictly in that tenant's material. Two misses in a row offers a human. |
| **Bookings** | Picks a service, a day, a time | A `Booking` row. Slots come from the tenant's opening hours minus existing bookings, in the tenant's timezone, with a lead-time buffer. Re-checked at confirmation so two customers can't take one slot. |
| **Ordering** | Browses the catalogue, sets quantities, gives an address | An `Order` with line items priced at time of sale. |
| **Human handoff** | Types "agent", or the bot gives up | The bot goes silent for an hour and the tenant's handoff number is notified. |

Customers can type `menu` to restart, or `stop` to opt out.

## Architecture

```
Meta Cloud API
     │  webhook (POST /webhook, HMAC-signed)
     ▼
routes/webhook.ts ── verify signature ── ACK 200 immediately
     │
     ▼
engine/router.ts   resolve tenant → de-duplicate → load conversation
     │             → run the flow for the current state → persist → send
     ▼
engine/flows/*     menu │ faq │ booking │ order │ handoff
     │
     ├─ services/*     slot generation, cart maths, FAQ matching, Claude
     └─ whatsapp/*     Cloud API client, signature, payload parsing
```

A conversation is a state machine. `Conversation.state` names the flow that
handles the next message, and `Conversation.context` carries the half-finished
booking or basket between turns. A flow that returns no replies is asking to
fall through to the state it just moved to, so the router chains until one
speaks — that's how "tap Book" goes straight to the service list.

### Decisions worth knowing

- **Tenant routing** is by `phone_number_id` from the webhook metadata. Traffic
  for a number nobody owns is logged and dropped.
- **Idempotency**: Meta redelivers any webhook it doesn't get a fast 200 for.
  `Message.waMessageId` is unique and claimed before any work, so a redelivery
  is a no-op rather than a double booking.
- **Acknowledge first, process after.** The route returns 200 before running the
  flow, because Meta retries anything slow. De-duplication makes that safe.
- **Signature over raw bytes.** `express.json` keeps the unparsed buffer; the
  HMAC will not match if you re-serialise the parsed object.
- **Cloud API field limits** (3 buttons, 10 list rows total, 20-char button
  titles, 24-char row titles) are enforced in `renderMessage` — exceeding any of
  them makes Meta reject the whole message with a 400.
- **The 24-hour window**: free-form replies are only allowed within 24h of the
  customer's last message. `withinServiceWindow()` is the guard to call before
  any proactive send; anything outside it needs an approved template.
- **Tenant tokens** are AES-256-GCM encrypted with `APP_ENCRYPTION_KEY` and never
  returned by the admin API.

### The AI fallback

`services/ai.ts` calls Claude only when keyword matching misses. The model is
fenced in deliberately — it may answer *only* from that tenant's FAQ entries and
profile, and must flag when it can't. A customer reads the reply as coming from
the business, so an invented price is worse than a handoff.

It uses structured output (`answer` / `grounded` / `suggest_handoff`), so an
ungrounded answer is detectable rather than a guess dressed as fact. A safety
decline (`stop_reason: "refusal"`) or an API outage returns `null`, and the flow
falls back to offering a human — the bot never goes down because Claude is down.
The tenant's FAQ block is a cached prompt prefix, so repeat questions bill mostly
cache reads. Effort is set to `low`: the task is grounded lookup over a small
document, and the customer is waiting in a chat.

Set `AI_ENABLED=false` to run on keyword matching alone.

## Setup

```bash
cp .env.example .env          # then fill in the values below
npm install
docker compose up -d db       # or point DATABASE_URL at your own postgres
npm run prisma:migrate
npm run seed                  # demo tenant: Bella Hair Studio
npm run dev
```

Generate the two secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"  # APP_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"     # ADMIN_API_KEY
```

### Connecting Meta

1. In the [Meta app dashboard](https://developers.facebook.com/apps), add the
   **WhatsApp** product and note the **Phone number ID** and **WABA ID**.
2. Copy the **App Secret** into `META_APP_SECRET`.
3. Invent a `META_VERIFY_TOKEN` and put the same string in both `.env` and the
   webhook config screen.
4. Expose your local server (`ngrok http 8080`) and set the callback URL to
   `https://<host>/webhook`. Meta calls `GET /webhook` once to verify.
5. Subscribe the app to the **messages** webhook field.
6. Register the tenant through the admin API with its own access token.

### Trying it without Meta

```bash
npm run simulate -- "hi" "menu:book"
```

Each argument is one inbound message; anything with a colon is treated as a
button tap. Replies print to the terminal. Useful for demos and for walking a
flow after a change.

## Admin API

Bearer `ADMIN_API_KEY` on every request. `:id` accepts the cuid or the slug.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/admin/businesses` | Create or update a tenant (upsert on `slug`) |
| `GET` | `/admin/businesses` | List tenants (tokens redacted) |
| `POST` | `/admin/businesses/:id/faqs` | Add FAQ entries |
| `POST` | `/admin/businesses/:id/services` | Add bookable services |
| `PUT` | `/admin/businesses/:id/hours` | Replace opening hours |
| `POST` | `/admin/businesses/:id/products` | Upsert catalogue items (by SKU) |
| `GET` | `/admin/businesses/:id/bookings` | Upcoming bookings |
| `GET` | `/admin/businesses/:id/orders` | Recent orders |

Onboarding a client:

```bash
KEY=$ADMIN_API_KEY
curl -X POST localhost:8080/admin/businesses -H "Authorization: Bearer $KEY" \
  -H 'Content-Type: application/json' -d '{
    "name": "Kasi Kitchen", "slug": "kasi-kitchen",
    "phoneNumberId": "123456789", "accessToken": "EAAG...",
    "timezone": "Africa/Johannesburg", "handoffNumber": "27821234567",
    "bookingEnabled": false
  }'

curl -X PUT localhost:8080/admin/businesses/kasi-kitchen/hours \
  -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
  -d '[{"dayOfWeek":1,"openMinute":540,"closeMinute":1080}]'
```

`openMinute`/`closeMinute` are minutes past local midnight (09:00 → 540).
`dayOfWeek` is 0 = Sunday.

## Testing

```bash
npm test         # 60 unit and router tests, no database needed
npm run typecheck
```

The router tests use a stubbed Prisma and a fake send client, so state
transitions, de-duplication, opt-out and handoff suppression are covered without
infrastructure.

## Deploying

Any Node host with a Postgres database works. `npm run build && npm start`, run
`npm run prisma:deploy` on release, and set every variable in `.env.example`.
`GET /health` checks database connectivity and is suitable as a readiness probe.

Run a single instance per webhook URL, or make sure all instances share the
database — de-duplication depends on it.

## Not built yet

- Template messages and broadcasts (needed for anything outside the 24h window)
- A web dashboard for clients — the admin API is the interface today
- Payment collection (PayFast/Yoco/Stripe links) at order confirmation
- Booking reminders and cancellations by the customer
- Per-client dashboard logins; admin auth is one shared bearer token
