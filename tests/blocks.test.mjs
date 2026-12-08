// Glisser-déposer : blocs qui se déplacent seuls, places, dépôt depuis la page,
// déplacement d'un bloc (cf. utils/blocks, utils/sections)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Schema } from 'prosemirror-model';
import { blockAt, blockInfo, blockKind, blockTargets, parseDropPayload } from '../src/utils/blocks.js';
import { moveSection } from '../src/utils/sections.js';
import { EditorState } from 'prosemirror-state';

const embedAttrs = { id: { default: null }, type: { default: '' }, data: { default: '{}' } };
const schema = new Schema({
    nodes: {
        doc: { content: 'frontmatter? block+' },
        frontmatter: { content: 'text*' },
        paragraph: { group: 'block', content: 'inline*' },
        heading: { group: 'block', content: 'inline*', attrs: { level: { default: 2 } } },
        sectionNote: { group: 'block', content: 'paragraph+' },
        customImage: { group: 'block', atom: true, attrs: { src: { default: '' }, alt: { default: '' } } },
        table: { group: 'block', content: 'tableRow+' },
        tableRow: { content: 'tableCell+' },
        tableCell: { content: 'paragraph+' },
        embed: { group: 'block', atom: true, attrs: embedAttrs },
        text: { group: 'inline' },
    },
});
const p = text => schema.node('paragraph', null, text ? [schema.text(text)] : []);
const h = (level, text) => schema.node('heading', { level }, [schema.text(text)]);
const note = text => schema.node('sectionNote', null, [p(text)]);
const img = src => schema.node('customImage', { src, alt: 'alt' });
const table = () =>
    schema.node('table', null, [schema.node('tableRow', null, [schema.node('tableCell', null, [p('cellule')])])]);
const embed = (type, data) => schema.node('embed', { id: 'e1', type, data: JSON.stringify(data) });
const fm = () => schema.node('frontmatter', null, [schema.text('title')]);
const doc = (...content) => schema.node('doc', null, content);

// Position de premier niveau du n-ième enfant
const posOf = (d, index) => {
    let found = null;
    d.forEach((node, pos, i) => {
        if (i === index) found = pos;
    });
    return found;
};

test('tout bloc de premier niveau se déplace seul, sauf les titres H1 à H3, le frontmatter et les notes', () => {
    assert.equal(blockKind(img('a.png')), 'image');
    assert.equal(blockKind(table()), 'table');
    assert.equal(blockKind(embed('chart', {})), 'embed');
    assert.equal(blockKind(p('texte')), 'block');
    assert.equal(blockKind(h(4, 'Détail')), 'block');
    assert.equal(blockKind(h(1, 'Titre')), null);
    assert.equal(blockKind(h(2, 'Section')), null);
    assert.equal(blockKind(h(3, 'Sous-section')), null);
    assert.equal(blockKind(fm()), null);
    assert.equal(blockKind(note('objectif')), null);
    assert.equal(blockKind(null), null);
});

test('le bloc à une position de premier niveau, avec sa plage', () => {
    const d = doc(p('intro'), img('a.png'), table(), h(2, 'Section'), p('fin'));
    const image = blockAt(d, posOf(d, 1));
    assert.deepEqual(image, { kind: 'image', from: posOf(d, 1), to: posOf(d, 2), atom: true });
    assert.deepEqual(blockAt(d, posOf(d, 2)), { kind: 'table', from: posOf(d, 2), to: posOf(d, 3), atom: true });
    // Un paragraphe se déplace seul, son texte reste éditable après (pas atom)
    assert.deepEqual(blockAt(d, posOf(d, 0)), { kind: 'block', from: 0, to: posOf(d, 1), atom: false });
    // Un titre H2 déplace sa section, pas lui seul
    assert.equal(blockAt(d, posOf(d, 3)), null);
    // Une position dans un bloc n'est pas au premier niveau
    assert.equal(blockAt(d, posOf(d, 2) + 2), null);
    assert.equal(blockAt(d, -1), null);
    assert.equal(blockAt(d, d.content.size), null);
});

