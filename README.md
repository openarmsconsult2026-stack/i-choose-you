# I Choose You

A cross-platform Pokemon card tracker built with Expo and React Native.
Point your camera at a card, let Gemini Vision identify it, and it lands
in your collection with live TCGPlayer prices.

![CI](https://github.com/openarmsconsult2026-stack/i-choose-you/actions/workflows/ci.yml/badge.svg)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Expo](https://img.shields.io/badge/Expo-54-blue.svg)](https://expo.dev)

## What it does

- **Card scanner** — camera + Gemini 2.0 Flash for OCR-based card
  identification. Take a photo, get a card match.
- **Collection** — track what you own, with condition, quantity, and
  purchase price. Persisted in Supabase with row-level security.
- **Live prices** — TCGPlayer market/low/mid/high prices, cached
  locally for offline access.
- **Price alerts** — set a target price, get notified when a card drops
  below it.
- **Friends** — see what your friends collect, compare decks.
- **Search** — filter the Pokemon TCG API by name, rarity, set.
- **i18n** — English and Spanish out of the box, with
  `expo-localization` for auto-detection.
- **Auth** — Supabase email/password with a retro welcome screen.

## Why Gemini instead of a dedicated OCR service

Traditional OCR (Tesseract, Google Vision API) gives you raw text. A
Pokemon card has the card name, HP, set number, flavor text, attack
descriptions, copyright line, and illustrator credit — all in different
fonts, sizes, and positions. Parsing that reliably requires fragile
regex chains.

Gemini accepts the photo and returns "this is a Charizard ex from
Obsidian Flames, card 125/197" in one call. The prompt engineering
lives in [`lib/card-recognition.ts`](./lib/card-recognition.ts); the
fallback parser that handles messy OCR text is in
[`lib/card-parser.ts`](./lib/card-parser.ts). Unit tests for the
parser are in
[`lib/__tests__/card-parser.test.ts`](./lib/__tests__/card-parser.test.ts).

The tradeoff: Gemini requires a network call and an API key. The app
degrades gracefully — if `EXPO_PUBLIC_GEMINI_API_KEY` is missing, the
scanner is disabled and you enter cards manually via search.

## Stack

- **Expo 54** + **React Native 0.81** — file-based routing via
  `expo-router`
- **TypeScript 5** strict mode
- **Supabase** — auth (email/password), Postgres with RLS, real-time
  subscriptions
- **Google Gemini 2.0 Flash** — multimodal card recognition
- **TCGPlayer API** — live card pricing
- **AsyncStorage** — offline price cache
- **i18next** + `react-i18next` + `expo-localization` — English/Spanish
- **expo-camera** — card scanner capture
- **Vitest** — unit tests for pure utility functions

## Running locally

```bash
cp .env.example .env
# Fill in your Supabase + Gemini keys (see .env.example for instructions)
npm install
npx expo start --web     # browser
npx expo start --tunnel  # phone via Expo Go
```

The app works without any API keys — search and browsing use the
public Pokemon TCG API. Supabase features (auth, collection,
friends) require keys. Gemini features (camera scanner) require a
Gemini API key.

### Supabase setup

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migrations in `supabase/migrations/` against your project
3. Paste `SUPABASE_URL` and `SUPABASE_ANON_KEY` into `.env`

```bash
npm test         # vitest (card parser unit tests)
npx tsc --noEmit # typecheck
```

## Security

- **No server-side secrets in this repo.** The only credentials are the
  Supabase anon key and Gemini API key, both of which are designed for
  client-side use.
- **Supabase anon key is not a secret** — it's scoped to public tables
  with RLS. See
  [Supabase docs](https://supabase.com/docs/guides/api#api-url-and-keys).
- **Gemini API key** is exposed in the client bundle (standard for Expo
  apps). Restrict it in Google Cloud Console to your bundle ID.
- **RLS on all tables** — see `supabase/migrations/` for the policies.
- See [SECURITY.md](./SECURITY.md) for the full threat model.
- **Reporting issues:** email `openarmsconsult2026@gmail.com` with
  subject `security: i-choose-you`.

## License

[MIT](./LICENSE).
