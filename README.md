## CET Mock Seat Allocation Predictor (Mini Project)

Modern UI/UX web app built with Next.js, Tailwind CSS, and Supabase to predict the likely college allocation for a candidate based on CET Rank, Category, and OBC-NCL using historical closing-rank data.

### Features
- Clean, responsive UI (App Router + Tailwind)
- Input form for CET rank, category, and OBC-NCL
- Prediction API that uses Supabase data or a mock fallback
- Top alternatives with median closing rank and sample counts
- Environment-aware: works without Supabase for demos/classroom

---

## 1) Hardware Requirements

- **Development machine**:
  - CPU: Dual‑core (Intel/AMD) 2.0+ GHz (quad‑core recommended)
  - RAM: 8 GB minimum (16 GB recommended)
  - Storage: 2–5 GB free
  - OS: Windows 10/11, macOS 12+, or Ubuntu 20.04+

- **Deployment (typical small VM)**:
  - CPU: 1–2 vCPU
  - RAM: 1–2 GB
  - Storage: 5+ GB
  - Node.js 20 LTS runtime
  - Supabase is managed (Postgres + Auth + Storage)

---

## 2) Software Requirements

- **Core**:
  - Node.js 20.x LTS
  - npm 10+ (or pnpm/yarn)
  - Git

- **Frameworks & Libraries**:
  - Next.js 15 (App Router)
  - React 18
  - Tailwind CSS
  - Supabase JS client
  - Zod (input validation)
  - Optional: `class-variance-authority`, `tailwind-merge`, `next-themes`, `lucide-react`

- **Accounts/Services**:
  - Supabase project with a Postgres database (free tier works)

---

## 3) Local Setup

```bash
cd web
npm install

# Create environment file
copy .env.local.example .env.local  # Windows
# or
cp .env.local.example .env.local    # macOS/Linux

# Fill these values
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Run the dev server
npm run dev
# open http://localhost:3000
```

If env vars are missing, the API uses a small built-in mock dataset so you can demo without a database.

---

## 4) Database Schema (Supabase)

Create a table `historical_allocations` to store closing ranks by year/college/branch/category:

```sql
create table if not exists public.historical_allocations (
  id bigint generated always as identity primary key,
  year int not null,
  college text not null,
  branch text,
  category text not null,            -- e.g., 'GEN', 'OBC', 'SC', 'ST', 'GM'
  is_obc_ncl boolean,
  closing_rank int not null,
  created_at timestamptz default now()
);

create index if not exists idx_alloc_cat_obc on public.historical_allocations (category, is_obc_ncl);
```

Example CSV columns for importing data:
`year,college,branch,category,is_obc_ncl,closing_rank`

Seed with multiple years to improve median estimates.

---

## 5) Prediction Logic (High Level)

1. Fetch historical rows filtered by `category` and `is_obc_ncl` (or mock data when Supabase not configured).
2. Aggregate by `(college, branch)` and compute median and mean closing rank.
3. Filter aggregates whose median closing rank ≥ candidate `rank`.
4. Sort ascending by median closing rank and select top results.
5. The top entry is shown as the predicted allocation; others are alternatives.

This is a simple heuristic. You can upgrade to more advanced models (percentiles by year, weighted medians, branch/college priors, etc.).

---

## 6) API

Endpoint: `POST /api/predict`

Request body:
```json
{
  "rank": 7000,
  "category": "GEN",
  "isObcNcl": false
}
```

Response:
```json
{
  "input": {"rank":7000,"category":"GEN","isObcNcl":false},
  "predicted": {
    "college": "...",
    "branch": "CSE",
    "medianClosingRank": 7500,
    "meanClosingRank": 7600,
    "sampleCount": 4
  },
  "alternatives": [ ... ],
  "count": 10,
  "source": "mock" | "supabase"
}
```

---

## 7) How to Test

1. Run `npm run dev` in `web/` and open `http://localhost:3000`.
2. Enter sample inputs:
   - CET Rank: `7000`
   - Category: `GEN` or `OBC`
   - OBC‑NCL: tick only if applicable
3. Click Predict. You should see a predicted allocation and a list of alternatives.
4. With Supabase configured, try multiple categories/years to see different results.

If you get errors, ensure Node.js ≥ 20 and env vars are set.

---

## 8) Project Structure

```
web/
  src/
    app/
      api/predict/route.ts     # Prediction endpoint
      page.tsx                 # Form UI + results
      layout.tsx, globals.css  # App shell + styles
    lib/
      supabaseClient.ts        # Safe supabase client (null when not configured)
```

---

## 9) References

- Next.js Docs: https://nextjs.org/docs
- Tailwind CSS: https://tailwindcss.com/docs
- Supabase JavaScript Client: https://supabase.com/docs/reference/javascript
- Median vs Mean for robust estimation: https://en.wikipedia.org/wiki/Median
- Example college seat prediction approaches (heuristics and rank analytics):
  - KCET cutoff analysis (official PDFs/datasets where available)
  - JEE/JoSAA closing rank analytics repos on GitHub (methodology inspiration)

Replace with your state/institution official CET references when you add real data.

---

## 10) Future Work

- Weighted multi‑year medians (recent years higher weight)
- Branch/college preference inputs
- Reservation/category normalization per official rules
- Confidence intervals and explainability
- Export/share result and comparison views
