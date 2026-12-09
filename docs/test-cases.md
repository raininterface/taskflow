# Cahier de tests et fiches d'exécution

Généré par `pnpm quality:report` à partir des résultats d'exécution réels (2026-12-09T15:43:50.648Z, commit 6026b07). Un cas sans preuve reste « NON EXÉCUTÉ ». Les preuves citées sont versionnées dans [`docs/evidence/execution/`](evidence/execution/).

Chaque fiche contient : identifiant, objectif et résultat attendu, préconditions, données utilisées, étapes, résultat obtenu, statut et preuve d'exécution.

## Sommaire

- **Unitaire** : [U-01](#u-01--unitaire), [U-02](#u-02--unitaire), [U-03](#u-03--unitaire), [U-04](#u-04--unitaire), [U-05](#u-05--unitaire), [U-06](#u-06--unitaire), [U-07](#u-07--unitaire), [U-08](#u-08--unitaire), [U-09](#u-09--unitaire), [U-10](#u-10--unitaire), [U-11](#u-11--unitaire), [U-12](#u-12--unitaire), [U-13](#u-13--unitaire), [U-14](#u-14--unitaire)
- **Intégration** : [I-01](#i-01--intégration), [I-02](#i-02--intégration), [I-03](#i-03--intégration), [I-04](#i-04--intégration), [I-05](#i-05--intégration), [I-06](#i-06--intégration), [I-07](#i-07--intégration), [I-08](#i-08--intégration), [I-09](#i-09--intégration), [I-10](#i-10--intégration), [I-11](#i-11--intégration), [I-12](#i-12--intégration)
- **End-to-end** : [E-01](#e-01--end-to-end), [E-02](#e-02--end-to-end), [E-03](#e-03--end-to-end), [E-04](#e-04--end-to-end), [E-05](#e-05--end-to-end), [E-06](#e-06--end-to-end), [E-07](#e-07--end-to-end), [E-08](#e-08--end-to-end), [E-09](#e-09--end-to-end), [E-10](#e-10--end-to-end), [E-11](#e-11--end-to-end), [E-12](#e-12--end-to-end)
- **Performance** : [P-01](#p-01--performance), [P-02](#p-02--performance), [P-03](#p-03--performance), [P-04](#p-04--performance), [P-05](#p-05--performance), [P-06](#p-06--performance), [P-07](#p-07--performance), [P-08](#p-08--performance), [P-09](#p-09--performance), [P-10](#p-10--performance)
- **Sécurité** : [S-01](#s-01--sécurité), [S-02](#s-02--sécurité), [S-03](#s-03--sécurité), [S-04](#s-04--sécurité), [S-05](#s-05--sécurité), [S-06](#s-06--sécurité), [S-07](#s-07--sécurité), [S-08](#s-08--sécurité), [S-09](#s-09--sécurité), [S-10](#s-10--sécurité), [S-11](#s-11--sécurité), [S-12](#s-12--sécurité)

## U-01 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | AUTH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un e-mail invalide est rejeté par le schéma. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | '', 'plain', 'a@', '@b.com', 'a b@c.com' |
| Étapes | 1. Valider chaque valeur avec emailSchema. 2. Valider une inscription contenant un e-mail invalide. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: AUTH-01 validation > U-01 rejects an invalid email |
| Commit / date | 6026b07 / 2026-12-09 |

## U-02 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | AUTH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Un e-mail avec espaces et majuscules est normalisé. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | '  Alice@Example.TEST  ' |
| Étapes | 1. Valider avec emailSchema. 2. Comparer avec alice@example.test. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: AUTH-01 validation > U-02 trims and lower-cases the email |
| Commit / date | 6026b07 / 2026-12-09 |

## U-03 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | AUTH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Mot de passe de 11 caractères rejeté, 12 accepté, 128 accepté, 129 rejeté. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | Chaînes de 11, 12, 128 et 129 caractères |
| Étapes | 1. Valider chaque chaîne avec passwordSchema. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: AUTH-01 validation > U-03 enforces password length 12..128 |
| Commit / date | 6026b07 / 2026-12-09 |

## U-04 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un titre vide après suppression des espaces est rejeté. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | '   \t ', '  Hello  ' |
| Étapes | 1. Valider avec titleSchema. 2. Vérifier la valeur nettoyée. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-01 validation > U-04 rejects a blank title after trim |
| Commit / date | 6026b07 / 2026-12-09 |

## U-05 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Un titre de 120 caractères est accepté, 121 rejeté. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | Chaînes de 120 et 121 caractères |
| Étapes | 1. Valider chacune avec titleSchema. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-01 validation > U-05 accepts a 120-char title and rejects 121 |
| Commit / date | 6026b07 / 2026-12-09 |

## U-06 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Statut et priorité hors énumération rejetés ; valeurs par défaut appliquées. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | 'BLOCKED', 'todo', 'URGENT' |
| Étapes | 1. Valider des valeurs invalides. 2. Valider une création de tâche minimale et lire les valeurs par défaut. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-01 validation > U-06 rejects status and priority outside the enums |
| Commit / date | 6026b07 / 2026-12-09 |

## U-07 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Une tâche non terminée échue hier est en retard. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | échéance 2026-12-08, aujourd'hui 2026-12-09, TODO/IN_PROGRESS |
| Étapes | 1. Appeler isOverdue. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-02 overdue rule > U-07 an unfinished task due yesterday is overdue |
| Commit / date | 6026b07 / 2026-12-09 |

## U-08 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Une tâche échue aujourd'hui n'est pas en retard. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | échéance 2026-12-09 |
| Étapes | 1. Appeler isOverdue. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-02 overdue rule > U-08 a task due today is not overdue |
| Commit / date | 6026b07 / 2026-12-09 |

## U-09 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Une tâche DONE ou sans échéance n'est jamais en retard. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | DONE avec date passée ; date nulle |
| Étapes | 1. Appeler isOverdue pour les deux. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-02 overdue rule > U-09 DONE or undated tasks are never overdue |
| Commit / date | 6026b07 / 2026-12-09 |

## U-10 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | DASH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Fenêtre d'échéance proche : aujourd'hui+7 inclus, aujourd'hui+8 exclu. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | 2026-12-16, 2026-12-17, tâche DONE |
| Étapes | 1. Appeler isDueSoon sur les dates limites. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: DASH-01 dashboard rules > U-10 due-soon window includes today+7 and excludes today+8 |
| Commit / date | 6026b07 / 2026-12-09 |

## U-11 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | DASH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Les agrégats des 5 statuts du flux sont corrects. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | 8 tâches réparties sur 5 statuts ; liste vide |
| Étapes | 1. Appeler countByStatus. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: DASH-01 dashboard rules > U-11 aggregates every workflow status |
| Commit / date | 6026b07 / 2026-12-09 |

## U-12 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | SEARCH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Filtres combinés en ET entre familles, en OU au sein d'une famille ; recherche normalisée. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | search '  LoGiN ', status [TODO,DONE,TODO] |
| Étapes | 1. Appeler buildFilterSpec et inspecter les familles. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEARCH-01 filters > U-12 ANDs families, ORs values and normalizes the search term |
| Commit / date | 6026b07 / 2026-12-09 |

## U-13 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TEAM-01 |
| Criticité | Critique |
| Objectif / résultat attendu | La matrice de permissions est correcte pour l'admin, le membre et l'extérieur. |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | 3 rôles × 7 actions |
| Étapes | 1. Appeler can(role, action) pour chaque case. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TEAM-01 permission matrix > U-13 admin, member and outsider permissions |
| Commit / date | 6026b07 / 2026-12-09 |

## U-14 — Unitaire

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Les étiquettes sont normalisées, uniques et bornées (5 étiquettes, 24 caractères). |
| Préconditions | Aucune base de données ni réseau. Horloge figée au 2026-12-09 (Europe/Paris) quand les dates comptent. |
| Données de test | [' Auth ','auth','AUTH','Backend',''] |
| Étapes | 1. Valider avec labelsSchema aux limites et au-delà. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK-01 validation > U-14 normalizes labels, enforces uniqueness and limits |
| Commit / date | 6026b07 / 2026-12-09 |

## I-01 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | AUTH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | L'inscription enregistre l'utilisateur ; le hash est Argon2id et diffère du mot de passe. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | Eve / eve@example.test |
| Étapes | 1. POST /auth/register. 2. Lire la ligne en base. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: AUTH > I-01 register persists the user with an Argon2id hash different from the password |
| Commit / date | 6026b07 / 2026-12-09 |

## I-02 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | AUTH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un e-mail en double après normalisation renvoie 409 et une seule ligne subsiste. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | '  ALICE@Example.test ' |
| Étapes | 1. POST /auth/register avec l'e-mail d'Alice. 2. Compter les lignes. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: AUTH > I-02 a duplicate email (after normalization) returns 409 and leaves one row |
| Commit / date | 6026b07 / 2026-12-09 |

## I-03 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | AUTH-03 |
| Criticité | Majeure |
| Objectif / résultat attendu | La mise à jour du profil est enregistrée et relisible ; un e-mail déjà pris renvoie 409. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | Bob renommé Robert |
| Étapes | 1. PATCH /me. 2. Lire la base et GET /auth/me. 3. PATCH avec un e-mail déjà pris. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: AUTH > I-03 profile update is persisted and readable |
| Commit / date | 6026b07 / 2026-12-09 |

## I-04 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | PROJ-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Créer un projet crée une appartenance ADMIN pour son créateur. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | Dana crée Delta |
| Étapes | 1. POST /projects. 2. Lire les appartenances. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: PROJ / TEAM > I-04 creating a project makes the creator ADMIN |
| Commit / date | 6026b07 / 2026-12-09 |

## I-05 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | PROJ-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | La modification d'un projet est enregistrée et visible. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | nouveau nom, description nulle, échéance |
| Étapes | 1. PATCH /projects/:id. 2. Lire la base et GET. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: PROJ / TEAM > I-05 project update is persisted and visible |
| Commit / date | 6026b07 / 2026-12-09 |

## I-06 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | TEAM-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Ajouter un utilisateur existant crée une appartenance ; un doublon renvoie 409. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | dana@example.test dans le projet A |
| Étapes | 1. POST members deux fois. 2. Compter les appartenances. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: PROJ / TEAM > I-06 adding an existing user creates a membership; a duplicate returns 409 |
| Commit / date | 6026b07 / 2026-12-09 |

## I-07 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | TEAM-02 |
| Criticité | Critique |
| Objectif / résultat attendu | L'affectation à un membre valide est enregistrée. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | Bob sur la tâche noDue |
| Étapes | 1. PATCH assigneeId. 2. Lire la base. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: PROJ / TEAM > I-07 assigning a project member is persisted |
| Commit / date | 6026b07 / 2026-12-09 |

## I-08 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Tâche créée avec les valeurs par défaut et sans description. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | titre '  New thing  ' |
| Étapes | 1. POST /tasks. 2. Vérifier les valeurs par défaut, le numéro et l'événement CREATED. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK > I-08 creates a task with defaults and no description |
| Commit / date | 6026b07 / 2026-12-09 |

## I-09 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Le changement de statut met à jour updatedAt et journalise un événement ; une modification sans effet n'en journalise aucun. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | tâche noDue de TODO à IN_PROGRESS |
| Étapes | 1. PATCH du statut. 2. Répéter le même PATCH. 3. Lire les événements et updatedAt. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK > I-09 status patch updates updatedAt and logs one event; a no-op logs nothing |
| Commit / date | 6026b07 / 2026-12-09 |

## I-10 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | SEARCH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Les filtres projet/statut/priorité/responsable/échéance et la recherche donnent l'ensemble exact. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | 6 tâches de test dans A, 1 dans B |
| Étapes | 1. GET /tasks avec chaque combinaison de filtres. 2. Comparer les titres. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK > I-10 combined filters return the exact expected set |
| Commit / date | 6026b07 / 2026-12-09 |

## I-11 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | DASH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Les agrégats sont recalculés après une modification ; les autres projets sont exclus. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | Tableaux de bord d'Alice et de Charlie |
| Étapes | 1. GET /dashboard. 2. Modifier une tâche. 3. GET à nouveau. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TASK > I-11 dashboard aggregates are recomputed after a mutation and exclude other projects |
| Commit / date | 6026b07 / 2026-12-09 |

## I-12 — Intégration

| Champ | Valeur |
|---|---|
| Exigence | PROJ-01 |
| Criticité | Critique |
| Objectif / résultat attendu | La suppression d'un projet supprime en cascade tâches, membres et activité sans orphelins. |
| Préconditions | Base PostgreSQL de test (port 5434) migrée ; tables vidées et jeu de données rechargé avant chaque test (Alice admin du projet A, Bob membre de A, Charlie admin de B, Dana extérieure). |
| Données de test | Projet A avec un événement d'activité |
| Étapes | 1. DELETE du projet. 2. Compter les lignes liées. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: PROJ / TEAM > I-12 deleting a project cascades to tasks, members and activity with no orphans |
| Commit / date | 6026b07 / 2026-12-09 |

## E-01 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | AUTH-01 |
| Criticité | Critique |
| Objectif / résultat attendu | L'inscription via l'interface fonctionne et les pages privées sont accessibles. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | Eve Newcomer |
| Étapes | 1. Remplir le formulaire d'inscription. 2. Valider. 3. Ouvrir My tasks. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: AUTH › E-01 sign up through the UI then reach private pages |
| Commit / date | 6026b07 / 2026-12-09 |

## E-02 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | AUTH-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Des identifiants erronés affichent un message et laissent sur la page de connexion. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | Alice avec un mauvais mot de passe |
| Étapes | 1. Valider le formulaire de connexion. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: AUTH › E-02 wrong credentials show a message and keep the login page |
| Commit / date | 6026b07 / 2026-12-09 |

## E-03 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | AUTH-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Le rechargement conserve la session ; la déconnexion redirige ; la route privée est protégée. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | Session d'Alice |
| Étapes | 1. Recharger /projects. 2. Se déconnecter. 3. Ouvrir /projects. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: AUTH › E-03 reload keeps the session, logout redirects and protects private routes |
| Commit / date | 6026b07 / 2026-12-09 |

## E-04 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | PROJ-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un projet est créé et retrouvé dans la navigation et sur sa page. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | Delta launch |
| Étapes | 1. Ouvrir la fenêtre de nouveau projet. 2. Valider. 3. Vérifier le lien dans la barre latérale. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: PROJ / TEAM › E-04 create a project, find it in the navigation and open its board |
| Commit / date | 6026b07 / 2026-12-09 |

## E-05 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | TEAM-01 |
| Criticité | Critique |
| Objectif / résultat attendu | L'admin ajoute un utilisateur par e-mail ; la liste se met à jour. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | dana@example.test |
| Étapes | 1. Ouvrir Team. 2. Ajouter un membre. 3. Vérifier la ligne et la base. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: PROJ / TEAM › E-05 an admin adds Bob by email and the list refreshes |
| Commit / date | 6026b07 / 2026-12-09 |

## E-06 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Le formulaire de création ajoute la tâche dans la bonne colonne. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | colonne IN_PROGRESS, priorité HIGH |
| Étapes | 1. Cliquer sur Add task. 2. Remplir et valider. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: TASK › E-06 the composer creates a task in the right column |
| Commit / date | 6026b07 / 2026-12-09 |

## E-07 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | TEAM-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Panneau de détail : affecter Bob, enregistré, avatar mis à jour. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | tâche Someday task |
| Étapes | 1. Ouvrir la tâche. 2. Choisir le responsable. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: TASK › E-07 assigning Bob from the detail panel persists and updates the avatar |
| Commit / date | 6026b07 / 2026-12-09 |

## E-08 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Le glisser-déposer de TODO vers IN_PROGRESS persiste après rechargement. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | tâche Someday task |
| Étapes | 1. Glisser la carte. 2. Recharger. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: TASK › E-08 drag and drop moves a task to In progress and survives a reload |
| Commit / date | 6026b07 / 2026-12-09 |

## E-09 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Critique |
| Objectif / résultat attendu | PATCH en échec : retour arrière visible et message d'erreur. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | PATCH intercepté avec une réponse 500 |
| Étapes | 1. Glisser la carte. 2. Vérifier la colonne, la notification et la base. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: TASK › E-09 a failing PATCH rolls the move back and shows an error |
| Commit / date | 6026b07 / 2026-12-09 |

## E-10 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | SEARCH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Recherche et filtres donnent un état vide, puis la réinitialisation restaure la liste. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | recherche 'LOGIN', statut Done |
| Étapes | 1. Rechercher. 2. Ajouter un filtre. 3. Effacer les filtres. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: SEARCH › E-10 combined search and filters produce an empty state, then reset |
| Commit / date | 6026b07 / 2026-12-09 |

## E-11 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Annuler conserve la tâche ; confirmer la supprime et met à jour le tableau de bord. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | tâche Someday task |
| Étapes | 1. Supprimer puis annuler. 2. Supprimer puis confirmer. 3. Ouvrir Overview. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: TASK › E-11 cancelling a delete keeps the task, confirming removes it and refreshes the dashboard |
| Commit / date | 6026b07 / 2026-12-09 |

## E-12 — End-to-end

| Champ | Valeur |
|---|---|
| Exigence | UX-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Mobile et clavier : le tiroir de navigation s'ouvre et se ferme ; ouverture du détail, changement de statut sans glisser-déposer, focus restitué. |
| Préconditions | API et web démarrés sur la base de test avec l'horloge figée au 2026-12-09 ; jeu de données rechargé avant chaque test ; Chromium, animations réduites. |
| Données de test | Écran Pixel 7 |
| Étapes | 1. Ouvrir et fermer le tiroir de navigation. 2. Focaliser le lien, Entrée. 3. Changer le statut par le menu. 4. Fermer. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/e2e.xml :: UX › E-12 mobile: keyboard-operable status change without drag and drop, focus restored |
| Commit / date | 6026b07 / 2026-12-09 |

## P-01 — Performance

| Champ | Valeur |
|---|---|
| Exigence | AUTH-02 |
| Criticité | Majeure |
| Objectif / résultat attendu | Connexion avec des comptes distincts, 20 utilisateurs virtuels : p95 ≤ 1000 ms, erreurs < 1 %. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | 25 utilisateurs synthétiques ; limitation de débit portée à 100000/min pour la campagne |
| Étapes | 1. Lancer k6 P-01. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-01.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-02 — Performance

| Champ | Valeur |
|---|---|
| Exigence | PROJ-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | GET /projects à 20 utilisateurs virtuels : p95 ≤ 500 ms. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | Jeu de 10 000 tâches |
| Étapes | 1. Lancer k6 P-02. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-02.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-03 — Performance

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | GET /tasks paginé sur 10 000 tâches, 20 utilisateurs virtuels : p95 ≤ 500 ms. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | Jeu de 10 000 tâches, pages 1 à 50 |
| Étapes | 1. Lancer k6 P-03. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-03.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-04 — Performance

| Champ | Valeur |
|---|---|
| Exigence | SEARCH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Recherche texte sur 10 000 tâches, 20 utilisateurs virtuels : p95 ≤ 500 ms. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | Termes login, dashboard, billing, refactor |
| Étapes | 1. Lancer k6 P-04. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-04.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-05 — Performance

| Champ | Valeur |
|---|---|
| Exigence | SEARCH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Filtres combinés, 20 utilisateurs virtuels : p95 ≤ 500 ms. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | statut + priorité + responsable + échéance |
| Étapes | 1. Lancer k6 P-05. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-05.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-06 — Performance

| Champ | Valeur |
|---|---|
| Exigence | DASH-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Agrégats du tableau de bord, 20 utilisateurs virtuels : p95 ≤ 500 ms. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | Jeu de 10 000 tâches |
| Étapes | 1. Lancer k6 P-06. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-06.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-07 — Performance

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Créations concurrentes, p95 ≤ 800 ms, aucune ligne perdue (vérifié en base). |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | Un préfixe de titre par utilisateur virtuel |
| Étapes | 1. Lancer k6 P-07. 2. Comparer le compteur de créations avec le nombre de lignes en base. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-07.json (campagne du 2026-12-09T11:43:06.625Z), persistance vérifiée 2827/2827 |
| Commit / date | 6026b07 / 2026-12-09 |

## P-08 — Performance

| Champ | Valeur |
|---|---|
| Exigence | TASK-02 |
| Criticité | Majeure |
| Objectif / résultat attendu | PATCH de statut sur des tâches distinctes, p95 ≤ 800 ms. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | 40 tâches réservées par utilisateur virtuel |
| Étapes | 1. Lancer k6 P-08. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-08.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-09 — Performance

| Champ | Valeur |
|---|---|
| Exigence | TEAM-02 |
| Criticité | Majeure |
| Objectif / résultat attendu | Affectation sur des tâches distinctes, p95 ≤ 800 ms, appartenances intactes. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | 40 tâches réservées par utilisateur virtuel |
| Étapes | 1. Lancer k6 P-09. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-09.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## P-10 — Performance

| Champ | Valeur |
|---|---|
| Exigence | TASK-01 |
| Criticité | Majeure |
| Objectif / résultat attendu | Charge mixte, 10 utilisateurs virtuels pendant 5 min : lecture p95 ≤ 500 ms, écriture p95 ≤ 800 ms, erreurs < 1 %. |
| Préconditions | Base de performance dédiée (port 5435) avec 25 utilisateurs, 5 projets, 10 000 tâches ; API sur le port 3201 ; sessions pré-authentifiées sauf P-01 ; k6 : échauffement de 10 s puis 30 s de mesure. |
| Données de test | 70 % lectures, 20 % modifications, 10 % créations |
| Étapes | 1. Lancer k6 P-10. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/k6/P-10.json (campagne du 2026-12-09T11:43:06.625Z) |
| Commit / date | 6026b07 / 2026-12-09 |

## S-01 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | GET /tasks sans session renvoie 401. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Aucun cookie |
| Étapes | 1. GET sur les routes protégées. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 isolation and authentication > S-01 GET /tasks without a session returns 401 |
| Commit / date | 6026b07 / 2026-12-09 |

## S-02 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un extérieur qui lit la tâche d'un autre projet reçoit 404, sans fuite de données. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Charlie lit une tâche de A |
| Étapes | 1. GET tâche, projet, activité. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 isolation and authentication > S-02 an outsider reading another project task gets 404 with no data leak |
| Commit / date | 6026b07 / 2026-12-09 |

## S-03 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | PATCH/DELETE par un extérieur renvoie 404 ; base inchangée. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Charlie sur une tâche de A |
| Étapes | 1. PATCH, DELETE, POST dans A. 2. Comparer l'état de la base avant et après. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 isolation and authentication > S-03 an outsider cannot PATCH or DELETE another project task; DB unchanged |
| Commit / date | 6026b07 / 2026-12-09 |

## S-04 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | TEAM-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un simple membre ne peut ni ajouter ni retirer de membres (403). |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Bob sur le projet A |
| Étapes | 1. POST/DELETE/PATCH sur les routes des membres et du projet. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TEAM authorization > S-04 a plain member cannot add or remove members (403) |
| Commit / date | 6026b07 / 2026-12-09 |

## S-05 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | TEAM-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Affecter un non-membre renvoie 422 ; base inchangée. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Charlie comme responsable dans A |
| Étapes | 1. PATCH et POST avec un responsable extérieur au projet. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TEAM authorization > S-05 assigning to a non-member returns 422 and leaves the DB unchanged |
| Commit / date | 6026b07 / 2026-12-09 |

## S-06 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | TEAM-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Le dernier admin ne peut être ni rétrogradé ni retiré (409). |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Alice seule admin |
| Étapes | 1. PATCH du rôle. 2. DELETE de soi-même. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: TEAM authorization > S-06 the last admin cannot be demoted or removed (409); removing a member unassigns their tasks |
| Commit / date | 6026b07 / 2026-12-09 |

## S-07 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Un jeton CSRF absent ou invalide, ou une origine étrangère, renvoie 403. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Origine malveillante |
| Étapes | 1. POST sans jeton, avec un mauvais jeton, avec une origine malveillante. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 sessions and transport > S-07 mutations without CSRF token or with a foreign Origin return 403 |
| Commit / date | 6026b07 / 2026-12-09 |

## S-08 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | AUTH-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Rejouer le cookie après la déconnexion renvoie 401. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | Cookie capturé |
| Étapes | 1. Se connecter. 2. Se déconnecter. 3. Rejouer le cookie. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 sessions and transport > S-08 replaying the cookie after logout returns 401 |
| Commit / date | 6026b07 / 2026-12-09 |

## S-09 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Le cookie de production est HttpOnly/SameSite/Secure ; aucun hash ni jeton dans les réponses. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | secureCookies activé |
| Étapes | 1. Se connecter. 2. Inspecter Set-Cookie et les réponses. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 sessions and transport > S-09 production cookie is HttpOnly, SameSite=Lax, Secure; DTOs leak no hash or token |
| Commit / date | 6026b07 / 2026-12-09 |

## S-10 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Une charge XSS stockée est renvoyée comme texte, avec nosniff et un type de contenu JSON. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | <img onerror> / <script> |
| Étapes | 1. Créer une tâche avec la charge. 2. La relire. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 sessions and transport > S-10 a stored XSS payload is returned verbatim as JSON text, never as HTML |
| Commit / date | 6026b07 / 2026-12-09 |

## S-11 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | SEC-01 |
| Criticité | Critique |
| Objectif / résultat attendu | Des charges d'injection dans la recherche ou les paramètres ne contournent ni les filtres ni les appartenances. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | ' OR '1'='1, %, _ |
| Étapes | 1. GET /tasks avec les charges. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 isolation and authentication > S-11 injection payloads in search and params do not bypass filters or membership |
| Commit / date | 6026b07 / 2026-12-09 |

## S-12 — Sécurité

| Champ | Valeur |
|---|---|
| Exigence | AUTH-02 |
| Criticité | Critique |
| Objectif / résultat attendu | Trop de connexions renvoie 429 ; le message d'erreur ne révèle pas l'existence d'un compte. |
| Préconditions | Base PostgreSQL de test migrée et alimentée avec le jeu de données standard ; une vraie session distincte par rôle. |
| Données de test | limite de 3/min |
| Étapes | 1. Essayer des e-mails connus et inconnus. 2. Dépasser la limite. |
| Résultat obtenu | Conforme au résultat attendu. |
| Statut | **RÉUSSI** |
| Preuve d'exécution | docs/evidence/execution/junit/vitest.xml :: SEC-01 sessions and transport > S-12 excessive login attempts return 429 and errors do not reveal whether the account exists |
| Commit / date | 6026b07 / 2026-12-09 |
