# Reveal IQ — Agent Guide

## Purpose

This file gives any coding agent complete working context for the `reveal-iq/` project so sessions start fast, avoid unsafe changes, and follow established patterns. Read this file **first** before touching any code.

---

## Product Overview

RevealIQ is a multi-tenant CRM and revenue intelligence SaaS platform. It provides pipeline management, contact/organization tracking, deal forecasting, follow-up scheduling, team workspaces, subscription billing (PayFast), and an admin dashboard. The app supports English, French, and Spanish with full i18n. It is deployed as a standalone Next.js app behind a constrained-memory build pipeline.

---

## Stack and Runtime

| Layer            | Technology                                      |
| ---------------- | ----------------------------------------------- |
| Framework        | Next.js 14.2 (App Router)                       |
| UI               | React 18, TypeScript 5.2                        |
| Database         | PostgreSQL via Prisma 6.7                        |
| Auth             | NextAuth 4 (credentials provider, JWT strategy) |
| Validation       | Zod                                             |
| Styling          | Tailwind CSS 3.4, Radix UI (shadcn/ui)          |
| State            | React Context (Workspace, Language), SWR hooks   |
| Charts           | Recharts, Chart.js, Plotly                       |
| Payments         | PayFast (South Africa gateway)                   |
| Email            | Abacus AI API (`lib/email.ts`)                   |
| Icons            | Lucide React                                     |
| Forms            | React Hook Form + Formik (both used)             |
| Package Manager  | npm (lockfile: `package-lock.json`)              |

---

## Core Commands

```bash
npm install                    # Install dependencies
npm run dev                    # Dev server
npm run build                  # Production build
npm run start                  # Start production server
npm run lint                   # ESLint
npx prisma generate            # Regenerate Prisma Client
npx prisma db push             # Push schema to database (no migrations)
npx prisma db seed             # Run seed script (safe-seed.ts)
```

**Build constraint**: `build.sh` sets `NODE_OPTIONS="--max-old-space-size=384"` for the hosting environment. Always test with `npm run build` before considering work complete.

---

## Environment Variables

Required:
- `DATABASE_URL` — PostgreSQL connection string
- `NEXTAUTH_SECRET` — JWT signing secret
- `NEXTAUTH_URL` — Canonical app URL (used for metadata, callbacks)

Optional (feature-dependent):
- PayFast: `PAYFAST_MERCHANT_ID`, `PAYFAST_MERCHANT_KEY`, `PAYFAST_PASSPHRASE`, `PAYFAST_SANDBOX`
- Email: handled via Abacus AI API in `lib/email.ts`
- WhatsApp: `WHATSAPP_API_URL`, `WHATSAPP_TOKEN` (in `lib/whatsapp.ts`)

---

## Directory Map

