# WAASW Mobile (Android) — Expo

A native Android app for WAASW built with **Expo / React Native**, consuming the same API.
Dark design with a lime-yellow accent (per the reference): rounded cards, donut stats, a
half-circle gauge, and a floating bottom tab bar. Includes **AR/EN language** and
**light/dark theme** toggles (gear icon → Settings).

## Screens
- **Login** — email + password.
- **Home** — donut stats (scheduled / sent / failed / success rate) + upcoming messages,
  each with a live countdown and edit/delete actions.
- **Contacts** — Contacts/Groups tabs with search.
- **Send** — pick recipients (paginated), text, media attachment, and timing
  (now / in 3 hours / tomorrow / custom date-time).
- **Chats** — conversation list + bubble thread.
- **Status** — daily-send usage gauge + send log (paginated) + connection status.
- **Link WhatsApp** — phone-number pairing code or QR + sync.

## Run on your phone (Expo Go)

### 1) Start the server on your PC
From the project root:
```bash
npm run infra:up   # Docker (Redis + Postgres)
npm run dev        # the four services
```

### 2) Find your PC's LAN IP
```bash
ipconfig    # use the IPv4 Address, e.g. 192.168.1.50
```

### 3) Set the API URL for the app
Create `mobile/.env`:
```
EXPO_PUBLIC_API_URL=http://192.168.1.50:4000
```
> Use your PC's IP. The phone and PC must be on the **same Wi‑Fi network**.

### 4) Start the app
```bash
cd mobile
npx expo start -c
```
> `-c` clears the Metro cache — run it with this flag after installing a new package or
> changing the theme/i18n setup to avoid cache issues. For normal runs `npx expo start`
> is enough.

Install **Expo Go** from Google Play on an Android phone, then scan the QR shown in the
terminal.

## Notes
- The auth token is stored securely in `expo-secure-store`.
- Media upload (image / video / file) and custom date-time scheduling are supported.
- To build a standalone APK later, use EAS Build (`npx eas build -p android`).
