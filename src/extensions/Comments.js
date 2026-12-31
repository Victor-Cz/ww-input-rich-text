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
 *   repère au bout. Le passage suit le texte : sa position avance avec chaque
 *   frappe (les siennes et celles des autres), et quand on le retouche ici,
 *   son nouveau texte devient l'ancre du fil (`move` du wrapper, une seconde
 *   après la dernière frappe), pour les autres et au rechargement. Effacé
 *   entièrement, il se replie sur son bloc.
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
import { isRemoteChange, remoteAwareMapping } from '../utils/remoteMapping.js';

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

/** Le nombre de blocs de premier niveau sur lesquels un passage cité peut courir (un saut de ligne entre deux blocs). */
const blocksOf = quote => 1 + (String(quote).match(/\n/g)?.length ?? 0);

/**
 * @name passageText
 * @description Le texte de `count` blocs de premier niveau à partir de celui
 * en `pos`, mis bout à bout, un saut de ligne entre deux blocs (comme un
 * passage cité) : `{ text, first, pieces }`. `first` : la longueur du texte du
 * premier bloc ; `pieces` : `[rang dans le texte, position, longueur]` de
 * chaque morceau de texte du document.
 */
function passageText(doc, pos, count) {
    const start = doc.resolve(pos).index(0);
    const pieces = [];
    let text = '';
    let first = 0;
    let blockPos = pos;
    for (let i = start; i < Math.min(doc.childCount, start + count); i++) {
        const node = doc.child(i);
        if (i > start) text += '\n';
        const inside = blockPos + 1;
        node.descendants((child, childPos) => {
            if (!child.isText) return true;
            pieces.push([text.length, inside + childPos, child.text.length]);
            text += child.text;
            return false;
        });
        if (i === start) first = text.length;
        blockPos += node.nodeSize;
    }
    return { text, first, pieces };
}

/**
 * @name quoteRange
 * @description Les positions `{ from, to }` du passage cité qui commence dans
 * ce bloc et peut courir sur les suivants (`occurrence` : son rang parmi les
 * mêmes passages qui y commencent), null s'il ne s'y trouve plus.
 */
export function quoteRange(doc, block, quote, occurrence = 0) {
    if (!block || !quote) return null;
    const { text, first, pieces } = passageText(doc, block.pos, blocksOf(quote));
    let index = -1;
    for (let i = 0; i <= occurrence; i++) {
        index = text.indexOf(quote, index + 1);
        if (index < 0 || index >= first) return null;
    }
    // Du rang dans le texte aux positions du document, morceau par morceau
    const start = index;
    const end = index + quote.length;
    const from = pieces.find(([offset, , length]) => start >= offset && start < offset + length);
    const to = pieces.find(([offset, , length]) => end > offset && end <= offset + length);
    if (!from || !to) return null;
    const range = { from: from[1] + (start - from[0]), to: to[1] + (end - to[0]) };
    return range.to > range.from ? range : null;
}

/**
 * @name passageAnchor
 * @description L'ancre du passage entre `from` et `to` : le bloc de premier
 * niveau où il commence, le texte cité (sans espaces autour ; un saut de ligne
 * entre deux blocs quand il court sur les suivants) et son rang parmi les
 * mêmes passages qui commencent dans ce bloc. Un passage trop long, ou sans
 * texte (image…), donne l'ancre du bloc. Null sans identifiant.
 */
export function passageAnchor(doc, from, to) {
    const $from = doc.resolve(from);
    const top = $from.depth >= 1 ? $from.before(1) : from;
    const node = doc.nodeAt(top);
    const id = node?.attrs?.blockId;
    if (!id) return null;
    // Le texte des blocs que la sélection traverse, et la place de from et to
    const last = Math.min(doc.resolve(Math.min(to, doc.content.size)).index(0), doc.childCount - 1);
    const { text, first, pieces } = passageText(doc, top, Math.max(1, last - $from.index(0) + 1));
    const at = pieces.find(([, position, length]) => position + length > from);
    const start = at ? at[0] + Math.max(0, from - at[1]) : text.length;
    const until = pieces.filter(([, position]) => position < to).pop();
    const end = until ? until[0] + Math.min(until[2], to - until[1]) : start;
    const quote = text.slice(start, Math.max(start, end));
    const trimmed = quote.trim();
    if (!trimmed || trimmed.length > QUOTE_MAX_LENGTH) return { kind: 'block', id, x: 1, y: 0 };
    // Le passage commence dans un bloc suivant (sélection partie de la fin d'un bloc) : son ancre est là
    const begin = start + quote.indexOf(trimmed);
    if (begin >= first) {
        const piece = pieces.find(([offset, , length]) => begin >= offset && begin < offset + length);
        return piece ? passageAnchor(doc, piece[1] + (begin - piece[0]), to) : { kind: 'block', id, x: 1, y: 0 };
    }
    // Le rang du passage : combien de fois il commence plus tôt dans le bloc (dans le texte que lit quoteRange)
    const reach = passageText(doc, top, blocksOf(trimmed)).text;
    let occurrence = 0;
    let index = reach.indexOf(trimmed);
    while (index >= 0 && index < begin) {
        occurrence++;
        index = reach.indexOf(trimmed, index + 1);
    }
    return { kind: 'text', block: id, quote: trimmed, occurrence };
}

