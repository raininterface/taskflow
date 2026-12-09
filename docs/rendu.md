# TaskFlow — dossier de rendu

Projet M1-DEV1 : application web de gestion et de suivi des tâches, **évaluée sur la qualité de la stratégie de test**. Ce document est le point d'entrée : il relie chaque livrable demandé par le sujet (`references/Projet_M1-DEV1_TaskFlow.pdf`) au fichier qui le contient.

- **Dépôt Git** : https://github.com/raininterface/taskflow
- **Intégration continue** : onglet *Actions* du dépôt (analyse statique, tests unitaires/intégration/sécurité avec couverture, E2E, performance smoke).

## Résultat en un coup d'œil

| Indicateur | Valeur |
|---|---|
| Décision qualité | **GO** |
| Cas de test | **60 / 60 réussis** (5 catégories) |
| Critiques non réussis / anomalies bloquantes ouvertes | 0 / 0 |
| Couverture de code (périmètre logique métier) | 98,49 % de lignes, 93 % de branches |
| Performance (k6, 10 000 tâches) | p95 de 68 à 123 ms pour des seuils de 500 à 1000 ms, 0 % d'erreur |
| Anomalies trouvées par les tests | 5, toutes corrigées |

Chiffres issus de [`quality-report.md`](quality-report.md), régénéré par `pnpm quality:report` à partir des résultats réels.

## Les livrables demandés, un par un

| Livrable du sujet | Où le trouver |
|---|---|
| Cahier de tests complet (fonctionnel et non fonctionnel) | [`test-plan.md`](test-plan.md) (stratégie) et [`test-cases.md`](test-cases.md) (60 cas) ; version tableur : [`test-cases.csv`](test-cases.csv) |
| Fiches de tests avec résultats d'exécution et preuves | Chaque fiche de [`test-cases.md`](test-cases.md) donne identifiant, objectif, préconditions, données, étapes, résultat attendu, résultat obtenu, statut et preuve. Preuves brutes : [`evidence/execution/`](evidence/execution/) (JUnit, couverture navigable, mesures k6, rapport HTML) ; captures d'écran de l'interface : [`evidence/redesign/`](evidence/redesign/) |
| Code des tests automatisés versionné | Dossier [`tests/`](../tests/) : `unit`, `integration`, `security`, `e2e` (Playwright), `performance` (k6) |
| Rapport de synthèse qualité (couverture, anomalies, criticité, risques résiduels) | [`quality-report.md`](quality-report.md) ; anomalies détaillées dans [`defect-register.md`](defect-register.md) ; limites dans [`known-limitations.md`](known-limitations.md) |
| Lien du dépôt et instructions pour lancer l'application et les tests | Lien ci-dessus ; commandes dans le [`README`](../README.md) |
| Documentation technique : architecture, installation, configuration, API | [`architecture.md`](architecture.md), [`database.md`](database.md), [`installation.md`](installation.md), [`openapi.yaml`](openapi.yaml) (routes, méthodes, formats, codes d'erreur, authentification) |

## Exigences du sujet et réponse apportée

| Exigence du sujet | Réponse |
|---|---|
| Au moins 4 catégories de tests, au moins 10 cas chacune | 5 catégories : 14 unitaires, 12 intégration, 12 E2E, 10 performance, 12 sécurité |
| Cas nominaux, limites et erreurs | Par exemple mot de passe de 11 / 12 / 128 / 129 caractères (U-03), échéance aujourd'hui / hier (U-07, U-08), doublon d'e-mail (I-02), PATCH en échec avec retour arrière (E-09) |
| Champs exigés par cas | Présents dans chaque fiche de [`test-cases.md`](test-cases.md) |
| Données de test reproductibles, séparées des données réelles | Trois bases PostgreSQL distinctes (dev, test, perf) ; la configuration refuse une base de test identique à la base de dev ; jeu de données rechargé avant chaque test ; horloge figée au 2026-12-09 |
| Scénarios automatisés et intégrés au processus de développement | GitHub Actions ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) : lint, typecheck, build, couverture avec seuils, E2E, performance smoke |
| Aucun secret en clair | `.env` ignoré par Git ; [`.env.example`](../.env.example) ne contient que des valeurs de substitution ; mots de passe hachés en Argon2id |
| Limites connues et choix techniques documentés | [`known-limitations.md`](known-limitations.md) et [`architecture.md`](architecture.md) |
| Parcours principaux et cas d'erreur vérifiés avant livraison | Cas E-01 à E-12 (parcours) et S-01 à S-12 (erreurs et attaques) |

Les fonctions demandées par le sujet (compte et connexion sécurisés, CRUD des tâches, échéance/priorité/statut, projets et étiquettes, affectation, tableau de bord, recherche et filtres, interface responsive) sont toutes implémentées. La correspondance exigence → cas de test est dans [`traceability.md`](traceability.md).

## Lancer le projet et les tests

```bash
pnpm install --frozen-lockfile
cp .env.example .env
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev                 # http://localhost:5173 ; compte de démonstration alice@taskflow.test
pnpm coverage            # unitaires + intégration + sécurité, avec seuils 90 % lignes / 80 % branches
pnpm exec playwright install chromium && pnpm test:e2e
pnpm test:perf           # campagne k6 complète (~15 min) ; pnpm test:perf:smoke pour la version courte
pnpm quality:report      # régénère fiches, traçabilité et rapport à partir des résultats réels
```

## Choix techniques à retenir

- **Pyramide de tests** : le métier pur (dates, permissions, validation) est testé sans base ; l'API est testée contre un vrai PostgreSQL ; l'interface est testée de bout en bout ; la performance est mesurée sur 10 000 tâches.
- **Preuves non truquées** : le rapport est produit par un script qui lit les résultats JUnit, la couverture et les mesures k6. Un cas sans preuve reste « non exécuté » et fait passer la décision à NO-GO.
- **Sécurité côté serveur** : sessions en cookie HttpOnly, protection CSRF et contrôle d'origine, autorisations par rôle et par projet, 404 plutôt que 403 pour ne pas révéler l'existence d'une ressource, messages de connexion non discriminants, limitation du débit.
- **Anomalies réellement trouvées** : les tests ont révélé 5 défauts (recherche avec jokers, focus clavier, session k6, CSRF sur la connexion, défilement mobile) ; chacun est documenté et couvert par un test de non-régression.
