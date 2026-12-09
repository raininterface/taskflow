# Spécification produit

Référence : `references/TaskFlow-Specification.md` (périmètre, règles métier, exigences AUTH-01…QA-01) et `references/Projet_M1-DEV1_TaskFlow.pdf`. Ce document résume ce qui est implémenté.

Implémenté : inscription/connexion/sessions persistantes, profil, projets, membres et rôles ADMIN/MEMBER, tâches (CRUD, statut, priorité, échéance, étiquettes, affectation), retards, recherche et filtres combinables (URL), tableau de bord, vues Board/List, glisser-déposer de statut, détail latéral routé, historique d'activité minimal, palette de commandes (Ctrl/Cmd+K), navigation responsive.

Hors périmètre (non implémenté volontairement) : sous-tâches, calendrier, Gantt, pièces jointes, commentaires, chat, intégrations, temps réel, IA, abonnement, multi-workspace, notifications externes, thème clair.

## Évolution : colonnes de workflow étendues

Le tableau passe de 3 à 5 statuts, à la manière d'un tableau Jira : Backlog, To do, In progress, In review, Done (enum `Status`, migration `add_backlog_and_review_statuses`, schéma partagé, tableau de bord, OpenAPI). Les tâches existantes ne changent pas. Le seed neuf place une tâche en Backlog et une en In review. Cette évolution dépasse la spécification initiale (3 statuts) à la demande du propriétaire du produit.
