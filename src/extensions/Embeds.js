/**
 * Embeds.js
 *
 * OBJECTIF:
 * Les blocs embarqués : un emplacement dans le texte, rendu par un gabarit
 * WeWeb du projet (option useEmbeds). Le composant ne sait rien de ce qu'un
 * bloc montre : il garde `id`, `type` et `data` (cf. utils/embeds) et les
 * donne au gabarit par le contexte local `embed`. Un graphique, un chiffre
 * qui se met à jour, une fiche… c'est le projet qui le dessine.
 *
 * - Embed : le bloc entre deux paragraphes (`<div data-embed>`) ;
 * - InlineEmbed : le bloc dans une phrase (`<span data-embed>`) ;
 * - EmbedIds : un identifiant aux blocs qui n'en ont pas ou qui en partagent
 *   un (copier-coller), seulement pour une modification locale (pas celles
 *   venues de Yjs) et dans un éditeur modifiable.
 *
 * Ce module n'est chargé que si useEmbeds est actif (import dynamique de
 * wwElement, cf. loadEmbeds) : rien n'en est importé ailleurs.
 *
 * Un serveur de collaboration qui écrit le document doit connaître ces deux
 * nœuds : mêmes noms (`embed`, `inlineEmbed`), mêmes attributs (`id`, `type`,
 * `data` en texte JSON). Un nœud inconnu d'un côté disparaît du document
 * partagé.
 *
 * @module extensions/Embeds
 */

import { Extension, Node } from '@tiptap/core';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { VueNodeViewRenderer } from '@tiptap/vue-3';
import EmbedNode from '../components/EmbedNode.vue';
import { isRemoteChange } from '../utils/remoteMapping.js';
import {
    EMBED,
    INLINE_EMBED,
    embedContext,
    embedDataText,
    embedPosition,
    embedsWithoutId,
    findEmbeds,
    isEmbed,
    setEmbedAttrs,
} from '../utils/embeds.js';

export const embedIdsKey = new PluginKey('embedIds');

const newEmbedId = () => crypto.randomUUID();

const embedAttributes = () => ({
    id: {
        default: null,
        parseHTML: element => element.getAttribute('data-embed-id'),
        renderHTML: attributes => (attributes.id ? { 'data-embed-id': attributes.id } : {}),
    },
    type: {
        default: '',
        parseHTML: element => element.getAttribute('data-embed') || '',
        renderHTML: attributes => ({ 'data-embed': attributes.type || '' }),
    },
    data: {
        default: '{}',
        parseHTML: element => embedDataText(element.getAttribute('data-embed-data')),
        renderHTML: attributes => ({ 'data-embed-data': embedDataText(attributes.data) }),
    },
});

export const Embed = Node.create({
    name: EMBED,
    group: 'block',
    atom: true,
    selectable: true,

    addAttributes: embedAttributes,

    parseHTML() {
        return [{ tag: 'div[data-embed]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['div', HTMLAttributes];
    },

    addNodeView() {
        return VueNodeViewRenderer(EmbedNode);
    },
});

export const InlineEmbed = Node.create({
    name: INLINE_EMBED,
    group: 'inline',
    inline: true,
    atom: true,
    selectable: true,

    addAttributes: embedAttributes,

    parseHTML() {
        return [{ tag: 'span[data-embed]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['span', HTMLAttributes];
    },

    addNodeView() {
        return VueNodeViewRenderer(EmbedNode);
    },
});

/**
 * @name embedIdsPlugin
 * @description Donne un identifiant aux blocs qui n'en ont pas (ou en
 * doublon), en une transaction ajoutée. `editable()` : l'éditeur est
 * modifiable ; `newId()` : un nouvel identifiant.
 */
export function embedIdsPlugin({ editable, newId = newEmbedId }) {
    return new Plugin({
        key: embedIdsKey,
        appendTransaction(transactions, _oldState, state) {
            if (!transactions.some(tr => tr.docChanged)) return null;
            // Le document partagé fait foi : ce qui vient de Yjs n'est pas retouché
            if (transactions.some(isRemoteChange) || !editable()) return null;
            const missing = embedsWithoutId(state.doc);
            if (!missing.length) return null;
            const tr = state.tr;
            for (const pos of missing) tr.setNodeAttribute(pos, 'id', newId());
            return tr;
        },
    });
}

const EmbedIds = Extension.create({
    name: 'embedIds',

    addProseMirrorPlugins() {
        return [embedIdsPlugin({ editable: () => this.editor.isEditable })];
    },
});

/** Les extensions des blocs embarqués, à ajouter à celles de l'éditeur. */
export function embedExtensions() {
    return [Embed, InlineEmbed, EmbedIds];
}

/**
 * @name insertEmbed
 * @description Pose un bloc à la place du curseur (ou de la sélection) et rend
 * son identifiant, null si rien n'a été posé. Le curseur passe après un bloc
 * posé entre deux paragraphes (dans un paragraphe ajouté s'il termine le
 * document) : resté sélectionné, la frappe suivante le remplacerait.
 */
export function insertEmbed(editor, { type = '', data = {}, inline = false } = {}) {
    if (!editor) return null;
    const id = newEmbedId();
    const inserted = editor
        .chain()
        .insertContent({
            type: inline ? INLINE_EMBED : EMBED,
            attrs: { id, type: String(type || ''), data: embedDataText(data) },
        })
        .command(({ tr }) => {
            const found = inline ? null : embedPosition(tr.doc, id);
            if (!found) return true;
            const after = found.pos + found.node.nodeSize;
            if (after >= tr.doc.content.size) tr.insert(after, tr.doc.type.schema.nodes.paragraph.create());
            tr.setSelection(TextSelection.near(tr.doc.resolve(after), 1));
            return true;
        })
        .run();
    return inserted ? id : null;
}

/**
 * @name updateEmbed
 * @description Remplace les réglages d'un bloc (et son type s'il est donné).
 * Le bloc garde sa sélection. Rend false si aucun bloc ne porte cet identifiant.
 */
export function updateEmbed(editor, id, { type, data } = {}) {
    const found = editor ? embedPosition(editor.state.doc, id) : null;
    if (!found) return false;
    const attrs = {};
    if (data !== undefined && data !== null) attrs.data = embedDataText(data);
    if (type) attrs.type = String(type);
    // Sans remplacer le nœud (setNodeMarkup le remplace et perd la sélection du bloc)
    editor.view.dispatch(setEmbedAttrs(editor.state.tr, found.pos, attrs));
    return true;
}

/** Retire un bloc. Rend false si aucun bloc ne porte cet identifiant. */
export function removeEmbed(editor, id) {
    const found = editor ? embedPosition(editor.state.doc, id) : null;
    if (!found) return false;
    editor.view.dispatch(editor.state.tr.delete(found.pos, found.pos + found.node.nodeSize));
    return true;
}

/**
 * @name selectedEmbed
 * @description Le bloc sélectionné dans le texte (un clic dessus le
 * sélectionne) : `{ id, type, data, inline }`, null si la sélection n'est pas
 * un bloc embarqué. Lu pour la variable selectedEmbed.
 */
export function selectedEmbed(editor) {
    const node = editor?.state?.selection?.node;
    if (!node || !isEmbed(node)) return null;
    const { id, type, data, inline } = embedContext(node);
    return { id, type, data, inline };
}

/** Les blocs du document, dans l'ordre : `[{ id, type, data, inline }]`. */
export function listEmbeds(editor) {
    if (!editor) return [];
    return findEmbeds(editor.state.doc).map(({ id, type, data, inline }) => ({ id, type, data, inline }));
}
