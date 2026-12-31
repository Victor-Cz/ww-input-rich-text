<template>
    <!-- Réglette : carte verticale du document affichée le long du bord droit
         de la zone de texte. Un rectangle par ligne à montrer, à sa position
         relative dans le document : lignes modifiées pendant une comparaison
         de versions, sinon surlignage SEO et commentaires (partagé entre les
         couleurs quand plusieurs s'y côtoient). La position dans le document
         est déjà donnée par la barre de défilement native : la réglette ne
         montre que ces repères.
         Positionnement en absolu dans le composant : la réglette suit la zone
         de texte sans dépendre du défilement ni du zoom du canvas. -->
    <div v-if="visible" class="ww-diff-rail" :style="railStyle">
        <button
            v-for="mark in marks"
            :key="mark.key"
            type="button"
            class="ww-diff-rail__mark"
            :style="mark.style"
            :title="mark.label || null"
            @click="scrollToMark(mark)"
        ></button>
    </div>
</template>

<script>
const RAIL_WIDTH = 10; // largeur des rectangles
const MARK_HEIGHT = 3; // hauteur d'un repère de ligne (doit suivre la valeur CSS)
const RAIL_INSET = 8; // écart entre la réglette et le bord droit de l'éditeur
const LINE_OVERLAP = 2; // px de chevauchement vertical à partir duquel deux fragments sont sur la même ligne
const LINE_GAP = 6; // px de texte au-delà desquels deux lignes modifiées ne se suivent plus
const LINE_MERGE = 1; // px entre deux repères projetés en deçà desquels ils n'en font qu'un

// Repli aligné sur les teintes par défaut des extensions ychange et SeoHighlighter.
// L'ordre est celui des couleurs dans un repère partagé
const DEFAULT_COLORS = {
    added: '#16a34a',
    removed: '#dc2626',
    seo: 'rgb(255, 200, 50)',
    comment: 'var(--collab-highlight-color, #0090ff)',
};

/**
 * Couleur du repère : exactement celle du surlignage du passage dans le
 * texte, reprise de son fond et rendue opaque (le texte l'applique
 * translucide). Le mode « couleurs par auteur » suit donc sans rien de plus.
 */
function markColor(el, type) {
    // Image surlignée : la couleur est dans une variable, pas dans le fond
    const color = el.style?.backgroundColor || el.style?.getPropertyValue('--seo-highlight-color') || '';
    const match = /^\s*rgba?\(([^)]+)\)/.exec(color);
    if (match) {
        const [r, g, b] = match[1].split(',').map(part => parseFloat(part));
        if ([r, g, b].every(Number.isFinite)) return `rgb(${r}, ${g}, ${b})`;
    }
    return DEFAULT_COLORS[type] || DEFAULT_COLORS.added;
}

/**
 * Fond du rectangle : la teinte de ce qu'il montre, ou des parts égales quand
 * la ligne porte plusieurs repères (ajout à gauche, retrait à droite…).
 */
function bandBackground(colors) {
    const list = Object.keys(DEFAULT_COLORS)
        .filter(type => colors[type])
        .map(type => colors[type]);
    if (list.length < 2) return list[0] || DEFAULT_COLORS.added;
    const part = 100 / list.length;
    return `linear-gradient(90deg, ${list.map((color, i) => `${color} ${i * part}% ${(i + 1) * part}%`).join(', ')})`;
}

/**
 * Décalage en pixels de mise en page d'un élément par rapport à un ancêtre
 * positionné, en remontant la chaîne des offsetParent. Contrairement aux
 * rectangles, ces valeurs ignorent le facteur de zoom éventuel du canvas et
 * correspondent directement aux `top`/`left` d'un enfant en position absolue.
 */
function offsetWithin(el, host) {
    let top = 0;
    let left = 0;
    let node = el;
    while (node && node !== host) {
        top += node.offsetTop;
        left += node.offsetLeft;
        node = node.offsetParent;
    }
    return node === host ? { top, left } : null;
}

/**
 * Ce qui fait défiler le texte : l'éditeur lui-même, ou l'enveloppe qui le
 * fait défiler avec l'en-tête et le menu quand l'en-tête est actif.
 */
function scrollerOf(dom) {
    const wrapper = dom.closest('.ww-rich-text__scroll');
    return wrapper?.classList.contains('-header') ? wrapper : dom;
}

