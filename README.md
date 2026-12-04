# FinSight AI

AI-based financial risk assessment for small and medium enterprises. An SME owner enters or uploads their financials and gets a 0 to 100 risk score with a risk band, the exact points each factor added or removed, and actions ranked by how much they would lower the score.

Research Integrated Project (COOP-1), Chitkara University. Sanskar Mishra and Priyanka, guided by Dr. Rajat Takkar.

## Quick start

```bash
npm install
cp .env.local.example .env.local   # then set AUTH_SECRET (npx auth secret)
npm run dev                         # http://localhost:3000
```

Only `AUTH_SECRET` is required. Without any other keys the whole app still works end to end:

| Not configured | What happens instead |
|---|---|
| `MONGODB_URI` | Accounts and data live in memory and reset when the server restarts. |
| `GEMINI_API_KEY` | Explanations and recommendation wording come from templates. The score is identical. |
| Google Vision credentials | PDFs and images cannot be read. Excel and CSV uploads still work. |
| `CLOUDINARY_URL` | Uploaded files are read, then discarded instead of stored. |
| `AUTH_GOOGLE_ID` / `SECRET` | Only email and password sign-in is shown. |

**Demo company.** "See sample dashboard" on the landing page (or "Explore the demo company" on sign-in) opens ABC Enterprises: score 42, Moderate, with a year of history (53, 49, 45, 42). Each visitor gets a private copy, stored like any other account and removed after 24 hours. It is labelled "Demo data".

**Sample upload.** `public/samples/abc-enterprises-statement.xlsx` (downloadable from the Upload page) contains the demo figures with the interest rate mistyped as 115, to show the review step flagging it. Regenerate with `npm run sample:xlsx`.

## Commands

```
npm run dev        # local dev
npm run build      # production build
npm run start      # serve the build
npm run test       # Vitest: engine, services, data layer, components
npm run test:e2e   # Playwright against the build (run `npm run build` first); uses installed Edge
npm run lint
npm run typecheck
```

## How the score works

The score is computed by plain TypeScript in `lib/services/riskEngine.ts`, exactly as specified in `docs/RISK_ENGINE.md`. Eight factors each get a risk sub-score from 0 to 100, and each contributes `round(weight x (subScore - 50))` points to a base of 50. The points shown in the UI always add up to the score.

The LLM never sets or changes a number. It only:

1. maps OCR text to input fields (the user must confirm every value),
2. rewords factor explanations, and
3. rewords the "why" and "action" of each recommendation.

Every AI response is validated with Zod and rejected if it contains a number that is not in the engine's data; the template text is used instead. Recommendation points are computed by the engine (each action's target value scored through the same formula), not estimated by the LLM.

## Project layout

```
app/(marketing)       landing, privacy
app/(auth)            login, signup, forgot-password
app/(app)             the 10 app pages (protected by middleware.ts)
app/api               route handlers listed in docs and CLAUDE.md
auth.ts, auth.config.ts, middleware.ts   Auth.js v5 (JWT session, credentials, demo, Google)
lib/services          ratios, riskEngine, explain, recommend, extraction, document, trend, report
lib/repo              data access: mongo.ts (Mongoose) and memory.ts (demo / no database)
lib/models            Mongoose schemas
lib/validations       Zod schemas and field metadata shared by client and server
components            UI (shadcn/ui themed with app/globals.css, Phosphor icons, Recharts)
e2e                   Playwright tests
```

## Deploying to Vercel

1. Create a MongoDB Atlas cluster and copy its connection string.
2. Import the repository in Vercel and add the environment variables from `.env.local.example` (at least `AUTH_SECRET` and `MONGODB_URI`).
3. For Google sign-in, add `https://<your-domain>/api/auth/callback/google` as an authorised redirect URI.

The in-memory store and rate limiter are per server instance, so set `MONGODB_URI` for any shared deployment.

Decision support, not financial advice.
