# Plan de test

## Stratégie

Cinq catégories, 60 cas distincts (objectif du sujet : 4 catégories × 10 minimum) : 14 unitaires, 12 intégration, 12 E2E, 10 performance, 12 sécurité. Chaque cas porte un identifiant, une exigence, une criticité et une fiche (`test-cases.md`, `test-cases.csv`). Les fiches sont générées par `pnpm quality:report` à partir des artefacts d'exécution réels ; sans artefact, le statut reste `NOT_RUN`.

| Catégorie | Outil | Isolation et preuve |
|---|---|---|
| Unitaires | Vitest | Fonctions pures de `packages/shared`, sans I/O ; JUnit versionné dans `docs/evidence/execution/junit/vitest.xml` |
| Intégration | Vitest + Supertest | API réelle + PostgreSQL de test migrée ; TRUNCATE + fixtures avant chaque test ; JUnit |
| Sécurité | Vitest + Supertest | Sessions réelles de 4 rôles ; assertions négatives + état DB inchangé ; JUnit |
| E2E | Playwright | Application complète, base de test, horloge figée, 1 worker ; rapport HTML, traces/captures en échec, JUnit |
| Performance | k6 | Base dédiée (10 000 tâches + 1 000 tâches réservées aux VU), API dédiée ; export JSON par scénario |

## Données et fixtures

Alice (admin projet A), Bob (membre A), Charlie (admin projet B), Dana (extérieure) ; tâches TODO/IN_PROGRESS/DONE avec échéances hier / aujourd'hui / J+7 / J+8 / sans date ; mots de passe synthétiques. Horloge 2026-12-09 Europe/Paris (`NOW` dans `tests/fixtures`). Aucun `sleep` arbitraire : assertions auto-waiting Playwright, `expect.poll` pour l'état DB.

## Périmètre de couverture (déclaré)

Logique métier : `packages/shared/src`, `apps/api/src/modules`, `apps/api/src/middleware`, `apps/api/src/config`. Exclus : code généré Prisma, bootstrap serveur, composants React (couverts par E2E, non mesurés en lignes). Seuils : ≥ 90 % lignes, ≥ 80 % branches (v8, `pnpm coverage`).

## Seuils de performance

Lecture p95 ≤ 500 ms, écriture p95 ≤ 800 ms, login p95 ≤ 1000 ms, erreurs inattendues < 1 %, checks fonctionnels > 99 %. 20 VU (10 VU pour P-10), warm-up 10 s, mesure 30 s (P-10 : 5 min). P-01 : limite de login relevée à 100000/min **uniquement** pour la campagne (comptes distincts depuis une même IP) ; la limitation reste testée en S-12. P-07 vérifie en base que le nombre de lignes créées égale le compteur k6.

## Critères de sortie (quality gate)

Tous les cas critiques passés, aucun défaut bloquant ouvert, seuils de couverture atteints, scénarios de performance dans les seuils. Décision GO/NO-GO calculée dans `quality-report.md`.

## Procédure d'exécution

`pnpm db:up` puis `pnpm coverage` (unit+intégration+sécurité), `pnpm test:e2e`, `pnpm test:perf`, `pnpm quality:report`. CI : `.github/workflows/ci.yml` (lint, typecheck, build, coverage, E2E, smoke perf, artefacts conservés même en échec) et `performance.yml` (campagne complète, déclenchement manuel ou release).
