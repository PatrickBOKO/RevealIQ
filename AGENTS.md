# AGENTS.md — Reveal IQ
# Canary: REVEALIQ-FALCON-2026
# Read this file fully before touching any code. Do not guess at stack details.

---

## Product

RevealIQ is a multi-tenant CRM and revenue intelligence SaaS.
Features: pipeline management, contacts/organizations, deal forecasting,
follow-up scheduling, team workspaces, subscription billing (PayFast),
admin dashboard. Supports English, French, Spanish (i18n).

Live URL:      https://reveal-iq.h-networks.space
Hosting:       PlanetHoster NOC (Linux, LiteSpeed/Apache reverse proxy)
Process mgr:   PM2 — process name: `reveal-iq`
Build RAM cap: NODE_OPTIONS="--max-old-space-size=384" (enforced in build.sh)

---

## Stack

| Layer       | Technology                                                          |
|-------------|---------------------------------------------------------------------|
| Framework   | Next.js 14.2 — App Router                                           |
| UI          | React 18, TypeScript 5.2                                            |
| Database    | PostgreSQL via Prisma 6.7 (`npx prisma db push`, no migration files)|
| Auth        | NextAuth 4 — credentials provider, JWT strategy                     |
| Validation  | Zod (all schemas in `lib/security/validation.ts`)                   |
| Styling     | Tailwind CSS 3.4, Radix UI via shadcn/ui                            |
| State       | React Context (WorkspaceContext, LanguageContext) + SWR              |
| Charts      | Recharts, Chart.js, Plotly                                          |
| Payments    | PayFast (South Africa)                                              |
| Email       | Abacus AI API (`lib/email.ts`)                                      |
| Icons       | Lucide React                                                        |
| Forms       | React Hook Form + Formik (both in use)                              |
| Pkg manager | npm — `package-lock.json`                                           |

---

## Server & Deployment Commands

```bash
# On PlanetHoster NOC via SSH
pm2 list                           # Check process status
pm2 logs reveal-iq --lines 50      # Tail logs
pm2 restart reveal-iq              # Restart after deploy

# Build — always use build.sh (enforces 384MB memory cap)
bash build.sh
npm run start                      # Start production server after build

# Database
npx prisma generate                # Regenerate Prisma Client after schema change
npx prisma db push                 # Push schema (no migration files generated)
npx prisma db seed                 # Run scripts/safe-seed.ts
```

---

## Local / CI Commands

```bash
npm install
npm run dev
npm run build    # Must pass before any work is considered complete
npm run lint     # Must pass — zero errors
```

---

## Environment Variables

```
DATABASE_URL             PostgreSQL connection string
NEXTAUTH_SECRET          JWT signing secret
NEXTAUTH_URL             Canonical app URL (used for callbacks + metadata)
PAYFAST_MERCHANT_ID      PayFast credentials
PAYFAST_MERCHANT_KEY
PAYFAST_PASSPHRASE
PAYFAST_SANDBOX          'true' for sandbox mode
WHATSAPP_API_URL         WhatsApp integration (lib/whatsapp.ts)
WHATSAPP_TOKEN
```

---

## Directory Map (key paths only)

