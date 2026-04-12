# Security Policy

## Threat Model

I Choose You is a mobile/web Pokemon card tracker built with Expo (React Native) and Supabase. This document describes the security architecture, known limitations, and how to report vulnerabilities.

### Architecture

- **Authentication:** Supabase Auth with the anon (public) key embedded in the client bundle. This is by-design — the anon key is not a secret. It only grants access that Row Level Security (RLS) policies explicitly allow.
- **Database:** All Supabase tables have Row Level Security enabled. Users can only read and write their own data.
- **Card Recognition:** Google Gemini API is called directly from the client for card OCR.
- **No server-side secrets in the published repo.** All sensitive values (Supabase URL, anon key, Gemini API key) are loaded from environment variables via `.env` files that are gitignored.

### Known Limitations

1. **Gemini API key is exposed in the client bundle.**
   This is standard for Expo apps that call external APIs directly. The risk is mitigated by:
   - Restricting the API key in Google Cloud Console (app bundle ID, API scope).
   - The key only grants access to the Gemini API — no other Google services.
   - Rotating the key if abuse is detected.

2. **No server-side rate limiting on card scans.**
   Card scan requests go directly from the client to the Gemini API. An attacker who extracts the API key could exhaust the Gemini quota. Mitigation:
   - Google Cloud Console quota limits and billing alerts.
   - Key rotation if abuse is detected.
   - Future: move card recognition behind a server-side proxy with per-user rate limiting.

3. **Supabase anon key is in the client bundle.**
   This is intentional and documented by Supabase. The anon key is safe to expose because RLS policies enforce access control at the database level. The key cannot bypass RLS.

### What Is Protected

- User passwords are hashed by Supabase Auth (bcrypt). The app never handles raw passwords.
- RLS policies ensure users cannot access other users' card collections.
- No secrets are committed to the repository. `.env` files are gitignored.
- Gitleaks is configured to scan for accidental secret commits.
- Dependabot monitors dependencies for known vulnerabilities.

## Supported Versions

Only the latest release is supported with security updates.

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

- **Email:** openarmsconsult2026@gmail.com
- **Subject:** security: i-choose-you
- **Include:** a description of the vulnerability, steps to reproduce, and any potential impact.

Please do not open a public GitHub issue for security vulnerabilities. We will acknowledge your report within 48 hours and aim to provide a fix or mitigation plan within 7 days.
