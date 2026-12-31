// Utilitaires texte purs pour l'analyse SEO.

/**
 * Normalise un caractère : minuscule, sans accent.
 * Préserve la longueur 1:1 pour que les index restent valides.
 */
function normalizeChar(char) {
    const decomposed = char.normalize('NFD');
    const base = decomposed[0] || char;
    const normalized = base.toLowerCase();
    return normalized.length === char.length ? normalized : char.toLowerCase();
}

// normalize('NFD') + toLowerCase par caractère est coûteux et le résultat est
// une fonction pure du caractère : mémoïsé (l'alphabet réel d'un document est
// petit, le plafond n'est là que pour borner les cas pathologiques).
const CHAR_CACHE = new Map();
const CHAR_CACHE_MAX = 5000;

/**
 * Normalise un texte caractère par caractère (même longueur que l'entrée),
 * pour pouvoir mapper les index de match vers les positions d'origine.
 */
export function normalizeText(text) {
    let result = '';
    for (const char of String(text)) {
        // `for...of` itère par code point ; les caractères hors BMP (émojis)
        // comptent pour 2 unités UTF-16, on préserve la longueur UTF-16.
        let normalized = CHAR_CACHE.get(char);
        if (normalized === undefined) {
            normalized = normalizeChar(char);
            if (CHAR_CACHE.size < CHAR_CACHE_MAX) CHAR_CACHE.set(char, normalized);
        }
        result += normalized;
    }
    return result;
}

export function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const WORD_SPLIT_REGEX = /[\s ]+/;

/** Découpe un texte en mots (tokens non vides). */
export function splitWords(text) {
    return String(text)
        .split(WORD_SPLIT_REGEX)
        .map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
        .filter(Boolean);
}

export function countWords(text) {
    return splitWords(text).length;
}

/** Mots significatifs d'une phrase-clé (sans mots vides). */
export function contentWords(phrase, stopWords) {
    const stopSet = new Set(stopWords || []);
    return splitWords(normalizeText(phrase)).filter(word => !stopSet.has(word));
}

// Racinisation morphologique légère (fr + en). But : ramener les variations
// fléchies d'un mot (pluriels, féminins, conjugaisons courantes) à une racine
// commune, pour qu'elles comptent comme le mot-clé. Ce n'est PAS un lemmatiseur
// complet — on vise la tolérance, pas l'exactitude linguistique : quelques
// sur-racinisations (ex. « national » → « nation ») sont acceptées.
// Le texte est déjà normalisé (minuscules, sans accent) avant racinisation.
const MIN_STEM = 3;

// La racine se prend en deux temps, pour qu'un mot et son pluriel arrivent
// toujours au même endroit : le singulier d'abord, puis une terminaison.
//
// 1. Terminaisons du pluriel → leur singulier (la première qui s'applique).
const PLURALS = [
    ['eaux', 'eau'], // tableaux, réseaux
    ['aux', 'al'], // journaux, locaux
    ['ies', 'ie'], // catégories, companies
    ['s', ''],
    ['x', ''],
];

// 2. Terminaisons d'un singulier, de la plus longue à la plus courte (une seule
// est retirée, la plus longue applicable). Formes désaccentuées (é → e, ée → ee…).
// On couvre féminins, participes (-é) et présent (-e), plus les terminaisons
// anglaises. On EXCLUT volontairement les terminaisons verbales
// ambiguës (-ons, -ent, -ais, -ait) : elles collisionnent avec des noms très
// courants (soluti[ons], docum[ent]s, pal[ais]) et casseraient l'alignement
// singulier/pluriel des noms — de loin le cas dominant en SEO. Conséquence
// assumée : les formes conjuguées « optimisons / optimisent » ne se ramènent pas
// à « optimiser » (mais « optimise » et « optimisé » oui). Le nom d'action et
// son verbe (« optimisation / optimiser ») se rejoignent à part, voir verbKey.
const INFLECTIONS = [
    ['elle', 'el'], // professionnelle
    ['enne', 'en'], // européenne
    ['iere', 'i'], // première, comme premier
    ['tive', 'tif'], // administrative
    ['sive', 'sif'], // exclusive
    ['ale', 'al'], // sociale
    ['ing', ''],
    ['ied', 'i'],
    ['er', ''],
    ['ir', ''],
    ['ez', ''],
    ['ed', ''],
    ['ee', ''],
    ['e', ''],
    ['y', 'i'], // company, comme companies
];