/**
 * @name selectionAnchor
 * @description L'ancre du passage sélectionné (cf. passageAnchor). Null sans
 * sélection ou sans identifiant.
 */
export function selectionAnchor(state) {
    const { from, to, empty } = state.selection;
    return empty ? null : passageAnchor(state.doc, from, to);
}

/** Deux ancres de passage identiques (même bloc, même texte, même rang). */
export const sameAnchor = (a, b) =>
    a?.kind === 'text' &&
    b?.kind === 'text' &&
    a.block === b.block &&
    a.quote === b.quote &&
    (a.occurrence ?? 0) === (b.occurrence ?? 0);

/** La clé d'une ancre de passage, null pour une autre ancre. */
export const anchorKey = anchor =>
    anchor?.kind === 'text' ? `${anchor.block}\u0000${anchor.occurrence ?? 0}\u0000${anchor.quote}` : null;

/**
 * @name trackPassages
 * @description Où est le passage de chaque fil, de transaction en
 * transaction : `Map(id → { from, to, key })` (key : la clé de l'ancre du fil
 * quand la plage a été posée). La plage suivie avance avec le texte
 * (`mapping` : celui de la transaction, null sans changement du texte) ; elle
 * cède la place au passage cité quand l'ancre du fil change (reçue du serveur)
 * et qu'il se retrouve. Une plage vide (passage effacé) n'est plus suivie :
 * le passage cité reprend, sinon le fil se replie sur son bloc.
 */
export function trackPassages(doc, threads, previous, mapping) {
    const next = new Map();
    for (const thread of threads ?? []) {
        const anchor = thread?.anchor;
        if (anchor?.kind !== 'text') continue;
        const key = anchorKey(anchor);
        const old = previous?.get(thread.id) ?? null;
        let range = old ? { from: old.from, to: old.to } : null;
        if (range && mapping) {
            const from = mapping.map(range.from, 1);
            const to = mapping.map(range.to, -1);
            range = to > from ? { from, to } : null;
        }
        if (!range || old.key !== key) {
            const found = quoteRange(doc, blockById(doc, anchor.block), anchor.quote, anchor.occurrence);
            if (found || !range) range = found;
        }
        if (range && range.to <= doc.content.size) next.set(thread.id, { ...range, key });
    }
    return next;
}

// =============================================================================
// SURLIGNAGE DES PASSAGES
// =============================================================================

/** La plage d'un passage cité, null pour une autre ancre ou un passage réécrit. */
const passageRange = (doc, anchor) =>
    anchor?.kind === 'text' ? quoteRange(doc, blockById(doc, anchor.block), anchor.quote, anchor.occurrence) : null;

/**
 * Les passages commentés surlignés, d'après les fils ouverts `{ id, anchor }`
 * (à la plage suivie, `ranges` cf. trackPassages, sinon au passage cité),
 * et plus fort celui du fil mis en avant (`focus` : `{ id, anchor }`, id null
 * pour un passage en train d'être commenté, qui n'est pas encore un fil).
 */
