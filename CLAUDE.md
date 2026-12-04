# FinSight AI

AI-based financial risk assessment web app for Small and Medium Enterprises (SMEs). SME owners enter or upload their financials, get a 0-100 risk score with a risk band, see exactly which factors drove the score (explainable AI), and receive ranked recommendations.

College research project (Chitkara University, B.E. CSE, COOP-1) by Sanskar Mishra and Priyanka. Guide: Dr. Rajat Takkar. The approved design is in `docs/FinSight_AI_Final_Report.pdf`; build to match it.

## Stack (decided, do not swap without asking)

- **Next.js 15 (App Router) + TypeScript + React 19.** One codebase for UI and backend. Backend = Route Handlers (`app/api/**/route.ts`) and Server Actions. No separate server.
- **Styling:** Tailwind CSS v4 + shadcn/ui, themed with `design/globals.css` (copy it to `app/globals.css`). Never ship shadcn components in their default look.
- **Fonts:** Geist + Geist Mono via `next/font`.
- **Icons:** `@phosphor-icons/react` only (regular weight). Do not use lucide-react or hand-drawn SVG icons.
- **Charts:** Recharts. **Forms:** React Hook Form + Zod. **Data fetching:** TanStack Query on the client, Server Components where possible.
- **Database:** MongoDB Atlas with Mongoose. Cache the connection across serverless invocations (`lib/db.ts`).
- **Auth:** Auth.js (NextAuth v5), credentials (bcryptjs) + Google provider, JWT session in HTTP-only cookie, `middleware.ts` protects app routes.
- **Uploads:** Cloudinary. **OCR:** Google Cloud Vision (`@google-cloud/vision`, DOCUMENT_TEXT_DETECTION). **Excel:** SheetJS (`xlsx`).
- **LLM:** Gemini API (or OpenAI) with structured JSON output, validated by Zod.
- **PDF report:** `@react-pdf/renderer`. **Tests:** Vitest + React Testing Library, Playwright for e2e.
- **Deploy:** Vercel + MongoDB Atlas. Secrets only in `.env.local` / Vercel env vars, never in client code.

## The core rule: deterministic score, AI only explains

- The **risk score is computed by plain TypeScript** (`lib/services/riskEngine.ts`) from financial ratios, thresholds and weights. Same input always gives the same score.
- The **LLM never decides or changes the score.** It is used only to (1) map OCR text to structured fields, (2) write plain-language explanations of each factor, (3) write and rank recommendations. Always pass it the engine's numbers and validate its output with Zod; fall back to templates if it fails.
- Exact formulas, thresholds, weights, bands and the explanation math are in `docs/RISK_ENGINE.md`. Follow them exactly.
- Every AI output is labelled as decision support, not financial advice.

## Project structure

```
app/
  (marketing)/page.tsx            landing page
  (auth)/login, signup
  (app)/dashboard, profile, financial-data, upload, risk-assessment,
        risk-explanation, recommendations, trends, reports, settings
  api/auth/[...nextauth], api/auth/register, api/sme/profile,
      api/financials, api/financials/history, api/documents/upload,
      api/documents/[id], api/assessments, api/assessments/[id],
      api/assessments/[id]/factors, api/recommendations, api/trends,
      api/reports/[id]/pdf
components/ui/                    shadcn primitives (themed)
components/                       feature components (RiskGauge, FactorCard, KpiCard, ...)
lib/services/                     ratios.ts, riskEngine.ts, explain.service.ts,
                                  recommend.service.ts, extraction.service.ts,
                                  document.service.ts, trend.service.ts, report.service.ts
lib/models/                       Mongoose: User, SmeProfile, FinancialRecord, Document,
                                  RiskAssessment, Recommendation, Report
lib/validations/                  Zod schemas shared by client and server
lib/db.ts, auth.ts, middleware.ts
```

Collections and fields are listed in the report (Section 6.4) and summarised in `docs/RISK_ENGINE.md`.

## Design (read before any UI work)

**Always apply the three design skills in `.claude/skills/`** for any UI, page or visual work:
- `design-taste-frontend` for anything new (state a one-line design read first, run its pre-flight check before finishing).
- `redesign-existing-projects` when changing existing screens.
- `brandkit` for logo, brand boards and identity visuals.

The owner does not want generic "AI slop" UI. He wants colour, but not tacky.

- **Full spec per page:** `docs/DESIGN.md`. **Theme tokens:** `design/globals.css`.
- **Approved visual design (12 pages):** https://claude.ai/artifact/7kP3xeb5cAezZxQUuhKi9C . Markup copies are in `design/reference/*.dc.html`. They are canvas files (they need a runtime and use `{{...}}` template holes), so use them as a reference for layout, copy, spacing and colours, not as code to paste.
- Key rules (details in DESIGN.md):
  - Monochrome Geist base + **one accent, cobalt** (`--brand`). Status colours only where they mean something (teal healthy, amber moderate, orange high, red critical).
  - Risk gauge is a semicircle split into the four band colours with a marker, not a single-colour arc.
  - No em-dashes or en-dashes anywhere in UI text. Middle dot at most once per line. Sentence case headings.
  - No pill badges (small square tags with `rounded-sm`), no bordered-card-everywhere look (cards: no border, soft tinted shadow), squircle avatars.
  - Every button has hover, active (`scale-[0.98]`) and visible focus states. No `href="#"`: link somewhere real or use a `<button>`.
  - Light and dark mode both supported through the tokens. A page never flips to a dark section in light mode.

## Sample data

The demo company is **ABC Enterprises** (fictional, manufacturing, Pune, 38 employees, 4.8 years old). Its numbers are in `docs/RISK_ENGINE.md` and produce a score of **42 (Moderate)**. Seed it for demo mode and label it "Demo data" in the UI.

## Working conventions

- TypeScript strict. Server-only code never imported into client components. Validate every request body and AI response with Zod.
- Every DB query is scoped to the signed-in user's SME.
- Money is stored in rupees as numbers; display in Indian format (₹48.5 L, ₹48,50,000).
- Write unit tests for `ratios.ts` and `riskEngine.ts` first; the sample company must score exactly 42.
- Keep commits small. Ask before changing the stack, the scoring formula or the page structure.

## Commands

```
npm run dev        # local dev
npm run build      # production build
npm run test       # vitest
npm run test:e2e   # playwright
npm run lint
```

Required env vars: `MONGODB_URI`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `GOOGLE_APPLICATION_CREDENTIALS` (or Vision key JSON), `GEMINI_API_KEY`, `CLOUDINARY_URL`.