```
reveal-iq/
├── app/
│   ├── api/                    All API routes (see API Route Map below)
│   ├── admin/                  Admin dashboard page
│   ├── billing/                Subscription page
│   ├── contacts/               Contacts page
│   ├── dashboard/              Main dashboard
│   ├── followups/              Follow-ups page
│   ├── import/                 CSV import page
│   ├── login/ signup/          Auth pages
│   ├── organizations/          Organizations page
│   ├── pipeline/               Deal pipeline (table + kanban)
│   ├── settings/               User settings
│   ├── workspaces/             Workspace management page (NOT yet in sidebar)
│   ├── layout.tsx              Root layout — wraps <Providers>
│   ├── page.tsx                Landing / redirect
│   └── providers.tsx           SessionProvider > ThemeProvider > WorkspaceProvider > LanguageProvider
├── components/
│   ├── dashboard/              KPI cards, charts, follow-up list, goal progress
│   ├── layout/                 sidebar, header, main-layout, global-search, notification-bell
│   ├── pipeline/               kanban board, deal form, deal detail modal
│   ├── ui/                     shadcn/ui primitives (40+ components)
│   └── workspace/              workspace-selector.tsx
├── contexts/
│   ├── language-context.tsx    i18n — useTranslation() → { t, locale, setLocale }
│   └── workspace-context.tsx   Workspace state — useWorkspace() → full CRUD + switch
├── lib/
│   ├── auth-options.ts         NextAuth config (bcrypt, JWT callbacks)
│   ├── prisma.ts               Prisma singleton (default + named import both work)
│   ├── security/
│   │   ├── auth.ts             requireAuth, requireAdmin, requireSuperAdmin,
│   │   │                       requireRole, requireResourceAccess, errorResponses
│   │   ├── sanitize.ts         sanitizeObject, sanitizeString, sanitizeEmail, etc.
│   │   ├── validation.ts       All Zod schemas + inferred TypeScript types
│   │   └── rate-limit.ts       In-memory rate limiting utilities
│   ├── email.ts                Email via Abacus AI API
│   ├── payfast.ts              PayFast integration
│   ├── currency.ts             Multi-currency formatting (USD, EUR, ZAR, XAF)
│   └── i18n/translations/      en.ts (canonical, defines TranslationKeys), fr.ts, es.ts
├── prisma/schema.prisma        14 models — all IDs are CUID strings
├── middleware.ts               Rate limiting + auth redirect + admin gate + CSP headers
├── build.sh                    Memory-constrained production build
└── setup.sh                    Deployment setup (db init + seed)
```

---

## Data Model (14 Prisma models, all IDs are CUIDs)

### Role Hierarchy

**System roles (User.role):** `user` < `admin` < `superAdmin`
**Workspace roles (WorkspaceMember.role):** `viewer` < `member` < `admin` < `owner`

### Core Models

| Model              | Key Fields                                                             |
|--------------------|------------------------------------------------------------------------|
| User               | email (unique), password (bcrypt), name, role, language, currency      |
| Workspace          | name, slug (unique), ownerId, plan (free/starter/pro/enterprise)       |
| WorkspaceMember    | workspaceId, userId, role — @@unique([workspaceId, userId])            |
| Contact            | name, email, phone, whatsapp, organizationId, ownerId, workspaceId     |
| Organization       | companyName, industry, website, ownerId, workspaceId                   |
| Deal               | name, stage, status, value (Decimal), probability, priority, workspaceId |
| Activity           | dealId, userId, type, notes, date                                      |
| FollowUp           | dealId, userId, title, dueDate, dueTime, priority, status              |
| Subscription       | userId, plan, status, amount (Decimal), billingCycle                   |
| Payment            | userId, subscriptionId, amount, status, paymentGateway (PayFast)       |
| Goal               | userId, type, targetValue, month/quarter/year                          |
| Discount           | code (unique), type (percentage/fixed), value, maxUses                 |
| PasswordResetToken | userId, token (unique), expiresAt, used — 1hr expiry, single-use      |
| NotificationLog    | userId, type, channel, message, status                                 |

### Cascade Rules
- Deal → Activities, FollowUps: cascade delete
- WorkspaceMember: cascade delete when Workspace or User is deleted
- Organization/Contact: workspaceId SetNull on Workspace delete

---

## API Route Map

