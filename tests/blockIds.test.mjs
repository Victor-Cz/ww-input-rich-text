// Identifiants de bloc : posés dans la même annulation que le bloc (cf. extensions/BlockIds)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Schema } from 'prosemirror-model';
import { EditorState } from 'prosemirror-state';
import { blockIdsPlugin } from '../src/extensions/BlockIds.js';

const schema = new Schema({
    nodes: {
        doc: { content: 'paragraph+' },
        paragraph: { content: 'text*', attrs: { blockId: { default: null } } },
        text: {},
    },
});

function insert(meta) {
    let id = 0;
    const state = EditorState.create({ schema, plugins: [blockIdsPlugin({ editable: () => true, newId: () => `id-${++id}` })] });
    const tr = state.tr.insert(0, schema.nodes.paragraph.create());
    if (meta !== undefined) tr.setMeta('addToHistory', meta);
    const { state: next, transactions } = state.applyTransaction(tr);
    assert.equal(transactions.length, 2);
    next.doc.forEach(node => assert.ok(node.attrs.blockId));
    return transactions[1].getMeta('addToHistory');
}

test("l'identifiant d'un bloc créé par la personne ne sort pas le bloc de l'annulation", () => {
    assert.notEqual(insert(), false);
});

test("un contenu chargé hors de l'historique y reste, identifiants compris", () => {
    assert.equal(insert(false), false);
});
