# Expense Tracker — Product Requirements Document

## 1. Overview

A minimal, premium-feeling personal expense tracker for the Nigerian market (Naira default). Single-user, client-side only — no auth, no backend, no integrations. The app prioritises calm aesthetics (Japanese-style minimalism, AlignUI-inspired surfaces) and clear data over feature breadth.

**Primary user goal:** Capture expenses quickly, see where money is going, and stay within self-set category budgets.

---

## 2. Goals & Non-Goals

### In scope
- Manual expense entry (category, vendor, amount, date, notes)
- Edit and delete entries
- Dashboard with charts and category cards
- Time-range filtering (7D, 1M, 3M, 6M)
- Per-category budgets with spent-vs-limit tracking
- Export single entries or filtered ranges to PDF and CSV
- Smooth, intentional motion (Motion / GSAP)
- Light and dark mode, both first-class

### Out of scope
- OCR / receipt scanning
- AI features
- Bank account integration
- Notifications / reminders
- Authentication / multi-user
- Server-side database
- Multi-currency (Naira only at launch; structured to extend later)

---

## 3. Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | **React 18 + Vite** | Fast dev server, lean build, no SSR needed for a local-first tool |
| Language | **TypeScript** | Type safety on the data model is worth it even for a small app |
| UI primitives | **shadcn/ui** (Radix under the hood) | Matches the AlignUI clean-surface aesthetic, fully owned components |
| Styling | **Tailwind CSS** | Pairs natively with shadcn; CSS variables drive the light/dark themes |
| Theming | **next-themes** (or a small custom hook) | Class-based dark mode toggle, respects `prefers-color-scheme` |
| Icons | **Lucide React** | Ships with shadcn, thin strokes fit the minimal look |
| Charts | **Recharts** | Composable, themeable, plays well with React state |
| Animation | **Motion** (`motion/react`) for component transitions; **GSAP** reserved for any complex sequenced animations | Motion handles 90% of needs declaratively; GSAP only if a specific sequence demands it |
| Forms | **React Hook Form + Zod** | Cleanest validation story for the entry form |
| State | **Zustand** + **localStorage** persistence | Simpler than Redux, persists across reloads without a backend |
| Date handling | **date-fns** | Tree-shakeable, no Moment baggage |
| PDF export | **jsPDF + jspdf-autotable** | Client-side PDF, table support out of the box |
| CSV export | **PapaParse** | Reliable CSV serialisation |
| ID generation | **nanoid** | Short, collision-resistant IDs for entries |

### Design tokens

**Philosophy:** monochrome by default, pastel blue as the only chromatic accent. The accent is reserved for meaningful moments — primary CTAs, active filter chips, focus rings, the current data series in a chart — never decorative.

**Palette (light mode)**
- `bg`           `#FAFAF7`  — off-white canvas
- `surface`      `#FFFFFF`  — cards, modals
- `border`       `#EAEAE5`  — hairlines
- `muted`        `#9A9A95`  — secondary text
- `fg`           `#1A1A1A`  — primary text
- `accent`       `#A8C5E8`  — pastel blue (primary)
- `accent-soft`  `#E6EEF8`  — accent tint for backgrounds/chips
- `accent-fg`    `#2C4A6E`  — readable text on accent surfaces

**Palette (dark mode)**
- `bg`           `#0E0E0D`  — near-black, warm
- `surface`      `#171716`  — cards, modals
- `border`       `#262624`  — hairlines
- `muted`        `#7A7A75`  — secondary text
- `fg`           `#F0F0EC`  — primary text
- `accent`       `#9DBEE5`  — same pastel blue, slightly lifted for contrast on dark
- `accent-soft`  `#1E2A3A`  — deep blue tint for chips/backgrounds
- `accent-fg`    `#CCDEF2`  — readable text on accent surfaces

**Semantic tokens** (resolve through the palette above)
- `danger` — a desaturated red, only for destructive confirmations
- `success` — a desaturated green, only for budget-under-limit indicators

**Typography**
- **Serif (display):** *Instrument Serif* or *Fraunces* — used for the wordmark, dashboard total figure, page titles, and key numbers in cards. Adds editorial weight without warmth-loss.
- **Sans (UI):** *Inter* or *Geist* — everything else: labels, table rows, body, buttons.
- **Pairing rule:** serif for *what matters*, sans for *what works*. No serif inside form inputs, tables, or buttons.
- **Weights kept tight:** Serif Regular only; Sans Regular + Medium. No bold spam.

**Spacing & shape**
- 4px base unit, generous whitespace (Japanese *ma*)
- Radius: 12px on cards, 8px on inputs/buttons, full on chips
- Shadows: a single soft elevation token in light mode; in dark mode prefer borders over shadows

**Motion**
- 200–300ms ease-out for most transitions
- 400ms for chart enters (staggered)
- Theme switch animates `bg` and `fg` over 200ms — never instant, never long

---

## 4. User Flow

Mirrors the attached diagram. The Dashboard is the home and the only navigation hub.

```
                    ┌──────────────┐
                    │  Dashboard   │ ◄─── home / default route
                    └──────┬───────┘
            ┌──────────────┼──────────────┐
            ▼              ▼              ▼
       ┌─────────┐   ┌──────────┐   ┌──────────────┐
       │   Add   │   │   Set    │   │     View     │
       │ Expense │   │  Budget  │   │   History    │
       └─────────┘   └────┬─────┘   └──────┬───────┘
                          ▼                ▼
                    ┌───────────┐    ┌───────────┐
                    │ Set Budget│    │   Edit /  │
                    │ per cat.  │    │   Delete  │
                    └───────────┘    └─────┬─────┘
                                           ▼
                                     ┌──────────┐
                                     │  Share / │ ◄── also reachable
                                     │  Export  │     from History
                                     └──────────┘
```

