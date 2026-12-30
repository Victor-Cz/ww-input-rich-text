// Sections fixes : ce qui ne bouge pas, ce qui s'efface, où va le curseur
// (cf. utils/fixedSections, extensions/FixedSections)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joinBackward } from 'prosemirror-commands';
import { Schema } from 'prosemirror-model';
import { EditorState, TextSelection } from 'prosemirror-state';
import { ySyncPluginKey } from 'y-prosemirror';
import { fixedSectionsPlugin } from '../src/extensions/FixedSections.js';
import { sectionIdsPlugin } from '../src/extensions/Sections.js';
import { againstFixed, deleteInSections, fixedBlocks } from '../src/utils/fixedSections.js';

const schema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { group: 'block', content: 'inline*' },
        heading: { group: 'block', content: 'inline*', attrs: { level: { default: 1 }, sectionId: { default: null } } },
        sectionNote: { group: 'block', content: 'paragraph+', isolating: true },
        text: { group: 'inline' },
    },
});
const h = (level, text, sectionId = null) => schema.node('heading', { level, sectionId }, text ? [schema.text(text)] : []);
const p = text => schema.node('paragraph', null, text ? [schema.text(text)] : []);
const note = text => schema.node('sectionNote', null, [p(text)]);

/** Une fiche : une section écrite, une section vide avec sa note, une dernière écrite */
const doc = schema.node('doc', null, [
    h(2, 'Présentation', 'a'),
    p('Un atelier.'),
    p('Ouvert.'),
    h(2, 'Accès', 'b'),
    note('Comment venir'),
    p(''),
    h(2, 'FAQ', 'c'),
    p('Non.'),
]);
const plugins = [fixedSectionsPlugin({ editable: () => true }), sectionIdsPlugin({ editable: () => true, newId: () => 'new' })];
const lines = d => {
    const out = [];
    d.forEach(node => {
        const mark = node.type.name === 'heading' ? `${'#'.repeat(node.attrs.level)} ` : node.type.name === 'sectionNote' ? '> ' : '';
        out.push(mark + node.textContent);
    });
    return out;
};
/** Position dans le bloc de rang `index`, `offset` caractères après son début */
const inBlock = (d, index, offset = 0) => {
    let pos = 0;
    for (let i = 0; i < index; i++) pos += d.child(i).nodeSize;
    return pos + 1 + offset;
};
const select = (from, to = from, d = doc) => EditorState.create({ doc: d, plugins, selection: TextSelection.create(d, from, to) });
/** L'état après une commande (ou inchangé si la garde refuse) */
const run = (state, command) => {
    let next = state;
    const done = command(state, tr => (next = next.apply(tr)));
    return { done, state: next };
};
const blockAt = state => state.doc.resolve(state.selection.from).index(0);

test('les titres du plan et leurs notes ne bougent pas ; un second titre du même identifiant est du texte', () => {
    assert.deepEqual(fixedBlocks(doc).map(({ kind, node }) => [kind, node.textContent]), [['title', 'Présentation'], ['title', 'Accès'], ['note', 'Comment venir'], ['title', 'FAQ']]);
    assert.equal(fixedBlocks(schema.node('doc', null, [h(2, 'A', 'a'), h(2, 'A bis', 'a'), h(3, 'B', 'b'), h(2, 'Sans id')])).length, 1);
});

test('une frappe ne renomme, ne déplace ni n’efface un titre ; le serveur si', () => {
    const state = select(inBlock(doc, 1));
    const refused = tr => assert.equal(state.apply(tr).doc, doc);
    refused(state.tr.insertText('X', inBlock(doc, 0)));
    refused(state.tr.delete(0, doc.child(0).nodeSize));
    refused(state.tr.replaceWith(0, doc.content.size, p('Tout')));
    refused(state.tr.setNodeAttribute(0, 'sectionId', 'z'));

    const remote = state.tr.insertText('X', inBlock(doc, 0)).setMeta(ySyncPluginKey, { isChangeOrigin: true });
    assert.equal(lines(state.apply(remote).doc)[0], '## XPrésentation');
    assert.equal(lines(state.apply(state.tr.insertText('Ici, ')).doc)[1], 'Ici, Un atelier.');
});

