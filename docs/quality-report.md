# Rapport de synthèse qualité — TaskFlow

Généré le 2026-12-09T15:43:50.648Z à partir des artefacts d'exécution réels — commit `6026b07`. Preuves brutes : [`docs/evidence/execution/`](evidence/execution/).

## Décision : **GO**

Règles : tous les cas critiques réussis, aucune anomalie bloquante ouverte, couverture de lignes >= 90 %, couverture de branches >= 80 % (périmètre logique métier), cas de performance dans leurs seuils.

| Critère | Résultat |
|---|---|
| Cas critiques non réussis | 0 |
| Anomalies bloquantes ouvertes | 0 |
| Couverture de lignes (périmètre) | 98.49 % |
| Couverture de branches (périmètre) | 93 % |
| Cas de performance en échec | 0 |

## Synthèse d'exécution

| Catégorie | Cas | Réussis | Échoués | Non exécutés |
|---|---|---|---|---|
| Unitaire | 14 | 14 | 0 | 0 |
| Intégration | 12 | 12 | 0 | 0 |
| End-to-end | 12 | 12 | 0 | 0 |
| Performance | 10 | 10 | 0 | 0 |
| Sécurité | 12 | 12 | 0 | 0 |
| **Total** | 60 | 60 | 0 | 0 |

Le sujet impose au moins 4 catégories de 10 cas : **5 catégories** sont réalisées, chacune avec au moins 10 cas (nominaux, limites, erreurs).

Répartition par criticité : Critique 41, Majeure 19, Mineure 0.

## Couverture de code (périmètre : domaine et schémas partagés, modules API, middlewares, configuration)

| Mesure | Couvert | Total | % |
|---|---|---|---|
| Lignes | 392 | 398 | 98.49 |
| Instructions | 462 | 472 | 97.88 |
| Fonctions | 99 | 100 | 99 |
| Branches | 226 | 243 | 93 |

Rapport détaillé navigable : [`docs/evidence/execution/couverture/`](evidence/execution/couverture/).

## Performance (k6)

Environnement : 12 vCPU, 7792 MB RAM, Linux 6.18.33.2-microsoft-standard-WSL2, Node v26.7.0, k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64). Jeu de données : 10 000 tâches, 25 utilisateurs, 5 projets. Paramètres de campagne : `tests/performance/taskflow.k6.js`. Seuils : lectures p95 <= 500 ms, écritures p95 <= 800 ms, connexion p95 <= 1000 ms, erreurs < 1 %.

| Cas | Requêtes | p95 global (ms) | p95 lecture | p95 écriture | p95 connexion | Taux d'échec | Vérifications |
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

## Couverture des exigences

- AUTH-01 : 6/6 réussis (U-01, U-02, U-03, I-01, I-02, E-01)
- AUTH-02 : 5/5 réussis (E-02, E-03, P-01, S-08, S-12)
- AUTH-03 : 1/1 réussis (I-03)
- TASK-01 : 10/10 réussis (U-04, U-05, U-06, U-14, I-08, E-06, E-11, P-03, P-07, P-10)
- TASK-02 : 7/7 réussis (U-07, U-08, U-09, I-09, E-08, E-09, P-08)
- PROJ-01 : 5/5 réussis (I-04, I-05, I-12, E-04, P-02)
- TEAM-01 : 5/5 réussis (U-13, I-06, E-05, S-04, S-06)
- TEAM-02 : 4/4 réussis (I-07, E-07, P-09, S-05)
- SEARCH-01 : 5/5 réussis (U-12, I-10, E-10, P-04, P-05)
- DASH-01 : 4/4 réussis (U-10, U-11, I-11, P-06)
- UX-01 : 1/1 réussis (E-12)
- SEC-01 : 7/7 réussis (S-01, S-02, S-03, S-07, S-09, S-10, S-11)
- QA-01 : couverte par le catalogue

## Anomalies détectées et criticité

| ID | Criticité | Statut | Titre |
|---|---|---|---|
| DEF-001 | mineur | Corrigée | La recherche traite % et _ comme des jokers LIKE |
| DEF-002 | majeur | Corrigée | Le focus n'est pas restitué à la fermeture du panneau de tâche sur écran étroit |
| DEF-003 | mineur | Corrigée | k6 perd les sessions entre les itérations |
| DEF-004 | mineur | Corrigée | Connexion refusée (403) quand un cookie de session est déjà présent |
| DEF-005 | mineur | Corrigée | Défilement horizontal global sur le Board mobile |

5 anomalie(s) détectée(s) pendant l'exécution des tests, 5 corrigée(s), 0 bloquante(s) ouverte(s). Détail et corrections : [defect-register.md](defect-register.md).

## Risques résiduels

- **Performance mesurée en local** (moyen) : la campagne k6 tourne sur la même machine que l'API et la base ; les seuils sont des objectifs mesurés sur cette configuration, pas des garanties en production.
- **Navigateurs** (faible) : les parcours E2E ne sont exécutés que sur Chromium (bureau et Pixel 7), pas sur Firefox ni WebKit.
- **Limitation de débit en mémoire** (moyen) : le compteur de tentatives de connexion n'est pas partagé entre plusieurs instances de l'API ; à externaliser (Redis) pour un déploiement multi-instances.
- **Tactile non simulé** (faible) : le glisser-déposer est testé à la souris ; le tactile est couvert par l'alternative au menu de statut (E-12), pas par un geste réel.
- **Accessibilité** (faible) : l'analyse automatique axe-core ne détecte qu'une partie des problèmes ; pas de test avec lecteur d'écran réel.
- **Fonctions hors périmètre** (faible) : pas d'invitation par e-mail, de réinitialisation de mot de passe ni de suppression de compte.

Liste complète des limites : [known-limitations.md](known-limitations.md).

## Pour aller plus loin

[Cahier de tests](test-cases.md) · [Traçabilité](traceability.md) · [Registre des anomalies](defect-register.md) · [Plan de test](test-plan.md) · [Limites connues](known-limitations.md)