### Flow details

**1. Dashboard (`/`)**
- Shows: time-range filter (7D / 1M / 3M / 6M), total-spent card, category breakdown chart (donut), spending trend (line/bar), per-category budget cards
- Actions: "Add expense" (primary CTA), "Set budget", "View history"
- Theme toggle lives in the top-right, persistent across all routes

**2. Add Expense (modal or `/expenses/new`)**
- Fields: amount (₦), category (select), vendor (text/autocomplete from previous vendors), date (defaults to today), notes (optional)
- Submit → toast confirmation → return to Dashboard

**3. Set Budget (`/budgets`)**
- List of all categories
- Inline edit of monthly budget amount per category
- Visual progress bar showing current month's spend vs limit

**4. View History (`/expenses`)**
- Table of all expenses, sortable by date/amount/category
- Filters: date range, category, vendor search
- Row actions: edit, delete (with confirm), export single entry
- Bulk action: export filtered set as PDF or CSV

**5. Edit / Delete**
- Edit reuses the Add Expense form, prefilled
- Delete shows a confirmation dialog (destructive style)

**6. Share / Export**
- Reachable from History (bulk) or from individual entry actions
- Choice: PDF (formatted table with totals) or CSV (raw data)
- Date range selector if exporting from anywhere other than a pre-filtered view

---

## 5. Data Model

All data lives in `localStorage` under a single namespaced key (e.g. `expense-tracker:v1`). Three top-level collections, plus a small UI-preferences slice.

### `Expense`
```ts
type Expense = {
  id: string;              // nanoid
  amount: number;          // stored in kobo (smallest unit) to avoid float math; display as ₦ value/100
  currency: 'NGN';         // fixed for v1, kept in the schema for future-proofing
  categoryId: string;      // FK → Category.id
  vendor: string;          // free text, deduped via autocomplete
  date: string;            // ISO 8601 (YYYY-MM-DD)
  notes?: string;
  createdAt: string;       // ISO timestamp
  updatedAt: string;       // ISO timestamp
};
```

### `Category`
```ts
type Category = {
  id: string;              // nanoid
  name: string;            // 'Food', 'Transport', etc.
  // No per-category color — the monochrome palette uses tonal greys for chart slices,
  // with the pastel blue reserved for the active/selected slice only.
  icon?: string;           // lucide icon name
  isDefault: boolean;      // seeded categories can't be deleted, only renamed
};
```

Seed categories on first run: Food, Transport, Utilities, Rent, Entertainment, Health, Shopping, Other.

### `Budget`
```ts
type Budget = {
  categoryId: string;       // FK → Category.id (one budget per category)
  monthlyLimit: number;     // in kobo
  updatedAt: string;
};
```

### `Preferences`
```ts
type Preferences = {
  theme: 'light' | 'dark' | 'system';   // defaults to 'system'
  defaultRange: '7D' | '1M' | '3M' | '6M';
};
```

### Derived (computed at read time, not stored)
- `totalSpent(range)` — sum of expenses in date range
- `spentByCategory(range)` — grouped sum
- `budgetUtilisation(categoryId, month)` — `spentThisMonth / monthlyLimit`
- `vendorList()` — distinct vendors for autocomplete

### Storage shape
```ts
type Store = {
  version: 1;              // bumped on schema changes for migration logic
  expenses: Expense[];
  categories: Category[];
  budgets: Budget[];
  preferences: Preferences;
};
```

### Why kobo for amounts
Storing `5000` (₦50.00) instead of `50.00` avoids floating-point errors in totals and chart math. Format on display only.

---

## 6. Key Screens (component-level)

| Screen | Key components |
|---|---|
| Dashboard | `RangeFilter`, `TotalSpentCard` (serif figure), `CategoryDonut`, `TrendChart`, `BudgetCard[]`, `QuickAddButton`, `ThemeToggle` |
| Add Expense | `ExpenseForm` (RHF + Zod), `CategorySelect`, `VendorAutocomplete`, `DatePicker`, `AmountInput` |
| History | `ExpenseTable`, `FilterBar`, `RowActions`, `ExportMenu` |
| Budgets | `CategoryList`, `BudgetEditor`, `ProgressBar` |
| Export modal | `RangePicker`, `FormatToggle` (PDF/CSV), `Preview` |

### Charting in monochrome
Without per-category colours, charts lean on tonal contrast:
- Donut slices: graduated greys from `#1A1A1A` → `#C8C8C3` (light) / `#F0F0EC` → `#3A3A38` (dark), ordered by spend size
- Hovered/selected slice: pastel blue
- Trend line: single accent line, no fills; gridlines at 10% opacity

---

## 7. Success Criteria

- Adding an expense takes ≤ 3 interactions from the Dashboard
- Dashboard renders meaningfully under 100 entries without perceptible lag
- Exported PDFs are presentable enough to send to an accountant without further editing
- Light/dark parity: every screen is reviewed in both modes before ship; no contrast failures (WCAG AA) on text or interactive elements
- Visual identity is unmistakably calm and premium — no chromatic noise, no busy gradients, no emoji-heavy UI

---

## 8. Future considerations (not for v1)

- Multi-currency
- Recurring expenses
- Cloud sync (optional account)
- Receipt photo attachments (storage-only, no OCR)
- Income tracking + net cashflow
