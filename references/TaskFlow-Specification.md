# TaskFlow — Spécification produit, design et qualité

Version 1.0 — 9 décembre 2026. Document de cadrage à transmettre à Claude Code. Les écrans et données de démonstration sont fictifs. Aucun test n’a encore été exécuté et aucun résultat qualité n’est acquis.

## 1. Objectif et périmètre

Concevoir une mini-application web collaborative de gestion de tâches conforme au sujet `Projet_M1-DEV1_TaskFlow.pdf`, en privilégiant la qualité de l’infrastructure de tests. Produit desktop-first, responsive, visuellement inspiré d’Interfere, sans reproduction de son logo. Nom imposé : TaskFlow. Interface en anglais, livrables pédagogiques en français, code et identifiants en anglais.

### Exigences traçables

| ID | Exigence / critère d’acceptation |
|---|---|
| AUTH-01 | Inscription nom/email/mot de passe ; email valide et unique, mot de passe >= 12 caractères, validation serveur et client. |
| AUTH-02 | Connexion et session persistante, erreurs explicites non discriminantes, routes privées protégées, déconnexion invalidant la session. |
| AUTH-03 | Consultation et modification du nom et de l’email du profil ; contrôle d’unicité. |
| TASK-01 | Créer, lire, modifier, supprimer une tâche ; titre obligatoire, description facultative, statut, priorité, échéance, confirmation avant suppression. |
| TASK-02 | Statuts TODO/IN_PROGRESS/DONE ; date de dernière modification ; retards visibles. |
| PROJ-01 | CRUD des projets : nom, description, échéance optionnelle ; tâches associées. |
| TEAM-01 | Ajouter un utilisateur existant par email ; rôles ADMIN/MEMBER par projet ; autorisations serveur. |
| TEAM-02 | Affecter/désaffecter une tâche uniquement à un membre du projet. |
| SEARCH-01 | Recherche insensible à la casse sur le titre ; filtres combinables par statut, priorité, projet, responsable et échéance ; état vide. |
| DASH-01 | Comptages par statut, retards, échéances proches ; mise à jour après mutation. |
| UX-01 | Navigation claire, responsive, états vides/erreurs/loading et feedback ; clavier, réduction des animations. |
| SEC-01 | Isolation des projets, protection des sessions, validation des données, pas de secrets versionnés. |
| QA-01 | Au moins quatre catégories de 10 cas chacune ; cible proposée : cinq catégories, 60 cas distincts, preuves et fiches. |

### Périmètre de livraison

Obligatoire : auth, profil, projets, membres, permissions, tâches, dashboard, recherche/filtres, responsive et erreurs. Différenciants limités : vues Board/List, drag & drop de statut, détail latéral, command palette, micro-interactions et historique d’activité minimal (création, changement de statut, priorité, affectation). Les étiquettes sont des chaînes optionnelles sur les tâches ; pas de gestionnaire d’étiquettes dédié. L’ajout de membres se fait sur des comptes déjà inscrits, sans service d’invitation email. Hors scope : sous-tâches, calendrier, Gantt, pièces jointes, commentaires, chat, intégrations Git, temps réel, IA, abonnement, multi-workspace, notifications externes, thème clair. Les fonctionnalités hors scope aperçues dans d’anciennes images générées ne font pas partie du produit.

## 2. Identité et design system

### Identité

Logo Path : matrice 3×3 `001/010/100`, trois pixels actifs en diagonale montante. Monochrome par défaut. Ne pas modifier le priority system : Low `000/010/000`, Normal `010/111/010`, High `111/111/111`. Pixels inactifs visibles en gris discret ; actifs blancs. Pas de triangles, barres de signal, dégradés ou contours de pixels irréguliers. SVG déterministes (viewBox 0 0 15 15, 3×3 cellules de 3 unités espacées de 2 ; petit rayon 0.3 pour logo, carré pour priorités). Tailles : favicon 16, priorité 14–16, rail 20, wordmark 24, empty state 40. Couleur contextuelle possible pour les projets, pas pour changer les significations des priorités. Navigation Lucide ; icônes de statut pixel 5×5 (anneau ouvert, progression partielle, check). Libellé et accessible name obligatoires ; la couleur seule ne véhicule pas l’information. Loader : animation des 3 pixels actifs du logo, statique avec reduced motion.

