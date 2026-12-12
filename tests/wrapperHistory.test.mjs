// Historique du wrapper : l'éditeur y inscrit sa pile d'annulation (cf. utils/wrapperHistory)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Y from 'yjs';
import { EditorState } from 'prosemirror-state';
import { Schema } from 'prosemirror-model';
import { yUndoPlugin, ySyncPlugin } from 'y-prosemirror';
import { bindWrapperHistory } from '../src/utils/wrapperHistory.js';

const schema = new Schema({ nodes: { doc: { content: 'text*' }, text: {} } });

test("chaque mouvement de la pile de l'éditeur est signalé au wrapper", () => {
    const doc = new Y.Doc();
    const fragment = doc.getXmlFragment('default');
    const state = EditorState.create({ schema, plugins: [ySyncPlugin(fragment), yUndoPlugin()] });
    const manager = state.plugins.map(plugin => plugin.getState?.(state)).find(value => value?.undoManager)?.undoManager;
    assert.ok(manager, 'la pile de y-prosemirror');

    const moves = [];
    let unregistered = false;
    const commands = { undo: () => !!manager.undo(), redo: () => !!manager.redo() };
    const binding = bindWrapperHistory({
        editor: { state, commands, isDestroyed: false },
        session: {
            history: {
                register: () => ({ changed: kind => moves.push(kind), unregister: () => (unregistered = true) }),
            },
        },
    });

    // Une modification suivie par la pile (même origine que ce que tape l'éditeur)
    manager.addTrackedOrigin('typing');
    doc.transact(() => fragment.insert(0, [new Y.XmlText('salut')]), 'typing');
    manager.undo();
    manager.redo();
    assert.deepEqual(moves, ['change', 'undo', 'redo']);

    binding.destroy();
    assert.equal(unregistered, true);
    doc.transact(() => fragment.insert(0, [new Y.XmlText('encore')]), 'typing');
    assert.deepEqual(moves, ['change', 'undo', 'redo']);
});

test('sans wrapper ni pile, rien', () => {
    assert.doesNotThrow(() => bindWrapperHistory({ editor: null, session: null }).destroy());
    assert.doesNotThrow(() => bindWrapperHistory({ editor: { state: EditorState.create({ schema }) }, session: { history: { register: () => ({}) } } }).destroy());
});
