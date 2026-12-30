# Element component starter

This is an element for [weweb.io](https://www.weweb.io/).

## Installation

To run locally, first install all dependencies with `npm i`

## Start

To serve locally, run `npm run serve --port=[PORT]`, and then go to Weweb editor, open developper popup and add your custom element.

## Build

Before release, you can check build error by running `npm run build --name=my-element`

## Documentation

- [AI.md](AI.md) — AI menu (custom modification types, placeholders, triggers)
- [SEO.md](SEO.md) — SEO analysis extension (exposed `seo` variable, checks, highlight actions)
- [OUTLINE.md](OUTLINE.md) — Headings outline (exposed `outline` / `currentHeading` variables, scroll tracking, navigation actions)

## Poids du composant

- Le composant est sur tous les projets : une fonctionnalité nouvelle se charge à la demande (import dynamique, derrière son option), comme l'analyse SEO / GEO (`seo/analyzer.js`) et les blocs embarqués (`extensions/Embeds.js`). Rien d'elle ne s'importe en haut de `wwElement.vue`.
- `stubs/extension-bubble-menu` et `stubs/extension-floating-menu` remplacent les deux menus de Tiptap (dépendances `file:` + `overrides` de `package.json`). `@tiptap/vue-3` les importe sans qu'on s'en serve, et les vrais paquets embarquent tippy.js et popper (environ 42 Ko minifiés). Pour s'en servir un jour : retirer les deux lignes de `dependencies`, le bloc `overrides` et le dossier `stubs/`, puis `npm i`.
- Mesure du 2026-12-06 (build front) : 1,05 Mo le fichier principal, dont environ un quart pour la collaboration et un huitième pour Markdown, tous deux encore chargés partout.

## Collaboration par la session de la page

- `collabBridge` (Settings, sous Collaboration, éteint par défaut) : l'éditeur n'ouvre aucune connexion. Il synchronise son texte par la session que la page tient déjà sur le même document : celle du `ww-collab-wrapper` où il est posé (trouvée par `inject('wwCollab')`, contrat v1 du wrapper), sinon celle de `ww-vueflow-wrapper` (option « Partager la session avec la page »), publiée sur `window.__wwCollabBridge`. Une seule connexion, une seule présence pour la page.
- Seul `Document ID` compte (le même nom de document que l'autre composant, ex. `article:<uuid>`) ; `WebSocket URL` et le token sont ignorés.
- Se comporte comme le serveur du template : pas de versions ; l'enregistrement et les états du serveur viennent du composant qui tient la session (`saveDocument` ne fait rien).
- Une coupure de la session coupe le lien ; à la session suivante, l'éditeur repart d'un document neuf (même chemin qu'une époque périmée).
- Dans un `ww-collab-wrapper`, l'auteur d'une écriture du serveur (l'agent, `user.writer`) est repris de la présence du wrapper : son texte se dévoile (réglages `agent…`) et le suivi marche comme avec une connexion propre. Sans wrapper (pont de la fenêtre), non.
- Pas encore dans ce mode : les curseurs des collaborateurs dans le texte.
- Détail et contrat du pont : `src/utils/bridgeProvider.js`.

## Blocs embarqués

- `useEmbeds` (Settings, éteint par défaut) : autorise dans le texte des blocs rendus par les éléments WeWeb du projet, entre deux paragraphes (`embedLayoutElement`, « Embed template ») ou dans une phrase (`inlineEmbedLayoutElement`, « Inline embed template »). Le composant ne sait rien de ce qu'un bloc montre.
- Un bloc garde `id`, `type` (libre : `metric`, `chart`…) et `data` (ses réglages, un objet JSON). Le gabarit les lit dans le contexte local `embed` : `{ id, type, data, inline, selected }` ; il choisit quoi afficher selon `type`.
- Actions : `insertEmbed(type, data, inline)` rend l'id du bloc posé au curseur ; `updateEmbed(id, data, type)` remplace ses réglages (le bloc reste sélectionné s'il l'était) ; `removeEmbed(id)` ; `getEmbeds()`.
- Dans le contenu : `<div data-embed="type" data-embed-id="…" data-embed-data="{…}">` (bloc) ou la même chose sur un `<span>` (dans une phrase). Sans `useEmbeds`, l'éditeur ne garde pas ces balises.
- Un bloc collé en double reçoit un nouvel id (modification locale seulement, éditeur modifiable).
- Variable `selectedEmbed` (lecture seule) : le bloc sélectionné dans le texte, `{ id, type, data, inline }`, ou `null`. Pour montrer ses réglages à côté de l'éditeur et les enregistrer avec `updateEmbed`.
- Les styles du texte (paragraphes, titres, liens, tableaux, citations…) ne s'appliquent pas dans un bloc : `:not(.embed-node *)` sur ces règles, et `.embed-node` repart des valeurs de la page pour ce qui s'hérite (taille, interligne, alignement). Une CSS d'éditeur posée par le projet doit faire de même.
- Chargé à la demande : `extensions/Embeds.js` et son composant ne sont téléchargés que si `useEmbeds` est actif. Toute nouvelle fonctionnalité du composant suit cette règle (comme l'analyse SEO).
- En collaboration, un serveur qui écrit le document doit connaître les nœuds `embed` et `inlineEmbed` (attributs `id`, `type`, `data` en texte JSON), sinon ils disparaissent du document partagé.

## Sections fixes

- `fixedSections` (Settings, éteint par défaut) : pour un contenu dont les sections sont décidées ailleurs (une fiche de Search : Présentation, Accès, FAQ). Les titres H2 qui portent un `sectionId`, posé par le serveur collab, deviennent des séparations : leur nom et une ligne. Personne ne les renomme, ne les déplace ni ne les efface ; leur note (ce qu'on y écrit) s'affiche en gris à la place du texte, tant que la section est vide. On écrit entre eux.
- Effacer une sélection qui traverse des sections, ou taper par-dessus, vide leur texte et garde les titres. Un titre H1 à H3 ajouté dans une section passe en H4. Un clic sur un titre ou une note met le curseur dans le texte de la section. Un titre fixe n'a pas de poignée de déplacement.
- Ce qui vient de Yjs (le serveur, un collègue, une annulation) passe toujours : le serveur reste seul juge des sections, l'éditeur évite seulement qu'on les touche.
- La ligne : variable CSS `--rich-fixed-section-line`, `#ebebeb` par défaut.
- Chargé à la demande (`extensions/FixedSections.js`, `utils/fixedSections.js`) ; changer l'option recharge l'éditeur.

## Glisser-déposer

- `enableDragDrop` (Settings, éteint par défaut) : la poignée qui apparaît au survol déplace aussi chaque autre bloc de premier niveau, seul : paragraphes, listes, citations, titres H4 à H6, images, tableaux, blocs embarqués. Celle des titres H2 / H3, toujours là, déplace leur section ; le H1, le frontmatter et les notes de section ne bougent pas. Un seul mécanisme pour tous : `components/BlockControls.vue`.
- Toutes les poignées sont sur une même colonne, juste avant le début du texte (celui du premier paragraphe ou titre), que le projet décale ses blocs par une marge ou un padding : centrée sur la première ligne d'un bloc de texte, en haut d'une image, d'un tableau ou d'un bloc embarqué. Elle reste affichée quand la souris passe dans la marge pour aller la chercher. Celle d'un bloc sans texte s'aligne sur le haut de ce qu'il dessine (la carte d'un bloc embarqué, l'image : le premier élément qui a une bordure, un fond ou une image), pas sur sa boîte, que le gabarit du projet peut décaler.
- Un clic sur la poignée, sans glisser, sélectionne le bloc en entier (le titre pour une section) et ouvre son menu : Monter, Descendre (d'un cran, aux mêmes places que le glisser ; grisé au bord), Supprimer (la section entière pour un titre H2 / H3). Un seul pas d'annulation ; Échap ou un clic ailleurs le ferme. Un bloc de texte sélectionné prend un fond léger (`--rich-block-selected-bg`, sinon la couleur de la ligne de dépôt à 10 % ; arrondi `--rich-block-selected-radius`, 6 px) ; un bloc embarqué se montre sélectionné par son gabarit, qui lit `selected` dans son contexte local `embed`.
- Un bloc se pose entre deux blocs de premier niveau, jamais avant le frontmatter ni entre un titre et sa note de section ; une section suit ses propres règles (`utils/sections`). Le déplacement est un seul pas d'annulation ; une image, un tableau ou un bloc embarqué reste sélectionné, un bloc de texte garde le curseur (au début du bloc s'il était ailleurs).
- Où le bloc va se poser : une ligne de 2 px dans l'interstice, à la largeur du texte voisin (comme une ligne de séparation), pour un bloc déplacé comme pour un bloc glissé depuis la page.
  - Prop `dropGhostColor` : sa couleur (sinon la variable `--rich-drop-ghost-color`, puis `--btn-focus-border`, puis `#1784DE`).
  - `useDropGhostLayout` : le conteneur « Drop ghost » du navigateur (`dropGhostLayoutElement`) remplace la ligne, posé par-dessus le texte (il ne le pousse pas), de la hauteur du bloc (le titre pour une section, entre 24 et 160 px ; `dropGhostHeight` pour une hauteur fixe). Il lit le contexte local `drop` : `{ kind, type, data, height, external }`.
- Dépôt depuis la page : un élément qui porte `draggable="true"` et `data-rich-drop='{"type":"chart","data":{"key":"visibility.trend"}}'` se lâche n'importe où sur l'élément (sur le texte, sur un bloc embarqué, ou dans la place libre sous le texte), sans workflow. Le glisser est pris au niveau du document, avant les vues de nœud des blocs embarqués et des images, qui gardaient sinon pour elles les glissers qui les traversent. Il devient un bloc embarqué de ce type et de ces données à l'endroit du dépôt, comme avec l'action `insertEmbed` (`useEmbeds` requis). Le gabarit « Drop ghost » fait alors 80 px de haut, sauf `dropGhostHeight`.
- Un glisser de texte ou de fichier reste à ProseMirror, avec sa ligne de dépôt (dropcursor) : l'extension ne prend que les glissers qui portent un bloc de la page.
- Chargé à la demande : `extensions/DragDrop.js`, `components/DropGhost.vue` et `utils/blocks.js` ne sont téléchargés que si `enableDragDrop` est actif. Sans lui, la poignée ne sert qu'aux sections, avec la ligne de dépôt.
- En édition seulement : ni en lecture seule, ni dans l'éditeur WeWeb.
- Le curseur posé entre deux blocs, devant ou derrière un bloc sans texte (bloc embarqué, image, tableau), est un trait vertical comme celui du texte, pas la barre horizontale de ProseMirror.

## État vide

- `useEmptyLayout` (Settings) : tant que le document est vide, le conteneur « Empty state » du navigateur (`emptyLayoutElement`) s'affiche centré sur la zone de texte, à la place du placeholder. Il disparaît dès qu'il y a du contenu.
- Vide = le texte se réduit à un paragraphe vide (le frontmatter est ignoré). En collaboration, seulement une fois le document synchronisé.
- Un clic sur l'état vide place le curseur dans le texte, sauf sur un lien, un bouton ou un champ (`a`, `button`, `input`, `textarea`, `select`, `label`, `[role="button"]`) qu'il contient.
- `forceEmptyLayoutDisplay` (éditeur WeWeb seulement) : affiche toujours l'état vide, pour le construire.
- Variable `isEmpty` (lecture seule) : le même état vide, à binder dans la page.