test('un titre ajouté dans une section passe en H4, sans identifiant de section', () => {
    const state = select(inBlock(doc, 2));
    const at = inBlock(doc, 2) - 1;
    assert.deepEqual(lines(state.apply(state.tr.setNodeMarkup(at, schema.nodes.heading, { level: 2 })).doc).slice(1, 4), ['Un atelier.', '#### Ouvert.', '## Accès']);
    const pasted = state.apply(state.tr.insert(at, [h(1, 'Un'), h(3, 'Trois'), h(2, '')])).doc;
    assert.deepEqual(lines(pasted).slice(2, 5), ['#### Un', '#### Trois', '## ']);
    assert.deepEqual([pasted.child(2).attrs.sectionId, pasted.child(3).attrs.sectionId], [null, null]);
});

test('effacer une sélection qui traverse des sections vide leur texte et garde les titres', () => {
    const across = run(select(inBlock(doc, 1, 3), inBlock(doc, 7, 2)), deleteInSections);
    assert.deepEqual(lines(across.state.doc), ['## Présentation', 'Un ', '## Accès', '> Comment venir', '', '## FAQ', 'n.']);
    assert.equal(blockAt(across.state), 1);

    // Tout le texte : chaque section garde un paragraphe où écrire
    const all = run(select(1, doc.content.size - 1), deleteInSections);
    assert.deepEqual(lines(all.state.doc), ['## Présentation', '', '## Accès', '> Comment venir', '', '## FAQ', '']);

    // Le début d'une section seulement : la suite reste
    const part = run(select(inBlock(doc, 7, 1), inBlock(doc, 7, 1)), deleteInSections);
    assert.equal(part.done, false);
    const first = run(select(inBlock(doc, 1, 3), inBlock(doc, 5)), deleteInSections);
    assert.deepEqual(lines(first.state.doc), ['## Présentation', 'Un ', '## Accès', '> Comment venir', '', '## FAQ', 'Non.']);

    // Dans une seule section : l'éditeur s'en charge
    assert.equal(deleteInSections(select(inBlock(doc, 1), inBlock(doc, 2, 2))), false);
});

test('effacer au bord d’un titre ne fait rien ; plus loin, comme d’habitude', () => {
    assert.equal(againstFixed(select(inBlock(doc, 1)), -1), true);
    assert.equal(againstFixed(select(inBlock(doc, 5)), -1), true, 'sous la note');
    assert.equal(againstFixed(select(inBlock(doc, 2, 7)), 1), true, 'avant le titre suivant');
    assert.equal(againstFixed(select(inBlock(doc, 2)), -1), false);
    assert.equal(againstFixed(select(inBlock(doc, 1, 2)), -1), false);
    const joined = run(select(inBlock(doc, 2)), joinBackward);
    assert.deepEqual(lines(joined.state.doc).slice(0, 3), ['## Présentation', 'Un atelier.Ouvert.', '## Accès']);
});

test('le curseur ne reste ni sur un titre ni sur sa note', () => {
    const move = (from, to) => {
        const state = select(from);
        return blockAt(state.apply(state.tr.setSelection(TextSelection.create(doc, to))));
    };
    // En descendant : le texte de la section ; en remontant : celui d'avant
    assert.equal(move(inBlock(doc, 2), inBlock(doc, 3)), 5);
    assert.equal(move(inBlock(doc, 5), inBlock(doc, 4) + 1), 2);
    assert.equal(move(inBlock(doc, 7), inBlock(doc, 6)), 5);
    // Au-dessus du premier titre, il n'y a rien : il reste sous lui
    assert.equal(move(inBlock(doc, 1), inBlock(doc, 0)), 1);
});

test('en lecture seule, rien ne se corrige', () => {
    const state = EditorState.create({ doc, plugins: [fixedSectionsPlugin({ editable: () => false })] });
    const next = state.apply(state.tr.setSelection(TextSelection.create(doc, inBlock(doc, 3))));
    assert.equal(blockAt(next), 3);
});
