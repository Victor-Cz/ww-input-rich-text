// Collaboration par la session de la page : l'éditeur se branche sur le pont,
// ou sur la session du ww-collab-wrapper où il est posé
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { ref, shallowRef, watch } from 'vue';
import * as Y from 'yjs';
import { BRIDGE_KEY, BridgeProvider, bridgeRegistry, wrapperRegistry } from '../src/utils/bridgeProvider.js';

const tick = () => new Promise(resolve => setTimeout(resolve, 5));

// L'awareness de chaque provider tient un minuteur : tous sont détruits en fin de fichier
const providers = [];
after(() => providers.forEach(provider => provider.destroy()));

// Le composant qui tient la session, comme ww-vueflow-wrapper (useCollabBridge)
const host = (target, name, { readOnly = false } = {}) => {
    const doc = new Y.Doc();
    const links = new Set();
    const onUpdate = (update, origin) => {
        for (const link of links) if (origin !== link) link.onUpdate(update);
    };
    doc.on('update', onUpdate);
    const session = {
        name,
        readOnly: () => readOnly,
        join: onGuestUpdate => {
            const link = { onUpdate: onGuestUpdate };
            links.add(link);
            return {
                state: () => Y.encodeStateAsUpdate(doc),
                apply: update => {
                    if (!links.has(link) || readOnly) return false;
                    Y.applyUpdate(doc, update, link);
                    return true;
                },
                leave: () => links.delete(link),
            };
        },
    };
    bridgeRegistry(target)._open(name, session);
    return {
        doc,
        close: () => {
            doc.off('update', onUpdate);
            links.clear();
            bridgeRegistry(target)._close(name, session);
        },
    };
};

const guest = (target, name, onReset = () => {}) => {
    const document = new Y.Doc();
    const events = [];
    const provider = new BridgeProvider({ name, document, onReset, target });
    providers.push(provider);
    for (const event of ['connect', 'synced', 'disconnect']) provider.on(event, () => events.push(event));
    provider.on('status', ({ status }) => events.push('status:' + status));
    return { document, provider, events };
};

test("rien n'arrive avant connect(), ni avant qu'une session s'ouvre", async () => {
    const target = {};
    const editor = guest(target, 'article:1');
    await tick();
    assert.equal(target[BRIDGE_KEY], undefined, 'le registre ne se crée pas sans connect()');
    editor.provider.connect();
    await tick();
    assert.equal(editor.provider.isConnected, false);
    assert.deepEqual(editor.events, ['status:connecting']);
});

test("s'aligne sur la session à l'arrivée, après le tour courant", async () => {
    const target = {};
    const session = host(target, 'article:1');
    session.doc.getText('body').insert(0, 'Déjà là');
    const editor = guest(target, 'article:1');
    editor.provider.connect();
    assert.equal(editor.provider.isSynced, false, 'pas dans le même tour : les écouteurs se posent d\'abord');
    await tick();
    assert.equal(editor.document.getText('body').toString(), 'Déjà là');
    assert.deepEqual(editor.events, ['status:connecting', 'connect', 'status:connected', 'synced']);
    assert.equal(editor.provider.isConnected && editor.provider.isSynced, true);
});

test('rejoint une session ouverte après lui', async () => {
    const target = {};
    const editor = guest(target, 'article:1');
    editor.provider.connect();
    await tick();
    const session = host(target, 'article:1');
    assert.equal(editor.provider.isSynced, true);
    session.doc.getText('body').insert(0, 'A');
    assert.equal(editor.document.getText('body').toString(), 'A');
});

test('échange les modifications dans les deux sens, sans écho', async () => {
    const target = {};
    const session = host(target, 'article:1');
    const editor = guest(target, 'article:1');
    editor.provider.connect();
    await tick();

    let echoes = 0;
    editor.document.on('update', (_update, origin) => origin === editor.provider && echoes++);
    editor.document.getText('body').insert(0, 'Bonjour');
    assert.equal(session.doc.getText('body').toString(), 'Bonjour');
    assert.equal(echoes, 0, "ce que l'éditeur écrit ne lui revient pas");

    session.doc.getText('body').insert(7, ' à tous');
    assert.equal(editor.document.getText('body').toString(), 'Bonjour à tous');
    assert.equal(echoes, 1);
});

