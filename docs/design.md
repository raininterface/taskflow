# Design system

Tokens CSS dans `apps/web/src/styles/index.css` (`@theme`) : valeurs exactes de la spécification (canvas #0C0C0C, shell #21191C, surface #121212, focus #7498D9, etc.). Geist Sans/Mono embarquées. Rayons 4/6/8/12, bordures 1 px.

Identité pixel : `apps/web/src/components/pixel.tsx` — matrice Path 3×3 (`001/010/100`), priorités LOW/NORMAL/HIGH (matrices imposées, monochromes), glyphes de statut 5×5, marqueurs de projet, loader (3 pixels actifs, statique en reduced motion). Icônes de navigation : Lucide.

Motion : menus 140 ms ease-out (sortie 90 ms), drawer 220 ms, rail 200 ms, cartes en layout spring (Motion), palette sans animation (usage fréquent au clavier), reduced motion désactive les mouvements non essentiels.

Accessibilité : noms accessibles sur toutes les icônes, couleurs jamais seules (libellé « Overdue », libellés de statut/priorité), focus visible 2 px, cibles 44 px sur mobile, alternative clavier au glisser-déposer.