### No auth required
| Route                             | Method   | Purpose                            |
|-----------------------------------|----------|------------------------------------|
| `/api/auth/[...nextauth]`         | GET,POST | NextAuth handler                   |
| `/api/auth/login`                 | POST     | Credentials login (brute-force protected) |
| `/api/auth/forgot-password`       | POST     | Send reset email (anti-enumeration)|
| `/api/auth/reset-password`        | POST     | Complete password reset            |
| `/api/auth/validate-reset-token`  | GET      | Validate reset token               |
| `/api/signup`                     | POST     | User registration                  |
| `/api/payments/webhook`           | POST     | PayFast ITN (signature-validated, no auth) |

### Session auth required
| Route                            | Methods        | Purpose                              |
|----------------------------------|----------------|--------------------------------------|
| `/api/workspaces`                | GET, POST      | List / Create workspace              |
| `/api/workspaces/[id]`          | GET,PUT,DELETE | Get / Update (owner/admin) / Delete (owner) |
| `/api/workspaces/[id]/members`  | POST, DELETE   | Add / Remove member                  |
| `/api/contacts`                  | GET, POST      | List (search, org filter) / Create   |
| `/api/contacts/[id]`            | GET,PUT,DELETE | Get with deals / Update / Delete     |
| `/api/organizations`             | GET, POST      | List / Create                        |
| `/api/organizations/[id]`       | GET,PUT,DELETE | Get with contacts+deals / Update / Delete |
| `/api/deals`                     | GET, POST      | List (stage/status/priority) / Create|
| `/api/deals/[id]`               | GET,PUT,DELETE | Get / Update / Delete                |
| `/api/deals/[id]/log-followup`  | POST           | Log follow-up activity               |
| `/api/followups`                 | GET, POST      | List (today/week/overdue) / Create   |
| `/api/followups/[id]`           | GET,PUT,DELETE | Get / Update / Delete                |
| `/api/followups/[id]/complete`  | POST           | Mark complete                        |
| `/api/dashboard/metrics`         | GET            | KPI metrics                          |
| `/api/dashboard/charts`          | GET            | Chart data                           |
| `/api/dashboard/followups`       | GET            | Deals needing follow-up (>7 days)    |
| `/api/search`                    | GET            | Global search                        |
| `/api/import`                    | POST           | Bulk CSV import                      |
| `/api/notifications`             | GET            | Notification feed                    |
| `/api/goals`                     | GET, POST      | Get / upsert monthly goal            |
| `/api/settings/profile`          | PUT            | Update name                          |
| `/api/settings/password`         | PUT            | Change password                      |
| `/api/settings/notifications`    | PUT            | Update notification prefs            |
| `/api/payments`                  | GET, POST      | Subscription + history / Create      |
| `/api/payments/cancel`           | POST           | Cancel subscription                  |
| `/api/discounts/validate`        | POST           | Validate discount code               |

### Admin only (requireAdmin — admin or superAdmin)
| Route                         | Methods     | Purpose                      |
|-------------------------------|-------------|------------------------------|
| `/api/admin/stats`            | GET         | System stats                 |
| `/api/admin/users`            | GET, POST   | List / Create user           |
| `/api/admin/users/[id]`      | PUT, DELETE | Update name+role / Delete    |
| `/api/admin/subscriptions`    | GET         | List all subscriptions       |
| `/api/admin/discounts`        | GET, POST   | List / Create discount       |
| `/api/admin/discounts/[id]`  | PUT, DELETE | Update / Delete discount     |

---

## Security Architecture

### Auth Flow
1. `lib/auth-options.ts` — credentials provider, bcrypt, anti-timing comparison
2. JWT strategy — token carries `id`, `email`, `name`, `role`
3. `types/next-auth.d.ts` — augments `session.user` to include `id` and `role`

### Authorization (lib/security/auth.ts)
```typescript
requireAuth()                        // → { success, user } | 401
requireAdmin()                       // → admin or superAdmin only
requireSuperAdmin()                  // → superAdmin only
requireRole(roles[])                 // → one of specified roles
requireResourceAccess(user, ownerId) // → ownership OR admin

errorResponses.unauthorized()        // 401
errorResponses.forbidden()           // 403
errorResponses.notFound()            // 404
errorResponses.badRequest()          // 400
errorResponses.validationError()     // 422
errorResponses.internalError()       // 500
errorResponses.tooManyRequests()     // 429
```