```
reveal-iq/
├── app/                        # Next.js App Router (pages + API routes)
│   ├── api/                    # All server-side API endpoints
│   │   ├── admin/              # Admin-only endpoints (users, stats, subscriptions, discounts)
│   │   ├── auth/               # Auth endpoints (login, signup, forgot/reset password)
│   │   ├── contacts/           # Contact CRUD
│   │   ├── dashboard/          # Dashboard data (charts, metrics, followups)
│   │   ├── deals/              # Deal CRUD + follow-up logging
│   │   ├── discounts/          # Discount validation
│   │   ├── followups/          # Follow-up CRUD + completion
│   │   ├── goals/              # Goal get/upsert
│   │   ├── import/             # Bulk CSV import
│   │   ├── notifications/      # Notification feed
│   │   ├── organizations/      # Organization CRUD
│   │   ├── payments/           # Subscription payments + PayFast webhook
│   │   ├── search/             # Global search
│   │   ├── settings/           # Profile, password, notification prefs
│   │   ├── signup/             # User registration
│   │   └── workspaces/         # Workspace CRUD + member management
│   ├── admin/                  # Admin dashboard page
│   ├── billing/                # Subscription billing page
│   ├── contacts/               # Contacts management page
│   ├── dashboard/              # Main dashboard page
│   ├── followups/              # Follow-ups management page
│   ├── forgot-password/        # Password reset request page
│   ├── import/                 # Data import page
│   ├── login/                  # Login page
│   ├── offline/                # Offline fallback (PWA)
│   ├── organizations/          # Organizations page
│   ├── pipeline/               # Deal pipeline (table + kanban)
│   ├── reset-password/         # Password reset page
│   ├── settings/               # User settings page
│   ├── signup/                 # Signup page
│   ├── workspaces/             # Workspace management page
│   ├── layout.tsx              # Root layout (Providers wrapper)
│   ├── page.tsx                # Landing/redirect page
│   └── providers.tsx           # SessionProvider + ThemeProvider + WorkspaceProvider + LanguageProvider
├── components/
│   ├── dashboard/              # Dashboard widgets (KPI cards, charts, follow-up list, goal progress)
│   ├── layout/                 # Shell components (sidebar, header, main-layout, global-search, notification-bell)
│   ├── pipeline/               # Pipeline-specific (kanban board, deal form, deal detail modal)
│   ├── pwa/                    # Service worker registration
│   ├── ui/                     # 40+ shadcn/ui primitives (button, input, dialog, select, tabs, etc.)
│   ├── workspace/              # workspace-selector.tsx (sidebar dropdown)
│   └── theme-provider.tsx      # next-themes provider
├── contexts/
│   ├── language-context.tsx     # i18n provider, exposes useTranslation() with t() helper
│   └── workspace-context.tsx    # Workspace state, exposes useWorkspace() with full CRUD methods
├── hooks/
│   ├── use-realtime-data.ts     # SWR-based polling hook
│   └── use-toast.ts             # Toast hook (shadcn)
├── lib/
│   ├── auth-options.ts          # NextAuth config (credentials provider, JWT callbacks, bcrypt)
│   ├── currency.ts              # Multi-currency formatting (USD, EUR, ZAR, XAF)
│   ├── db.ts                    # DB helper (alternative Prisma import)
│   ├── email.ts                 # Email sending via Abacus AI API
│   ├── i18n/
│   │   ├── index.ts             # i18n utilities
│   │   └── translations/
│   │       ├── en.ts            # English translations (canonical, defines TranslationKeys type)
│   │       ├── es.ts            # Spanish translations
│   │       └── fr.ts            # French translations
│   ├── payfast.ts               # PayFast payment gateway integration
│   ├── prisma.ts                # Prisma singleton (supports both default and named import)
│   ├── security/
│   │   ├── auth.ts              # Auth helpers (requireAuth, requireAdmin, requireSuperAdmin, requireRole, errorResponses)
│   │   ├── headers.ts           # Security header utilities
│   │   ├── index.ts             # Re-exports all security modules
│   │   ├── rate-limit.ts        # Rate limiting utilities
│   │   ├── sanitize.ts          # XSS prevention (sanitizeObject, sanitizeString, sanitizeEmail, etc.)
│   │   └── validation.ts        # Zod schemas for all entities + inferred TypeScript types
│   ├── types.ts                 # Shared types
│   ├── utils.ts                 # cn() utility (clsx + tailwind-merge)
│   └── whatsapp.ts              # WhatsApp messaging integration
├── prisma/
│   └── schema.prisma            # Database schema (14 models)
├── scripts/
│   ├── safe-seed.ts             # Production-safe seeder
│   └── seed.ts                  # Development seeder
├── types/
│   ├── index.ts                 # Shared TypeScript types
│   └── next-auth.d.ts           # NextAuth type augmentation (adds id, role to session.user)
├── middleware.ts                # Rate limiting + auth redirect + admin gate + security headers + CSP
├── build.sh                     # Memory-constrained build script
├── setup.sh                     # Deployment setup (db init + seed)
├── next.config.js               # Next.js config
├── tailwind.config.ts           # Tailwind config
└── tsconfig.json                # TypeScript config
```

---

## Data Model (Prisma Schema)

14 models total. All IDs are CUID strings.

### Core Tenancy