### Tokens CSS

| Token | Valeur |
|---|---|
| canvas | #0C0C0C |
| shell / rail | #21191C |
| surface | #121212 |
| surface-raised | #191919 |
| surface-hover | #222222 |
| surface-selected | #292929 |
| border-subtle | #292929 |
| border-strong | #3C3C3C |
| text-primary | #E8E8E8 |
| text-secondary | #A3A3A3 |
| text-muted | #858585 |
| pixel-inactive | #363636 |
| focus | #7498D9 |
| status-todo | #A3A3A3 |
| status-progress | #7498D9 |
| status-done | #79A58B |
| warning | #D5A45C |
| danger | #CD7070 |
| primary-action | #E8E8E8 (text #121212) |

Typographie Geist Sans, fallback system-ui ; Geist Mono pour identifiants seulement. 11px metadata secondaire, 12px labels, 13–14px UI, 15–16px titres de tâches, 22–26px titre d’écran, line-height 1.45. Font weights 400/500/600. Espacements 4/8/12/16/20/24/32. Rayons 4/6/8/12 ; pas de pillule systématique. Borders 1px. Ombre réservée aux popovers. Contraste WCAG AA cible, mesurer en implémentation ; les petites icônes décoratives et bordures ne remplacent jamais le texte ou le focus.

### Composants

Button primary/secondary/ghost/destructive ; IconButton avec tooltip/accessible name ; Input/Search/Textarea, Select/Combobox, DatePicker, Checkbox ; Dialog/AlertDialog, Popover/Menu, Tooltip, Tabs/SegmentedControl ; Avatar (initiales), PixelMark, PriorityIcon, StatusIcon ; TaskCard, TaskRow, ProjectMarker, FilterBar, EmptyState, Skeleton, Toast, ActivityEvent, ErrorState. Tous : default/hover/focus-visible/pressed/disabled/loading/error selon pertinence. Focus 2px contrasté. Boutons icônes 32–36px desktop, cibles >=44px mobile. Menus Radix ou équivalent accessible. Pas de gradient marketing, de glassmorphism, de graphes décoratifs ni de textes inutiles.

## 3. App shell et maquettes

Référence 1440×810, ratio 16:9. Canvas noir, marge extérieure 6px, rail 64px, surface principale avec border et radius 10px. Rail teinté bordeaux très discret, logo en haut, navigation en dessous, projets épinglés, settings + avatar en bas. Version étendue 220px avec libellés, préférence locale. Header global 48px, breadcrumb à gauche, actions à droite. Contenu padding 20px ; topbar persistante. Scroll interne au contenu, pas de scroll horizontal global.

| Écran | Layout et comportement |
|---|---|
| Sign in / Sign up | Écran indépendant, formulaire centré 360–400px, logo Path, labels persistants, état d’erreur inline, bouton unique. Pas de hero marketing. |
| Overview | 3 compteurs status + retards/échéances proches ; progression globale ; liste des tâches à échéance et projets actifs. Priorité au travail actionnable, pas aux charts décoratifs. |
| My tasks | Vue List par défaut, filtrage assignee=me, recherche et filtres, regroupement par statut. |
| All tasks | Vue List/Board ; données des projets accessibles uniquement, filtres combinables et partageables par query params. |
| Projects | Liste compacte des projets, membres et progression, bouton New project ; création/modification via dialog ; détail ouvre Board/List avec filtres propres au projet. |
| Project board | 3 colonnes TODO/IN_PROGRESS/DONE, titres + compteurs ; cartes compactes 100–112px, id, titre (2 lignes max), priorité pixel, échéance, avatar. Plus/Add task par colonne. Scroll vertical indépendant si nécessaire. |
| Project list | Lignes 44–52px, groupes par statut, titre/id, priorité, échéance, responsable ; même source de données et mêmes filtres que Board. |
| Task detail | Route adressable /tasks/:id ; ouverture depuis Board/List dans un panneau droit 420–480px si viewport le permet, fond de travail préservé ; titre, description, propriétés, activité. Édition via controls, bouton delete avec confirmation. Fermeture restaure focus et filtres. |
| Team | Sélecteur de projet, liste membres, rôle, ajout par email, changement de rôle et retrait réservés admins. |
| Settings | Profil, email, préférences locales (rail, vue par défaut), logout. Pas de faux paramètres. |

