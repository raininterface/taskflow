# Registre des anomalies

Criticité : bloquant (empêche la livraison), majeur (fonction dégradée ou accessibilité), mineur (gêne limitée).

| ID | Criticité | Détectée par | Titre | Statut |
|---|---|---|---|---|
| DEF-001 | mineur | S-11 (première exécution) | La recherche traite % et _ comme des jokers LIKE | Corrigée |
| DEF-002 | majeur | E-12 (première exécution) | Le focus n'est pas restitué à la fermeture du panneau de tâche sur écran étroit | Corrigée |
| DEF-003 | mineur | Smoke P-03 (première exécution, défaut d'outillage de test) | k6 perd les sessions entre les itérations | Corrigée |
| DEF-004 | mineur | P-01 (première campagne complète : 99 % d'échecs) | Connexion refusée (403) quand un cookie de session est déjà présent | Corrigée |
| DEF-005 | mineur | Inspection responsive manuelle à 390 px (scrollWidth 584 > 390) | Défilement horizontal global sur le Board mobile | Corrigée |

### DEF-001 — La recherche traite % et _ comme des jokers LIKE

GET /tasks?search=% renvoyait toutes les tâches accessibles : l'opérateur `contains` de Prisma transmet % et _ au motif SQL LIKE. Le cloisonnement par projet n'était pas touché (aucune donnée d'un autre projet exposée).

**Correction :** Les jokers et la barre oblique inverse sont échappés dans apps/api/src/modules/tasks/filters.ts (escapeLike). S-11 vérifie désormais que '%', '_' et '\' ne correspondent à rien.

### DEF-002 — Le focus n'est pas restitué à la fermeture du panneau de tâche sur écran étroit

Sous 1280 px, le détail s'ouvre dans une boîte de dialogue Radix ; à la fermeture, le focus restait sur <body> au lieu de revenir au lien de la carte ou de la ligne, ce qui cassait la navigation au clavier.

**Correction :** TaskPanel gère onCloseAutoFocus et redonne le focus à l'élément d'ouverture ([data-task-link]). E-12 vérifie la restitution du focus.

### DEF-003 — k6 perd les sessions entre les itérations

k6 réinitialise le stockage des cookies à chaque itération : 99,9 % des requêtes renvoyaient 401 après l'itération d'initialisation.

**Correction :** `noCookiesReset: true` dans tests/performance/taskflow.k6.js. Ce n'était pas un défaut du produit.

### DEF-004 — Connexion refusée (403) quand un cookie de session est déjà présent

csrfProtection exigeait X-CSRF-Token sur toute modification authentifiée, y compris POST /auth/login. Un client qui détenait encore un cookie de session (second onglet, état d'interface expiré, utilisateur virtuel k6) ne pouvait plus se reconnecter ; le client web n'envoie pas de jeton CSRF pour la connexion.

**Correction :** /auth/login et /auth/register sont exemptées du contrôle du jeton (la vérification de l'origine reste appliquée ; S-07 couvre une origine étrangère sur la connexion). Régression couverte par P-01 et S-07.

### DEF-005 — Défilement horizontal global sur le Board mobile

Un texte réservé aux lecteurs d'écran, placé dans le tableau à défilement horizontal, sortait de son conteneur (positionnement absolu sans ancêtre positionné) et élargissait la page.

**Correction :** La grille du tableau est maintenant `relative`. Test de non-régression : le Board mobile n'a pas de débordement horizontal global (tests/e2e/mobile.spec.ts).
