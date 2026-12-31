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
 * - L'éditeur le garde, il ne le pose jamais : le serveur en donne un à chaque
 *   bloc qui n'en a pas, ou en double (Search-Server, collab/text/blockIds).
 *   Posé ici, juste après la création du bloc, il sortait cette création de
 *   l'annulation (tableau, liste, image, citation, Entrée…).
 * - Déplacé à la poignée, un bloc garde le sien : son commentaire le suit.
 *
 * Doit rester identique au schéma du serveur collab (Search-Server,
 * collab/text/schema.ts) : mêmes nœuds, même attribut.
 *
 * @module extensions/BlockIds
 */
import { Extension } from '@tiptap/core';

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
});