// Noms anglais en -er qui, sans leur terminaison, deviendraient un autre mot
// (« customer » n'est pas « custom », « manager » n'est pas « manage »)
const NOUNS_IN_ER = new Set(['customer', 'manager']);

/** Remplace la première terminaison de la liste qui laisse au moins MIN_STEM caractères. */
function replaceEnding(word, endings) {
    for (const [ending, replacement] of endings) {
        const length = word.length - ending.length;
        if (length >= MIN_STEM && word.endsWith(ending)) return word.slice(0, length) + replacement;
    }
    return word;
}

/** Singulier d'un mot déjà normalisé (« process » et « business » gardent leur -ss). */
function singularize(word) {
    if (word.length <= MIN_STEM || word.endsWith('ss')) return word;
    return replaceEnding(word, PLURALS);
}

/** Racine d'un mot déjà normalisé (minuscules, sans accent). */
export function stemWord(word) {
    const singular = singularize(word);
    if (singular.length <= MIN_STEM || NOUNS_IN_ER.has(singular)) return singular;
    return replaceEnding(singular, INFLECTIONS);
}

// Le nom d'une action et l'infinitif du même verbe (français) : « déclaration /
// déclarer », « hébergement / héberger », « vérification / vérifier ».
// L'infinitif SEUL, jamais le participe ni un autre nom : « recommandation »
// n'est pas « recommandé », « association » n'est pas « associé », « formation »
// n'est pas « forme ». C'est pourquoi ce n'est pas une terminaison de plus dans
// INFLECTIONS, qui les confondrait.
const ACTION_NOUN = /^(.{3,}?)(?:ations?|ements?)$/;
const INFINITIVE = /^(.{3,}?)er$/;

/**
 * Clé commune d'un nom d'action et de son infinitif, null pour tout autre mot.
 * `word` : déjà normalisé (minuscules, sans accent).
 */
export function verbKey(word) {
    const noun = ACTION_NOUN.exec(word);
    if (noun) return noun[1];
    if (NOUNS_IN_ER.has(word)) return null;
    const verb = INFINITIVE.exec(word);
    if (!verb) return null;
    // vérifi-er → vérific-ation, appliqu-er → applic-ation
    return verb[1].replace(/ifi$/, 'ific').replace(/iqu$/, 'ic');
}

const TOKEN_REGEX = /[\p{L}\p{N}]+/gu;

function makeToken(raw, start, end) {
    return { raw, start, end, singular: singularize(raw), stem: stemWord(raw), verb: verbKey(raw) };
}

/** Tokens d'un texte avec racine et positions [start, end) dans le texte. */
function tokenizeStems(normalized) {
    const tokens = [];
    for (const match of normalized.matchAll(TOKEN_REGEX)) {
        tokens.push(makeToken(match[0], match.index, match.index + match[0].length));
    }
    return tokens;
}

// Une analyse appelle findPhraseMatches pour chaque couple bloc × phrase-clé :
// le même texte de bloc serait re-normalisé et re-tokenisé des dizaines de fois
// par passe. Mémoïsé par texte (vidé au plafond : les textes évoluent à la frappe).
const TOKENIZE_CACHE = new Map();
const TOKENIZE_CACHE_MAX = 500;

function tokenizeCached(text) {
    let tokens = TOKENIZE_CACHE.get(text);
    if (tokens === undefined) {
        tokens = tokenizeStems(normalizeText(text));
        if (TOKENIZE_CACHE.size >= TOKENIZE_CACHE_MAX) TOKENIZE_CACHE.clear();
        TOKENIZE_CACHE.set(text, tokens);
    }
    return tokens;
}

// Set des mots vides normalisés, mémoïsé par identité du tableau (stable au
// sein d'une analyse : construit une fois au lieu d'une fois par appel).
const STOP_SET_CACHE = new WeakMap();
const EMPTY_STOP_SET = new Set();

function getStopSet(stopWords) {
    if (!Array.isArray(stopWords) || !stopWords.length) return EMPTY_STOP_SET;
    let set = STOP_SET_CACHE.get(stopWords);
    if (!set) {
        set = new Set(stopWords.map(word => normalizeText(word)));
        STOP_SET_CACHE.set(stopWords, set);
    }
    return set;
}

// Mots vides qui changent le sens d'une recherche : « logiciel pas cher » n'est
// pas « logiciel cher », « facture sans TVA » n'est pas « facture TVA ». Gardés
// quand on cherche ou compare un mot-clé.
const NEGATIONS = ['pas', 'sans', 'non', 'no', 'not', 'without'];
const KEYWORD_STOP_SET_CACHE = new WeakMap();

