// La famille d'un mot-clé (cf. seo/textUtils) : ce qui est la même recherche,
// comparé (compareKeywords, paires de keywordPairs.csv) et trouvé dans un texte
// (findKeywordMatches), avec les mêmes règles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { compareKeywords, findKeywordMatches, normalizeText, stemWord, verbKey } from '../src/seo/textUtils.js';
import { getWordLists } from '../src/seo/wordlists.js';

const pairs = readFileSync(new URL('./keywordPairs.csv', import.meta.url), 'utf8')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map(line => line.split(';'));
const optionsOf = (lang, mode) => ({ lang, mode, stopWords: getWordLists(lang).stopWords });
const count = (text, phrases, mode = 'anyOrder', lang = 'fr') => findKeywordMatches(text, phrases, optionsOf(lang, mode)).count;
const found = (text, phrases, mode = 'anyOrder') =>
    findKeywordMatches(text, phrases, optionsOf('fr', mode)).ranges.map(({ start, end }) => text.slice(start, end));

test('paires de référence', () => {
    assert.ok(pairs.length > 50);
    const errors = pairs
        .map(([lang, keyword, query, expected]) => [keyword, query, expected, compareKeywords(keyword, query, optionsOf(lang)) || 'other'])
        .filter(([, , expected, given]) => expected !== given)
        .map(([keyword, query, expected, given]) => `${keyword} / ${query} : ${given} au lieu de ${expected}`);
    assert.deepEqual(errors, []);
});

test('« same » vaut dans les deux sens', () => {
    for (const [lang, keyword, query, expected] of pairs) {
        const back = compareKeywords(query, keyword, optionsOf(lang));
        assert.equal(back === 'same', expected === 'same', `${query} / ${keyword}`);
    }
});

test('un mot-clé vide ne relie rien', () => {
    assert.equal(compareKeywords('', 'logiciel de paie', optionsOf('fr')), null);
    assert.equal(compareKeywords('logiciel de paie', '', optionsOf('fr')), null);
});

test('un mot et son pluriel ont la même racine', () => {
    const words = {
        fr: 'dossier/dossiers papier/papiers métier/métiers loyer/loyers tableau/tableaux bureau/bureaux réseau/réseaux niveau/niveaux catégorie/catégories série/séries énergie/énergies sociale/sociales légal/légaux journal/journaux local/locaux entreprise/entreprises jeu/jeux clé/clés loi/lois vie/vies taxe/taxes outil/outils loisir/loisirs employé/employés employée/employées parking/parkings',
        en: 'company/companies policy/policies training/trainings meeting/meetings freelancer/freelancers survey/surveys service/services speed/speeds employee/employees business/business',
    };
    for (const pair of [...words.fr.split(' '), ...words.en.split(' ')]) {
        const [one, many] = pair.split('/').map(word => stemWord(normalizeText(word)));
        assert.equal(one, many, pair);
    }
});

test("le nom d'une action et son infinitif, jamais le participe", () => {
    assert.equal(verbKey('declaration'), verbKey('declarer'));
    assert.equal(verbKey('verification'), verbKey('verifier'));
    assert.equal(verbKey('application'), verbKey('appliquer'));
    assert.equal(verbKey('declare'), null);
    assert.equal(verbKey('manager'), null);
});

test('dans un texte : le mot composé, collé ou non, et sa plage entière', () => {
    const text = "La déclaration de l'auto-entrepreneur se fait en ligne. Un autoentrepreneur déclare. Déclarer en auto entrepreneur est simple.";
    assert.equal(count(text, ['déclaration auto entrepreneur']), 2);
    assert.equal(count(text, ['déclaration autoentrepreneur']), 2);
    assert.deepEqual(found(text, ['autoentrepreneur']), ['auto-entrepreneur', 'autoentrepreneur', 'auto entrepreneur']);
    assert.deepEqual(found(text, ['auto entrepreneur'], 'stopWords'), ['auto-entrepreneur', 'autoentrepreneur', 'auto entrepreneur']);
});

test("dans un texte : 'exact' garde l'expression telle quelle", () => {
    const text = 'Déclarer son chiffre d’affaires, puis la déclaration de chiffre d’affaires.';
    assert.equal(count(text, ["déclaration de chiffre d'affaires"], 'exact'), 1);
    assert.equal(count(text, ["déclaration chiffre d'affaires"], 'stopWords'), 2);
});

test('dans un texte : une phrase ne compte pas deux fois un mot et son verbe', () => {
    assert.equal(count('Pour déclarer, une déclaration urssaf suffit.', ['déclaration urssaf']), 1);
    assert.equal(count('Déclarer à l’Urssaf : la déclaration Urssaf.', ['déclaration urssaf']), 2);
});

test("la négation d'un mot-clé est cherchée", () => {
    assert.equal(count('Un logiciel cher.', ['logiciel pas cher']), 0);
    assert.equal(count('Un logiciel vraiment pas cher.', ['logiciel pas cher']), 1);
});
