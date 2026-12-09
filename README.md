# TaskFlow

Mini-application collaborative de gestion de tâches (projet M1-DEV1, qualité et tests logiciels). UI en anglais, documentation pédagogique en français.

- Frontend : React, Vite, TypeScript strict, Tailwind, Radix UI, Motion, dnd-kit, TanStack Query, React Hook Form, Zod.
- Backend : Node.js, Express 5, Prisma 7, PostgreSQL 17, Argon2id.
- Tests : Vitest, Supertest, Playwright, k6. CI : GitHub Actions.

**Dossier de rendu (livrables, preuves, résultats) : [`docs/rendu.md`](docs/rendu.md).**

## Prérequis

Node.js >= 22, pnpm >= 11, Docker (PostgreSQL de dev/test/perf), k6 (tests de performance, `brew install k6` ou binaire GitHub).

## Installation

```bash
pnpm install --frozen-lockfile
cp .env.example .env          # uniquement des valeurs de placeholder
pnpm db:up                    # PostgreSQL dev (5433), test (5434), perf (5435)
pnpm --filter @taskflow/api db:generate
pnpm db:migrate               # migrations sur la base de dev
pnpm db:seed                  # données de démonstration synthétiques
pnpm dev                      # API http://localhost:3001 + web http://localhost:5173
```

Comptes de démonstration (mot de passe `demo-password-1234`) : `alice@taskflow.test` (admin), `bob@taskflow.test`, `charlie@taskflow.test`, `dana@taskflow.test`.

## Vérifications

| Commande | Rôle |
|---|---|
| `pnpm lint` / `pnpm typecheck` / `pnpm build` | Analyse statique et build de production |
| `pnpm test:unit` | 14 cas unitaires (Vitest) |
| `pnpm test:integration` | 12 cas d'intégration (Supertest + PostgreSQL réel) |
| `pnpm test:security` | 12 cas de sécurité |
| `pnpm test:e2e` | 12 cas E2E (20 tests Playwright) (Chromium desktop + mobile) ; installer le navigateur : `pnpm exec playwright install chromium` |
| `pnpm test:perf:smoke` / `pnpm test:perf` | k6 : smoke (4 scénarios courts) / campagne complète P-01..P-10 (~15 min) |
| `pnpm coverage` | Unit + intégration + sécurité avec seuils 90 % lignes / 80 % branches |
| `pnpm quality:report` | Génère `docs/test-cases.*`, `docs/traceability.md`, `docs/quality-report.md` et copie les preuves dans `docs/evidence/execution/`, à partir des résultats réels |

Les bases de test et de perf sont isolées (ports et identifiants distincts) ; la configuration refuse une `DATABASE_URL_TEST` identique à la base de dev.

## Documentation

`docs/` : [**rendu**](docs/rendu.md) · [product](docs/product.md) · [design](docs/design.md) · [architecture](docs/architecture.md) · [modèle de données](docs/database.md) · [installation](docs/installation.md) · [OpenAPI](docs/openapi.yaml) · [plan de test](docs/test-plan.md) · [fiches de test](docs/test-cases.md) · [traçabilité](docs/traceability.md) · [anomalies](docs/defect-register.md) · [rapport qualité](docs/quality-report.md) · [limites connues](docs/known-limitations.md).

Sources de référence : `references/` (sujet, spécification, maquette HTML, aperçu).
