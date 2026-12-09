# Architecture technique

Monolithe modulaire TypeScript (monorepo pnpm).

```
apps/web        React + Vite (SPA), proxy /api -> API en dev (même origine)
apps/api        Express 5 : routes -> validation (Zod) -> service -> Prisma/PostgreSQL
packages/shared contrats : schémas Zod, DTO, règles métier pures (retard, échéance proche, matrice de permissions)
tests/          unit, integration, security, e2e (Playwright), performance (k6), fixtures
```

## Décisions

| Sujet | Décision |
|---|---|
| App factory | `createApp({db, config, clock})` ne fait pas `listen` : Supertest monte l'app directement. |
| Horloge | `Clock` injectée ; `FIXED_NOW` (uniquement `NODE_ENV=test`) fige la date pour E2E. Jour courant = Europe/Paris. |
| Sessions | Jeton opaque 32 octets, hash SHA-256 en base, cookie HttpOnly / SameSite=Lax / Secure en production, Max-Age 7 j, expiration glissante renouvelée au plus une fois par 24 h. |
| CSRF | Jeton lié à la session (`GET /auth/csrf`) exigé en en-tête sur toute mutation authentifiée ; en-tête `Origin` comparé à `WEB_ORIGIN` quand présent. |
| Mots de passe | Argon2id, 12–128 caractères, jamais journalisés. Vérification à temps constant pour comptes inconnus (hash factice). |
| Rate limiting | `express-rate-limit` sur login et inscription (défaut 10/min/IP, configurable par env pour la campagne k6). |
| Autorisation | Backend source de vérité. 404 pour ressource invisible, 403 pour action interdite à un membre. Toutes les requêtes sont filtrées par appartenance. |
| Invariants | Transactions Serializable pour changement de rôle / retrait de membre (dernier admin, désaffectation) ; l'assigné est revérifié dans la transaction de mise à jour de tâche. |
| Activité | `ActivityEvent` créé dans la même transaction, seulement si le champ change réellement. |
| Clé de tâche | `PREFIX-n` ; compteur par projet incrémenté dans la transaction de création. |
| Couche repository | Les appels Prisma restent dans les routes/services par module (pas de couche supplémentaire) : choix de simplicité documenté. |
| Frontend | TanStack Query = état serveur ; filtres dans l'URL ; mises à jour optimistes avec rollback ; détail de tâche routé (`/tasks/:id`) avec `location.state.background` pour conserver la vue et les filtres. |
| Drag and drop | dnd-kit (souris + tactile) ; alternative clavier/tactile : menu de statut sur chaque carte et ligne. |
| Motion | CSS pour menus/popovers/drawer, Motion pour le layout des cartes ; `prefers-reduced-motion` respecté ; aucune animation sur la palette (raccourci clavier fréquent). |

## Résolution de conflits (références)

- Le sujet impose « organiser par projet, catégorie ou étiquette » : les étiquettes sont des chaînes sur les tâches (spécification).
- L'aperçu montre un champ « Workspace » : traité comme libellé de fil d'Ariane, pas comme multi-workspace (hors périmètre).
- Les fichiers de référence se trouvaient à la racine ; déplacés dans `references/` comme indiqué dans la consigne.
