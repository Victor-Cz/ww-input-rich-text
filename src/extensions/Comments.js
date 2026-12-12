/**
 * Comments.js
 *
 * OBJECTIF:
 * Les commentaires du wrapper de collaboration (ww-collab-wrapper) sur le
 * texte. Chargé à la demande (import dynamique de wwElement, cf.
 * loadComments), seulement quand l'éditeur est posé dans un wrapper qui porte
 * des commentaires : rien d'ici n'est importé ailleurs.
 *
 * Le wrapper pose et dessine les commentaires ; l'éditeur lui dit ce qu'il a
 * sous la souris et où sont ses blocs et ses passages (`wwCollab.anchors`) :
 * - un bloc de premier niveau (son `blockId`, cf. extensions/BlockIds) :
 *   `{ kind: 'block', id }`, sa boîte ; le commentaire le suit quand on le
 *   déplace à la poignée ;
 * - un passage sélectionné (⌘⌥M, ou l'action « Commenter la sélection ») :
 *   `{ kind: 'text', block, quote, occurrence }`, le texte cité et son rang
 *   parmi les mêmes passages du bloc. Il est surligné dans le texte, son
 *   repère au bout. Réécrit, le passage ne se retrouve plus : le commentaire
 *   se replie sur son bloc.
 * Le passage du fil mis en avant par le wrapper (`comments.focus` : repère
 * survolé, fil ouvert, ou passage en train d'être commenté) est surligné plus
 * fort (`-focus`).
 * Un clic sur un passage surligné ouvre son fil.
 *
 * @module extensions/Comments
 */

import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { watch } from 'vue';

/** Longueur maximale d'un passage cité (celle du serveur). */
export const QUOTE_MAX_LENGTH = 500;

export const commentsKey = new PluginKey('collabComments');

// =============================================================================
// BLOCS ET PASSAGES
// =============================================================================

/**
 * @name blockById
 * @description Le bloc de premier niveau qui porte cet identifiant :
 * `{ node, pos }`, null s'il n'est pas dans le document.
 */
export function blockById(doc, id) {
    if (!id) return null;
    let found = null;
    doc.forEach((node, pos) => {
        if (!found && node.attrs?.blockId === id) found = { node, pos };
    });
    return found;
}

/** Le type d'un bloc, pour nommer la cible d'un commentaire (comme le canevas donne celui d'un node). */
const BLOCK_TYPES = {
    paragraph: { fr: 'Paragraphe', en: 'Paragraph' },
    bulletList: { fr: 'Liste à puces', en: 'Bulleted list' },
    orderedList: { fr: 'Liste numérotée', en: 'Numbered list' },
    taskList: { fr: 'Liste de tâches', en: 'Task list' },
    blockquote: { fr: 'Citation', en: 'Quote' },
    codeBlock: { fr: 'Code', en: 'Code' },
    customImage: { fr: 'Image', en: 'Image' },
    image: { fr: 'Image', en: 'Image' },
    table: { fr: 'Tableau', en: 'Table' },
    embed: { fr: 'Bloc intégré', en: 'Embedded block' },
    horizontalRule: { fr: 'Séparateur', en: 'Divider' },
    sectionNote: { fr: 'Note de section', en: 'Section note' },
};

/**
 * @name commentLabel
 * @description Le nom de la cible d'un commentaire dans ce document : le
 * passage cité pour un passage, sinon le type du bloc (Paragraphe, Titre 2,
 * Liste à puces, Image…). null si l'ancre n'est pas d'ici ou que son bloc n'y
 * est plus. `lang` : fr ou en.
 */
export function commentLabel(doc, anchor, lang = 'fr') {
    const id = anchor?.kind === 'block' ? anchor.id : anchor?.kind === 'text' ? anchor.block : null;
    const block = blockById(doc, id);
    if (!block) return null;
    if (anchor.kind === 'text') {
        const quote = String(anchor.quote || '').replace(/\s+/g, ' ').trim();
        if (quote) return quote;
    }
    const en = lang === 'en';
    const node = block.node;
    if (node.type.name === 'heading') return (en ? 'Heading ' : 'Titre ') + (node.attrs?.level ?? 1);
    const type = BLOCK_TYPES[node.type.name];
    return type ? type[en ? 'en' : 'fr'] : null;
}

/** Le texte d'un bloc, ses morceaux mis bout à bout (comme un passage cité). */
const blockText = (doc, pos, node) => doc.textBetween(pos + 1, pos + node.nodeSize - 1, '', '');

/**
 * @name quoteRange
 * @description Les positions `{ from, to }` du passage cité d'un bloc
 * (`occurrence` : son rang parmi les mêmes passages), null s'il ne s'y trouve
 * plus.
 */
