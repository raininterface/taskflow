# Limites connues et risques résiduels

- Pas d'invitation par e-mail ni de réinitialisation de mot de passe (hors périmètre) ; ajout de membres uniquement pour comptes existants.
- Pas de suppression de compte utilisateur ; pas de persistance d'ordre manuel sur le Board (tri stable par date de création puis id).
- Rate limiting en mémoire par instance : non partagé entre plusieurs instances de l'API.
- Les tests de performance dépendent du matériel du runner ; les seuils sont des objectifs mesurés sur la configuration décrite dans le rapport qualité, non des garanties.
- Playwright est exécuté sur Chromium uniquement (desktop 1440×810 et Pixel 7) ; pas de Firefox/WebKit.
- Le drag and drop est vérifié avec la souris ; le tactile est couvert par l'alternative menu de statut (E-12), pas par un geste tactile simulé.
- La liste est limitée à 100 tâches par requête côté UI (pas de pagination infinie).
- Contraste WCAG AA : tokens choisis conformes à la spécification, mesure formelle outillée non automatisée (voir rapport qualité).
- `engines`: Prisma 7 annonce Node 20.19/22.12/24 ; l'environnement de développement utilisé a Node 26 (avertissement à l'installation, aucun échec constaté). CI en Node 22.
- Provenance des mesures k6 : campagne complète P-01..P-10 exécutée en un seul run sur le code final, en local (WSL2, API + PostgreSQL Docker + k6 sur la même machine), donc plus favorable qu'un environnement CI mutualisé ; à rejouer sur le runner de livraison.
- Jeu de données perf : 10 000 tâches + 1 000 tâches réservées aux mutations par VU (11 000 en base).