function getKeywordStopSet(stopWords) {
    const stopSet = getStopSet(stopWords);
    let set = KEYWORD_STOP_SET_CACHE.get(stopSet);
    if (!set) {
        set = new Set([...stopSet].filter(word => !NEGATIONS.includes(word)));
        KEYWORD_STOP_SET_CACHE.set(stopSet, set);
    }
    return set;
}

/**
 * Deux tokens sont-ils le même mot ? Même racine, ou nom d'action et infinitif
 * du même verbe (`verbs`).
 */
function sameWord(a, b, verbs) {
    return a.stem === b.stem || (verbs && a.verb !== null && a.verb === b.verb);
}

// Le nom d'action rejoint son verbe en français (en anglais, -er fait aussi des
// noms : « foundation / founder »), sauf en mode 'exact', l'expression telle quelle.
function joinsVerbs(opts) {
    return opts.lang === 'fr' && opts.mode !== 'exact';
}

// Mots voisins une fois collés, au singulier (« auto entrepreneurs » →
// « autoentrepreneur ») : mot collé → index du 1er des deux. Et les mots du texte,
// au singulier. Mémoïsés par tableau de tokens, donc par texte.
const PAIRS_CACHE = new WeakMap();
const SINGULARS_CACHE = new WeakMap();

function getPairs(tokens) {
    let pairs = PAIRS_CACHE.get(tokens);
    if (!pairs) {
        pairs = new Map();
        for (let i = 0; i + 1 < tokens.length; i++) {
            // Voisins directs : une espace ou un trait d'union entre les deux
            if (tokens[i + 1].start - tokens[i].end > 1) continue;
            const glued = singularize(tokens[i].raw + tokens[i + 1].raw);
            if (pairs.has(glued)) pairs.get(glued).push(i);
            else pairs.set(glued, [i]);
        }
        PAIRS_CACHE.set(tokens, pairs);
    }
    return pairs;
}

function getSingulars(tokens) {
    let singulars = SINGULARS_CACHE.get(tokens);
    if (!singulars) {
        singulars = new Set(tokens.map(token => token.singular));
        SINGULARS_CACHE.set(tokens, singulars);
    }
    return singulars;
}

function gluePairs(tokens, words) {
    const starts = new Set(words.flatMap(word => getPairs(tokens).get(word) || []));
    if (!starts.size) return tokens;
    const glued = [];
    for (let i = 0; i < tokens.length; i++) {
        if (starts.has(i)) {
            glued.push(makeToken(tokens[i].raw + tokens[i + 1].raw, tokens[i].start, tokens[i + 1].end));
            i++;
        } else glued.push(tokens[i]);
    }
    return glued;
}

/**
 * Accorde l'écriture des mots composés entre un texte et des phrases-clés :
 * « auto-entrepreneur », « auto entrepreneur » et « autoentrepreneur » sont le
 * même mot. Deux mots voisins ne sont collés que si l'autre côté les écrit
 * collés : aucune liste de préfixes, aucun mot inventé.
 * Retourne { tokens, phrases }, les tableaux d'entrée quand rien ne change.
 */
function alignCompounds(tokens, phrases) {
    const compounds = new Set();
    for (const phrase of phrases) {
        for (const word of getPairs(phrase).keys()) if (getSingulars(tokens).has(word)) compounds.add(word);
        for (const word of getSingulars(phrase)) if (getPairs(tokens).has(word)) compounds.add(word);
    }
    if (!compounds.size) return { tokens, phrases };
    const words = [...compounds];
    return { tokens: gluePairs(tokens, words), phrases: phrases.map(phrase => gluePairs(phrase, words)) };
}

/**
 * Trouve toutes les occurrences d'une phrase-clé dans un texte, en comparant
 * les racines (tolérance casse, accents, et variations fléchies / lemmatisées).
 * Retourne des index [start, end) dans le texte d'origine (normalizeText
 * préserve la longueur 1:1).
 *
 * `opts.fullLemma` (avec `opts.stopWords`, mode 'stopWords' de findKeywordMatches) :
 * les mots vides (articles, prépositions, accords) sont ignorés des DEUX côtés,
 * et des mots vides peuvent s'intercaler entre les mots de contenu. Ainsi la
 * requête brute « comparatif solution verification identite » matche sa forme
 * naturelle « comparatif des solutions de vérification d'identité ». Sinon
 * (défaut), on exige une suite de tokens strictement contigus.
 */