export function quoteRange(doc, block, quote, occurrence = 0) {
    if (!block || !quote) return null;
    const text = blockText(doc, block.pos, block.node);
    let index = -1;
    for (let i = 0; i <= occurrence; i++) {
        index = text.indexOf(quote, index + 1);
        if (index < 0) return null;
    }
    // Du rang dans le texte aux positions du document, morceau par morceau
    let from = null;
    let to = null;
    let offset = 0;
    const start = index;
    const end = index + quote.length;
    block.node.descendants((child, childPos) => {
        if (to !== null) return false;
        if (!child.isText) return true;
        const length = child.text.length;
        const absolute = block.pos + 1 + childPos;
        if (from === null && start < offset + length) from = absolute + (start - offset);
        if (end <= offset + length) {
            to = absolute + (end - offset);
            return false;
        }
        offset += length;
        return true;
    });
    return from !== null && to !== null && to > from ? { from, to } : null;
}

/**
 * @name selectionAnchor
 * @description L'ancre du passage sélectionné : dans le bloc de premier niveau
 * où commence la sélection (coupée à sa fin), le texte cité et son rang parmi
 * les mêmes passages du bloc. Un passage trop long, ou un bloc entier
 * (image…), donne l'ancre du bloc. Null sans sélection ou sans identifiant.
 */
export function selectionAnchor(state) {
    const { from, to, empty, $from } = state.selection;
    if (empty) return null;
    const doc = state.doc;
    const top = $from.depth >= 1 ? $from.before(1) : from;
    const node = doc.nodeAt(top);
    const id = node?.attrs?.blockId;
    if (!id) return null;
    const end = Math.min(to, top + node.nodeSize - 1);
    const quote = doc.textBetween(from, end, '', '');
    const trimmed = quote.trim();
    if (!trimmed || trimmed.length > QUOTE_MAX_LENGTH) return { kind: 'block', id, x: 1, y: 0 };
    // Le rang du passage : combien de fois il apparaît dans le bloc avant la sélection
    const before = doc.textBetween(top + 1, from, '', '') + quote.slice(0, quote.indexOf(trimmed));
    const text = blockText(doc, top, node);
    let occurrence = 0;
    let index = text.indexOf(trimmed);
    while (index >= 0 && index < before.length) {
        occurrence++;
        index = text.indexOf(trimmed, index + 1);
    }
    return { kind: 'text', block: id, quote: trimmed, occurrence };
}

// =============================================================================
// SURLIGNAGE DES PASSAGES
// =============================================================================

/** La plage d'un passage cité, null pour une autre ancre ou un passage réécrit. */
const passageRange = (doc, anchor) =>
    anchor?.kind === 'text' ? quoteRange(doc, blockById(doc, anchor.block), anchor.quote, anchor.occurrence) : null;

/**
 * Les passages commentés surlignés, d'après les fils ouverts `{ id, anchor }`,
 * et plus fort celui du fil mis en avant (`focus` : `{ id, anchor }`, id null
 * pour un passage en train d'être commenté, qui n'est pas encore un fil).
 */
export function passageDecorations(doc, threads, focus) {
    const decorations = [];
    for (const thread of threads) {
        const range = passageRange(doc, thread.anchor);
        if (!range) continue;
        const focused = !!focus?.id && focus.id === thread.id;
        decorations.push(
            Decoration.inline(range.from, range.to, {
                class: focused ? 'ww-rich-comment-passage -focus' : 'ww-rich-comment-passage',
                'data-comment-thread': thread.id,
            })
        );
    }
    if (focus && !focus.id) {
        const range = passageRange(doc, focus.anchor);
        if (range) decorations.push(Decoration.inline(range.from, range.to, { class: 'ww-rich-comment-passage -focus' }));
    }
    return DecorationSet.create(doc, decorations);
}

/**
 * @name commentExtension
 * @description Le surlignage des passages commentés, le clic qui ouvre leur
 * fil et ⌘⌥M qui commente la sélection. `session` : celle du wrapper.
 */
export function commentExtension({ session }) {
    return Extension.create({
        name: 'collabComments',

        addKeyboardShortcuts() {
            return {
                'Mod-Alt-m': ({ editor }) => {
                    const anchor = selectionAnchor(editor.state);
                    return anchor ? session.comments.start(anchor) === true : false;
                },
            };
        },

        addProseMirrorPlugins() {
            return [
                new Plugin({
                    key: commentsKey,
                    state: {
                        init: () => ({ threads: [], focus: null, decorations: DecorationSet.empty }),
                        apply(tr, value, _old, state) {
                            const meta = tr.getMeta(commentsKey);
                            const threads = meta?.threads ?? value.threads;
                            const focus = meta && 'focus' in meta ? meta.focus : value.focus;
                            if (threads === value.threads && focus === value.focus && !tr.docChanged) return value;
                            return {
                                threads,
                                focus,
                                // Les passages se recherchent dans le texte tel qu'il est
                                decorations: passageDecorations(state.doc, threads, focus),
                            };
                        },
                    },
                    props: {
                        decorations: state => commentsKey.getState(state)?.decorations,
                        handleClick: (_view, _pos, event) => {
                            const element = event.target?.closest?.('[data-comment-thread]');
                            const id = element?.getAttribute('data-comment-thread');
                            if (!id || !session.comments.open) return false;
                            session.comments.open(id);
                            return false;
                        },
                    },
                }),
            ];
        },
    });
}

