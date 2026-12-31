// Sélection d'un bloc supprimé du document partagé (cf. extensions/RemovedNodeSelection)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Y from 'yjs';
import { absolutePositionToRelativePosition } from 'y-prosemirror';
import { releaseRemovedNode } from '../src/extensions/RemovedNodeSelection.js';

function setup() {
    const doc = new Y.Doc();
    const type = doc.getXmlFragment('default');
    type.insert(0, [new Y.XmlElement('customImage'), new Y.XmlElement('customImage')]);
    const anchor = absolutePositionToRelativePosition(0, type, new Map());
    return { doc, type, selection: { type: 'node', anchor, head: anchor } };
}

test('un bloc toujours là reste sélectionné', () => {
    const { doc, type, selection } = setup();
    type.delete(1, 1);
    assert.equal(releaseRemovedNode(doc, selection), selection);
});

test('un bloc supprimé laisse un curseur', () => {
    const { doc, type, selection } = setup();
    type.delete(0, 1);
    assert.equal(releaseRemovedNode(doc, selection).type, 'text');
});

test('la fin du document ne désigne aucun bloc : un curseur', () => {
    const { doc, type } = setup();
    const end = Y.createRelativePositionFromTypeIndex(type, type.length);
    assert.equal(releaseRemovedNode(doc, { type: 'node', anchor: end, head: end }).type, 'text');
});

test("une sélection de texte ou absente n'est pas touchée", () => {
    const { doc } = setup();
    const text = { type: 'text', anchor: {}, head: {} };
    assert.equal(releaseRemovedNode(doc, text), text);
    assert.equal(releaseRemovedNode(doc, null), null);
});
