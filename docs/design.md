# Design system

Objectif : qu'un nouveau visiteur comprenne en quelques secondes que TaskFlow est **un tableau de tâches partagé pour une petite équipe : quoi faire, qui le fait, pour quand**. Toute décision visuelle sert cette lecture ; le reste est neutre.

Tokens : `apps/web/src/styles/index.css` (`@theme` Tailwind v4). Polices embarquées : Geist (texte) et Geist Mono (identifiants de tâche uniquement).

## Couleurs

Palette graphite neutre, sans teinte (l'ancien fond brun-rose venait d'une capture de landing page et a été retiré).

| Token | Valeur | Rôle |
|---|---|---|
| `canvas` | `#0B0B0C` | Fond de l'application ; la barre latérale est posée directement dessus |
| `surface` | `#111113` | Panneau de contenu (inset) |
| `raised` | `#17171A` | Cartes de tâche |
| `float` | `#1B1B1F` | Menus, popovers, infobulles, toasts |
| `hover` / `selected` | blanc 4,5 % / 8 % | États d'interaction, valables sur toutes les surfaces |
| `line` / `line-strong` | blanc 7 % / 12 % | Bordure unique ; variante forte pour champs et couches flottantes |
| `fg` / `fg-2` / `fg-3` | `#ECECEE` / `#9A9AA3` / `#85858F` | Texte : 15,2:1, 6,4:1 et 4,9:1 sur `raised` (fg-3 ≥ 4,7:1 sur toutes les surfaces, WCAG AA) |

**Un seul accent**, indigo : `accent` `#7C85FF` (texte, indicateur de navigation active, 6:1), `accent-solid` `#5A62E8` derrière du texte blanc (bouton principal, 4,8:1), `focus` `#8F97FF` (anneau de focus 2 px). Il n'apparaît que sur l'action principale, l'élément de navigation actif, le focus et la proposition de valeur de la page de connexion.

**Couleurs sémantiques** (porteuses de sens, jamais décoratives) : À faire gris `#9A9AA3`, En cours ambre `#E3A64B`, Terminé vert `#56C08A`, en retard rouge `#F07272`. La couleur n'est jamais seule : libellés de statut, mention « Overdue », texte alternatif sur les glyphes.

## Rayons, espacement, ombre

Échelle stricte et concentrique (un parent arrondit plus que son enfant, rayon intérieur = rayon extérieur − marge) :

| Token | Valeur | Usage |
|---|---|---|
| `rounded-xs` | 4 px | Puces, `kbd`, compteurs |
| `rounded-sm` | 8 px | Contrôles : boutons, champs, éléments de navigation et de menu |
| `rounded-md` | 12 px | Cartes, listes, menus (menu 12 px − marge 4 px = élément 8 px) |
| `rounded-lg` | 16 px | Panneau de contenu, colonnes du tableau (16 − 4 = carte 12), modales, palette |

Espacement sur grille de 4 px (échelle Tailwind) : 8 px dans un groupe, 24 à 32 px entre groupes ; contrôles 32 px de haut sur desktop, 40 à 44 px sur mobile. Une seule ombre (`shadow-float`), réservée à ce qui flotte ; les surfaces au repos n'en ont aucune. Une surface utilise une bordure **ou** un pas de ton, pas les deux.

## Coquille (shell)