/**
 * Rectangles ligne à ligne du contenu d'un élément : un passage modifié qui
 * court sur trois lignes en donne trois, comme les lignes d'un diff. Le
 * rectangle du bloc sert de repli (élément sans contenu sélectionnable).
 */
function lineRects(el) {
    try {
        const range = el.ownerDocument.createRange();
        range.selectNodeContents(el);
        const rects = Array.from(range.getClientRects()).filter(r => r.height > 0 && r.width > 0);
        if (rects.length) return rects;
    } catch {
        // Contenu non sélectionnable (nœud atomique) : repli ci-dessous
    }
    const rect = el.getBoundingClientRect();
    return rect.height ? [rect] : [];
}

export default {
    name: 'DiffRail',
    props: {
        editor: { type: Object, required: true },
        // Ce que la réglette montre : 'diff' (comparaison de versions), 'seo'
        // (surlignage), 'comment'. Vide, elle ne mesure rien.
        sources: { type: Array, default: () => [] },
        // Les blocs commentés sans passage surligné : rend leurs éléments
        commentBlocks: { type: Function, default: () => [] },
    },
    data() {
        return {
            rail: null, // { top, left, height } en coordonnées viewport
            marks: [],
        };
    },
    computed: {
        active() {
            return this.sources.length > 0;
        },
        sourcesKey() {
            return this.sources.join('|');
        },
        // Présente pendant tout le mode versionnage, même sans modification :
        // une réglette vide dit « rien à voir ailleurs », son apparition et sa
        // disparition ne dépendent pas du contenu du diff.
        visible() {
            return this.active && !!this.rail;
        },
        railStyle() {
            if (!this.rail) return null;
            return {
                top: `${this.rail.top}px`,
                left: `${this.rail.left}px`,
                height: `${this.rail.height}px`,
                width: `${RAIL_WIDTH}px`,
            };
        },
    },
    watch: {
        sourcesKey() {
            this.marksDirty = true;
            this.$nextTick(this.scheduleMeasure);
        },
        // L'éditeur est recréé au rechargement du composant : les écouteurs
        // suivent la nouvelle instance
        editor() {
            this.detachListeners();
            this.rail = null;
            this.marks = [];
            this.marksDirty = true;
            this.attachListeners();
            this.$nextTick(this.scheduleMeasure);
        },
    },
    created() {
        // Hors data : ces champs pilotent le recalcul, ils ne sont pas rendus
        this.marksDirty = true;
        this.marksSignature = '';
    },
    mounted() {
        this.attachListeners();
        this.scheduleMeasure();
    },
    beforeUnmount() {
        this.detachListeners();
    },
    methods: {
        attachListeners() {
            const dom = this.editor?.view?.dom;
            const document_ = dom?.ownerDocument;
            const win = document_?.defaultView;
            if (!document_ || !win) return;

            this.onViewChange = () => this.scheduleMeasure();
            this.onDocChange = () => {
                this.marksDirty = true;
                this.scheduleMeasure();
            };
            // Positionnée en absolu dans le composant, la réglette ne bouge pas
            // au défilement : seuls les changements de gabarit la concernent.
            win.addEventListener('resize', this.onViewChange, { passive: true });
            if (win.ResizeObserver) {
                this.resizeObserver = new win.ResizeObserver(this.onViewChange);
                this.resizeObserver.observe(dom);
                // Avec en-tête, la zone visible suit le composant, pas le texte
                const host = dom.closest('.ww-rich-text');
                if (host) this.resizeObserver.observe(host);
            }
            // Version affichée, surlignage ou commentaires changés : leur rendu
            // passe par une transaction ProseMirror
            this.editor.on('transaction', this.onDocChange);
            this.listeners = { document_, win };
        },

        detachListeners() {
            const attached = this.listeners;
            if (attached?.win && this.frame) {
                attached.win.cancelAnimationFrame(this.frame);
                this.frame = null;
            }
            this.resizeObserver?.disconnect();
            this.resizeObserver = null;
            if (this.onDocChange) this.editor?.off?.('transaction', this.onDocChange);
            this.onDocChange = null;
            if (attached && this.onViewChange) attached.win.removeEventListener('resize', this.onViewChange);
            this.onViewChange = null;
            this.listeners = null;
        },

        scheduleMeasure() {
            const win = this.listeners?.win;
            if (!win || this.frame) return;
            // Rien à montrer, rien à mesurer tant qu'il n'y a rien à effacer
            if (!this.active && !this.rail) return;
            this.frame = win.requestAnimationFrame(() => {
                this.frame = null;
                this.measure();
            });
        },

        measure() {
            const dom = this.editor?.view?.dom;
            const host = dom?.closest?.('.ww-rich-text');
            const scroller = dom && scrollerOf(dom);
            const offset = host && dom.isConnected ? offsetWithin(scroller, host) : null;
            if (!this.active || !offset) {
                this.rail = null;
                this.marks = [];
                this.marksSignature = '';
                return;
            }

            // Réglette posée dans la zone de texte visible, en deçà de la
            // barre de défilement native (clientWidth l'exclut) pour ne pas
            // lui disputer les clics.
            this.rail = {
                top: offset.top,
                left: offset.left + scroller.clientWidth - RAIL_INSET - RAIL_WIDTH,
                height: scroller.clientHeight,
            };

            // Les repères sont exprimés en px dans la réglette : le défilement
            // ne les déplace pas. On ne remesure les lignes qu'au changement de
            // contenu ou de gabarit (la largeur commande les retours à la ligne).
            const signature = `${scroller.scrollHeight}|${scroller.clientHeight}|${scroller.clientWidth}`;
            if (!this.marksDirty && signature === this.marksSignature) return;
            this.marksSignature = signature;
            this.marksDirty = false;
            this.marks = this.buildMarks(dom, scroller);
        },

        // Les éléments du texte à montrer : { el, type, color, label, start }
        // (start : seulement le début de l'élément, pas toutes ses lignes)
        collect(dom) {
            const found = [];
            if (this.sources.includes('diff')) {
                for (const el of dom.querySelectorAll('[data-ychange-type]')) {
                    // Un ancêtre déjà annoté (nœud entier ajouté/retiré) porte le repère
                    if (el.parentElement?.closest('[data-ychange-type]')) continue;
                    const type = el.getAttribute('data-ychange-type');
                    const label = el.getAttribute('data-ychange-label') || '';
                    found.push({ el, type, color: markColor(el, type), label });
                }
            }
            if (this.sources.includes('seo')) {
                for (const el of dom.querySelectorAll('.seo-highlight')) {
                    found.push({ el, type: 'seo', color: markColor(el, 'seo'), label: '' });
                }
            }
            if (this.sources.includes('comment')) {
                const color = DEFAULT_COLORS.comment;
                for (const el of dom.querySelectorAll('.ww-rich-comment-passage')) {
                    found.push({ el, type: 'comment', color, label: '' });
                }
                for (const el of this.commentBlocks()) {
                    found.push({ el, type: 'comment', color, label: '', start: true });
                }
            }
            return found;
        },

        // Un repère par ligne de texte à montrer, projeté sur la hauteur de la
        // réglette : trois lignes changées = trois traits. Les repères
        // viennent du texte, la géométrie de ce qui le fait défiler.
        buildMarks(dom, scroller) {
            const total = Math.max(scroller.scrollHeight, 1);
            const scale = scroller.clientHeight / total;
            const rect = scroller.getBoundingClientRect();
            // Canvas zoomé (éditeur WeWeb) : les rectangles sont à l'échelle du
            // rendu, les positions de scroll en pixels CSS. Ce rapport ramène
            // les premiers dans le repère des secondes.
            const zoom = scroller.offsetWidth ? rect.width / scroller.offsetWidth : 1;

            const lines = [];
            for (const { el, type, color, label, start } of this.collect(dom)) {
                const rects = lineRects(el);
                for (const lineRect of start ? rects.slice(0, 1) : rects) {
                    lines.push({
                        top: (lineRect.top - rect.top) / zoom + scroller.scrollTop,
                        bottom: (lineRect.bottom - rect.top) / zoom + scroller.scrollTop,
                        type,
                        color,
                        label,
                    });
                }
            }
            lines.sort((a, b) => a.top - b.top);

            // Fragments qui se chevauchent = même ligne de texte : un ajout et
            // un retrait sur la même ligne donnent un repère bicolore
            const rows = [];
            let row = null;
            for (const line of lines) {
                if (row && line.top < row.bottom - LINE_OVERLAP) {
                    row.bottom = Math.max(row.bottom, line.bottom);
                    row.colors[line.type] = row.colors[line.type] || line.color;
                    if (line.label && !row.labels.includes(line.label)) row.labels.push(line.label);
                    continue;
                }
                row = {
                    top: line.top,
                    bottom: line.bottom,
                    colors: { [line.type]: line.color },
                    labels: line.label ? [line.label] : [],
                };
                rows.push(row);
            }

            // Les lignes modifiées qui se suivent dans le texte forment un
            // trait continu (la longueur dit combien de lignes), comme la
            // colonne d'un diff ; les autres restent des repères séparés.
            const maxTop = Math.max(scroller.clientHeight - MARK_HEIGHT, 0);
            const marks = [];
            let mark = null;
            for (const current of rows) {
                const key = Object.keys(current.colors).sort().join('+');
                const top = Math.min(Math.max(current.top * scale, 0), maxTop);
                const bottom = Math.max(Math.min(current.bottom * scale, scroller.clientHeight), top + MARK_HEIGHT);
                const follows = mark && current.top - mark.rowBottom <= LINE_GAP;
                // Document long : des lignes éloignées peuvent se projeter au
                // même endroit — les fondre évite des traits superposés
                const overlaps = mark && top <= mark.bottom + LINE_MERGE;
                if (mark && mark.colorKey === key && (follows || overlaps)) {
                    mark.bottom = Math.max(mark.bottom, bottom);
                    mark.rowBottom = Math.max(mark.rowBottom, current.bottom);
                    for (const label of current.labels) {
                        if (!mark.labels.includes(label)) mark.labels.push(label);
                    }
                    continue;
                }
                mark = {
                    // Natures différentes : les repères restent distincts
                    top: mark ? Math.min(Math.max(top, mark.bottom), maxTop) : top,
                    bottom,
                    rowBottom: current.bottom,
                    colorKey: key,
                    colors: current.colors,
                    labels: [...current.labels],
                    offset: current.top,
                };
                mark.bottom = Math.max(mark.bottom, mark.top + MARK_HEIGHT);
                marks.push(mark);
            }

            return marks.map((item, key) => ({
                key,
                offset: item.offset,
                label: item.labels.join(' · '),
                style: {
                    top: `${item.top}px`,
                    height: `${item.bottom - item.top}px`,
                    background: bandBackground(item.colors),
                },
            }));
        },

        // Amène la modification dans le premier tiers de la zone visible
        scrollToMark(mark) {
            const dom = this.editor?.view?.dom;
            if (!dom) return;
            const scroller = scrollerOf(dom);
            if (scroller.scrollHeight > scroller.clientHeight + 1) {
                scroller.scrollTo({ top: Math.max(mark.offset - scroller.clientHeight / 3, 0), behavior: 'smooth' });
                return;
            }
            const win = dom.ownerDocument?.defaultView;
            if (!win) return;
            const rect = scroller.getBoundingClientRect();
            const zoom = scroller.offsetWidth ? rect.width / scroller.offsetWidth : 1;
            win.scrollBy({ top: rect.top + mark.offset * zoom - win.innerHeight / 3, behavior: 'smooth' });
        },
    },
};
</script>

