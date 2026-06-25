# WAASW — WhatsApp Auto Sender Web

A multi-user web platform for scheduling WhatsApp messages from the server. It keeps
working even when your phone is locked or asleep, because it relies on WhatsApp's
linked-device (Multi-Device) protocol via the Baileys library.

> ⚠️ **Warning:** Unofficial device linking violates WhatsApp's Terms of Service and
> carries a risk of getting the number banned with heavy sending. The system applies a
> randomized delay between messages and a daily cap to mitigate this. Use it only for
> legitimate personal purposes.

## Architecture

| Package | Description |
|---------|-------------|
| `packages/db` | Prisma schema + database client |
| `packages/shared` | Shared types + `MessageSender` interface + `GatewayClient` |
| `apps/wa-gateway` | Maintains Baileys sessions (QR, pairing code, reconnect, send) — port 4001 |
| `apps/api` | Fastify: auth, contacts, audiences, chats, scheduling, media upload — port 4000 |
| `apps/worker` | BullMQ worker that runs scheduled sends with anti-ban pacing |
| `apps/web` | Next.js dashboard (RTL/LTR, AR/EN, light/dark) — port 3000 |
| `mobile/` | Expo / React Native Android app (consumes the same API) |

## Running

### 1) Requirements
- Node.js ≥ 20
- Docker (for PostgreSQL and Redis)

### 2) Setup
```bash
cp .env.example .env        # set JWT_SECRET and INTERNAL_TOKEN
npm install
npm run infra:up            # starts postgres + redis via docker
npm run db:generate
npm run db:migrate          # creates the tables
```

### 3) Start the services

**Fastest — all services with a single command (recommended):**
```bash
npm run dev
```
> This is a shortcut for the following (defined in `package.json`):
> ```bash
> npx concurrently -n gw,api,wrk,web "npm run dev:gateway" "npm run dev:api" "npm run dev:worker" "npm run dev:web"
> ```

**Or each service in its own terminal:**
```bash
npm run dev:gateway
npm run dev:api
npm run dev:worker
npm run dev:web
```

Then open http://localhost:3000

### 4) Usage
1. Create an account and sign in.
2. **Link WhatsApp** page → start linking → either scan the QR from the WhatsApp app
   (Linked devices) **or** use the phone-number pairing code.
3. Click **Sync contacts & groups**.
4. **New message** page → pick recipients, write text / attach media, send now or schedule.
5. Track delivery in the **Log**.

## Mobile app
A native Android app lives in [`mobile/`](mobile/README.md) (Expo / React Native). It
consumes the same API and includes language (AR/EN) and light/dark theme toggles. See
its README for run instructions.

## Notes
- WhatsApp credentials are stored under `WA_AUTH_DIR` (default `./wa-auth/<userId>`), so
  you don't need to re-link after restarting the services.
- Scheduled jobs are stored in Redis (BullMQ), so they survive restarts.
- The `MessageSender` abstraction lets you add a `CloudApiSender` (official WhatsApp Cloud
  API) later without changing the rest of the system.

### Pairing-code tips (same-phone linking)
If you can't scan the QR (the dashboard is open on the same phone as WhatsApp), use the
**phone-number pairing code**:
- Enter the number in international format, digits only, **no `+` and no leading zero**.
- Each request hits WhatsApp, which rate-limits repeated attempts — if linking fails with
  "Couldn't link device", **wait a few hours** and try once, or use the QR method from a
  PC screen (the most reliable path).