export function findPhraseMatches(text, phrase, opts = {}) {
    const stopSet = opts.fullLemma ? getKeywordStopSet(opts.stopWords) : null;
    const verbs = joinsVerbs(opts);

    const aligned = alignCompounds(tokenizeCached(text), [tokenizeCached(phrase)]);
    const [phraseTokens] = aligned.phrases;
    const words = stopSet ? phraseTokens.filter(token => !stopSet.has(token.raw)) : phraseTokens;
    if (!words.length) return [];

    let { tokens } = aligned;
    // Mode complet : on matche sur la sous-suite des mots de contenu (les mots
    // vides intercalés sont sautés mais restent inclus dans la plage surlignée).
    if (stopSet) tokens = tokens.filter(token => !stopSet.has(token.raw));

    const matches = [];
    const n = words.length;
    for (let i = 0; i + n <= tokens.length; i++) {
        let ok = true;
        for (let j = 0; j < n; j++) {
            if (!sameWord(tokens[i + j], words[j], verbs)) {
                ok = false;
                break;
            }
        }
        if (ok) matches.push({ start: tokens[i].start, end: tokens[i + n - 1].end });
    }
    return matches;
}

// Mots significatifs d'une phrase-clé, chacun une fois (mots vides retirés ;
// une phrase-clé faite uniquement de mots vides les garde tous).
function keyphraseWords(tokens, stopSet) {
    const content = tokens.filter(token => !stopSet.has(token.raw));
    const words = new Map((content.length ? content : tokens).map(token => [token.stem, token]));
    return [...words.values()];
}

// Modes de correspondance d'un mot-clé (réglables séparément pour le principal
// et pour les secondaires), du plus strict au plus souple.
export const MATCHING_MODES = ['exact', 'stopWords', 'anyOrder'];

/**
 * Trouve un mot-clé (le principal + ses synonymes, ou un secondaire) dans un
 * texte, selon `opts.mode` (racines comparées dans tous les cas : casse,
 * accents, flexions et mots composés collés ou non tolérés ; avec `opts.lang`
 * 'fr', un nom d'action vaut aussi son infinitif, hors 'exact') :
 * - 'exact' (défaut) : l'expression telle quelle, mots contigus dans l'ordre ;
 * - 'stopWords' : idem, mais les mots vides (de, la, des…) sont ignorés des
 *   deux côtés (voir findPhraseMatches) ;
 * - 'anyOrder' : le mot-clé est une requête de recherche, pas une expression
 *   figée. Comme Yoast, une phrase le contient dès qu'elle réunit TOUS ses mots
 *   significatifs, dans n'importe quel ordre (mots vides ignorés). Ainsi
 *   « Indy synchronisation bancaire » est trouvé dans « la synchronisation
 *   bancaire d'Indy ». Une phrase compte autant d'occurrences que son mot le
 *   moins répété ; entre le principal et ses synonymes, on garde le meilleur.
 *   `opts.singleSentence` : texte court (titre, ancre, alt) traité comme une
 *   seule phrase, sinon le point de « vs. » ou « 2.5 » le couperait en deux.
 * Retourne { count, ranges } : index [start, end) dans le texte — l'expression
 * entière, ou en 'anyOrder' les mots trouvés (des mots qui se suivent formant
 * une seule plage).
 */