<style scoped>
/* Réglette réduite à ses repères : ni piste, ni curseur de défilement —
   la barre de défilement native tient déjà ce rôle. */
.ww-diff-rail {
    position: absolute;
    pointer-events: none;
    z-index: 20;
    animation: ww-diff-rail-in 0.18s ease both;
}

/* Repères alignés sur le bord droit, débordant vers le texte ; ils
   s'allongent au survol plutôt que de s'épaissir. */
.ww-diff-rail__mark {
    position: absolute;
    right: 0;
    width: 100%;
    /* Hauteur réelle posée en style inline : un trait par ligne modifiée,
       d'un seul tenant quand plusieurs lignes se suivent */
    min-height: 3px;
    padding: 0;
    border: none;
    border-radius: 2px;
    opacity: 0.85;
    cursor: pointer;
    pointer-events: auto;
    transition: width 0.14s ease, opacity 0.14s ease, box-shadow 0.14s ease;
}

/* Zone d'accroche plus large que le repère, sans l'épaissir visuellement */
.ww-diff-rail__mark::before {
    content: '';
    position: absolute;
    inset: -4px -6px;
}

.ww-diff-rail__mark:hover,
.ww-diff-rail__mark:focus-visible {
    width: 170%;
    opacity: 1;
    outline: none;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
}

@keyframes ww-diff-rail-in {
    from {
        opacity: 0;
        transform: translateX(3px);
    }
    to {
        opacity: 1;
        transform: none;
    }
}

@media (prefers-reduced-motion: reduce) {
    .ww-diff-rail {
        animation: none;
    }

    .ww-diff-rail__mark {
        transition: none;
    }
}
</style>