Responsive : >=1280px rail + panneau droit possible ; 1024–1279px rail compact et détail overlay ; 768–1023px board scroll horizontal local (colonnes min 260px), liste compacte ; <768px rail remplacé par barre de navigation mobile et menu projet, détail plein écran, filtres dans un drawer, vue liste par défaut ; drag & drop jamais seul moyen de changer un statut. Formulaires labels visibles, erreurs proches des champs, focus restauré après fermeture, tab order logique. Les captures de référence HTML montrent un état statique, pas une app fonctionnelle.

## 4. Interaction et motion

- Création : New task et Add task ouvrent le même composer avec projet/statut préremplis. Validation inline ; submit désactivé pendant la requête ; focus titre ; en succès fermeture, ajout, toast et actualisation dashboard. En échec conserver saisie.
- Détail : propriété modifiable depuis un popover ; description et titre via édition explicite/save. Sélection affichée, pas de navigation destructrice. URL/back du navigateur cohérents.
- Board : drag & drop change uniquement le statut ; pas de persistance d’ordre manuel (tri stable par date/id). Mise à jour optimiste + rollback/refetch sur erreur ; option menu status accessible clavier et tactile. Pending mutation par tâche pour éviter les courses.
- Filtres : AND entre familles, OR au sein d’une famille si multisélection ; recherche trim/casse insensible, debounce 150ms ; reset visible, résultat vide avec Clear filters. Query params, changement projet réinitialise filtre assignee invalide.
- Command palette : Cmd/Ctrl+K, recherche de tâches accessibles, navigation, New task ; Escape ferme ; flèches/Enter, aucun raccourci global pendant la saisie sauf ouverture de palette si pertinent.
- Suppression : confirmation destructive avec nom de l’entité ; projet avec tâches affiche impact ; suppression seulement après confirmation et succès serveur. Aucun undo factice.
- Feedback : loading initial skeleton, refetch discret, erreur récupérable + Retry, messages 401/403/404/409/422 adaptés, toast annoncé aria-live.

Motion tokens : hover 100ms, press 100ms (scale .98), menus 140ms (opacity + 4px), palette 170ms, rail 200ms, drawer 220ms, changement de statut 180ms, layout spring courte (Motion), check 200ms. Aucune animation d’entrée sur chaque carte au chargement ; pas de délais artificiels. `prefers-reduced-motion` annule les mouvements non essentiels ; tests E2E utilisent reducedMotion et assertions auto-waiting, jamais des sleeps arbitraires. Clavier, focus, touch et erreurs sont des critères de qualité, pas de décoration.

## 5. Règles métier

Utilisateurs : email trim + lower-case unique en base ; hash Argon2id ; mot de passe 12–128 caractères, jamais loggé. Sessions opaques stockées en DB (token hashé), cookie HttpOnly/SameSite=Lax/Secure en HTTPS, renouvellement à la connexion, invalidation serveur à la déconnexion ; persistance via cookie Max-Age 7 jours et expiration glissante au plus toutes les 24h (limite et comportement documentés). Vérifier Origin et token CSRF pour mutations authentifiées ; mêmes origine en production et proxy Vite en dev. Rate limiting login/registration, erreurs génériques login.