| Model             | Key Fields                                          | Notes                                    |
| ----------------- | --------------------------------------------------- | ---------------------------------------- |
| **User**          | email (unique), password, name, role, language, currency | Roles: `user`, `admin`, `superAdmin`     |
| **Workspace**     | name, slug (unique), ownerId, plan, description     | Plans: `free`, `starter`, `pro`, `enterprise` |
| **WorkspaceMember** | workspaceId, userId, role                         | Roles: `owner`, `admin`, `member`, `viewer`. `@@unique([workspaceId, userId])` |

### CRM Entities (all workspace-scoped via optional `workspaceId`)

| Model             | Key Fields                                          | Notes                                    |
| ----------------- | --------------------------------------------------- | ---------------------------------------- |
| **Organization**  | companyName, industry, website, ownerId, workspaceId | Has contacts[], deals[]                  |
| **Contact**       | name, email, phone, whatsapp, organizationId, ownerId, workspaceId | Has deals[]                  |
| **Deal**          | name, stage, status, value (Decimal), probability, priority, ownerId, workspaceId | Stages: Lead, Qualified, Demo, Proposal, Closed Won, Closed Lost |
| **Activity**      | dealId, userId, type, notes, date                   | Cascade delete with Deal                 |
| **FollowUp**      | dealId, userId, title, dueDate, dueTime, priority, status | Statuses: pending, completed, cancelled  |

### Revenue & Billing

| Model             | Key Fields                                          | Notes                                    |
| ----------------- | --------------------------------------------------- | ---------------------------------------- |
| **Subscription**  | userId, plan, status, amount (Decimal), billingCycle | Plans: starter, professional, enterprise |
| **Payment**       | userId, subscriptionId, amount, status, paymentGateway | Gateway: PayFast                        |
| **Goal**          | userId, type, targetValue, month, quarter, year     | Two unique constraints for monthly/quarterly |
| **Discount**      | code (unique), type, value, maxUses, usedCount, active | Types: percentage, fixed                |

### System

| Model                | Key Fields                             | Notes                          |
| -------------------- | -------------------------------------- | ------------------------------ |
| **PasswordResetToken** | userId, token (unique), expiresAt, used | 1-hour expiry, single-use    |
| **NotificationLog**  | userId, type, channel, message, status | Types: email, whatsapp, push   |

### Key Relations
- All CRM entities link to User (owner) and optionally to Workspace
- WorkspaceMember cascade-deletes when Workspace or User is deleted
- Deal cascade-deletes its Activities and FollowUps
- Organization/Contact set workspaceId to null on Workspace delete (SetNull)

---

## API Route Map

### Authentication (no auth required)
| Route                              | Methods     | Description                                      |
| ---------------------------------- | ----------- | ------------------------------------------------ |
| `/api/auth/[...nextauth]`          | GET, POST   | NextAuth handler                                 |
| `/api/auth/login`                  | POST        | Credential login with brute-force protection     |
| `/api/auth/forgot-password`        | POST        | Send reset email (anti-enumeration)              |
| `/api/auth/reset-password`         | POST        | Complete password reset with token                |
| `/api/auth/validate-reset-token`   | GET         | Check token validity before showing reset form   |
| `/api/signup`                      | POST        | User registration with Zod validation            |

### Workspace Management (session auth)
| Route                              | Methods     | Description                                      |
| ---------------------------------- | ----------- | ------------------------------------------------ |
| `/api/workspaces`                  | GET, POST   | List user's workspaces / Create workspace        |
| `/api/workspaces/[id]`            | GET, PUT, DELETE | Get / Update (owner/admin) / Delete (owner only) |
| `/api/workspaces/[id]/members`    | POST, DELETE | Add member (owner/admin) / Remove member         |

### CRM (session auth)
| Route                              | Methods        | Description                                   |
| ---------------------------------- | -------------- | --------------------------------------------- |
| `/api/contacts`                    | GET, POST      | List (search, org filter) / Create            |
| `/api/contacts/[id]`              | GET, PUT, DELETE | Get with deals / Update / Delete             |
| `/api/organizations`               | GET, POST      | List (search, workspace filter) / Create      |
| `/api/organizations/[id]`         | GET, PUT, DELETE | Get with contacts+deals / Update / Delete    |
| `/api/deals`                       | GET, POST      | List (stage/status/priority filter) / Create  |
| `/api/deals/[id]`                 | GET, PUT, DELETE | Get with relations / Update / Delete         |
| `/api/deals/[id]/log-followup`    | POST           | Log follow-up activity on deal                |
| `/api/followups`                   | GET, POST      | List (view filter: today/week/overdue) / Create |
| `/api/followups/[id]`             | GET, PUT, DELETE | Get / Update / Delete                        |
| `/api/followups/[id]/complete`    | POST           | Mark follow-up complete                       |

