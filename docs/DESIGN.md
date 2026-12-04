# FinSight AI design spec

Approved design (12 pages, live canvas): https://claude.ai/artifact/7kP3xeb5cAezZxQUuhKi9C
Markup reference: `design/reference/*.dc.html` (canvas files: inline styles show exact spacing, copy and colours; `{{...}}` are template holes, `var(--x)` map to the tokens in `design/globals.css`).

Before building any screen, apply `.claude/skills/design-taste-frontend` (landing/marketing) and `.claude/skills/redesign-existing-projects` (app screens and changes). Run the taste skill's pre-flight check before calling a page done.

## Design read

Fintech product (marketing site + web app) for Indian SME owners. Trust-first but warm. shadcn/ui on the owner's monochrome Geist theme, with **one locked accent: cobalt**. Dials: landing variance 7 / motion 5 / density 4; app variance 5 / motion 4 / density 6.

## System

**Colour**
- Base: monochrome tokens (`background`, `card`, `foreground`, `muted-foreground`, `border`).
- Accent: `brand` (cobalt) only. Used for primary buttons, active nav, logo, links (`brand-ink`), chart primary series, focus ring, AI insight card, login brand panel, highlighted words. `brand-soft` for tinted surfaces.
- Status (only where meaning is carried): `success`/`success-bg` (healthy, lowers risk), `warning`/`warning-bg` (moderate), `risk-up`/`risk-up-bg` (raises risk), `destructive`/`danger-bg` (high/critical).
- Risk bands on the gauge and scale: `chart-2` (0-30 Low), `chart-4` (31-60 Moderate), `chart-1` (61-80 High), `destructive` (81-100 Critical).
- Never add a second accent. No purple/blue gradients. No dark sections inside light pages.

**Type**: Geist (headings 600-700, tracking -0.035em to -0.045em; page title 30px, landing hero clamp(40px, 5.2vw, 60px)), body 15-17px, paragraphs max 65ch, tabular numbers everywhere. Sentence case. No em/en dashes in any UI string.

**Shape**: cards `rounded-xl` (radius + 4px), buttons and inputs `rounded-md`, tags `rounded-sm`, avatars as rounded squares. Cards have no border, `shadow-card`.

**Components**
- Button primary: `bg-brand text-brand-foreground`, secondary: `bg-secondary`. Hover lift 1px + soft brand shadow, active `scale-[0.98]`, 44px min height, no wrapping. Prefer a primary button + text link over primary + ghost.
- Tag (replaces pills): 12px semibold, `px-2 py-0.5 rounded-sm`, status colour on its tint.
- RiskGauge: semicircle split into 4 band arcs (14px stroke, small gaps), marker circle at the score (card fill, foreground ring), score in 21% of width bold with "/ 100".
- KpiCard: label, icon square in `brand-soft`, value 30px bold, delta tag (green up / red down) + "vs last year".
- FactorCard: icon on tint, name, "+6 points Raises risk" or "-7 points Lowers risk" coloured, metric line, 2-3 sentence explanation, `<details>` "Learn more, how this is calculated" showing the formula.
- Contribution bars: diverging horizontal bars from a centre axis, `success` left (lowers), `risk-up` right (raises), value at the end.
- Icons: Phosphor regular, 18px in nav, 20-28px in tiles.

**States**: skeleton loaders shaped like the content, empty states with a first action, inline form errors under the field, visible focus ring, skip-to-content link, no `href="#"`.

## App shell
Left sidebar (236px, `sidebar` bg, `sidebar-border` right edge): logo (cobalt rounded square + "FinSight AI"), 10 nav items with icons, active item `bg-brand-soft text-brand-ink`, company chip at the bottom ("ABC Enterprises", "Manufacturing, Pune"). Main: max-width 1240px, padding 32px. Top bar: page title + subtitle left; "Demo data" tag, search input, notifications button right. Sidebar stacks on top below ~800px.

Nav labels (keep exactly): Dashboard, Business Profile, Financial Data, Upload Documents, Risk Assessment, Risk Explanation, AI Recommendations, Financial Trends, Reports, Settings.

## Pages

