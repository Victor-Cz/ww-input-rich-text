# Analyse SEO

Extension activable du composant rich text : calcule en temps réel un score SEO
global et des scores détaillés sur le contenu de l'éditeur, sans aucun élément
visuel. La sortie est exposée dans une variable pour construire librement l'UI
côté WeWeb.

## Activation

Settings → **SEO analysis** (`enableSeoAnalysis`, off par défaut).
Désactivée : aucune analyse, variable `seo` à `null`, module non chargé
(import dynamique), propriétés masquées.

L'analyse tourne automatiquement : débouncée (~500 ms) à chaque modification du
contenu, immédiate quand une entrée SEO change.

## Entrées (propriétés bindables)

| Propriété | Type | Rôle |
| --- | --- | --- |
| `seoKeyword` | Text | Mot-clé principal (un seul) |
| `seoKeywordSynonyms` | Array | Variantes proches, équivalentes au principal dans tous les checks |
| `seoKeywordMatching` | Select (bindable) | Correspondance du mot-clé principal (+ synonymes) : `exact`, `stopWords` ou `anyOrder` (défaut) — voir plus bas |
| `seoSecondaryKeywords` | Array | Mots-clés secondaires (sujets connexes), scorés à part |
| `seoSecondaryKeywordsMatching` | Select (bindable) | Correspondance des mots-clés secondaires : `exact` (défaut), `stopWords` ou `anyOrder` |
| `seoMetaTitle` / `seoMetaDescription` | Text | Metas de la page, scorées si fournies (catégorie `meta`) |
| `seoSiteDomain` | Text | Domaine ou URL complète du site (`https://www.monsite.com/page` accepté) — distingue liens internes/externes ; les URL relatives sont internes |
| `seoLang` | Select | `en` (défaut) ou `fr` — langue d'analyse (listes de mots, seuils, heuristiques) |
| `seoUiLang` | Select | Langue des textes exposés (titles, descriptions, messages) — suit `seoLang` par défaut |
| `seoExpectH1` | OnOff | Le H1 est-il écrit dans l'éditeur (off si la page le fournit) |
| `seoHighlightColor` | Color | Couleur par défaut du surlignage (`highlightSeoCheck`) ; l'argument `Color` de l'action la surcharge par appel |
| `seoRail` | OnOff | Réglette le long du bord droit pendant un surlignage : un repère par ligne surlignée, un clic y mène |
| `seoWordLists` | Object (binding) | Surcharge des listes : `{ stopWords, genericAnchors, powerWords, sentimentWords, transitionWords, complexWords }` |

Les arrays acceptent aussi une chaîne séparée par des virgules.

### Une même recherche, autrement écrite

Un mot-clé est reconnu sous toutes ses écritures (`textUtils.js`), quel que soit
le mode de correspondance :

| Écriture | Exemples |
| --- | --- |
| Casse, accents | `Vérification` = `verification` |
| Singulier, pluriel | `dossier` = `dossiers`, `tableau` = `tableaux`, `local` = `locaux`, `catégorie` = `catégories`, `company` = `companies` |
| Féminin, participe, présent | `social` = `sociale`, `premier` = `première`, `optimiser` = `optimisé` |
| Mot composé, collé ou non | `auto-entrepreneur` = `auto entrepreneur` = `autoentrepreneur` : deux mots ne sont collés que si l'autre côté les écrit collés, sans liste de préfixes |
| Nom d'action et infinitif (français, sauf en `exact`) | `déclaration` = `déclarer`, `hébergement` = `héberger`, `vérification` = `vérifier` |

Ce n'est pas un lemmatiseur complet, et il préfère manquer un rapprochement que
confondre deux recherches :

- le nom d'action ne rejoint que l'infinitif : `recommandation` n'est pas
  `recommandée`, `association` n'est pas `associé`, `formation` n'est pas `forme` ;
- les terminaisons verbales ambiguës (`-ons`, `-ent`, `-ais`, `-ait`) sont
  ignorées : elles collisionnent avec des noms courants (soluti**ons**,
  docum**ent**s) ;