Projet : créateur automatiquement ADMIN ; tous les membres peuvent lire et modifier les tâches du projet, seuls ADMIN gèrent projet et membres. Un utilisateur extérieur ne peut ni lister ni lire ni modifier ; réponse 404 pour identifiant de ressource invisible, 403 pour action interdite à un membre. Un dernier admin ne peut quitter/être rétrogradé. Retirer un membre désaffecte ses tâches dans une transaction. Suppression projet réservée admin, cascade explicite sur tâches/membres/activité. Pas d’accès global implicite.

Tâche : projet obligatoire ; titre trim 1–120 chars ; description <=5000 ; priorité LOW/NORMAL/HIGH (NORMAL par défaut) ; statut TODO/IN_PROGRESS/DONE (TODO par défaut) ; échéance optionnelle date-only ISO YYYY-MM-DD ; labels 0–5, 1–24 chars, normalisés et uniques ; assignee nullable, membre du projet ; updatedAt serveur. Retard si dueDate < date courante Europe/Paris et status != DONE ; échéance proche aujourd’hui à J+7 inclus, exclut DONE. Aucune règle interdisant dates passées : elles sont utiles pour retards. Horloge injectable pour tests. Compteurs dashboard sur tous projets accessibles, indépendants du filtre d’une page ; statuts et retards calculés par la même logique serveur. ActivityEvent créé transactionnellement lors des changements réels de statut/priorité/affectation ; pas d’événement sur no-op. Pas de commentaires en V1.

## 6. Architecture technique

Monorepo pnpm, TypeScript strict. `apps/web`: React, Vite, React Router, Tailwind, Radix, Motion, dnd-kit, TanStack Query, React Hook Form, Zod. `apps/api`: Node.js LTS, Express, Prisma/PostgreSQL, Zod, Argon2id. `packages/shared`: contrats DTO/schemas et types sans dépendance DB. Docker Compose PostgreSQL dev et test isolés (ports/URLs distincts), healthchecks et migrations. Versions compatibles verrouillées dans lockfile ; ne pas supposer de numéro de version sans vérifier. Pas de microservices, Redis, Next.js ou Kubernetes.

```text
taskflow/
  apps/web/src/{app,components,features,lib,styles}/
  apps/api/src/{app,config,modules,middleware,db}/
  apps/api/prisma/{schema.prisma,migrations,seed.ts}
  packages/shared/src/
  tests/{unit,integration,e2e,security,performance,fixtures}/
  docs/{product.md,design.md,architecture.md,openapi.yaml,test-plan.md,test-cases.csv,quality-report.md}
  scripts/{test-db-reset,report-quality}/
  .github/workflows/{ci.yml,performance.yml}
  compose.yaml
  .env.example
  pnpm-workspace.yaml
  README.md
```

API Express : route -> validation/auth -> service métier -> repository Prisma. App factory sans listen pour Supertest. Pas de logique métier dans les composants. TanStack Query comme source de server state ; UI state local et URL pour filtres. Error envelope `{error:{code,message,fieldErrors?}}`, pagination listée `page/limit` (max 100), tri déterministe. Toutes les requêtes de ressources sont scoped par membership serveur. Contraintes uniques DB et transactions pour membership/assignee et suppression. En cas de concurrence, sérialiser les mutations membres/affectations concernées ou utiliser transaction serializable et retry borné pour préserver invariants.

Modèle : User(id,name,email,passwordHash,createdAt,updatedAt), Session(id,tokenHash,userId,expiresAt), Project(id,name,description,dueDate,createdAt,updatedAt), ProjectMember(projectId,userId,role,createdAt; unique composite), Task(id,projectId,assigneeId?,title,description?,status,priority,dueDate?,labels[],createdById,createdAt,updatedAt), ActivityEvent(id,taskId,actorId,type,metadata,createdAt). Index sur membership userId, task projectId/status, assigneeId, dueDate ; unique email ; FK et cascade documentées. Date-only en DB de type DATE et sérialisation sans glissement de fuseau.

### REST /api