test('un bloc se pose entre deux blocs, ni avant le frontmatter ni entre un titre et sa note', () => {
    const d = doc(fm(), h(2, 'Section'), note('objectif'), p('texte'), img('a.png'));
    const targets = blockTargets(d);
    assert.deepEqual(targets, [posOf(d, 1), posOf(d, 3), posOf(d, 4), d.content.size]);
    // Sans frontmatter, la tête du document est une place
    const plain = doc(p('a'), p('b'));
    assert.deepEqual(blockTargets(plain), [0, posOf(plain, 1), plain.content.size]);
});

test('ce que lit le gabarit du fantôme', () => {
    const d = doc(h(3, 'Plan'), img('a.png'), embed('chart', { key: 'visibility.trend' }), table());
    assert.deepEqual(blockInfo(d, blockAt(d, posOf(d, 2))), {
        kind: 'embed',
        type: 'chart',
        data: { key: 'visibility.trend' },
    });
    assert.deepEqual(blockInfo(d, blockAt(d, posOf(d, 1))), {
        kind: 'image',
        type: 'image',
        data: { src: 'a.png', alt: 'alt' },
    });
    assert.deepEqual(blockInfo(d, blockAt(d, posOf(d, 3))), { kind: 'table', type: 'table', data: {} });
    const text = doc(p('Un paragraphe'), h(4, 'Détail'));
    assert.deepEqual(blockInfo(text, blockAt(text, 0)), {
        kind: 'block',
        type: 'paragraph',
        data: { text: 'Un paragraphe' },
    });
    assert.deepEqual(blockInfo(text, blockAt(text, posOf(text, 1))), {
        kind: 'block',
        type: 'h4',
        data: { text: 'Détail' },
    });
    assert.deepEqual(blockInfo(d, { kind: 'section', from: 0, to: posOf(d, 1) }), {
        kind: 'section',
        type: 'h3',
        data: { title: 'Plan' },
    });
});

test('ce qu’un élément de la page dépose : un type, et des réglages toujours en objet', () => {
    assert.deepEqual(parseDropPayload('{"type":"chart","data":{"key":"visibility.trend"}}'), {
        type: 'chart',
        data: { key: 'visibility.trend' },
    });
    assert.deepEqual(parseDropPayload('{"type":" metric "}'), { type: 'metric', data: {} });
    assert.deepEqual(parseDropPayload('{"type":"chart","data":[1]}'), { type: 'chart', data: {} });
    assert.equal(parseDropPayload('{"data":{}}'), null);
    assert.equal(parseDropPayload('{"type":""}'), null);
    assert.equal(parseDropPayload('chart'), null);
    assert.equal(parseDropPayload(null), null);
});

test('un bloc se déplace seul, plus bas ou plus haut', () => {
    const d = doc(p('a'), img('a.png'), p('b'), p('c'));
    const state = EditorState.create({ doc: d });
    const image = blockAt(d, posOf(d, 1));
    // Plus bas : après « b »
    let tr = state.tr;
    const down = moveSection(tr, image, posOf(d, 3));
    assert.deepEqual(
        tr.doc.content.content.map(node => node.type.name + ':' + (node.textContent || node.attrs.src)),
        ['paragraph:a', 'paragraph:b', 'customImage:a.png', 'paragraph:c']
    );
    assert.equal(tr.doc.nodeAt(down).type.name, 'customImage');
    // Plus haut : en tête
    tr = state.tr;
    const up = moveSection(tr, image, 0);
    assert.equal(up, 0);
    assert.equal(tr.doc.firstChild.type.name, 'customImage');
    // Sur place : rien ne bouge
    assert.equal(moveSection(state.tr, image, image.to), null);
});
