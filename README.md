# TM Loyalty (working name)

Self-serve Apple Wallet + Google Wallet loyalty cards (iOS 27 poster cards), with texts through
Text Management's SMS route coming next. Built for independents and franchises.

- **Web app:** React + Vite + TypeScript + Tailwind (deploys to Vercel)
- **Backend:** Supabase project "TM Platform" (`dltzjjakulipppffzxrd`, London)
- **Name:** everything customer-facing reads from `src/lib/brand.ts` — rename there.

## Pages
| Path | What |
| --- | --- |
| `/` | Landing page |
| `/start` | Sign-up: paste website → card builds itself → stamps/points + reward → look → account → live |
| `/app` | Dashboard (home, card designer, scan, customers, texts, settings) |
| `/j/:slug` | Customer join page (from the counter QR code) |
| `/c/:token` | A customer's own card: Add to Apple / Google Wallet, or show at the till |

## Database
Run `supabase/migrations/20261127100000_foundations.sql` once in the SQL editor (safe to re-run).

## Edge functions (deploy with `--no-verify-jwt`)
| Function | What |
| --- | --- |
| `brand-scan` | Reads a business website for name, logo, colours, photos |
| `apple-pass` | The customer's `.pkpass` (iOS 27 poster + older-iPhone fallback) |
| `apple-ws` | Apple Wallet web service (register / updates / latest pass) |
| `google-pass` | Google Wallet "Save" link |
| `wallet-push` | Updates cards on phones after a stamp or a new design |
| `wallet-status` | Says whether Apple / Google Wallet are switched on |

## Wallet secrets (Supabase → Edge Functions → Secrets)
Apple: `APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID`, `APPLE_PASS_CERT_PEM`, `APPLE_PASS_KEY_PEM`,
`APPLE_PASS_KEY_PASSWORD` (if the key has one), `APPLE_WWDR_PEM`.
Google: `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SA_JSON`.
Until these exist the wallet buttons explain that wallets are being switched on, and customers can show
their card page at the till.
