<div align="center">
  <img src="assets/cover.svg" alt="Project Finance, Contracts & Profit-Sharing Platform cover" width="100%" />

  # Project Finance, Contracts & Profit-Sharing Platform

  **Role-based financial operations across projects, contracts, cash flow, documents, and reporting.**

  [English](README.md) · [فارسی](README.fa.md) · [العربية](README.ar.md)

  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge) ![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge) ![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge) ![Status](https://img.shields.io/badge/Status-Portfolio%20implementation-0F766E?style=for-the-badge)
</div>

## ✨ Overview

Full-stack financial operations system for projects, customers, contracts, revenues, expenses, payments, profit sharing, reports, documents, role-based access, and audit logs.

This repository is presented as a **full-stack business application** for a company engineering portfolio. The documentation separates implemented behavior from production recommendations so reviewers can quickly understand the scope.

## 🚀 Key capabilities

- JWT authentication and role-based access
- Customer, project, and contract management
- Revenue, expense, and payment workflows
- Profit-sharing configuration by project
- Dashboards, reports, bank cards, and document uploads
- Activity logging and client-error reporting

## 🧭 Architecture

<img src="assets/architecture.svg" alt="Conceptual architecture" width="100%" />

## 🧰 Technology stack

**React 19, TypeScript, Vite 6, Tailwind CSS 4, Motion, Lucide Icons, Express, Recharts, Sequelize, MySQL, SQLite, JWT, Google Gemini SDK**

## 📁 Repository structure

```text
├── assets/
├── backend/
├── src/
├── .env.example
├── .gitignore
├── database_schema.sql
├── index.html
├── metadata.json
├── package-lock.json
├── package.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

## ▶️ Run locally

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer

```bash
git clone <repository-url>
cd project-finance-contracts-platform
npm install
cp .env.example .env
npm run dev
```

> For frontend-only demonstrations, the environment file can remain unused. Never commit real secrets.

## 🔐 Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | HTTP server port |
| `DB_DIALECT` | Database dialect (mysql or sqlite) |
| `DB_HOST` | Database host |
| `DB_PORT` | Database port |
| `DB_NAME` | Database name |
| `DB_USER` | Database user |
| `DB_PASS` | Database password |
| `DB_PASSWORD` | Alternative database password variable |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | JWT lifetime |

## 📜 Available scripts

| Command | Action |
|---|---|
| `npm run dev` | `node backend/server.js` |
| `npm run build` | `vite build && esbuild backend/server.js --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs` |
| `npm run start` | `node dist/server.cjs` |
| `npm run clean` | `rm -rf dist server.js` |
| `npm run lint` | `tsc --noEmit` |

## 🔌 API surface

- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/users`
- `POST /api/users`
- `DELETE /api/users/:id`
- `GET /api/customers`
- `POST /api/customers`
- `PUT /api/customers/:id`
- `DELETE /api/customers/:id`
- `GET /api/projects`
- `POST /api/projects`
- `PUT /api/projects/:id`
- `DELETE /api/projects/:id`
- `GET /api/contracts`
- `GET /api/projects/:projectId/contracts`
- `POST /api/contracts`
- `POST /api/projects/:projectId/contracts/annexes`
- `GET /api/revenues`
- `POST /api/revenues`
- `DELETE /api/revenues/:id`
- `PUT /api/revenues/:id`
- `GET /api/expenses`

## 🧪 Current repository profile

| Item | Value |
|---|---|
| Source files | 28 |
| Code files | 19 |
| Approximate code lines | 8,210 |
| Application type | Full-stack business application |
| Documentation languages | English, Persian, Arabic |

## 🛡️ Security and production note

Demo users and seed data are intended for local evaluation only. Before production, enforce strong credential provisioning, remove demo accounts, use a secrets manager, harden authorization, validate uploads, add migrations/backups, tests, and audit retention policies.

Sensitive values have been removed or replaced with safe placeholders in this GitHub-ready package. Review `SECURITY.md` before publication.

## 🗺️ Recommended next steps

1. Add automated unit, integration, and end-to-end tests.
2. Add CI for type checking, build verification, and dependency review.
3. Document deployment, monitoring, backup, and rollback procedures.
4. Replace demo data and simulated integrations with governed services.
5. Add the organization’s approved license and branding information.

## 📄 License

No open-source license has been selected in this package. See `LICENSE-NOTICE.md` before making the repository public.
