# Installation et configuration

Voir le README pour la procédure pas à pas. Variables (`.env.example`) :

| Variable | Défaut | Rôle |
|---|---|---|
| `DATABASE_URL` | `postgresql://taskflow:…@localhost:5433/taskflow_dev` | Base de dev/production (obligatoire en production). |
| `DATABASE_URL_TEST` | `…:5434/taskflow_test` | Base des tests ; la config refuse la valeur de `DATABASE_URL`. |
| `DATABASE_URL_PERF` | `…:5435/taskflow_perf` | Base dédiée aux campagnes k6 (réinitialisée par le runner). |
| `API_PORT` | 3001 | Port de l'API. |
| `WEB_ORIGIN` | `http://localhost:5173` | Origine autorisée (CSRF/Origin). |
| `NODE_ENV` | development | `production` active les cookies `Secure`. |
| `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_WINDOW_MS` | 10 / 10 / 60000 | Limitation des tentatives. |
| `FIXED_NOW` | — | Horloge figée, effective uniquement si `NODE_ENV=test`. |

Aucun secret réel n'est versionné ; les mots de passe de `compose.yaml` et des fixtures sont synthétiques et réservés au développement/test.

Production : placer l'API et le web derrière le même hôte (reverse proxy TLS) ; ne jamais lancer `test-db-reset`/seed de test sur une base de production.