### Dashboard & Utility (session auth)
| Route                              | Methods | Description                                       |
| ---------------------------------- | ------- | ------------------------------------------------- |
| `/api/dashboard/metrics`           | GET     | KPI metrics (pipeline, forecast, win rate, etc.)  |
| `/api/dashboard/charts`            | GET     | Chart data (revenue, pipeline by stage, sources)  |
| `/api/dashboard/followups`         | GET     | Deals needing follow-up (>7 days since contact)   |
| `/api/search`                      | GET     | Global search across deals, contacts, orgs        |
| `/api/import`                      | POST    | Bulk CSV import (contacts/orgs/deals)             |
| `/api/notifications`               | GET     | Notification feed (follow-ups, closing deals)     |
| `/api/goals`                       | GET, POST | Get/upsert monthly revenue goal                 |

### Settings (session auth)
| Route                              | Methods | Description                                       |
| ---------------------------------- | ------- | ------------------------------------------------- |
| `/api/settings/profile`            | PUT     | Update user name                                  |
| `/api/settings/password`           | PUT     | Change password (verify current)                  |
| `/api/settings/notifications`      | PUT     | Update notification preferences                   |

### Billing (session auth)
| Route                              | Methods | Description                                       |
| ---------------------------------- | ------- | ------------------------------------------------- |
| `/api/payments`                    | GET, POST | Get subscription+history / Create payment       |
| `/api/payments/cancel`             | POST    | Cancel subscription                               |
| `/api/payments/webhook`            | POST    | PayFast ITN handler (no auth, signature validated) |
| `/api/discounts/validate`          | POST    | Validate discount code                            |

### Admin (requireAdmin — `admin` or `superAdmin` role)
| Route                              | Methods     | Description                                    |
| ---------------------------------- | ----------- | ---------------------------------------------- |
| `/api/admin/stats`                 | GET         | System stats (users, revenue, conversion)      |
| `/api/admin/users`                 | GET, POST   | List all users / Create user                   |
| `/api/admin/users/[id]`           | PUT, DELETE  | Update user name/role / Delete user            |
| `/api/admin/subscriptions`         | GET         | List all subscriptions                         |
| `/api/admin/discounts`             | GET, POST   | List / Create discount                         |
| `/api/admin/discounts/[id]`       | PUT, DELETE  | Update / Delete discount                       |

---

## Security Architecture

### Authentication Flow
1. Credentials provider in `lib/auth-options.ts` with bcrypt + anti-timing comparison
2. JWT strategy (not database sessions) — token contains `id`, `email`, `name`, `role`
3. Session augmented in `types/next-auth.d.ts` to include `id` and `role` on `session.user`

### Authorization Helpers (`lib/security/auth.ts`)
- `requireAuth()` — returns `{ success, user }` or `{ success: false, response: 401 }`
- `requireAdmin()` — requires `admin` or `superAdmin`
- `requireSuperAdmin()` — requires `superAdmin` only
- `requireRole(roles)` — requires one of the specified roles
- `requireResourceAccess(user, ownerId)` — ownership or admin check
- `errorResponses` — standardized error factory (`unauthorized`, `forbidden`, `notFound`, `badRequest`, `validationError`, `internalError`, `tooManyRequests`)

### Middleware (`middleware.ts`)
- In-memory rate limiting per IP+route (configurable per pattern)
- Auth redirect for protected paths: `/dashboard`, `/pipeline`, `/contacts`, `/organizations`, `/billing`, `/settings`, `/admin`, `/followups`, `/workspaces`
- Admin-only gate for `/admin` paths (checks JWT `role`)
- Security headers on all responses: `X-Frame-Options: DENY`, `X-Content-Type-Options`, `X-XSS-Protection`, CSP