| Méthode et route | Usage |
|---|---|
| POST /auth/register | 201 ; 409 email existant, 422 invalides |
| POST /auth/login | 200 + session cookie ; 401 invalides ; 429 rate limit |
| POST /auth/logout | 204 + invalidation |
| GET /auth/me | 200 profil ; 401 non connecté |
| GET /auth/csrf | 200 token lié à session pour mutations |
| PATCH /me | 200 profil ; 409/422 |
| GET, POST /projects | 200 liste, 201 création |
| GET, PATCH, DELETE /projects/:id | 200/204 ; admin pour mutation |
| GET, POST /projects/:id/members | 200/201 ; POST admin, email existant |
| PATCH, DELETE /projects/:id/members/:userId | 200/204 ; admin ; 409 dernier admin |
| GET, POST /tasks | 200 liste filtrée, 201 création |
| GET, PATCH, DELETE /tasks/:id | 200/204, règles membership |
| GET /tasks/:id/activity | 200 historique paginé |
| GET /dashboard | 200 agrégats + retards + échéances proches |
| GET /health | 200 service prêt, sans données sensibles |

Statuts transversaux : 400 JSON invalide, 401 session absente/invalide, 403 rôle/CSRF, 404 ressource invisible/inexistante, 409 conflit, 422 validation, 429 throttling. Documenter schémas, exemples, params, sécurité et réponses dans OpenAPI 3.1 ; vérifier cohérence via tests. TLS en déploiement, helmet, limite body, pas de HTML utilisateur injecté, logs sans secrets. .env.example uniquement placeholders ; config refuse DATABASE_URL_TEST identique au dev ; jamais reset prod.

## 7. Infrastructure qualité

Le sujet impose minimum 4 catégories x 10 cas distincts ; retenir les 5 (objectif 60 cas : 14 unitaires, 12 intégration, 12 E2E, 10 performance, 12 sécurité). Les cas ci-dessous sont planifiés, non exécutés. Un ID correspond à un scénario et un résultat attendu spécifique ; ne pas compter les variantes d’un même cas comme catégories artificielles. Les tests de sécurité ont leurs propres IDs et ne sont pas comptés en intégration ; même outil possible.

| Catégorie | Outil | Isolation / preuve |
|---|---|---|
| Unitaires | Vitest + Testing Library si utile | Fonctions pures, horloge fixe, mocks aux frontières ; JUnit et coverage |
| Intégration | Vitest + Supertest | API réelle + PostgreSQL test migrée, reset/fixtures reproductibles ; JUnit |
| E2E | Playwright | App complète et vraie DB de test ; Chromium, viewport desktop + mobile ; HTML, screenshots/traces |
| Performance | k6 | Environnement dédié, seed 10k tâches, scénarios distincts, seuils et JSON |
| Sécurité | Vitest/Supertest + Playwright ciblé | Comptes/rôles distincts et sessions réelles, assertions négatives et état DB ; JUnit/trace |

Fixtures : Alice admin projet A, Bob membre A, Charlie admin projet B, Dana utilisateur extérieur ; tâches TODO/IN_PROGRESS/DONE avec échéances passées/aujourd’hui/J+7/J+8 et labels ; mots de passe de test synthétiques. Seed idempotent, UUID stables si utile, horloge 2026-12-09 Europe/Paris pour scénarios date. Test DB dédiée, reset par suite ou worker isolé ; pas de tests concurrents sur une même DB mutable sans isolation. Pour perf : générer 10k tâches sur plusieurs projets, utilisateurs synthétiques distincts et données de mutation isolées par VU ; ne jamais tester une instance réelle externe.

Cibles proposées : 100% exigences obligatoires tracées ; 100% cas critiques passants ; >=90% lignes et >=80% branches pour logique métier (scope de coverage déclaré, rapport global séparé) ; p95 lecture <=500ms, écriture <=800ms sous charge définie de 20 VUs, taux d’erreurs inattendues <1% ; aucune vulnérabilité critique connue non corrigée. Ce sont des objectifs et non des résultats ; performance dépend du runner, documenter hardware, version et durée. Exécuter un warm-up, distinguer smoke et campagne complète ; ne pas inventer de résultats ni de couverture.

