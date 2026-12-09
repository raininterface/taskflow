# Defect register

| ID | Severity | Found by | Title | Status |
|---|---|---|---|---|
| DEF-001 | mineur | S-11 (first execution) | Search treats % and _ as LIKE wildcards | Fixed |
| DEF-002 | majeur | E-12 (first execution) | Focus not restored after closing the task overlay on narrow viewports | Fixed |
| DEF-003 | mineur | P-03 smoke (first execution, test-tooling defect) | k6 sessions lost between iterations | Fixed |
| DEF-004 | mineur | P-01 (first full campaign: 99% failures) | Login rejected with 403 when a session cookie is already present | Fixed |
| DEF-005 | mineur | Manual responsive inspection at 390 px (scrollWidth 584 > 390) | Global horizontal scroll on the mobile Board | Fixed |

### DEF-001 — Search treats % and _ as LIKE wildcards

GET /tasks?search=% returned every accessible task: Prisma `contains` forwards % and _ to the SQL LIKE pattern. Membership scoping was not affected (no data of other projects leaked).

**Resolution:** Wildcards and backslash are escaped in apps/api/src/modules/tasks/filters.ts (escapeLike). S-11 now asserts that '%', '_' and '\' match nothing.

### DEF-002 — Focus not restored after closing the task overlay on narrow viewports

On viewports < 1280 px the detail opens as a Radix dialog; closing it left the focus on <body> instead of returning to the card/row link, breaking keyboard flow.

**Resolution:** TaskPanel handles onCloseAutoFocus and focuses the opener ([data-task-link]). E-12 asserts focus restoration.

### DEF-003 — k6 sessions lost between iterations

k6 resets the cookie jar every iteration, so 99.9% of requests returned 401 after the setup iteration.

**Resolution:** `noCookiesReset: true` in tests/performance/taskflow.k6.js. Not a product defect.

### DEF-004 — Login rejected with 403 when a session cookie is already present

csrfProtection required X-CSRF-Token on every authenticated mutation, including POST /auth/login. A client that still held a session cookie (second tab, expired UI state, k6 VU) could not sign in again; the web client sends no CSRF token for login.

**Resolution:** /auth/login and /auth/register are exempt from the token check (Origin verification still applies, S-07 covers a foreign Origin on login). Regression covered by P-01 and S-07.

### DEF-005 — Global horizontal scroll on the mobile Board

Screen-reader-only text inside the horizontally scrollable board escaped the scroll container (absolute positioning without a positioned ancestor), widening the page.

**Resolution:** The board grid is now `relative`. Regression test: mobile board has no global horizontal overflow (tests/e2e/mobile.spec.ts).
