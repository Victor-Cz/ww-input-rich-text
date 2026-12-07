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
- Pas encore dans ce mode : les curseurs des collaborateurs dans le texte.
- Détail et contrat du pont : `src/utils/bridgeProvider.js`.

## Blocs embarqués

- `useEmbeds` (Settings, éteint par défaut) : autorise dans le texte des blocs rendus par les éléments WeWeb du projet, entre deux paragraphes (`embedLayoutElement`, « Embed template ») ou dans une phrase (`inlineEmbedLayoutElement`, « Inline embed template »). Le composant ne sait rien de ce qu'un bloc montre.
- Un bloc garde `id`, `type` (libre : `metric`, `chart`…) et `data` (ses réglages, un objet JSON). Le gabarit les lit dans le contexte local `embed` : `{ id, type, data, inline, selected }` ; il choisit quoi afficher selon `type`.
- Actions : `insertEmbed(type, data, inline)` rend l'id du bloc posé au curseur ; `updateEmbed(id, data, type)` remplace ses réglages ; `removeEmbed(id)` ; `getEmbeds()`.
- Dans le contenu : `<div data-embed="type" data-embed-id="…" data-embed-data="{…}">` (bloc) ou la même chose sur un `<span>` (dans une phrase). Sans `useEmbeds`, l'éditeur ne garde pas ces balises.
- Un bloc collé en double reçoit un nouvel id (modification locale seulement, éditeur modifiable).
- Chargé à la demande : `extensions/Embeds.js` et son composant ne sont téléchargés que si `useEmbeds` est actif. Toute nouvelle fonctionnalité du composant suit cette règle (comme l'analyse SEO).
- En collaboration, un serveur qui écrit le document doit connaître les nœuds `embed` et `inlineEmbed` (attributs `id`, `type`, `data` en texte JSON), sinon ils disparaissent du document partagé.

## État vide

- `useEmptyLayout` (Settings) : tant que le document est vide, le conteneur « Empty state » du navigateur (`emptyLayoutElement`) s'affiche centré sur la zone de texte, à la place du placeholder. Il disparaît dès qu'il y a du contenu.
- Vide = le texte se réduit à un paragraphe vide (le frontmatter est ignoré). En collaboration, seulement une fois le document synchronisé.
- Un clic sur l'état vide place le curseur dans le texte, sauf sur un lien, un bouton ou un champ (`a`, `button`, `input`, `textarea`, `select`, `label`, `[role="button"]`) qu'il contient.
- `forceEmptyLayoutDisplay` (éditeur WeWeb seulement) : affiche toujours l'état vide, pour le construire.
- Variable `isEmpty` (lecture seule) : le même état vide, à binder dans la page.
