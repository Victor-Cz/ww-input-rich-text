// Sections fixes (option fixedSections) : les titres H2 du plan, posés par le
// serveur collab (`sectionId`), séparent les parties d'un texte dont la forme
// est décidée ailleurs (une fiche de Search : Présentation, Accès, FAQ). On
// écrit entre eux ; on ne les renomme, ne les déplace ni ne les efface. Leur
// note grise (`sectionNote`) dit ce qu'on y écrit : elle ne se modifie pas non
// plus. Le serveur les remettrait : ici, ils ne bougent pas du tout.
import { TextSelection } from 'prosemirror-state';
import { SECTION_NOTE } from './sectionNotes.js';

/** Niveau d'un titre écrit dans une section : sous ceux que le serveur prend pour des sections */
export const INNER_LEVEL = 4;

/**
 * @name fixedBlocks
 * @description Les blocs qui ne bougent pas, dans l'ordre : `{ from, to, kind,
 * node }`, `kind` = `title` (un H2 avec un `sectionId`, le premier de chaque
 * identifiant) ou `note`
 */
export function fixedBlocks(doc) {
    const seen = new Set();
    const blocks = [];
    doc.forEach((node, from) => {
        const id = node.type.name === 'heading' && node.attrs.level === 2 ? node.attrs.sectionId : null;
        const isTitle = !!id && !seen.has(id);
        if (isTitle) seen.add(id);
        else if (node.type.name !== SECTION_NOTE) return;
        blocks.push({ from, to: from + node.nodeSize, kind: isTitle ? 'title' : 'note', node });
    });
    return blocks;
}

/** Vrai si deux documents ont les mêmes titres de section, au même ordre et au même texte */
export function sameTitles(before, after) {
    const titles = doc => fixedBlocks(doc).filter(block => block.kind === 'title');
    const [a, b] = [titles(before), titles(after)];
    return (
        a.length === b.length &&
        a.every(({ node }, index) => node.attrs.sectionId === b[index].node.attrs.sectionId && node.content.eq(b[index].node.content))
    );
}

/**
 * @name innerHeadings
 * @description Positions des titres H1 à H3 qu'une personne a mis dans une
 * section : ils passent en H4. Un titre vide attend son texte (cf.
 * utils/sections, headingsWithoutId)
 */
export function innerHeadings(doc) {
    const fixed = new Set(fixedBlocks(doc).map(block => block.from));
    const found = [];
    doc.forEach((node, pos) => {
        if (node.type.name === 'heading' && node.attrs.level < INNER_LEVEL && node.content.size && !fixed.has(pos)) found.push(pos);
    });
    return found;
}

/**
 * @name selectionOutside
 * @description Où va un curseur tombé dans un bloc fixe : le texte d'après, ou
 * celui d'avant s'il remontait (`previous` : d'où il vient). null s'il n'y est
 * pas, ou s'il n'y a de place nulle part
 */
export function selectionOutside(doc, selection, previous = 0) {
    if (!selection.empty) return null;
    const blocks = fixedBlocks(doc);
    const inside = blocks.find(block => selection.from >= block.from && selection.from < block.to);
    if (!inside) return null;
    const place = direction => {
        let pos = direction > 0 ? inside.to : inside.from;
        // Un titre et sa note se suivent : passer les deux
        for (let next = inside; next; ) {
            next = blocks.find(block => (direction > 0 ? block.from === pos : block.to === pos));
            if (next) pos = direction > 0 ? next.to : next.from;
        }
        const $pos = doc.resolve(pos);
        const found = (direction > 0 ? $pos.nodeAfter : $pos.nodeBefore) && TextSelection.near($pos, direction);
        return found && !blocks.some(block => found.from >= block.from && found.from < block.to) ? found : null;
    };
    const isUp = previous >= inside.to;
    return (isUp && place(-1)) || place(1) || place(-1);
}

/**
 * @name deleteInSections
 * @description Efface la sélection quand elle passe par-dessus un titre de
 * section : le texte de chaque section touchée, pas les titres ni les notes.
 * Une section vidée garde un paragraphe où écrire. Faux si elle n'en touche pas
 */
export function deleteInSections(state, dispatch) {
    const { from, to } = state.selection;
    const crossed = fixedBlocks(state.doc).filter(block => block.from < to && block.to > from);
    if (!crossed.length) return false;
    if (dispatch) {
        const { tr, doc } = state;
        const clear = (start, stop, isWhole) => {
            if (start >= stop) return;
            if (isWhole) tr.replaceWith(start, stop, state.schema.nodes.paragraph.create());
            else tr.delete(start, stop);
        };
        // De la fin vers le début : les positions d'avant restent valides
        // Une sélection qui finit avec le dernier bloc d'une section la prend jusqu'au bout
        const $to = doc.resolve(to);
        const after = $to.depth ? $to.after(1) : to;
        let isClosed = !doc.textBetween(to, after, '', '*') && [doc.content.size, ...fixedBlocks(doc).map(block => block.from)].includes(after);
        let stop = isClosed ? after : to;
        for (const block of [...crossed].reverse()) {
            clear(block.to, stop, isClosed);
            stop = block.from;
            isClosed = true;
        }
        clear(from, stop, from === 0);
        tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(from, tr.doc.content.size)))).scrollIntoView();
        dispatch(tr);
    }
    return true;
}

/**
 * @name againstFixed
 * @description Vrai si effacer dans ce sens (-1 : arrière, 1 : avant) mordrait
 * sur un bloc fixe : le curseur est au bord d'un bloc de texte qui le touche
 */
export function againstFixed(state, direction) {
    const { $cursor } = state.selection;
    if (!$cursor || $cursor.depth !== 1) return false;
    if ($cursor.parentOffset !== (direction < 0 ? 0 : $cursor.parent.content.size)) return false;
    const edge = direction < 0 ? $cursor.before() : $cursor.after();
    return fixedBlocks(state.doc).some(block => (direction < 0 ? block.to : block.from) === edge);
}