test("ignore les sessions d'un autre document", async () => {
    const target = {};
    host(target, 'article:2');
    const editor = guest(target, 'article:1');
    editor.provider.connect();
    await tick();
    assert.equal(editor.provider.isConnected, false);
});

test('une session fermée coupe le lien ; la suivante demande un document neuf', async () => {
    const target = {};
    let resets = 0;
    const first = host(target, 'article:1');
    const editor = guest(target, 'article:1', () => resets++);
    editor.provider.connect();
    await tick();

    first.close();
    assert.equal(editor.provider.isConnected, false);
    assert.equal(editor.events.at(-2), 'disconnect');
    editor.document.getText('body').insert(0, 'Hors ligne');
    assert.equal(first.doc.getText('body').toString(), '');

    const second = host(target, 'article:1');
    assert.equal(resets, 1);
    assert.equal(editor.provider.isConnected, false, "l'ancien document ne rejoint pas la nouvelle session");
    assert.equal(second.doc.getText('body').toString(), '');
});

test('en lecture seule, rien ne part et le provider le dit', async () => {
    const target = {};
    const session = host(target, 'article:1', { readOnly: true });
    const editor = guest(target, 'article:1');
    editor.provider.connect();
    await tick();
    assert.equal(editor.provider.authorizedScope, 'readonly');
    editor.document.getText('body').insert(0, 'Refusé');
    assert.equal(session.doc.getText('body').toString(), '');
});

test('destroy() coupe tout, même avant le premier tour', async () => {
    const target = {};
    const session = host(target, 'article:1');
    const early = guest(target, 'article:1');
    early.provider.connect();
    early.provider.destroy();
    await tick();
    assert.equal(early.provider.isConnected, false);

    const editor = guest(target, 'article:1');
    editor.provider.connect();
    await tick();
    editor.provider.destroy();
    session.doc.getText('body').insert(0, 'Après');
    assert.equal(editor.document.getText('body').toString(), '');
    editor.document.getText('body').insert(0, 'Local');
    assert.equal(session.doc.getText('body').toString(), 'Après');
});

test('posé dans un ww-collab-wrapper : la session du wrapper, pas le pont de la fenêtre ; neuve après une coupure', async () => {
    // Le wrapper : sa session (même contrat join) dans une ref, non nulle tant qu'elle est synchronisée
    const holder = {};
    const first = host(holder, 'report:1');
    first.doc.getText('body').insert(0, 'Du wrapper');
    const collab = { document: shallowRef(null), readOnly: ref(false) };
    let resets = 0;
    const document = new Y.Doc();
    const provider = new BridgeProvider({
        name: 'report:1',
        document,
        onReset: () => resets++,
        registry: wrapperRegistry(collab, 'report:1', watch),
    });
    providers.push(provider);
    provider.connect();
    await tick();
    assert.equal(provider.isConnected, false, "rien tant que la session du wrapper n'est pas synchronisée");

    collab.document.value = bridgeRegistry(holder).get('report:1');
    await tick();
    assert.equal(provider.isSynced, true);
    assert.equal(document.getText('body').toString(), 'Du wrapper');
    document.getText('body').insert(0, '> ');
    assert.equal(first.doc.getText('body').toString(), '> Du wrapper');
    collab.readOnly.value = true;
    assert.equal(provider.authorizedScope, 'readonly');
    assert.equal(globalThis[BRIDGE_KEY], undefined, 'le pont de la fenêtre ne sert pas');

    // Coupure : le lien tombe ; la session suivante demande un document neuf
    collab.document.value = null;
    await tick();
    assert.equal(provider.isConnected, false);
    const other = {};
    host(other, 'report:1');
    collab.document.value = bridgeRegistry(other).get('report:1');
    await tick();
    assert.equal(resets, 1);

    provider.destroy();
    collab.document.value = null;
    await tick();
    assert.equal(resets, 1, 'plus rien après destroy()');
});