export function findKeywordMatches(text, phrases, opts = {}) {
    if (opts.mode !== 'anyOrder') {
        const phraseOptions = { ...opts, fullLemma: opts.mode === 'stopWords' };
        const seen = new Set();
        const ranges = (phrases || [])
            .flatMap(phrase => findPhraseMatches(text, phrase, phraseOptions))
            .filter(range => {
                const key = `${range.start}-${range.end}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            })
            .sort((a, b) => a.start - b.start);
        return { count: ranges.length, ranges };
    }

    const stopSet = getKeywordStopSet(opts.stopWords);
    const verbs = joinsVerbs(opts);
    const aligned = alignCompounds(tokenizeCached(text), (phrases || []).map(tokenizeCached));
    const keyphrases = aligned.phrases.map(phrase => keyphraseWords(phrase, stopSet)).filter(words => words.length);
    const result = { count: 0, ranges: [] };
    if (!keyphrases.length) return result;

    const { tokens } = aligned;
    let index = 0;
    const sentences = opts.singleSentence ? [{ start: 0, end: text.length }] : splitSentences(text);
    for (const sentence of sentences) {
        // Tokens et phrases sont dans l'ordre du texte : un seul parcours
        while (index < tokens.length && tokens[index].start < sentence.start) index++;
        const first = index;
        while (index < tokens.length && tokens[index].end <= sentence.end) index++;
        const sentenceTokens = tokens.slice(first, index);

        let best = 0;
        const foundWords = [];
        for (const words of keyphrases) {
            let occurrences = Infinity;
            for (const word of words) {
                let count = 0;
                for (const token of sentenceTokens) if (sameWord(token, word, verbs)) count++;
                occurrences = Math.min(occurrences, count);
                if (!occurrences) break;
            }
            if (!occurrences) continue;
            best = Math.max(best, occurrences);
            foundWords.push(...words);
        }
        if (!best) continue;

        result.count += best;
        let previous = -2;
        for (let position = 0; position < sentenceTokens.length; position++) {
            const token = sentenceTokens[position];
            if (!foundWords.some(word => sameWord(token, word, verbs))) continue;
            if (position === previous + 1) result.ranges[result.ranges.length - 1].end = token.end;
            else result.ranges.push({ start: token.start, end: token.end });
            previous = position;
        }
    }
    return result;
}

/**
 * Ce qu'une recherche (`query`) est pour un mot-clé (`keyword`) :
 * - 'same' : la même, autrement écrite — mêmes mots significatifs, à la casse,
 *   aux accents, à l'ordre, aux flexions et aux mots composés près ;
 * - 'longer' : tous les mots du mot-clé, et d'autres (« logiciel de paie » →
 *   « logiciel de paie PME ») ;
 * - null : une autre recherche. Un synonyme (« CA » pour « chiffre
 *   d'affaires ») en est une : il se déclare en variante.
 * Mêmes règles que findKeywordMatches ; `opts` : { stopWords, lang }.
 */
export function compareKeywords(keyword, query, opts = {}) {
    const stopSet = getKeywordStopSet(opts.stopWords);
    const verbs = joinsVerbs(opts);
    const { tokens, phrases } = alignCompounds(tokenizeCached(query), [tokenizeCached(keyword)]);
    const wanted = keyphraseWords(phrases[0], stopSet);
    const given = keyphraseWords(tokens, stopSet);
    const has = (words, word) => words.some(other => sameWord(word, other, verbs));
    if (!wanted.length || !wanted.every(word => has(given, word))) return null;
    return given.every(word => has(wanted, word)) ? 'same' : 'longer';
}

/** Racines uniques des mots d'un texte, mots vides (`stopWords`) exclus. */
export function contentStems(text, stopWords) {
    const stopSet = getStopSet(stopWords);
    return new Set(tokenizeCached(text).filter(token => !stopSet.has(token.raw)).map(token => token.stem));
}

/** Le mot-clé est-il dans ce texte court (titre, ancre, alt) ? */
export function hasKeyword(text, phrases, opts = {}) {
    return findKeywordMatches(text, phrases, { ...opts, singleSentence: true }).count > 0;
}

/**
 * Compte approximatif des syllabes d'un mot (groupes de voyelles sur le mot
 * normalisé, e muet final retiré). Suffisant pour un score Flesch indicatif.
 */
export function countSyllables(word, lang) {
    let cleaned = normalizeText(word).replace(/[^a-z]/g, '');
    if (!cleaned) return 0;
    if (cleaned.length > 2 && cleaned.endsWith('e') && !(lang === 'en' && cleaned.endsWith('le'))) {
        cleaned = cleaned.slice(0, -1);
    }
    const groups = cleaned.match(/[aeiouy]+/g);
    return Math.max(1, groups ? groups.length : 1);
}

// Abréviations dont le point ne termine pas la phrase (fr + en), normalisées
// (minuscules, sans accent). « etc. » n'y est pas : il finit souvent une phrase
// (et ne coupe pas quand la suite reprend en minuscule).
const ABBREVIATIONS = new Set([
    'vs', 'cf', 'ex', 'v', 'p', 'pp', 'env', 'approx', 'av', 'apr', 'fig', 'ref', 'tel', 'art', 'chap', 'vol',
    'mme', 'mmes', 'mlle', 'mlles', 'mm', 'dr', 'pr', 'prof', 'st', 'ste', 'mr', 'mrs', 'ms', 'jr', 'sr',
    'e.g', 'i.e',
]);
// Fermants qui peuvent suivre la ponctuation finale (« il a dit "ok." Puis… »)
const CLOSING_CHARS = new Set(['"', '\'', '»', ')', ']', '”', '’']);

/**
 * Découpe un texte en phrases. Retourne [{ text, start, end }] avec
 * index dans le texte d'origine.
 * La ponctuation finale ne coupe que suivie d'un espace ou de la fin du texte
 * (« 2.5 », « indy.fr » restent entiers). Un point ou des points de suspension
 * ne coupent pas quand la suite reprend en minuscule (« etc. et »,
 * « hésite… puis »), ni un point après une abréviation (« vs. », « M. »).
 */
export function splitSentences(text) {
    const source = String(text);
    const sentences = [];
    let start = 0;
    for (const match of source.matchAll(/[.!?…]+/g)) {
        const end = match.index + match[0].length;
        if (!isSentenceEnd(source, match.index, end)) continue;
        pushSentence(sentences, source, start, end);
        start = end;
    }
    pushSentence(sentences, source, start, source.length);
    return sentences;
}

function pushSentence(sentences, source, from, to) {
    const raw = source.slice(from, to);
    const trimmed = raw.trim();
    if (!trimmed || !/[\p{L}\p{N}]/u.test(trimmed)) return;
    const leading = raw.length - raw.trimStart().length;
    sentences.push({ text: trimmed, start: from + leading, end: from + leading + trimmed.length });
}

// La ponctuation [punctStart, punctEnd) termine-t-elle une phrase ?
function isSentenceEnd(source, punctStart, punctEnd) {
    let next = punctEnd;
    while (next < source.length && CLOSING_CHARS.has(source[next])) next++;
    if (next >= source.length) return true;
    if (!/\s/.test(source[next])) {
        // Espace oublié entre deux phrases (« fin.Début »), mais pas « U.S.A. »
        return /\p{Ll}/u.test(source[punctStart - 1] || '') && /\p{Lu}/u.test(source[next]);
    }

    const punctuation = source.slice(punctStart, punctEnd);
    if (/[!?]/.test(punctuation)) return true;

    while (next < source.length && /\s/.test(source[next])) next++;
    if (next < source.length && /\p{Ll}/u.test(source[next])) return false;
    if (punctuation !== '.') return true;

    // Mot qui précède le point : « M. » (Monsieur — en majuscule seulement, pour
    // ne pas avaler « 10 m. ») ou une abréviation connue. Pas d'autre initiale :
    // « le plan B. Ensuite » doit couper.
    let wordStart = punctStart;
    while (wordStart > 0 && !/\s/.test(source[wordStart - 1])) wordStart--;
    const word = source.slice(wordStart, punctStart).replace(/^[^\p{L}\p{N}]+/u, '');
    if (word === 'M') return false;
    return !ABBREVIATIONS.has(normalizeText(word));
}

// La regex d'une liste (grosse alternance) est coûteuse à construire : mémoïsée
// par identité du tableau — appelée pour chaque phrase du document, elle était
// recompilée à chaque appel.
const LIST_REGEX_CACHE = new WeakMap();

function getListRegex(words) {
    if (!Array.isArray(words) || !words.length) return null;
    if (LIST_REGEX_CACHE.has(words)) return LIST_REGEX_CACHE.get(words);
    const cleaned = words
        .map(word =>
            escapeRegExp(normalizeText(word).trim())
                .replace(/['']/g, `[''']`)
                .replace(/ +/g, `[\\s\\u00A0]+`)
        )
        .filter(Boolean);
    const regex = cleaned.length
        ? new RegExp(`(^|[^\\p{L}])(${cleaned.join('|')})(?=[^\\p{L}]|$)`, 'giu')
        : null;
    LIST_REGEX_CACHE.set(words, regex);
    return regex;
}

/**
 * Toutes les occurrences d'un des mots/groupes de la liste dans un texte,
 * bornées par des non-lettres. Retourne des offsets [start, end) dans le texte
 * d'origine. Tolère les variantes d'apostrophe (' vs ') et d'espace.
 */
export function findListMatches(text, words) {
    const regex = getListRegex(words);
    if (!regex) return [];
    // Regex partagée (flag g) : repartir du début à chaque appel
    regex.lastIndex = 0;
    const normalized = normalizeText(text);
    const matches = [];
    for (let match = regex.exec(normalized); match !== null; match = regex.exec(normalized)) {
        const start = match.index + match[1].length;
        matches.push({ start, end: start + match[2].length });
        if (regex.lastIndex === match.index) regex.lastIndex++;
    }
    return matches;
}
