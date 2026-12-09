# Quality report

Generated 2026-12-09T13:10:17.644Z from real artifacts — commit `159e071` (+uncommitted changes).

## Decision: **GO**

Rules: all critical cases passed, no open blocker, line coverage >= 90 %, branch coverage >= 80 % (business-logic scope), performance cases within thresholds.

| Gate | Result |
|---|---|
| Critical cases not passed | 0 |
| Open blocking defects | 0 |
| Line coverage (scope) | 98.48 % |
| Branch coverage (scope) | 93 % |
| Performance cases failing | 0 |

## Execution summary

| Category | Cases | Passed | Failed | Not run |
|---|---|---|---|---|
| Unit | 14 | 14 | 0 | 0 |
| Integration | 12 | 12 | 0 | 0 |
| End-to-end | 12 | 12 | 0 | 0 |
| Performance | 10 | 10 | 0 | 0 |
| Security | 12 | 12 | 0 | 0 |
| **Total** | 60 | 60 | 0 | 0 |

## Coverage (business-logic scope: shared domain/schemas, API modules, middleware, config)

| Metric | Covered | Total | % |
|---|---|---|---|
| lines | 391 | 397 | 98.48 |
| statements | 461 | 471 | 97.87 |
| functions | 98 | 99 | 98.98 |
| branches | 226 | 243 | 93 |

## Performance (k6)

Environment: 12 vCPU, 7792 MB RAM, Linux 6.18.33.2-microsoft-standard-WSL2, Node v26.7.0, k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64). Dataset: 10,000 tasks, 25 users, 5 projects. Campaign settings in `tests/performance/taskflow.k6.js`.

| Case | Requests | p95 all (ms) | p95 read | p95 write | p95 login | Failed rate | Checks |
|---|---|---|---|---|---|---|---|
| P-01 | 2741 | 106.4 | n/a | n/a | 106.4 | 0.00% | 100.00% |
| P-02 | 2837 | 101.9 | 102.3 | n/a | n/a | 0.00% | 100.00% |
| P-03 | 2644 | 120.4 | 120.9 | n/a | n/a | 0.00% | 100.00% |
| P-04 | 2702 | 110.3 | 110.9 | n/a | n/a | 0.00% | 100.00% |
| P-05 | 2995 | 81.9 | 83.0 | n/a | n/a | 0.00% | 100.00% |
| P-06 | 2891 | 94.9 | 95.4 | n/a | n/a | 0.00% | 100.00% |
| P-07 | 2907 | 123.4 | n/a | 123.6 | n/a | 0.00% | 100.00% |
| P-08 | 2812 | 108.5 | n/a | 108.7 | n/a | 0.00% | 100.00% |
| P-09 | 5408 | 67.6 | n/a | 72.4 | n/a | 0.00% | 100.00% |
| P-10 | 11182 | 103.2 | 102.1 | 105.3 | n/a | 0.00% | 100.00% |

## Requirements coverage

- AUTH-01: 6/6 passed (U-01, U-02, U-03, I-01, I-02, E-01)
- AUTH-02: 5/5 passed (E-02, E-03, P-01, S-08, S-12)
- AUTH-03: 1/1 passed (I-03)
- TASK-01: 10/10 passed (U-04, U-05, U-06, U-14, I-08, E-06, E-11, P-03, P-07, P-10)
- TASK-02: 7/7 passed (U-07, U-08, U-09, I-09, E-08, E-09, P-08)
- PROJ-01: 5/5 passed (I-04, I-05, I-12, E-04, P-02)
- TEAM-01: 5/5 passed (U-13, I-06, E-05, S-04, S-06)
- TEAM-02: 4/4 passed (I-07, E-07, P-09, S-05)
- SEARCH-01: 5/5 passed (U-12, I-10, E-10, P-04, P-05)
- DASH-01: 4/4 passed (U-10, U-11, I-11, P-06)
- UX-01: 1/1 passed (E-12)
- SEC-01: 7/7 passed (S-01, S-02, S-03, S-07, S-09, S-10, S-11)
- QA-01: covered by catalog

## Defects

- DEF-001 (mineur, Fixed): Search treats % and _ as LIKE wildcards
- DEF-002 (majeur, Fixed): Focus not restored after closing the task overlay on narrow viewports
- DEF-003 (mineur, Fixed): k6 sessions lost between iterations
- DEF-004 (mineur, Fixed): Login rejected with 403 when a session cookie is already present
- DEF-005 (mineur, Fixed): Global horizontal scroll on the mobile Board

See [defect-register.md](defect-register.md), [traceability.md](traceability.md), [test-cases.md](test-cases.md), [known-limitations.md](known-limitations.md).