### Catalogue de 60 cas planifiés

Préconditions/données/étapes détaillées à compléter dans les fiches avant exécution. Le tableau constitue le plan et la matrice de traçabilité initiale, pas le cahier de résultats final.

| ID | Exigence | Cas / résultat attendu |
|---|---|---|
| U-01 | AUTH-01 | Email invalide rejeté par schema. |
| U-02 | AUTH-01 | Email avec espaces et majuscules normalisé. |
| U-03 | AUTH-01 | Mot de passe 11 rejeté, 12 accepté, limite 128 vérifiée. |
| U-04 | TASK-01 | Titre blanc rejeté après trim. |
| U-05 | TASK-01 | Limite titre 120 acceptée, 121 rejetée. |
| U-06 | TASK-01 | Valeurs statut/priorité hors enum rejetées. |
| U-07 | TASK-02 | Tâche non terminée échéance hier est en retard. |
| U-08 | TASK-02 | Échéance aujourd’hui non en retard. |
| U-09 | TASK-02 | Tâche DONE ou sans échéance non en retard. |
| U-10 | DASH-01 | Fenêtre échéances proches : J+7 inclus, J+8 exclu. |
| U-11 | DASH-01 | Agrégats des 3 statuts et compteurs corrects sur fixtures. |
| U-12 | SEARCH-01 | Construction des filtres AND/OR et normalisation search. |
| U-13 | TEAM-01 | Matrice de permissions admin/membre/extérieur correcte. |
| U-14 | TASK-01 | Labels normalisés, uniques et limites appliquées. |
| I-01 | AUTH-01 | Inscription persiste utilisateur et hash non égal au mot de passe. |
| I-02 | AUTH-01 | Doublon email normalisé retourne 409, une seule ligne DB. |
| I-03 | AUTH-03 | Modification profil persistée et lisible. |
| I-04 | PROJ-01 | Création projet crée automatiquement membership ADMIN. |
| I-05 | PROJ-01 | Modification projet persistée et consultable. |
| I-06 | TEAM-01 | Ajout membre existant crée membership, doublon 409. |
| I-07 | TEAM-02 | Affectation membre valide persistée. |
| I-08 | TASK-01 | Création tâche avec valeurs par défaut et description absente. |
| I-09 | TASK-02 | Patch de statut modifie updatedAt et crée un événement ; no-op sans nouvel événement. |
| I-10 | SEARCH-01 | Filtres projet/statut/priorité/responsable/échéance + recherche combinés donnent ensemble exact. |
| I-11 | DASH-01 | Agrégats recalculés après mutation et hors projet exclu. |
| I-12 | PROJ-01 | Suppression projet cascade tâches/membres/activité sans orphelins. |
| E-01 | AUTH-01 | Inscription UI valide + accès privé après connexion selon flow. |
| E-02 | AUTH-02 | Identifiants incorrects : message et maintien page login. |
| E-03 | AUTH-02 | Reload conserve session puis logout redirige. |
| E-04 | PROJ-01 | Créer projet, le retrouver dans navigation et Board. |
| E-05 | TEAM-01 | Admin ajoute Bob via email, liste actualisée. |
| E-06 | TASK-01 | Composer crée tâche, affichage dans colonne correcte. |
| E-07 | TEAM-02 | Detail : affecter Bob, sauvegarde et avatar mis à jour. |
| E-08 | TASK-02 | Drag & drop TODO -> IN_PROGRESS, persistance reload. |
| E-09 | TASK-02 | Échec PATCH simulé : rollback visible et message, pas de faux succès. |
| E-10 | SEARCH-01 | Combiner recherche et filtres, résultat vide puis reset. |
| E-11 | TASK-01 | Annuler suppression conserve tâche, confirmer la retire et actualise dashboard. |
| E-12 | UX-01 | Mobile et clavier : ouvrir détail, changer statut sans DnD, focus/restauration corrects. |
| P-01 | AUTH-02 | Login de comptes distincts 20 VUs, p95 <=1000ms et <1% erreurs (rate-limit configuré selon campagne). |
| P-02 | PROJ-01 | GET projets à 20 VUs, p95 <=500ms. |
| P-03 | TASK-01 | GET tâches paginées sur seed 10k, 20 VUs, p95 <=500ms. |
| P-04 | SEARCH-01 | Recherche textuelle 20 VUs sur seed 10k, p95 <=500ms. |
| P-05 | SEARCH-01 | Filtres combinés 20 VUs, p95 <=500ms. |
| P-06 | DASH-01 | Agrégats dashboard 20 VUs, p95 <=500ms. |
| P-07 | TASK-01 | Création tâche concurrente par VU, p95 <=800ms, pas de pertes. |
| P-08 | TASK-02 | PATCH statut sur tâches distinctes, p95 <=800ms. |
| P-09 | TEAM-02 | Affectation sur tâches distinctes, p95 <=800ms, membership intact. |
| P-10 | TASK-01 | Charge mixte 10 VUs, 5 min, p95 lecture <=500ms/écriture <=800ms, erreurs <1%. |
| S-01 | SEC-01 | GET /tasks sans session ->401. |
| S-02 | SEC-01 | Charlie GET tâche A ->404, aucune fuite de données. |
| S-03 | SEC-01 | Charlie PATCH/DELETE tâche A ->404, DB inchangée. |
| S-04 | TEAM-01 | Bob tente d’ajouter/retirer un membre ->403. |
| S-05 | TEAM-02 | Alice affecte tâche A à Charlie non-membre ->422, DB inchangée. |
| S-06 | TEAM-01 | Dernier admin rétrogradé/retiré ->409. |
| S-07 | SEC-01 | Mutation sans token CSRF ou Origin non autorisée ->403. |
| S-08 | AUTH-02 | Rejeu cookie après logout ->401. |
| S-09 | SEC-01 | Production cookie HttpOnly, SameSite et Secure présents ; aucune fuite de hash/token dans DTO. |
| S-10 | SEC-01 | Payload XSS stocké affiché comme texte, aucun script exécuté. |
| S-11 | SEC-01 | Payload injection dans recherche/paramètre ne contourne pas filtre ou membership. |
| S-12 | AUTH-02 | Tentatives login excessives ->429, pas d’énumération via message d’erreur. |