export function passageDecorations(doc, threads, focus, ranges = null) {
    const decorations = [];
    for (const thread of threads) {
        const tracked = ranges?.get(thread.id);
        const range = tracked ? { from: tracked.from, to: tracked.to } : passageRange(doc, thread.anchor);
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
                        init: () => ({ threads: [], focus: null, ranges: new Map(), decorations: DecorationSet.empty }),
                        apply(tr, value, oldState, state) {
                            const meta = tr.getMeta(commentsKey);
                            const threads = meta?.threads ?? value.threads;
                            const focus = meta && 'focus' in meta ? meta.focus : value.focus;
                            if (threads === value.threads && focus === value.focus && !tr.docChanged) return value;
                            // Les passages suivent le texte (modifications distantes comprises)
                            const mapping = tr.docChanged ? remoteAwareMapping(tr, oldState.doc) : null;
                            const ranges = trackPassages(state.doc, threads, value.ranges, mapping);
                            return {
                                threads,
                                focus,
                                ranges,
                                decorations: passageDecorations(state.doc, threads, focus, ranges),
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

/**
 * @name commentedBlocks
 * @description Les éléments des blocs commentés sans passage surligné : fils
 * posés sur un bloc, ou repliés dessus (passage effacé). Pour la réglette.
 */
export function commentedBlocks(view) {
    const plugin = view ? commentsKey.getState(view.state) : null;
    const elements = new Set();
    for (const { id, anchor } of plugin?.threads ?? []) {
        if (plugin.ranges.has(id)) continue;
        const block = blockById(view.state.doc, anchor?.kind === 'block' ? anchor.id : anchor?.block);
        const dom = block ? view.nodeDOM(block.pos) : null;
        if (dom?.getBoundingClientRect) elements.add(dom);
    }
    return [...elements];
}

// =============================================================================
// ANCRES
// =============================================================================

/** La plage suivie du passage d'une ancre (cf. trackPassages), null sinon. */
function trackedRange(state, anchor) {
    const key = anchorKey(anchor);
    if (!key) return null;
    for (const range of commentsKey.getState(state)?.ranges?.values() ?? []) {
        if (range.key === key) return { from: range.from, to: range.to };
    }
    return null;
}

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

    /** Cet élément est-il dans la barre de l'éditeur (menu, indicateur de section) ? */
    const inBar = target => {
        const bar = target?.closest?.('.ww-rich-text__sticky');
        return !!bar && !!view() && !!bar.closest('.ww-rich-text')?.contains(view().dom);
    };

    /** Le bloc de premier niveau sous un point de la fenêtre : `{ node, pos }`. */
    const blockAt = (x, y) => {
        const current = view();
        if (!current) return null;
        const box = current.dom.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
        // La barre collée en haut passe devant le texte : elle cache ce bloc
        if (inBar(current.root.elementFromPoint?.(x, y))) return null;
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
                // Au bout du passage (la plage suivie, sinon le passage cité) ;
                // introuvable, le commentaire se replie sur son bloc
                const range = trackedRange(current.state, anchor) ?? quoteRange(doc, block, anchor.quote, anchor.occurrence);
                if (range) {
                    const end = current.coordsAtPos(range.to, -1);
                    return { left: end.right, top: end.top, width: 0, height: Math.max(1, end.bottom - end.top) };
                }
                const rect = blockRect(block.pos);
                return rect ? { left: rect.right, top: rect.top, width: 0, height: rect.height } : null;
            }
            return blockRect(block.pos);
        },
        // Un fil ouvert depuis une liste : son bloc ramené au milieu de la vue s'il en sort
        reveal: anchor => {
            const current = view();
            if (!current) return false;
            const id = anchor?.kind === 'block' ? anchor.id : anchor?.kind === 'text' ? anchor.block : null;
            const block = blockById(current.state.doc, id);
            const dom = block ? current.nodeDOM(block.pos) : null;
            if (!dom?.getBoundingClientRect) return false;
            const rect = dom.getBoundingClientRect();
            const height = globalThis.innerHeight || document.documentElement.clientHeight;
            if (rect.top < 0 || rect.bottom > height) dom.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
            return true;
        },
        label: anchor => {
            const current = view();
            if (!current) return null;
            const lang = globalThis.wwLib?.wwLang?.lang === 'en' ? 'en' : 'fr';
            return commentLabel(current.state.doc, anchor, lang);
        },
    };

    // La barre garde ses clics en mode commentaire : inscrite comme chez
    // l'éditeur, sans rien à commenter, le wrapper n'y pose pas de fil libre
    const bar = { element: { contains: inBar }, hitTest: () => null, locate: () => null };

    const unregister = [provider, bar].map(item => session.anchors.register(item));
    const changed = () => session.anchors.changed?.();
    editor.on('update', changed);

    // Un passage commenté retouché ici : son nouveau texte devient l'ancre du
    // fil (déplacement du wrapper, mêmes droits que pour le serveur), une
    // seconde après la dernière frappe. Les modifications des autres ne
    // déplacent rien : chacun enregistre les siennes.
    const pending = new Set();
    let flushTimer = null;
    const flush = () => {
        flushTimer = null;
        const current = view();
        const move = session.comments.move;
        if (!current || typeof move !== 'function') return pending.clear();
        const plugin = commentsKey.getState(current.state);
        for (const id of pending) {
            const thread = plugin?.threads.find(item => item.id === id);
            const range = plugin?.ranges.get(id);
            if (!thread || !range) continue;
            const anchor = passageAnchor(current.state.doc, range.from, range.to);
            if (anchor?.kind !== 'text' || sameAnchor(anchor, thread.anchor)) continue;
            Promise.resolve(move(id, anchor)).catch(() => {});
        }
        pending.clear();
    };
    const onTransaction = ({ transaction }) => {
        if (!transaction.docChanged || isRemoteChange(transaction)) return;
        const current = view();
        const plugin = current ? commentsKey.getState(current.state) : null;
        if (!plugin) return;
        for (const thread of plugin.threads) {
            const range = plugin.ranges.get(thread.id);
            if (!range) continue;
            const anchor = passageAnchor(current.state.doc, range.from, range.to);
            if (anchor?.kind === 'text' && !sameAnchor(anchor, thread.anchor)) pending.add(thread.id);
        }
        if (!pending.size) return;
        clearTimeout(flushTimer);
        flushTimer = setTimeout(flush, 1000);
    };
    editor.on('transaction', onTransaction);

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
            unregister.forEach(stopProvider => stopProvider());
            editor.off('update', changed);
            editor.off('transaction', onTransaction);
            if (flushTimer !== null) flush();
        },
    };
}