// =============================================================================
// ANCRES
// =============================================================================

/**
 * @name bindCommentAnchors
 * @description Inscrit l'éditeur auprès du wrapper (`wwCollab.anchors`) : ce
 * qu'il a sous la souris (un bloc), où sont ses blocs et ses passages. Passe
 * les fils ouverts au surlignage, et prévient le wrapper quand le texte bouge.
 * Rend `{ commentSelection, destroy }`.
 */
export function bindCommentAnchors({ editor, session }) {
    const view = () => (editor.isDestroyed ? null : editor.view);

    /** La boîte du bloc de premier niveau à cette position. */
    const blockRect = pos => {
        const dom = view()?.nodeDOM(pos);
        return dom?.getBoundingClientRect ? dom.getBoundingClientRect() : null;
    };

    /** Le bloc de premier niveau sous un point de la fenêtre : `{ node, pos }`. */
    const blockAt = (x, y) => {
        const current = view();
        if (!current) return null;
        const box = current.dom.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
        const found = current.posAtCoords({ left: x, top: y });
        if (!found) return null;
        const doc = current.state.doc;
        const $pos = doc.resolve(found.pos);
        let pos = null;
        if ($pos.depth >= 1) pos = $pos.before(1);
        else if (found.inside >= 0 && doc.resolve(found.inside).depth === 0) pos = found.inside;
        const node = pos === null ? null : doc.nodeAt(pos);
        return node ? { node, pos } : null;
    };

    const provider = {
        element: editor.view?.dom ?? null,
        hitTest: (x, y) => {
            const block = blockAt(x, y);
            const id = block?.node.attrs?.blockId;
            if (!id) return null;
            const rect = blockRect(block.pos);
            return rect ? { anchor: { kind: 'block', id }, rect } : null;
        },
        locate: anchor => {
            const current = view();
            if (!current) return null;
            const doc = current.state.doc;
            const id = anchor?.kind === 'block' ? anchor.id : anchor?.kind === 'text' ? anchor.block : null;
            const block = blockById(doc, id);
            if (!block) return null;
            if (anchor.kind === 'text') {
                // Au bout du passage ; introuvable, le commentaire se replie sur son bloc
                const range = quoteRange(doc, block, anchor.quote, anchor.occurrence);
                if (range) {
                    const end = current.coordsAtPos(range.to, -1);
                    return { left: end.right, top: end.top, width: 0, height: Math.max(1, end.bottom - end.top) };
                }
                const rect = blockRect(block.pos);
                return rect ? { left: rect.right, top: rect.top, width: 0, height: rect.height } : null;
            }
            return blockRect(block.pos);
        },
        label: anchor => {
            const current = view();
            if (!current) return null;
            const lang = globalThis.wwLib?.wwLang?.lang === 'en' ? 'en' : 'fr';
            return commentLabel(current.state.doc, anchor, lang);
        },
    };

    const unregister = session.anchors.register(provider);
    const changed = () => session.anchors.changed?.();
    editor.on('update', changed);

    // Les fils ouverts : leurs passages surlignés
    const stop = watch(
        session.comments.threads,
        threads => {
            const current = view();
            if (!current) return;
            const list = (threads ?? []).map(thread => ({ id: thread.id, anchor: thread.anchor }));
            current.dispatch(current.state.tr.setMeta(commentsKey, { threads: list }).setMeta('addToHistory', false));
        },
        { immediate: true }
    );

    // Le fil mis en avant par le wrapper (repère survolé, fil ouvert, brouillon) : son passage plus fort
    const stopFocus = session.comments.focus
        ? watch(
              session.comments.focus,
              focus => {
                  const current = view();
                  if (!current) return;
                  const value = focus ? { id: focus.id ?? null, anchor: focus.anchor } : null;
                  current.dispatch(current.state.tr.setMeta(commentsKey, { focus: value }).setMeta('addToHistory', false));
              },
              { immediate: true }
          )
        : () => {};

    return {
        /** Commente le passage sélectionné ; rend false sans sélection, ou si l'on ne peut pas commenter. */
        commentSelection: () => {
            const current = view();
            const anchor = current ? selectionAnchor(current.state) : null;
            return anchor ? session.comments.start(anchor) === true : false;
        },
        destroy: () => {
            stop();
            stopFocus();
            unregister();
            editor.off('update', changed);
        },
    };
}
