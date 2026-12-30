/**
 * FixedSections.js
 *
 * OBJECTIF:
 * Des sections fixes (option fixedSections, éteinte par défaut, module chargé
 * seulement si elle est active) : les titres H2 du plan deviennent des
 * séparations, un nom et une ligne, entre lesquelles on écrit. Le détail de ce
 * qui ne bouge pas est dans utils/fixedSections.
 *
 * - une modification locale qui renomme, déplace ou efface un titre de section
 *   ne passe pas ; celles qui viennent de Yjs (le serveur, un collègue) passent
 *   toujours ;
 * - effacer une sélection qui traverse des sections vide leur texte et garde
 *   les titres ; taper par-dessus aussi ;
 * - le curseur ne s'arrête ni sur un titre ni sur sa note : un clic dessus le
 *   met dans le texte de la section ;
 * - un titre H1 à H3 ajouté dans une section passe en H4 : le serveur ne le
 *   prend pas pour une section.
 *
 * @module extensions/FixedSections
 */
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import {
    againstFixed,
    deleteInSections,
    fixedBlocks,
    INNER_LEVEL,
    innerHeadings,
    sameTitles,
    selectionOutside,
} from '../utils/fixedSections.js';
import { isRemoteChange } from '../utils/remoteMapping.js';

export const fixedSectionsKey = new PluginKey('fixedSections');

const CLASSES = { title: 'ww-fixed-section', note: 'ww-fixed-section__note' };

/**
 * @name fixedSectionsPlugin
 * @description La garde des titres, leurs décorations et le curseur.
 * `editable()` : l'éditeur est modifiable ; `composing()` : une composition
 * est en cours (touche morte, IME)
 */
export function fixedSectionsPlugin({ editable, composing = () => false }) {
    // Les décorations d'un document, refaites seulement quand il change
    let cached = { doc: null, decorations: DecorationSet.empty };
    const decorationsOf = doc => {
        if (cached.doc !== doc) {
            const nodes = fixedBlocks(doc).map(({ from, to, kind }) =>
                Decoration.node(from, to, { class: CLASSES[kind], contenteditable: 'false' })
            );
            cached = { doc, decorations: DecorationSet.create(doc, nodes) };
        }
        return cached.decorations;
    };

    return new Plugin({
        key: fixedSectionsKey,
        // `preventUpdate` : un contenu posé par le composant (setContent), pas une frappe
        filterTransaction: (tr, state) =>
            !tr.docChanged || isRemoteChange(tr) || !!tr.getMeta('preventUpdate') || sameTitles(state.doc, tr.doc),
        appendTransaction(transactions, oldState, state) {
            if (!editable() || composing()) return null;
            const isLocal = !transactions.some(isRemoteChange);
            const headings = isLocal && transactions.some(tr => tr.docChanged) ? innerHeadings(state.doc) : [];
            const outside = isLocal ? selectionOutside(state.doc, state.selection, oldState.selection.from) : null;
            if (!headings.length && !outside) return null;
            const { tr } = state;
            for (const pos of headings) tr.setNodeAttribute(pos, 'level', INNER_LEVEL);
            if (outside) tr.setSelection(outside);
            return tr;
        },
        props: {
            decorations: state => decorationsOf(state.doc),
            handleTextInput(view, _from, _to, text) {
                if (!deleteInSections(view.state, view.dispatch)) return false;
                view.dispatch(view.state.tr.insertText(text));
                return true;
            },
            // Un titre ou une note non modifiable ne prend pas le curseur : il va dans le texte de la section
            handleClickOn(view, _pos, node, nodePos, _event, direct) {
                if (!direct && node.type.name === 'paragraph') return false;
                const block = fixedBlocks(view.state.doc).find(({ from, to }) => nodePos >= from && nodePos < to);
                if (!block || !editable()) return false;
                const at = view.state.selection.constructor.near(view.state.doc.resolve(block.from + 1));
                const outside = selectionOutside(view.state.doc, at);
                if (!outside) return false;
                view.dispatch(view.state.tr.setSelection(outside));
                view.focus();
                return true;
            },
        },
    });
}

export const FixedSections = Extension.create({
    name: 'fixedSections',
    // Avant SectionIds (extensions/Sections) : un titre ajouté passe en H4 au lieu de recevoir un identifiant
    priority: 1000,

    addKeyboardShortcuts() {
        const erase = direction => () => {
            const { state, view } = this.editor;
            return deleteInSections(state, view.dispatch) || againstFixed(state, direction);
        };
        return { Backspace: erase(-1), 'Mod-Backspace': erase(-1), Delete: erase(1), 'Mod-Delete': erase(1) };
    },

    addProseMirrorPlugins() {
        const { editor } = this;
        return [
            fixedSectionsPlugin({
                editable: () => editor.isEditable,
                composing: () => !!editor.view?.composing,
            }),
        ];
    },
});

export default FixedSections;