- une négation compte : `logiciel pas cher` n'est pas `logiciel cher`, `facture
  sans TVA` n'est pas `facture TVA` ;
- le redoublement de consonne anglais (run / running) n'est pas géré.

Ce qu'aucune règle ne relie (« CA » pour « chiffre d'affaires », « comptable »
pour « comptabilité ») se déclare dans `seoKeywordSynonyms`.

`compareKeywords(keyword, query, { stopWords, lang })` dit ce qu'une recherche
est pour un mot-clé, avec ces règles : `'same'` (la même, autrement écrite),
`'longer'` (le mot-clé et d'autres mots) ou `null`. L'éditeur ne s'en sert pas ;
Search y rapproche les recherches Google d'un mot-clé. Les paires de référence
sont dans `tests/keywordPairs.csv` : y ajouter toute erreur vue en réel, avant de
toucher aux règles.

### Correspondance des mots-clés

Trois modes, du plus strict au plus souple, réglables séparément pour le
principal (`seoKeywordMatching`) et pour les secondaires
(`seoSecondaryKeywordsMatching`). Les « petits mots » (mots vides : le, la, de,
des, d', un, et, pour… — liste par langue, surchargeable via
`seoWordLists.stopWords`) sont des mots grammaticaux sans sens propre.

| Mode | Règle | `notes frais` dans « notes de frais » | `Indy synchronisation bancaire` dans « la synchronisation bancaire d'Indy » |
| --- | --- | --- | --- |
| `exact` | L'expression telle quelle, mots contigus dans l'ordre | ✗ | ✗ |
| `stopWords` | Même ordre, petits mots ignorés des deux côtés et tolérés entre les mots | ✓ | ✗ |
| `anyOrder` | Tous les mots significatifs dans une même phrase, n'importe quel ordre | ✓ | ✓ |

`stopWords` sert aux requêtes brutes des outils SEO (`comparatif solution
vérification identité` → « comparatif des solutions de vérification
d'identité ») ; un mot de contenu **étranger** intercalé rompt toujours le match.

`anyOrder` (défaut du principal) traite le mot-clé comme une requête de
recherche, pas une expression qu'on écrit telle quelle — comme Yoast. Une phrase
compte autant d'occurrences que son mot le moins répété (principal et synonymes
ne se cumulent pas) ; le surlignage montre les mots trouvés. Des mots répartis
sur plusieurs phrases ne comptent pas ; un titre, une ancre, un alt ou le meta
title comptent comme une seule phrase.

Le mode du principal vaut partout où il est cherché : occurrences, densité,
introduction, répartition, H1, sous-titres, alt d'images, ancres de liens, meta
title et meta description. Quand il n'est pas trouvé mais qu'une partie de ses
mots l'est, l'intro, le H1 et le meta title le notent « en partie présent ».

Une phrase se termine par `.` `!` `?` ou `…` suivi d'un espace (ou en fin de
texte). Ne coupent pas : un point sans espace après (`2.5`, `indy.fr`), un point
après une abréviation (`vs.`, `M.`, `cf.`, `e.g.`…), un point ou `…` suivi d'une
minuscule (`etc. et`, `hésite… puis`). Ce découpage sert aussi aux checks de
lisibilité (longueur des phrases, transitions, voix passive…).

## Scoring

- **Score par check : 0-100 continu**, proportionnel à la distance à l'objectif
  (exposé en clair dans la clé `objective`). Exemples : 250 mots pour une cible
  de 300 → 83 ; densité 0,4 % pour une zone optimale 0,5-3 % → 80 ; 1 image sans
  alt sur 2 → 50. Les checks binaires par nature (`singleH1`, `competingAnchor`,
  `centeredContent`…) donnent 0 ou 100.
- **Statut dérivé du score** : `good` ≥ 80 · `warning` 40-79 · `bad` < 40 ·
  `na` = non applicable (exclu du global).
- **Score global et par catégorie : moyenne pondérée** par l'importance du check
  (`weight`) : critique = 4 (`textLength`, `headingHierarchy`, `keywordInIntroduction`,
  `keywordDensity`, `metaTitleKeyword`), standard = 2, mineur = 1.
  Le catalogue de checks est **commun avec l'[analyse GEO](GEO.md)** : chaque
  check a un poids par score (`scoring.js`, `CHECK_WEIGHTS`) ; `seo.checks`
  n'expose que ceux de poids SEO > 0.
- **Grade** : `green` > 80 · `orange` 51-80 · `red` ≤ 50 — mais un check
  **critique en échec plafonne le grade à `orange`** (global et catégorie),
  quel que soit le score ; ses ids sont listés dans `criticalIssues`.

## Variable exposée `seo`

```js
{
  score: 78,             // score global 0-100 (moyenne pondérée, checks na exclus)
  grade: 'orange',       // green (> 80) | orange (51-80) | red (≤ 50), plafonné si criticalIssues
  criticalIssues: ['headingHierarchy'],   // checks critiques (weight 4) en échec
  highlighting: false,   // true tant que des éléments SEO sont surlignés dans l'éditeur
  scores: {              // sous-score 0-100 par catégorie (null si non applicable)
    structure, headings, readability, links, images, keyword, meta, credibility
  },
  categories: [          // les mêmes, avec labels localisés et grade plafonné
    { id: 'structure', name: 'Structure', description: '…', score: 77, grade: 'orange' },
    // ...
  ],
  checks: [              // un objet par check
    {
      id: 'keywordDensity',
      title: 'Densité du mot-clé',       // localisé (seoUiLang)
      description: 'Vérifie que…',       // localisé
      objective: 'Densité entre 0,5 et 3 %',  // la cible à atteindre, en clair (localisé)
      category: 'keyword',
      status: 'good',        // good | warning | bad | na
      score: 100,            // 0-100 continu, null si na
      weight: 4,             // importance dans la moyenne : 4 critique · 2 standard · 1 mineur
      value: 1.2,            // valeur mesurée — toujours un scalaire (nombre, chaîne ou booléen)
      target: null,          // objectif chiffré quand il dépend du contenu (ex. nb d'images/liens visé), sinon null
      matchCount: 8,         // nb d'occurrences surlignables dans l'éditeur
      clickable: true,       // l'action highlightSeoCheck a quelque chose à montrer
      message: 'La densité du mot-clé est bonne (1.2 %).',
    },
    // ...
  ],
  stats: {
    wordCount, charCount, sentenceCount, paragraphCount,
    headings: { h1, h2, h3, h4, h5, h6 }, lists, tables,
    images, imagesWithoutAlt, internalLinks, externalLinks,
    keywordOccurrences, keywordDensity, fleschScore, readingTimeMinutes
  },
  keywords: {
    // null sans mot-clé principal. occurrences / density comptent aussi les synonymes
    // sections : occurrences dans chaque partie de l'article, dans l'ordre de seo.sections
    main: { term: 'chaussure running', occurrences: 8, density: 1.2, sections: [2, 5, 1] },
    // un objet par mot-clé secondaire, dans l'ordre de seoSecondaryKeywords ([] sans secondaires)
    secondary: [
      { id: 'secondaryKeyword:amorti', term: 'amorti', count: 3, found: true, sections: [0, 3, 0] },
      { id: 'secondaryKeyword:drop', term: 'drop', count: 0, found: false, sections: [0, 0, 0] },
    ]
  },
  // les parties de l'article : l'introduction (title ''), puis chaque H2 avec ses sous-sections ; [] pour un article vide
  sections: [{ title: '' }, { title: 'Bien choisir' }, { title: 'Entretenir' }]
}
```

`keywords.secondary` donne le détail que le check `secondaryKeywords` résume en
pourcentage (même matching, mêmes écritures reconnues) : une
liste de chips ✓ / ✗ est un simple repeat dessus. L'`id` de chaque entrée se
passe à `highlightSeoCheck` pour surligner ce terme seul. Pour surligner le
mot-clé principal, utiliser le check `keywordDensity` (ses plages sont toutes les
occurrences du principal et de ses synonymes).

## Check ids

Les checks marqués † sont partagés avec le GEO (voir [GEO.md](GEO.md)).

- **structure** : `textLength`, `headingHierarchy` (unicité du H1 **+** hiérarchie
  des niveaux), `subheadingDistribution`† (longueur des sections : 80-300 mots,
  moyenne des sections), `paragraphLength`, `structuredContent`† (format adapté :
  liste numérotée si procédure, tableau si comparatif, sinon ≥ 1 liste ou
  tableau), `centeredContent`, `answerFirst`† (toute la **structure** des titres est ici)
- **headings** (**contenu** des titres) : `headingLength`, `keywordInH1`,
  `keywordInSubheadings`, `secondaryInSubheadings` (les checks mot-clé sont na
  sans mot-clé / sans secondaires), `questionHeadings`†, `descriptiveHeadings`†
- **readability** : `sentenceLength`, `transitionWords`,
  `consecutiveSentences`, `passiveVoice`, `complexWords`, `vagueLanguage`†
  (le score Flesch, composite de `sentenceLength` + `complexWords`, est
  disponible dans `stats.fleschScore` mais n'est pas un check)
- **links** : `outboundLinks`, `internalLinks`, `genericAnchors`, `emptyLinks`,
  `competingAnchor` (ancre = mot-clé ; na sans mot-clé)
- **images** : `imagePresence` (présence + quantité vs longueur du texte),
  `imageAlt`, `keywordInImageAlt` (na sans mot-clé). L'image à la une du
  frontmatter (`featured_image`, son alt `featured_image_alt`) compte comme
  une image de plus, sans surlignage : elle n'est pas dans le texte
- **keyword** : `keyphraseLength`, `keywordInIntroduction`, `keywordDensity`,
  `keywordDistribution`, `secondaryKeywords` (présence des mots-clés secondaires ;
  na sans secondaires), `definition`†
- **meta** : `metaTitleKeyword` (présence + position), `metaTitleLength`,
  `metaTitleAttractiveness`, `metaDescriptionLength`, `metaDescriptionKeyword`
- **credibility** : `sourcedFacts`† (phrases chiffrées attribuées à une source)

## Actions

- **Highlight SEO/GEO check** (`highlightSeoCheck(checkId, color?)`) : surligne dans
  l'éditeur toutes les occurrences liées au check (mots, phrases, blocs, images)
  et scrolle vers la première. Retourne `false` si le check n'a rien à montrer —
  la clé `clickable` du check l'indique à l'avance (pour n'afficher l'« œil »
  que sur les checks concernés). `checkId` accepte aussi l'`id` d'un mot-clé
  secondaire (`seo.keywords.secondary[].id`) : seules ses occurrences sont
  surlignées (rien à montrer si `found` est `false`). Accepte aussi les ids
  des checks GEO et des passages (`geo.passages[].id`).
  Le surlignage est **persistant** : il suit les frappes en direct, puis ses
  plages sont **recalculées à chaque ré-analyse** — les occurrences corrigées
  disparaissent, les nouvelles apparaissent — jusqu'à `clearSeoHighlight` ou un
  highlight sur un autre check.
  Couleur : argument `Color` de l'action > propriété `seoHighlightColor` >
  défaut de l'extension (jaune translucide).
- **Clear SEO/GEO highlight** (`clearSeoHighlight()`) : désactive le mode et efface
  le surlignage.

Le champ **`seo.highlighting`** (booléen) est `true` tant que des éléments SEO
sont surlignés dans l'éditeur, `false` sinon (effacé, corrigé, ou extension
désactivée). Utile pour n'afficher un bouton « effacer le surlignage » que
lorsqu'il y a quelque chose à effacer.

## Trigger event

- **On SEO score change** (`seo:change`) : `{ score, grade, scores }` — émis à la
  première analyse puis à chaque changement de score ou de grade.

## Architecture

- `src/seo/` : analyseur pur (aucune dépendance), chargé en import dynamique —
  `analyzer.js` (orchestrateur : `analyzeContent` → `{ seo, geo }`,
  `analyzeModel` pour un modèle déjà extrait), `extractors.js` (une traversée du
  doc ProseMirror → modèle avec positions ; `assembleModel` indépendant de
  ProseMirror), `checks/*.js` (un module par catégorie), `scoring.js` (poids
  par score), `passages.js`, `i18n/` (fr/en), `wordlists.js`, `textUtils.js`.
- `src/extensions/SeoHighlighter.js` : extension Tiptap de décorations
  multi-plages, inerte hors surlignage.
- Intégration unique dans `wwElement.vue` : variable `seo`, debounce, actions.

Les seuils suivent les grilles Yoast SEO (scoring officiel) et Rank Math.