### Input Validation (`lib/security/validation.ts`)
All write operations validated with Zod schemas:
- `loginSchema`, `signupSchema`, `forgotPasswordSchema`, `resetPasswordSchema`
- `createUserSchema`, `updateUserSchema`
- `createContactSchema`, `updateContactSchema`
- `createOrganizationSchema`, `updateOrganizationSchema`
- `createDealSchema`, `updateDealSchema`
- `createFollowUpSchema`, `updateFollowUpSchema`, `completeFollowUpSchema`
- `createDiscountSchema`, `updateDiscountSchema`, `validateDiscountSchema`
- `createWorkspaceSchema`, `updateWorkspaceSchema`
- `createPaymentSchema`
- `updateProfileSchema`, `updatePasswordSchema`, `updateNotificationSettingsSchema`
- `importDataSchema`, `searchSchema`, `paginationSchema`
- All schemas export inferred TypeScript types (e.g., `CreateDealInput`)

### Sanitization (`lib/security/sanitize.ts`)
- `sanitizeString()` — strips HTML, escapes entities, removes null bytes
- `sanitizeForStorage()` — removes script tags, event handlers, `javascript:` URLs
- `sanitizeEmail()` — lowercase, strips invalid chars
- `sanitizePhone()` — keeps only digits and phone formatting chars
- `sanitizeUrl()` — blocks dangerous protocols, auto-prepends `https://`
- `sanitizeObject()` — recursive object sanitization
- `sanitizeFileName()` — removes path traversal and dangerous chars
- `sanitizeSqlInput()` — defense-in-depth against SQL injection patterns

### Role Hierarchy
```
user (1) < admin (2) < superAdmin (3)
```
- `user` — standard CRM access within their workspaces
- `admin` — user management, analytics, discount management
- `superAdmin` — full system access, can assign/modify superAdmin role

### Workspace Roles (within a workspace)
```
viewer < member < admin < owner
```
- `viewer` — read-only access
- `member` — create and edit content
- `admin` — manage members and settings
- `owner` — full control, billing, delete workspace

---

## UI Architecture

### Shell
- `app/layout.tsx` — root layout wrapping `<Providers>`
- `app/providers.tsx` — `SessionProvider` > `ThemeProvider` > `WorkspaceProvider` > `LanguageProvider`
- `components/layout/main-layout.tsx` — authenticated page shell (sidebar + header + content)
- `components/layout/sidebar.tsx` — navigation sidebar with workspace selector
- `components/layout/header.tsx` — top header bar
- `components/layout/global-search.tsx` — global search command palette
- `components/layout/notification-bell.tsx` — notification dropdown

### Sidebar Navigation Links
Currently links to: `/dashboard`, `/pipeline`, `/contacts`, `/organizations`, `/followups`, `/import`, `/billing`, `/settings`, and `/admin` (admin-only).

**Note**: `/workspaces` is **not yet linked** in the sidebar navigation.

### Workspace State (`contexts/workspace-context.tsx`)
The `WorkspaceProvider` exposes via `useWorkspace()`:
- `workspaces` — list of user's workspaces
- `currentWorkspace` — active workspace (persisted to localStorage)
- `setCurrentWorkspace(workspace)` — switch workspace
- `isLoading` — loading state
- `refreshWorkspaces()` — refetch + sync current selection
- `createWorkspace(name, description?)` — create + auto-select
- `updateWorkspace(workspaceId, name, description?)` — update + sync
- `deleteWorkspace(workspaceId)` — delete + sync to next available
- `addMember(workspaceId, email, role?)` — invite by email
- `removeMember(workspaceId, userId)` — remove + sync

### Language/i18n (`contexts/language-context.tsx`)
- `useTranslation()` returns `{ t, locale, setLocale }`
- `t('key.path')` with `{{variable}}` interpolation support
- Translations defined in `lib/i18n/translations/{en,fr,es}.ts`
- English (`en.ts`) is canonical and defines `TranslationKeys` type
- All UI text should use `t()` — never hardcode user-facing strings

