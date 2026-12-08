/**
 * embeds.js
 *
 * OBJECTIF:
 * Les blocs embarqués du document (cf. extensions/Embeds) : lire leurs
 * attributs, les retrouver, repérer ceux à qui il faut un identifiant.
 * Fonctions pures, testables sans éditeur.
 *
 * Un bloc embarqué porte trois attributs :
 * - `id` : unique dans le document, c'est par lui que le projet le modifie ;
 * - `type` : libre, choisi par le projet (« metric », « chart »…) ;
 * - `data` : ses réglages, un objet JSON gardé EN TEXTE dans le document. La
 *   même valeur en HTML, en Markdown et dans le Y.Doc, et un serveur qui écrit
 *   le document n'a qu'une chaîne à poser.
 *
 * @module utils/embeds
 */

export const EMBED = 'embed';
export const INLINE_EMBED = 'inlineEmbed';

/** Vrai pour un bloc embarqué, en bloc ou dans une phrase. */
export function isEmbed(node) {
    return node.type.name === EMBED || node.type.name === INLINE_EMBED;
}

/**
 * @name embedData
 * @description Les réglages d'un bloc en objet. Une valeur illisible (texte
 * qui n'est pas du JSON, tableau, nombre…) rend un objet vide : le gabarit du
 * projet lit toujours un objet.
 */
export function embedData(value) {
    let data = value;
    if (typeof value === 'string') {
        try {
            data = JSON.parse(value);
        } catch (error) {
            return {};
        }
    }
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

/** Les réglages d'un bloc tels qu'ils sont gardés dans le document (texte JSON). */
export function embedDataText(value) {
    return JSON.stringify(embedData(value));
}

/**
 * @name embedContext
 * @description Ce que le gabarit du projet lit d'un bloc (contexte local
 * `embed`) : `{ id, type, data, inline }`.
 */
export function embedContext(node) {
    return {
        id: node.attrs.id || '',
        type: node.attrs.type || '',
        data: embedData(node.attrs.data),
        inline: node.type.name === INLINE_EMBED,
    };
}

/** Les blocs embarqués du document, dans l'ordre, chacun avec sa position. */
export function findEmbeds(doc) {
    const embeds = [];
    doc.descendants((node, pos) => {
        if (!isEmbed(node)) return true;
        embeds.push({ ...embedContext(node), pos });
        return false;
    });
    return embeds;
}

/** Le bloc qui porte cet identifiant (`{ pos, node }`), null s'il n'existe pas. */
export function embedPosition(doc, id) {
    if (!id) return null;
    let found = null;
    doc.descendants((node, pos) => {
        if (found) return false;
        if (!isEmbed(node)) return true;
        if (node.attrs.id === id) found = { pos, node };
        return false;
    });
    return found;
}

/**
 * Pose les réglages d'un bloc sans le remplacer : un pas d'attribut par
 * réglage qui change. Le bloc reste le même nœud, donc une sélection posée
 * dessus (clic, poignée) le reste aussi, et la variable selectedEmbed suit.
 */
export function setEmbedAttrs(tr, pos, attrs = {}) {
    const node = tr.doc.nodeAt(pos);
    if (!node) return tr;
    Object.keys(attrs).forEach(name => {
        if (node.attrs[name] !== attrs[name]) tr.setNodeAttribute(pos, name, attrs[name]);
    });
    return tr;
}

/**
 * @name embedsWithoutId
 * @description Positions des blocs à qui il faut un identifiant : ceux qui
 * n'en ont pas, et ceux qui portent celui d'un bloc qui les précède (un bloc
 * copié puis collé).
 */
export function embedsWithoutId(doc) {
    const seen = new Set();
    const missing = [];
    doc.descendants((node, pos) => {
        if (!isEmbed(node)) return true;
        const id = node.attrs.id;
        if (!id || seen.has(id)) missing.push(pos);
        else seen.add(id);
        return false;
    });
    return missing;
}
