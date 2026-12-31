// Combien de mots-clés secondaires sont attendus dans les sous-titres (secondaryInSubheadings)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzeModel } from '../src/seo/analyzer.js';
import { assembleModel } from '../src/seo/extractors.js';

const WORDS = ['facture', 'devis', 'salaire', 'cotisation', 'recette', 'stock', 'banque', 'budget', 'contrat', 'assurance', 'loyer', 'douane'];
const check = (headings, secondaryKeywords) => {
    let at = 0;
    const blocks = headings.map(text => {
        const from = at;
        at += text.length + 2;
        return { type: 'heading', level: 2, from, to: at, text, segments: [{ textStart: 0, textEnd: text.length, from: from + 1 }], words: text.split(/\s+/).length };
    });
    const { seo } = analyzeModel(assembleModel({ blocks }), { lang: 'fr', keyword: 'comptabilité', secondaryKeywords });
    return seo.checks.find(item => item.id === 'secondaryInSubheadings');
};

test('beaucoup de secondaires : la moitié des sous-titres suffit', () => {
    const headings = ['La facture', 'Le devis', 'Le salaire', 'La cotisation', 'Un', 'Deux', 'Trois', 'Quatre'];
    const { score, value } = check(headings, WORDS);
    assert.equal(value, 4);
    assert.equal(score, 100);
    assert.equal(check(['La facture', 'Le devis', ...headings.slice(4), 'Cinq', 'Six'], WORDS).score, 50);
});

test('peu de secondaires : la moitié des secondaires, comme avant', () => {
    const headings = ['La facture', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept'];
    assert.equal(check(headings, WORDS.slice(0, 2)).score, 100);
    assert.equal(check(headings, WORDS.slice(0, 4)).score, 50);
});

test('aucun, ou rien à vérifier', () => {
    assert.equal(check(['Un', 'Deux'], WORDS).score, 0);
    assert.equal(check(['Un', 'Deux'], []).score, null);
});