- **Barre latérale** fixe de 240 px posée à plat sur le fond (pas de pastille, pas de boîte teintée). En-tête logo + bouton de repli ; recherche avec raccourci `Ctrl K` / `⌘K` ; navigation `Primary` (Overview, My tasks, All tasks, Projects, Team) avec icône et libellé ; section `Projects` listant chaque projet (marqueur + nom + nombre de tâches ouvertes) ; en bas Settings et la puce utilisateur (avatar, nom, e-mail) qui ouvre le menu de compte.
- **Panneau de contenu** inset : une bordure 1 px, coin supérieur gauche arrondi à 16 px, il déborde à droite et en bas de la fenêtre. Barre supérieure collante : fil d'Ariane et action principale « New task » sur toutes les pages qui listent des tâches (préremplie avec le projet courant).
- **Repli** : la barre latérale se masque complètement (8 px de gouttière conservés pour garder le coin arrondi lisible). Transition CSS interruptible de 200 ms, courbe `cubic-bezier(0.23, 1, 0.32, 1)` : la largeur du conteneur se réduit pendant que la colonne interne (largeur fixe, donc sans reflux des libellés) glisse et s'estompe ; une fois repliée elle est `inert` et `visibility: hidden`. Le bouton « Expand sidebar » apparaît alors dans la barre supérieure. État persistant (préférences locales, réglable aussi dans Settings). `Ctrl/⌘ B` bascule **sans animation** (action clavier).
- **Mobile (< 768 px)** : panneau plein écran sans bordure ; la même navigation s'ouvre dans un tiroir à gauche (dialogue Radix, focus piégé, fermeture Échap, focus initial sur la page courante) depuis le bouton « Open navigation ». Pas de barre d'onglets en bas : le tiroir donne accès aux projets et au compte, ce qu'une barre de quatre onglets ne permettait pas.
- **Détail de tâche** inchangé côté comportement (piloté par l'URL) : panneau latéral en ligne à partir de 1280 px, tiroir à droite en dessous.
- Lien d'évitement « Skip to content » vers `main`.

## Pages

- **Overview** = « ce qui m'attend aujourd'hui » : date, salutation (`Welcome, <prénom>`), phrase de synthèse (en retard / dû aujourd'hui / 7 jours), bandeau de comptes par statut avec barre de progression empilée, puis trois sections de vraies lignes de tâche (Overdue, Due this week, In progress) avec statut, projet, échéance et assigné, et la liste des projets (tâches ouvertes, progression). États vides explicatifs et parcours d'amorçage en trois étapes quand l'espace est vide.
- **Connexion / inscription** : logo, proposition de valeur « Plan, assign and ship work together. », et sur grand écran une miniature décorative du tableau (À faire / En cours / Terminé, avec assignés et échéances), masquée aux technologies d'assistance.
- Tableau : colonnes 16 px en retrait dans le panneau, cartes 12 px ; défilement horizontal interne quand la largeur manque (jamais de débordement global). Liste : marqueur de projet + identifiant, échéance et assigné, ligne de méta sur mobile.

## Logo et identité pixel

Nouvelle marque : une tuile carrée arrondie (rayon 25 %) couleur accent contenant **trois cellules qui montent en diagonale**, de plus en plus lumineuses (45 %, 72 %, 100 %) : une tâche qui avance de « À faire » à « Terminé ». Elle garde l'ADN pixel de l'ancienne matrice 3×3 mais supprime les cellules inactives grises qui la rendaient illisible, et la tuile pleine la rend reconnaissable de 16 à 32 px (comparée en rendu réel à cinq variantes : escalier, grille 2×2, cellules espacées, version contour). Composants `Logo` / `Brand` dans `apps/web/src/components/pixel.tsx`, même géométrie dans `apps/web/public/favicon.svg`. Le loader anime les trois mêmes cellules ; les états vides en utilisent la version contour.

**Marqueurs de projet** : tuile teintée avec l'initiale du projet, couleur dérivée de l'identifiant parmi huit teintes (toutes ≥ 4,5:1 sur les surfaces sombres) ; les projets se distinguent par la couleur **et** la lettre (auparavant tous portaient le logo).

Glyphes conservés : priorités LOW/NORMAL/HIGH en matrices 3×3 monochromes, statuts en glyphes 5×5 colorés selon la sémantique ci-dessus. Icônes d'interface : Lucide.

## Mouvement

Principes d'Emil Kowalski : on n'anime que `transform` et `opacity` (exception assumée : la largeur du conteneur de la barre latérale, seule façon de faire refluer le contenu), courbes ease-out fortes, sorties plus rapides que les entrées, tout sous 300 ms sauf tiroirs.

| Élément | Animation |
|---|---|
| Appui sur un bouton | `scale(0.97)`, 160 ms |
| Menus, popovers | depuis leur déclencheur (`transform-origin` Radix), `scale(0.97)` + opacité, 150 ms / sortie 100 ms |
| Infobulles | 125 ms pour la première, instantanées ensuite (`skipDelayDuration`) |
| Modales | centrées, 180 ms / sortie 120 ms |
| Tiroirs | courbe iOS `cubic-bezier(0.32, 0.72, 0, 1)`, 240 ms / sortie 180 ms |
| Panneau de détail en ligne | léger glissement de 8 px, 160 ms (ouvert souvent) |
| Toasts | transition depuis `@starting-style` (interruptible) |
| Barre latérale | transition 200 ms interruptible ; aucune animation au clavier |
| Palette de commandes, clics de navigation | aucune animation (usage clavier / très fréquent) |

Survols limités aux couleurs et conditionnés par `(hover: hover)` (comportement par défaut de Tailwind v4). `prefers-reduced-motion` : plus de déplacement ni d'échelle, seulement de courts fondus ; barre latérale instantanée ; loader statique. Les squelettes reprennent la structure finale (en-tête de l'Overview, colonnes, lignes) pour éviter les sauts de mise en page.

## Accessibilité

Repères (`main`, `nav` Primary / Projects / Breadcrumb, `aside` Sidebar), noms accessibles sur toutes les icônes, focus visible 2 px, contrastes AA, cibles 44 px sur mobile, alternative clavier au glisser-déposer (menu de statut sur chaque carte et ligne), barre latérale repliée retirée de l'ordre de tabulation (`inert`). Vérifié par la suite axe des E2E (`tests/e2e/a11y.spec.ts`).

## Écarts assumés par rapport à la spécification initiale

`references/TaskFlow-Specification.md` (§2–3) décrivait un rail teinté bordeaux de 64/220 px, des rayons 4/6/8/12, la matrice de logo `001/010/100` avec cellules inactives et une barre d'onglets mobile. À la demande du propriétaire (contraintes de marque levées), ces points sont remplacés par la palette graphite, l'échelle 4/8/12/16, la barre latérale à plat repliable, le tiroir mobile et le nouveau logo décrits ci-dessus. Les matrices de priorité et le principe « jamais le glisser-déposer seul » sont conservés. Le document de référence n'a pas été modifié.

Captures réelles (Playwright, Chromium, données de fixtures) : `docs/evidence/redesign/` (1440×900, 768×1024, 390×844).
