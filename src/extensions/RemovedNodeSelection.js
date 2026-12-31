/**
 * RemovedNodeSelection.js
 *
 * Collaboration : quand le bloc sélectionné (image, bloc embarqué…) disparaît
 * du document partagé, y-prosemirror tente de le sélectionner à nouveau et
 * plante (`NodeSelection.create` sans nœud) : la modification ne s'affiche
 * jamais. C'est le cas en annulant l'insertion d'une image, qui reste
 * sélectionnée, ou quand un autre participant la supprime.
 *
 * Juste avant que la modification s'affiche, la sélection d'un bloc supprimé
 * devient un curseur au même endroit. Un bloc toujours là reste sélectionné.
 *
 * @module extensions/RemovedNodeSelection
 */
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { ySyncPluginKey } from 'y-prosemirror';
import { getItem } from 'yjs';

/**
 * @name releaseRemovedNode
 * @description Sélection gardée par y-prosemirror (positions relatives) : la
 * rend en curseur si c'est celle d'un bloc absent, telle quelle sinon.
 */
export function releaseRemovedNode(doc, selection) {
    if (selection?.type !== 'node' || !selection.anchor) return selection;
    // Sans élément désigné (fin du document), il n'y a pas de bloc à sélectionner
    const id = selection.anchor.item;
    if (id && !getItem(doc.store, id).deleted) return selection;
    return { ...selection, type: 'text', head: selection.anchor };
}

export const RemovedNodeSelection = Extension.create({
    name: 'removedNodeSelection',

    addProseMirrorPlugins() {
        return [
            new Plugin({
                key: new PluginKey('removedNodeSelection'),
                view(view) {
                    const { doc } = ySyncPluginKey.getState(view.state) ?? {};
                    // Le document est à jour, son affichage pas encore
                    const release = () => {
                        const binding = ySyncPluginKey.getState(view.state)?.binding;
                        if (!binding?.beforeTransactionSelection) return;
                        binding.beforeTransactionSelection = releaseRemovedNode(doc, binding.beforeTransactionSelection);
                    };
                    doc?.on('beforeObserverCalls', release);
                    return { destroy: () => doc?.off('beforeObserverCalls', release) };
                },
            }),
        ];
    },
});