1. **Landing** (light throughout, every section a different layout)
   - Nav 68px: logo, Features, How it works, Security, Sign in.
   - Hero split: H1 "Know your financial risk, and *exactly why.*" (last two words in brand colour), sub "FinSight AI turns your statements into a clear risk score, explains every point, and shows what to fix first.", primary "Check my risk" + link "See sample dashboard". Right: live score card (gauge 42, three factor rows) with an overlapping cobalt "Do this first" card. Background: soft radial cobalt + teal glows.
   - Bento, exactly 5 tiles: big cobalt tile "Every point of your score, explained" with mini factor bars; teal-tint "Upload, don't type"; card "Actions ranked by impact" (3 numbered items); wide card "Trends you can read at a glance" with revenue sparkline; amber-tint "Reports to share".
   - "From statements to a plan in four moves" on `brand-soft`: 4 items on a connecting line (Set up your profile, Add your numbers, Get your score, Act on it).
   - Centred formula: "50 + 13 - 21 = 42" in huge type (13 risk-up, 21 success, 42 brand), line "AI writes the explanations in plain language, but it never sets the score."
   - Security: heading left "Your numbers stay yours.", icon list right (no cards).
   - CTA block on `brand-soft`, then footer with project credit, disclaimer, Privacy link. One CTA label for sign-up everywhere: "Check my risk".
2. **Login**: split. Left cobalt panel: logo, "Smarter financial insights. Stronger SMEs.", one-line description, simple illustration, encryption note. Right: "Welcome back", email, password, remember me, forgot password, Sign in, Continue with Google, "Create an account".
3. **Dashboard**: "Welcome back, ABC Enterprises". 4 KPI cards (Revenue ₹48.5 L +12%, Net profit ₹9.3 L +8%, Cash flow ₹6.2 L -4%, Total debt ₹15.7 L +18%). Row: risk score card (gauge, Moderate tag, one-line summary, "Why this score?") + revenue trend line chart (cobalt line, soft area). Row: key metrics grid (6) + top 3 risks list. Row: cobalt AI insight card + quick actions.
4. **Risk assessment**: summary card (big gauge, Moderate tag, AI assessment paragraph, confidence High 8 of 8, assessed date, data period, buttons) + band scale bar with marker at 42. Grid of 8 indicator cards (value, target, status tag, sub-score bar).
5. **Risk explanation**: "Why is my risk score 42?". Breakdown boxes 50 + 13 - 21 = 42. Diverging contribution bars for 8 factors. List of 8 FactorCards. CTA "See how to improve".
6. **AI recommendations**: "What should I focus on first?" strip on `brand-soft` with top 3 and a completion progress bar. 5 recommendation cards (number, title, impact tag, status tag, risk line, Why this matters / Suggested action / Expected impact, "Mark as completed" toggles state).
7. **Upload documents**: dashed cobalt dropzone (PDF, Excel, JPG, PNG, 10 MB) + accepted document list with encryption note. Document cards with progress and status (complete / "AI is analyzing..."). Extraction review table with editable values, confidence tags, source file, one flagged field, "Confirm and run assessment".
8. **Financial trends**: range filter (3M, 6M, 12M, 3Y) that actually changes data; 4 stat tiles; charts: revenue vs expenses (cobalt line + dashed orange), net profit bars (teal), cash inflow vs outflow (cobalt/amber), total debt line (red), assets vs liabilities bars.
9. **Business profile**: 75% completion ring with section tags; form sections Business basics, Size and operations, Revenue (annual revenue empty with required error); side summary card and "Why we ask".
10. **Financial data**: 4-step stepper (Business information, Financial data, Review, Risk assessment) on step 2. Sections Revenue and profit, Assets and liabilities, Debt, Customers; required markers, info tooltips, auto-calculated fields (profit margin, working capital) marked "Auto"; interest rate 115 shows "Did you mean 11.5%?". Side: live ratio preview on `brand-soft`, upload prompt.
11. **Reports**: generate card (section checkboxes, format, language, Generate report), mini preview, previous reports table (14 Nov 2026 42, 12 Aug 45, 10 May 49, 08 Feb 53, all Moderate, demo history).
12. **Settings**: section tabs; Account, Security (2FA, sign-in alerts), Notifications toggles, AI preferences (language English/Hindi/Hinglish, detail level), Data and privacy (export, delete account in a danger block).

All demo numbers come from `docs/RISK_ENGINE.md` and must stay consistent across pages.
