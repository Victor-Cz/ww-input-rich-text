/**
 * DragDrop.js
 *
 * OBJECTIF:
 * Le glisser-déposer des blocs (option enableDragDrop). Chargé à la demande
 * (import dynamique de wwElement, cf. loadDragDrop) : rien d'ici n'est importé
 * ailleurs. Le module donne à components/BlockControls ce qui lui manque pour
 * aller au-delà des sections :
 *
 * - les blocs qui se déplacent seuls (images, tableaux, blocs embarqués) et
 *   leurs places (utils/blocks) ;
 * - l'emplacement fantôme (components/DropGhost), qui remplace la ligne de
 *   dépôt : un bandeau en pointillés, ou le gabarit « Drop ghost » du projet ;
 * - le dépôt depuis la page : un élément qui porte `data-rich-drop` (et
 *   `draggable="true"`) devient un bloc embarqué là où il est lâché (useEmbeds
 *   doit être actif). L'extension capte ce glisser au niveau du document,
 *   avant ProseMirror, sa ligne de dépôt (dropcursor) et les blocs embarqués
 *   ou images survolés (leurs vues de nœud gardent pour elles les glisser qui
 *   les traversent), partout sur l'élément (sous le texte compris), et le
 *   signale par l'événement `richDrop` de l'éditeur :
 *   `{ phase: 'over' | 'leave' | 'drop', event, payload }`.
 *
 * Un glisser de texte ou de fichier reste à ProseMirror, avec sa ligne.
 *
 * @module extensions/DragDrop
 */

import { Extension } from '@tiptap/core';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import DropGhost from '../components/DropGhost.vue';
import { blockAt, blockInfo, blockTargets, DROP_MIME, parseDropPayload } from '../utils/blocks.js';
import { embedDataText } from '../utils/embeds.js';

export { blockAt, blockInfo, blockTargets, DropGhost };

export const DROP_EVENT = 'richDrop';
export const dragDropKey = new PluginKey('richDragDrop');

// Le bloc en cours de glisser depuis la page. Pendant le survol, le navigateur
// ne laisse lire que le type des données : on garde le bloc au départ.
let dragged = null;
// Écouteurs de départ, un par document (page, ou iframe de l'éditeur WeWeb)
const listeners = new WeakMap();

// Sans instanceof : dans l'éditeur WeWeb, la page vit dans une iframe et ses
// éléments ne sont pas des Element de la fenêtre du composant
const closestOf = (target, selector) => (typeof target?.closest === 'function' ? target.closest(selector) : null);

// La zone de dépôt : tout l'élément (en-tête, texte et place libre dessous)
const ZONE = '.ww-rich-text';

function onDragStart(event) {
    const source = closestOf(event.target, '[data-rich-drop]');
    const payload = source ? parseDropPayload(source.getAttribute('data-rich-drop')) : null;
    if (!payload || !event.dataTransfer) return;
    dragged = payload;
    event.dataTransfer.setData(DROP_MIME, JSON.stringify(payload));
    event.dataTransfer.effectAllowed = 'copy';
}

function onDragEnd() {
    dragged = null;
}

function listen(doc) {
    const count = listeners.get(doc) || 0;
    if (!count) {
        doc.addEventListener('dragstart', onDragStart, true);
        doc.addEventListener('dragend', onDragEnd, true);
    }
    listeners.set(doc, count + 1);
}

function unlisten(doc) {
    const count = (listeners.get(doc) || 1) - 1;
    listeners.set(doc, count);
    if (count) return;
    doc.removeEventListener('dragstart', onDragStart, true);
    doc.removeEventListener('dragend', onDragEnd, true);
}

/** Vrai pour un glisser qui porte un bloc venu de la page */
const carriesBlock = event => Array.from(event.dataTransfer?.types || []).includes(DROP_MIME);

export const DragDrop = Extension.create({
    name: 'richDragDrop',

    addProseMirrorPlugins() {
        const editor = this.editor;
        const emit = (phase, event, payload = null) => editor.emit(DROP_EVENT, { phase, event, payload });
        return [
            new Plugin({
                key: dragDropKey,
                view(view) {
                    const doc = view.dom.ownerDocument;
                    // Un glisser de bloc au-dessus de cet éditeur : le texte, ou le reste de l'élément
                    const inZone = event => {
                        if (!carriesBlock(event)) return false;
                        const zone = closestOf(view.dom, ZONE) || view.dom;
                        return typeof zone.contains === 'function' && zone.contains(event.target);
                    };
                    // En capture sur le document : ni ProseMirror, ni sa ligne de dépôt, ni une
                    // vue de nœud (bloc embarqué, image) ne voient ce glisser
                    const over = event => {
                        if (!inZone(event)) return;
                        event.preventDefault();
                        event.stopPropagation();
                        if (event.dataTransfer) event.dataTransfer.dropEffect = editor.isEditable ? 'copy' : 'none';
                        if (editor.isEditable) emit('over', event, dragged);
                    };
                    const leave = event => {
                        if (!inZone(event)) return;
                        event.stopPropagation();
                        emit('leave', event);
                    };
                    const drop = event => {
                        if (!inZone(event)) return;
                        event.preventDefault();
                        event.stopPropagation();
                        const payload = parseDropPayload(event.dataTransfer.getData(DROP_MIME)) || dragged;
                        dragged = null;
                        if (editor.isEditable) emit('drop', event, payload);
                    };
                    const end = event => emit('leave', event);
                    const handlers = [
                        ['dragenter', over, true],
                        ['dragover', over, true],
                        ['dragleave', leave, true],
                        ['drop', drop, true],
                        ['dragend', end, false],
                    ];
                    listen(doc);
                    handlers.forEach(([name, handler, capture]) => doc.addEventListener(name, handler, capture));
                    return {
                        destroy() {
                            unlisten(doc);
                            handlers.forEach(([name, handler, capture]) =>
                                doc.removeEventListener(name, handler, capture)
                            );
                        },
                    };
                },
            }),
        ];
    },
});

/** L'extension, à ajouter à celles de l'éditeur. */
export function dragDropExtension() {
    return DragDrop;
}

/**
 * @name insertDroppedEmbed
 * @description Pose le bloc venu de la page (`{ type, data }`) en bloc embarqué
 * à `pos` (entre deux blocs), puis place le curseur après lui (dans un
 * paragraphe ajouté s'il termine le document), comme l'action Insert Embed.
 * Rend son identifiant, null sans blocs embarqués dans l'éditeur (useEmbeds).
 */
export function insertDroppedEmbed(editor, pos, { type, data } = {}) {
    const { state, view } = editor;
    const embed = state.schema.nodes.embed;
    if (!embed) {
        console.warn('Drop ignored: enable "Embedded blocks" to drop blocks from the page.');
        return null;
    }
    const id = crypto.randomUUID();
    const node = embed.create({ id, type: String(type || ''), data: embedDataText(data) });
    const tr = state.tr.insert(pos, node);
    const after = pos + node.nodeSize;
    if (after >= tr.doc.content.size) tr.insert(after, state.schema.nodes.paragraph.create());
    tr.setSelection(TextSelection.near(tr.doc.resolve(after), 1)).scrollIntoView();
    view.dispatch(tr);
    view.focus();
    return id;
}
