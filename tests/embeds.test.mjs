// Blocs embarqués : réglages, recherche, identifiants (cf. utils/embeds, extensions/Embeds)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Schema } from 'prosemirror-model';
import {
    EMBED,
    INLINE_EMBED,
    embedContext,
    embedData,
    embedDataText,
    embedPosition,
    embedsWithoutId,
    findEmbeds,
    setEmbedAttrs,
} from '../src/utils/embeds.js';
import { EditorState, NodeSelection } from 'prosemirror-state';

const attrs = { id: { default: null }, type: { default: '' }, data: { default: '{}' } };
const schema = new Schema({
    nodes: {
        doc: { content: 'block+' },
        paragraph: { group: 'block', content: 'inline*' },
        bulletList: { group: 'block', content: 'listItem+' },
        listItem: { content: 'block+' },
        [EMBED]: { group: 'block', atom: true, attrs },
        [INLINE_EMBED]: { group: 'inline', inline: true, atom: true, attrs },
        text: { group: 'inline' },
    },
});
const block = (id, type = 'chart', data = '{}') => schema.node(EMBED, { id, type, data });
const inline = (id, type = 'metric', data = '{}') => schema.node(INLINE_EMBED, { id, type, data });
const p = (...content) => schema.node('paragraph', null, content);
const doc = (...content) => schema.node('doc', null, content);

test('les réglages se lisent en objet, quoi que porte le document', () => {
    assert.deepEqual(embedData('{"metric":"visibility","period":"28d"}'), { metric: 'visibility', period: '28d' });
    assert.deepEqual(embedData({ a: 1 }), { a: 1 });
    // Illisible, ou pas un objet : toujours un objet vide
    assert.deepEqual(embedData('pas du json'), {});
    assert.deepEqual(embedData('[1,2]'), {});
    assert.deepEqual(embedData('12'), {});
    assert.deepEqual(embedData(null), {});
    assert.deepEqual(embedData(undefined), {});
});

test('les réglages se gardent en texte JSON', () => {
    assert.equal(embedDataText({ a: 1 }), '{"a":1}');
    assert.equal(embedDataText('{"a":1}'), '{"a":1}');
    assert.equal(embedDataText('cassé'), '{}');
    assert.equal(embedDataText(undefined), '{}');
});

test('le contexte du gabarit : id, type, réglages, en bloc ou dans la phrase', () => {
    assert.deepEqual(embedContext(block('b1', 'chart', '{"metric":"visibility"}')), {
        id: 'b1',
        type: 'chart',
        data: { metric: 'visibility' },
        inline: false,
    });
    assert.deepEqual(embedContext(inline('i1')), { id: 'i1', type: 'metric', data: {}, inline: true });
    assert.deepEqual(embedContext(schema.node(EMBED)), { id: '', type: '', data: {}, inline: false });
});

test("les blocs du document dans l'ordre, listes et phrases comprises", () => {
    const document = doc(
        p(schema.text('Visibilité : '), inline('i1'), schema.text(' ce mois.')),
        block('b1'),
        schema.node('bulletList', null, [schema.node('listItem', null, [p(inline('i2')), block('b2')])])
    );
    assert.deepEqual(
        findEmbeds(document).map(embed => embed.id),
        ['i1', 'b1', 'i2', 'b2']
    );
    const found = embedPosition(document, 'b2');
    assert.equal(found.node.attrs.id, 'b2');
    assert.equal(document.nodeAt(found.pos), found.node);
    assert.equal(embedPosition(document, 'absent'), null);
    assert.equal(embedPosition(document, ''), null);
    assert.deepEqual(findEmbeds(doc(p())), []);
});

test('un bloc sans identifiant, ou copié-collé, en attend un nouveau', () => {
    const document = doc(block('b1'), p(inline(null), inline('b1')), block('b2'), block(''));
    const missing = embedsWithoutId(document);
    // Le premier porteur d'un identifiant le garde ; sa copie et les blocs sans identifiant sont à refaire
    assert.deepEqual(
        missing.map(pos => document.nodeAt(pos).attrs.id),
        [null, 'b1', '']
    );
    assert.equal(missing.includes(embedPosition(document, 'b1').pos), false);
    assert.deepEqual(embedsWithoutId(doc(block('b1'), block('b2'))), []);
});

test('changer les réglages d\'un bloc sélectionné le laisse sélectionné', () => {
    const start = doc(p(schema.text('a')), block('b1', 'chart', '{"key":"market.map"}'), p(schema.text('b')));
    const pos = embedPosition(start, 'b1').pos;
    const state = EditorState.create({ doc: start, selection: NodeSelection.create(start, pos) });
    const tr = setEmbedAttrs(state.tr, pos, { data: '{"key":"market.map","options":{"preset":"x"}}' });
    const next = state.apply(tr);
    assert.ok(next.selection instanceof NodeSelection);
    assert.equal(next.selection.node.attrs.id, 'b1');
    assert.equal(next.selection.node.attrs.data, '{"key":"market.map","options":{"preset":"x"}}');
    // Un réglage inchangé ne fait pas de pas
    assert.equal(setEmbedAttrs(next.tr, pos, { type: 'chart' }).steps.length, 0);
});
