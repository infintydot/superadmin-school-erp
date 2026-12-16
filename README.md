# School ERP: Platform Owner Portal

The web app platform owners use to run the School ERP service: onboard schools, manage their plans and modules, and review platform security.

Only accounts with the `SUPER_ADMIN` role can use it. School staff, students and parents sign in through the separate school portal.

## Features

| Page | Route | What it does |
| --- | --- | --- |
| Platform Overview | `/super-admin` | School counts, monthly recurring revenue, overdue accounts and database readiness |
| Schools & Modules | `/super-admin/tenants` | Onboard, suspend, restore or delete schools, and switch modules on or off for each one |
| Subscriptions & Billing | `/super-admin/subscriptions` | Plans, billing cycles, renewals and suspension of overdue accounts |
| Security & Audit Logs | `/super-admin/audit` | Audit trail and platform maintenance notices |
| Account settings | `/settings` | Display name, password, signed-in devices and table spacing |
| User guide | `/docs` | Searchable help, also available before signing in |

Modules that can be switched per school: AI smart notes, question paper generator, automated voice reminders, WhatsApp alerts, live transport tracking, digital library and achievement badges.

## Tech stack

- React 19, TypeScript and Vite 8
- Tailwind CSS 4 and Radix UI
- TanStack Query for server data, React Router for navigation
- React Hook Form and Zod for forms and validation
- Installable as a PWA; API responses are never cached by the service worker

## Getting started

### Prerequisites

- Node.js 20.19 or later in the 20.x line, or 22.12 or later
- The [School ERP backend](https://github.com/infintydot/school-erp-backend) running, by default on `http://localhost:3000`
- A platform owner account. The backend README explains how to create the first one.

### Run locally

```bash
git clone https://github.com/infintydot/superadmin-school-erp.git
cd superadmin-school-erp
npm ci
npm run dev
```

Open <http://127.0.0.1:5174/login> and sign in.

Use `127.0.0.1` here and `localhost` for the school portal (`http://localhost:5173`). Cookies are shared between ports on the same hostname, so using different hostnames keeps the two sign-ins separate.

### Environment variables

The defaults work without a `.env` file. To change them, copy `.env.example` to `.env` and restart the dev server.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | Backend that the dev server forwards `/api` and `/health` to. Not used by the production build. |
| `VITE_APP_NAME` | `School ERP · Platform Owner` | App name in the PWA manifest |

Never put backend credentials or other secrets in this app. Vite can expose `VITE_` variables to the browser.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server on `127.0.0.1:5174` |
| `npm run build` | Type-check and build to `dist` |
| `npm run preview` | Serve the built app locally |
| `npm run typecheck` | Check types without building |
| `npm run lint` | Run ESLint |

## Project structure

```text
src/
├── api/                    API client, endpoints and error handling
├── app/                    Routes, sign-in, session handling and providers
├── features/
│   ├── super-admin/        Pages, hooks, services, schemas and types
│   └── OwnerGuidePage.tsx  In-app user guide
└── shared/                 UI components, helpers and shared types
```

Import from `src` with the `@/` alias, for example `@/api/client`.

## Authentication

Sign-in uses cookie sessions managed by the backend, and requests are sent with `credentials: 'include'`. The app does not store tokens in the browser. Accounts without the `SUPER_ADMIN` role are signed out immediately.

## Deployment

1. Run `npm ci` and `npm run build`.
2. Serve `dist` over HTTPS on its own origin, separate from the school portal.
3. Forward `/api` and `/health` on that origin to the backend. The app calls these as relative paths.
4. Serve `index.html` for all other routes that don't match a file.
5. Add the origin to `CORS_ORIGINS` in the backend and restart it.
6. Keep session cookies host-only, so they are not shared with the school portal.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| "Unable to reach the server", or API requests fail | The backend is running and `VITE_API_PROXY_TARGET` points to it |
| Sign-in is rejected because of the origin | `CORS_ORIGINS` in the backend includes `http://127.0.0.1:5174`. Restart the backend after changing it. |
| "This account belongs to a school" | The account is not a platform owner. Use the school portal instead. |
| Port 5174 is already in use | Stop the other process. The dev server does not switch ports. |
