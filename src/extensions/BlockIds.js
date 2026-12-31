/**
 * BlockIds.js
 *
 * OBJECTIF:
 * Un identifiant (`blockId`) sur chaque bloc de premier niveau du texte
 * (paragraphe, titre, liste, citation, image, tableau, bloc embarqué…), pour
 * que les commentaires du wrapper de collaboration s'y rattachent et le
 * suivent quand on le déplace (cf. extensions/Comments). Chargé seulement
 * avec le serveur de collaboration du template (Search…), dont le schéma porte
 * le même attribut : un éditeur qui ne le connaîtrait pas l'effacerait du
 * document partagé au premier bloc modifié.
 *
 * - Lu de `data-block-id`, jamais rendu : le HTML et la valeur de l'éditeur
 *   restent propres ; il vit dans le Y.Doc.
 * - Un bloc de premier niveau sans identifiant, ou avec celui d'un bloc qui le
 *   précède (Entrée au milieu d'un paragraphe, copier-coller), en reçoit un
 *   nouveau (uuid) : seulement pour une modification locale (pas celles
 *   venues de Yjs) et dans un éditeur modifiable. Le serveur pose aussi ceux
 *   des blocs qu'il écrit et des documents d'avant.
 * - Déplacé à la poignée, un bloc garde le sien : son commentaire le suit.
 *
 * Doit rester identique au schéma du serveur collab (Search-Server,
 * collab/text/schema.ts) : mêmes nœuds, même attribut.
 *
 * @module extensions/BlockIds
 */
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { isRemoteChange } from '../utils/remoteMapping.js';

/** Les nœuds qui portent un identifiant quand ils sont au premier niveau. */
export const BLOCK_ID_TYPES = [
    'paragraph',
    'heading',
    'bulletList',
    'orderedList',
    'taskList',
    'blockquote',
    'codeBlock',
    'horizontalRule',
    'table',
    'image',
    'customImage',
    'embed',
];

const BLOCK_TYPES = new Set(BLOCK_ID_TYPES);

export const blockIdsKey = new PluginKey('blockIds');

/**
 * @name blocksWithoutId
 * @description Positions des blocs de premier niveau sans `blockId`, ou avec
 * celui d'un bloc qui les précède (doublon : le premier le garde).
 */
export function blocksWithoutId(doc) {
    const seen = new Set();
    const missing = [];
    doc.forEach((node, pos) => {
        if (!BLOCK_TYPES.has(node.type.name)) return;
        const id = node.attrs.blockId;
        if (id && !seen.has(id)) seen.add(id);
        else missing.push(pos);
    });
    return missing;
}

/**
 * @name blockIdsPlugin
 * @description Donne un identifiant aux blocs de premier niveau qui n'en ont
 * pas (ou en doublon), en une transaction ajoutée. `editable()` : l'éditeur
 * est modifiable ; `composing()` : une composition est en cours ; `newId()` :
 * un nouvel identifiant.
 */
export function blockIdsPlugin({ editable, composing = () => false, newId = () => crypto.randomUUID() }) {
    return new Plugin({
        key: blockIdsKey,
        appendTransaction(transactions, _oldState, state) {
            if (!transactions.some(tr => tr.docChanged)) return null;
            // Le document partagé fait foi : ce qui vient de Yjs n'est pas retouché
            if (transactions.some(isRemoteChange) || !editable()) return null;
            // Changer un attribut redessine le bloc et casserait la composition
            if (composing()) return null;
            const missing = blocksWithoutId(state.doc);
            if (!missing.length) return null;
            const tr = state.tr;
            for (const pos of missing) tr.setNodeAttribute(pos, 'blockId', newId());
            // Il suit la modification qui a créé le bloc : y-prosemirror ne garde que
            // le `addToHistory` de la dernière transaction, un `false` ici sortirait de
            // l'annulation le bloc lui-même (tableau, paragraphe…)
            if (transactions.some(t => t.docChanged && t.getMeta('addToHistory') === false))
                tr.setMeta('addToHistory', false);
            return tr;
        },
    });
}

export const BlockIds = Extension.create({
    name: 'blockIds',

    addGlobalAttributes() {
        return [
            {
                types: BLOCK_ID_TYPES,
                attributes: {
                    blockId: {
                        default: null,
                        // Entrée au milieu d'un bloc : la seconde moitié n'en hérite pas
                        keepOnSplit: false,
                        parseHTML: element => element.getAttribute('data-block-id'),
                        renderHTML: () => ({}),
                    },
                },
            },
        ];
    },

    addProseMirrorPlugins() {
        const editor = this.editor;
        return [
            blockIdsPlugin({
                editable: () => editor.isEditable,
                composing: () => !!editor.view?.composing,
            }),
        ];
    },
});
