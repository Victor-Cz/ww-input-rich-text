/**
 * blocks.js
 *
 * OBJECTIF:
 * Le glisser-déposer des blocs (option enableDragDrop, cf. extensions/DragDrop) :
 * quels blocs se déplacent à la poignée, où ils se posent, et ce qu'un élément
 * de la page dépose dans l'éditeur. Fonctions pures, testables sans éditeur.
 *
 * - Les titres H2 / H3 déplacent leur section (utils/sections) ; tout autre
 *   bloc de premier niveau (paragraphe, liste, citation, image, tableau, bloc
 *   embarqué, H4 à H6…) se déplace seul, sauf le H1, le frontmatter et les
 *   notes de section ;
 * - un bloc se pose entre deux blocs de premier niveau, jamais avant le
 *   frontmatter ni entre un titre et sa note de section ;
 * - un élément de la page porte `data-rich-drop` : un objet JSON
 *   `{ "type": "chart", "data": { … } }`, qui devient un bloc embarqué.
 *
 * Chargé avec extensions/DragDrop : rien d'ici n'est importé ailleurs.
 *
 * @module utils/blocks
 */
import { FRONTMATTER } from '../extensions/Frontmatter.js';
import { embedData } from './embeds.js';
import { SECTION_NOTE } from './sectionNotes.js';

/** Type de donnée du glisser-déposer qui porte un bloc venu de la page */
export const DROP_MIME = 'application/x-rich-drop';

// Nœuds qui se déplacent seuls à la poignée sous une sorte à eux ; les
// autres blocs de premier niveau sont de la sorte `block`
const BLOCK_KINDS = {
    customImage: 'image',
    image: 'image',
    table: 'table',
    embed: 'embed',
};

// Jamais déplacés seuls : le frontmatter reste en tête, une note de section
// suit son titre, le H1 ouvre une partie et les H2 / H3 emmènent leur section
const FIXED = new Set([FRONTMATTER, SECTION_NOTE]);
const isFixedHeading = node => node.type.name === 'heading' && (node.attrs?.level ?? 1) <= 3;

/** Sorte d'un bloc de premier niveau qui se déplace seul : image, table, embed ou block ; null sinon */
export function blockKind(node) {
    if (!node || FIXED.has(node.type.name) || isFixedHeading(node)) return null;
    return BLOCK_KINDS[node.type.name] || 'block';
}

/**
 * @name blockAt
 * @description Le bloc de premier niveau à `pos` s'il se déplace seul :
 * `{ kind, from, to, atom }`, `atom` vrai pour un bloc sans texte (image,
 * tableau, bloc embarqué, séparateur) qui reste sélectionné en entier après
 * un déplacement. null pour un titre H1 à H3 (un H2 / H3 déplace sa section,
 * cf. utils/sections), le frontmatter, une note de section, ou une position
 * qui n'est pas au premier niveau.
 */
export function blockAt(doc, pos) {
    if (pos < 0 || pos >= doc.content.size || doc.resolve(pos).depth !== 0) return null;
    const node = doc.nodeAt(pos);
    const kind = blockKind(node);
    if (!kind) return null;
    return { kind, from: pos, to: pos + node.nodeSize, atom: kind !== 'block' || node.isAtom };
}

/**
 * @name blockTargets
 * @description Positions où un bloc se pose, dans l'ordre du document : avant
 * chaque bloc de premier niveau et à la fin, sauf avant le frontmatter (il
 * reste en tête) et avant une note de section (elle suit son titre).
 */
export function blockTargets(doc) {
    const targets = [];
    doc.forEach((node, pos) => {
        if (node.type.name === FRONTMATTER || node.type.name === SECTION_NOTE) return;
        targets.push(pos);
    });
    targets.push(doc.content.size);
    return targets;
}

/**
 * @name blockInfo
 * @description Ce que le gabarit « Drop ghost » lit du bloc tiré (contexte
 * local `drop`, avec la hauteur du repère) : `{ kind, type, data }`. Un bloc
 * embarqué donne son type et ses réglages ; une image `{ src, alt }` ; une
 * section son niveau (`h2`, `h3`) et `{ title }` ; un autre bloc son nœud
 * (`paragraph`, `bulletList`, `h4`…) et le début de son texte `{ text }`.
 */
export function blockInfo(doc, block) {
    const node = doc.nodeAt(block.from);
    if (!node) return { kind: block.kind, type: '', data: {} };
    if (block.kind === 'embed') return { kind: 'embed', type: node.attrs.type || '', data: embedData(node.attrs.data) };
    if (block.kind === 'image') {
        return { kind: 'image', type: 'image', data: { src: node.attrs.src || '', alt: node.attrs.alt || '' } };
    }
    if (block.kind === 'section') {
        return { kind: 'section', type: `h${node.attrs.level}`, data: { title: node.textContent } };
    }
    if (block.kind === 'block') {
        const type = node.type.name === 'heading' ? `h${node.attrs.level}` : node.type.name;
        return { kind: 'block', type, data: { text: node.textContent.slice(0, 200) } };
    }
    return { kind: block.kind, type: block.kind, data: {} };
}

/**
 * @name parseDropPayload
 * @description Ce qu'un élément de la page dépose : `{ type, data }`, lu du
 * texte JSON de `data-rich-drop`. null sans type (texte illisible, type vide).
 * `data` est toujours un objet (cf. utils/embeds).
 */
export function parseDropPayload(text) {
    let value;
    try {
        value = JSON.parse(String(text ?? ''));
    } catch (error) {
        return null;
    }
    const type = value && typeof value === 'object' ? String(value.type ?? '').trim() : '';
    return type ? { type, data: embedData(value.data) } : null;
}