### Middleware (middleware.ts)
- In-memory rate limiting per IP+route (instance-local, not distributed)
- Auth redirect for: `/dashboard`, `/pipeline`, `/contacts`, `/organizations`,
  `/billing`, `/settings`, `/admin`, `/followups`, `/workspaces`
- Admin gate for `/admin/*` (checks JWT role field)
- Security headers on all responses: `X-Frame-Options: DENY`, `X-Content-Type-Options`,
  `X-XSS-Protection`, full CSP policy

---

## Coding Conventions

### Always Do
- API routes: use `requireAuth()` / `requireAdmin()` from `lib/security/auth.ts`
- All API routes: `export const dynamic = 'force-dynamic'`
- All writes: Zod schema validation from `lib/security/validation.ts` before any DB write
- All string persistence: `sanitizeObject()` from `lib/security/sanitize.ts`
- Prisma: `import prisma from '@/lib/prisma'` or `import { prisma } from '@/lib/prisma'` — both work
- Monetary values: Prisma `Decimal(15,2)` — never JavaScript floats
- UI: shadcn/ui components from `components/ui/*`
- Authenticated pages: wrap in `<MainLayout title={...} subtitle={...}>`
- Icons: Lucide React only
- Toasts: `react-hot-toast` — `toast.success()` / `toast.error()`
- i18n: all user-facing strings via `t('namespace.key')` — never hardcode
- Session user id: cast as `(session.user as any).id` or use augmented types from `types/next-auth.d.ts`
- CRM queries: always filter by workspace membership

### Never Do
- Add new npm dependencies without explicit approval
- Bypass Zod validation on any write endpoint
- Expose detailed error messages in production — use `errorResponses.internalError()`
- Store monetary values as JS floats
- Hardcode user-facing strings in components
- Query CRM data across workspace boundaries without membership check
- Add protected pages without adding path to `protectedPaths` in `middleware.ts`

---

## i18n

- `useTranslation()` returns `{ t, locale, setLocale }`
- `t('namespace.key')` — supports `{{variable}}` interpolation
- `en.ts` is canonical — defines `TranslationKeys` type. All new keys go here first.
- All new strings must be added to en.ts, fr.ts, and es.ts
- Namespaces: `common`, `nav`, `dashboard`, `pipeline`, `contacts`, `organizations`,
  `followups`, `importPage`, `auth`, `notifications`, `settings`, `billing`,
  `workspaces`, `admin`, `time`, `errors`, `success`

---

## Known Gaps (verify current status at session start)

- `/workspaces` page exists but **not linked in sidebar** — nav item missing
- Admin user update (`/api/admin/users/[id]`) — only name + role, no email/password reset/status toggle
- `npm run build` and `npm run lint` status — **run and confirm clean before starting any session**

---

## Verification Checklist — Run Before Finishing Any Task

```bash
npm run lint     # Zero errors
bash build.sh    # Must complete under 384MB RAM
```

Confirm:
- [ ] API routes have auth check + Zod validation + tenancy/workspace check
- [ ] Role restrictions enforced (admin/superAdmin boundaries)
- [ ] No workspace data leakage across membership boundaries
- [ ] New UI strings added to en.ts, fr.ts, es.ts
- [ ] New protected pages added to `protectedPaths` in middleware.ts

---

## Safety — Ask Before Doing

- `npx prisma db push` — confirm schema change is intentional
- `npx prisma db seed` — confirm target environment (prod vs dev)
- `pm2 restart reveal-iq` — confirm on production server
- Any delete on User, Workspace, or CRM data
- Any change to `middleware.ts` auth paths or CSP headers
- Any new npm dependency