Perf P-02 à P-09 : appliquer également taux d’erreurs inattendues <1%, checks fonctionnels et durée définie (ex. warm-up 10s, mesure 30s après montée en charge), session préauthentifiée hors P-01. P-07 vérifie créations attendues par un contrôle après run, pas simplement statut HTTP. P-01 doit documenter le seuil de rate limiting, ne jamais désactiver la sécurité dans l’environnement de production. Tests critiques : auth/session, permissions, membership, CRUD et intégrité des données.

### Fiche de test (une par ID)

`ID | Catégorie | Requirement ID | Objectif | Criticité | Préconditions | Données | Étapes | Résultat attendu | Résultat obtenu | Statut | Preuve | Commit SHA | Run ID | Date | Anomalie éventuelle`.

Exemple E-09 : Alice membre A, tâche TODO, fixture stable, intercepter PATCH avec 500 ; glisser tâche vers IN_PROGRESS ; attendu retour TODO, message d’erreur, état serveur inchangé. Résultat obtenu : non exécuté ; statut : NOT_RUN ; preuve : à produire. Après exécution joindre trace/capture ou rapport identifié par ID, pas de preuves fictives. Pour cas paramétrés, conserver sous-cas dans preuve sans gonfler artificiellement le total.

## 8. CI, livraison et reporting

