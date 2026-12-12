// Historique du document du ww-collab-wrapper : l'éditeur y inscrit sa pile
// d'annulation (celle de y-prosemirror, sur son propre document Yjs), pour
// qu'Annuler / Rétablir du wrapper (boutons de l'app, ⌘Z hors d'un champ)
// défasse aussi le texte, dans l'ordre de toutes les modifications de la
// personne. ⌘Z dans l'éditeur reste l'annulation de son texte ; le wrapper en
// est prévenu (cf. ww-collab-wrapper, session/history).
import { yUndoPluginKey } from 'y-prosemirror';

/**
 * @name bindWrapperHistory
 * @description Inscrit la pile d'annulation de l'éditeur à l'historique du
 * wrapper (`session.history.register`) et lui en signale chaque mouvement :
 * change (une modification tapée ici), undo, redo, clear. Sans wrapper ou sans
 * pile (éditeur hors collaboration), ne fait rien. Rend `{ destroy }`.
 */
export function bindWrapperHistory({ editor, session }) {
    const register = session?.history?.register;
    const manager = register && editor?.state ? yUndoPluginKey.getState(editor.state)?.undoManager : null;
    if (!manager) return { destroy: () => {} };

    const entry = register({
        undo: () => !editor.isDestroyed && editor.commands.undo?.() === true,
        redo: () => !editor.isDestroyed && editor.commands.redo?.() === true,
    });
    // Une modification de cette personne (pas l'effet d'un rétablissement), une annulation, un rétablissement
    const onAdded = event => {
        if (event.type === 'undo' && !manager.redoing) entry.changed('change');
    };
    const onPopped = event => entry.changed(event.type);
    const onCleared = () => entry.changed('clear');
    manager.on('stack-item-added', onAdded);
    manager.on('stack-item-popped', onPopped);
    manager.on('stack-cleared', onCleared);

    return {
        destroy: () => {
            manager.off('stack-item-added', onAdded);
            manager.off('stack-item-popped', onPopped);
            manager.off('stack-cleared', onCleared);
            entry.unregister();
        },
    };
}