### Translation Key Namespaces
`common`, `nav`, `dashboard`, `pipeline`, `contacts`, `organizations`, `followups`, `importPage`, `auth`, `notifications`, `settings`, `billing`, `workspaces`, `admin`, `time`, `errors`, `success`

---

## Existing CRUD Coverage

### Fully Implemented (API + UI)
- Contacts: full CRUD with organization linking, search, workspace filter
- Organizations: full CRUD with contact/deal counts
- Deals: full CRUD + stage tracking + follow-up logging + kanban board
- Follow-ups: full CRUD + completion + view filters (today/week/overdue/completed)
- Dashboard: KPIs, charts, goal tracking, follow-up alerts
- Settings: profile update, password change, notification prefs, language/currency/theme
- Billing: subscription management, PayFast integration, discount codes
- Import: bulk CSV import for contacts/orgs/deals
- Admin: user CRUD (name + role), subscription listing, discount CRUD, system stats
- Workspaces: full API CRUD (create/read/update/delete) + member add/remove
- Workspace context: full mutation surface with state sync
- Workspace management page: `app/workspaces/page.tsx` with create/edit/delete + member invite/remove UI
- Workspace selector: sidebar dropdown for switching + creating workspaces

### Gaps Remaining

1. **Sidebar link to /workspaces** — The workspace management page exists but is not linked in the sidebar navigation. Need to add a nav item.
2. **Admin user update** — Currently limited to name and role. Could support email, phone, password reset, and account status toggling for richer management.
3. **Workspace selector** — Could link to `/workspaces` management page (e.g., a Settings/gear icon).
4. **Build verification** — Need to confirm `npm run build` and `npm run lint` pass cleanly with all recent changes.

---

## Agent Implementation Order (Current Priority)

1. Add `/workspaces` link to sidebar navigation
2. Verify lint and build pass
3. (Optional) Expand admin user update API for richer profile management
4. (Optional) Add manage link from workspace selector to `/workspaces` page

---

## Coding Conventions

### Patterns to Follow
- API routes: use `getServerSession(authOptions)` or `requireAuth()`/`requireAdmin()` from `lib/security/auth.ts`
- All API routes in `app/api/` export `const dynamic = 'force-dynamic'`
- Error responses: use `errorResponses` helpers for consistency
- Validation: Zod schemas from `lib/security/validation.ts` before any write
- Sanitization: `sanitizeObject()` from `lib/security/sanitize.ts` before persisting strings
- Prisma: import from `@/lib/prisma` (both `import prisma` and `import { prisma }` work)
- Monetary values: Prisma `Decimal(15,2)` or `Decimal(10,2)` — never use floats
- UI: use shadcn/ui components from `components/ui/*`
- Layout: wrap authenticated pages in `<MainLayout title={...} subtitle={...}>`
- Icons: Lucide React
- Toasts: `react-hot-toast` (`toast.success()`, `toast.error()`)
- i18n: all user-facing strings via `t('namespace.key')`
- Workspace scoping: CRM queries must filter by workspace membership

### Patterns to Avoid
- Do not introduce new dependencies unless clearly necessary
- Do not bypass Zod validation for any write endpoint
- Do not expose detailed error messages in production (use `errorResponses.internalError()`)
- Do not use `session.user.id` without the `(session.user as any).id` cast or importing the augmented types
- Do not hardcode English strings in UI components
- Do not store monetary values as JavaScript floats
- Do not query CRM data across workspace boundaries without membership check

---

## Verification Checklist

Before finishing any substantial change:
1. `npm run lint` — no errors
2. `npm run build` — successful under memory constraints
3. API routes: auth + validation + tenancy checks present
4. Role restrictions enforced (admin/superAdmin boundaries)
5. No workspace data leakage across membership boundaries
6. All new UI strings added to `en.ts`, `fr.ts`, `es.ts`
7. New pages added to `protectedPaths` in `middleware.ts` if auth-required

---

## Operational Notes

- `setup.sh` — deployment setup (optional db init + seed)
- `build.sh` — production build with `--max-old-space-size=384`
- Middleware rate limiting is in-memory and instance-local (not distributed)
- PWA support: `manifest.json` in `public/`, service worker registration in `components/pwa/`
- App metadata and OG tags defined in `app/layout.tsx`
