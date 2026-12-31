// Où apparaît chaque mot-clé, partie par partie (seo.sections et keywords.*.sections)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzeModel } from '../src/seo/analyzer.js';
import { assembleModel } from '../src/seo/extractors.js';

let at = 0;
const block = (type, text, level = null) => {
    const from = at;
    at += text.length + 2;
    return { type, level, from, to: at, text, segments: [{ textStart: 0, textEnd: text.length, from: from + 1 }], words: text.split(/\s+/).length };
};
const analyze = (blocks, options) => analyzeModel(assembleModel({ blocks }), { lang: 'fr', ...options }).seo;

test('compte par partie : introduction, puis chaque H2 avec ses H3', () => {
    const seo = analyze(
        [
            block('heading', 'Logiciel de paie', 1),
            block('paragraph', 'Un logiciel de paie calcule les salaires.'),
            block('heading', 'Choisir un logiciel de paie', 2),
            block('paragraph', 'Le prix compte aussi.'),
            block('heading', 'Le bulletin de salaire', 3),
            block('paragraph', 'Le logiciel de paie édite chaque bulletin de salaire.'),
            block('heading', 'Le prix', 2),
            block('paragraph', 'Il dépend des effectifs.'),
        ],
        { keyword: 'logiciel de paie', secondaryKeywords: ['bulletin de salaire', 'dsn'] }
    );
    assert.deepEqual(seo.sections, [{ title: '' }, { title: 'Choisir un logiciel de paie' }, { title: 'Le prix' }]);
    assert.deepEqual(seo.keywords.main.sections, [1, 2, 0]);
    assert.deepEqual(seo.keywords.secondary.map(({ term, count, sections }) => [term, count, sections]), [
        ['bulletin de salaire', 2, [0, 2, 0]],
        ['dsn', 0, [0, 0, 0]],
    ]);
});

test('sans texte ni mot-clé : rien à compter', () => {
    const seo = analyze([], {});
    assert.deepEqual([seo.sections, seo.keywords], [[], { main: null, secondary: [] }]);
});