Scripts cibles : `pnpm dev`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test:unit`, `pnpm test:integration`, `pnpm test:e2e`, `pnpm test:security`, `pnpm test:perf`, `pnpm test:all`, `pnpm quality:report`. README fournit commandes exactes et prérequis, env sample, comptes de démo synthétiques. Docker Compose dev/test séparés. CI : install frozen lockfile ; lint/typecheck/build ; suites unitaires/coverage, integration et security avec DB de service ; Playwright app réelle ; upload artifacts même en échec ; quality gate ; smoke perf si stable ; full k6 via workflow_dispatch/release. Branch protection à activer si droits disponibles. Pas de secrets réels en repo, pas de logs sensibles, dépendances auditées. Performance runner et seuils versionnés.

Rapport qualité : couverture lignes/branches (scope), couverture exigences par IDs, pass/fail/skip/not-run, résultats k6 et configuration, liste anomalies avec criticité (bloquant/majeur/mineur), risque résiduel, décision GO/NO-GO basée sur règles. Bonus seulement après livrables : rapport HTML statique généré depuis JUnit/coverage/Playwright/k6 avec liens d’artefacts, SHA et date. Ne pas exposer traces sensibles publiquement. Aucun chiffre n’est codé en dur comme résultat. Gate proposé : tests critiques passants, pas de blocker, seuils de coverage et exigences respectés ; échecs non critiques documentés et décision explicite.

Livrables professeur : cahier de tests complet ; fiches exécutées et preuves ; code tests dans Git ; rapport synthèse qualité ; lien dépôt + instructions ; documentation technique architecture, installation/config et OpenAPI. Le PDF ne donne pas de barème détaillé ni ne garantit de note maximale.

## 9. Plan d’implémentation et définition de Done

1. Foundations : workspace, config, Docker, Prisma, fixtures, CI initiale, design tokens et composants primitifs ; smoke test.
2. Auth + projets/membres : auth/permissions, tests unit/int/security dès les premiers commits.
3. Tasks + search + dashboard : fonctionnalités essentielles, API documentée, E2E nominaux/erreurs.
4. Experience : Board/List, detail, pixel system, palette, transitions, responsive et accessibilité ; tests rollback/clavier/mobile.
5. QA : 60 cas catalogués et automatisés, k6, anomalies, exécutions reproductibles, preuves et rapport.
6. Delivery : README clean-machine, démo seed, vérification de toutes les exigences et livrables.

Done d’une feature : critères satisfaits, validation client/serveur, permissions, loading/empty/error, responsive applicable, tests ajoutés, CI verte, docs à jour. Ne jamais reporter les tests à la fin. D’abord finir le périmètre obligatoire ; supprimer les bonus si le délai est court. Le temps de projet et la taille de l’équipe ne sont pas connus, donc ce plan est séquentiel sans estimation de durée.

## 10. Brief prêt à transmettre à Claude Code

> Build TaskFlow exactly from this specification, using the supplied design reference HTML as a visual specification, not as production code. Preserve the 3×3 Path mark and priority patterns; never substitute triangular signal bars. Use the specified dark design tokens and 16:9 desktop shell. Implement only the defined scope. Start by inspecting the repository, documenting the plan and creating the foundations with runnable tests. Use the proposed modular TypeScript monorepo, real PostgreSQL test isolation and OpenAPI. Implement features incrementally, with tests and evidence at every milestone. For any ambiguity, choose the simplest approach that satisfies the assignment and document the choice; do not silently add product features. Keep the UI in English, pedagogical documentation in French, technical identifiers in English. Use accessible UI and keyboard alternatives for drag and drop. Do not invent test results, coverage, performance numbers, screenshots or a completed status. Run lint, typecheck, build and relevant tests after changes; report commands, actual results and blockers. Produce all required professor deliverables and a final traceability matrix. Do not declare the project done until the mandatory requirements and evidence are verified. If time is constrained, drop optional enhancements before compromising the test infrastructure.

Source de cadrage : Projet_M1-DEV1_TaskFlow.pdf (3 pages), notamment stratégie de tests et livrables p. 3. Toutes les décisions de design, stack, seuils et règles non précisées dans le sujet sont des arbitrages proposés pour cette implémentation.
