<template>
    <!-- Racine sans surface : poignée, bloc tiré et repère de dépôt sont en
         `fixed` (coordonnées viewport), comme les poignées des tableaux -->
    <div class="block-controls">
        <div v-if="movedStyle" class="block-controls__moved" :style="movedStyle"></div>

        <button
            v-if="handleStyle"
            ref="handle"
            type="button"
            class="block-controls__handle"
            :class="{ '-active': !!drag }"
            :style="handleStyle"
            :aria-label="label"
            @mousedown.prevent="startDrag"
            @mouseenter="cancelHide"
            @mouseleave="scheduleHide"
        >
            <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
                <circle cx="2.5" cy="3" r="1.4" />
                <circle cx="7.5" cy="3" r="1.4" />
                <circle cx="2.5" cy="8" r="1.4" />
                <circle cx="7.5" cy="8" r="1.4" />
                <circle cx="2.5" cy="13" r="1.4" />
                <circle cx="7.5" cy="13" r="1.4" />
            </svg>
        </button>

        <!-- Où le bloc va se poser : une ligne dans l'interstice, ou le gabarit
             « Drop ghost » du projet (glisser-déposer, s'il est actif) -->
        <component
            :is="dragDrop.DropGhost"
            v-if="dragDrop && ghostTemplate && ghostBox"
            :box="ghostBox"
            :info="ghostInfo"
        />
        <div v-else-if="lineStyle" class="block-controls__drop" :style="lineStyle"></div>

        <!-- Clic sur la poignée : le bloc sélectionné et ses actions -->
        <div v-if="menu" ref="menu" class="block-controls__menu" :style="menuStyle" @mousedown.prevent>
            <template v-for="(item, index) in menuItems">
                <div v-if="item.separator" :key="`sep-${index}`" class="block-controls__menu-separator"></div>
                <button
                    v-else
                    :key="item.key"
                    type="button"
                    class="block-controls__menu-item"
                    :class="{ '-danger': item.danger }"
                    :disabled="item.disabled"
                    @click="runMenu(item)"
                >
                    <i class="block-controls__menu-icon" :class="item.icon"></i>
                    <span>{{ item.label }}</span>
                </button>
            </template>
        </div>
    </div>
</template>

<script>
// Poignée des blocs au survol : celle des titres H2 / H3 toujours, et avec le
// glisser-déposer (prop dragDrop : le module extensions/DragDrop, chargé si
// enableDragDrop est actif) celle de tous les autres blocs de premier niveau
// (paragraphes, listes, citations, images, tableaux, blocs embarqués…).
// La glisser déplace le bloc : un titre emmène sa section (le H2 avec ses
// sous-sections, le H3 avec son texte), un autre bloc se déplace seul. Un H2
// se pose entre les sections H2, un H3 entre les sous-sections
// (utils/sections) ; un autre bloc entre deux blocs de premier niveau
// (utils/blocks). Toutes les poignées sont sur une même colonne, juste avant
// le début du texte, quelle que soit la façon dont le projet décale ses blocs
// (marge ou padding) : celle d'un bloc de texte est centrée sur sa première
// ligne, celle d'un bloc sans texte (image, tableau, bloc embarqué) en haut de
// ce qu'il dessine (la carte d'un bloc embarqué, l'image), pas de sa boîte, que
// le gabarit du projet peut décaler. Un clic sur la poignée, sans glisser,
// sélectionne le bloc en entier et ouvre son menu : monter ou descendre d'un
// cran (aux mêmes places que le glisser), supprimer (la section entière pour
// un titre H2 / H3).
// Le repère de dépôt est une ligne dans l'interstice où le bloc va se poser
// (couleur : prop dropGhostColor, sinon --rich-drop-ghost-color), aussi pour
// un bloc glissé depuis la page (événement richDrop de l'éditeur) ; avec le
// gabarit « Drop ghost » du projet, ce gabarit à la place. Pas d'infobulle. Mesures de mise en
// page seulement quand le bloc survolé change, au défilement, au
// redimensionnement et quand le document change, jamais à chaque mouvement de
// la souris.
import { unref } from 'vue';
import { computePosition, flip, shift, offset } from '@floating-ui/dom';
import { NodeSelection } from '@tiptap/pm/state';
import { currentLang } from '../i18n/lang.js';
import { applyBlockMove } from '../extensions/Sections.js';
import { dropTargets, nearestTarget, sectionLevel, sectionStartingAt, stepTarget } from '../utils/sections.js';

const HANDLE_WIDTH = 18;
const HANDLE_HEIGHT = 24;
const HANDLE_GAP = 6; // entre la poignée et le bloc
const TABLE_HANDLE_GAP = 10; // laisse la place aux poignées des lignes du tableau
const BLOCK_HANDLE_TOP = 4; // bloc sans ligne de texte (image, tableau…) : poignée en haut
const TEXT_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']); // où se lit le début du texte
const DRAWN_TAGS = new Set(['IMG', 'SVG', 'CANVAS', 'VIDEO', 'IFRAME']); // éléments qui se dessinent d'eux-mêmes
const VISIBLE_DEPTH = 8; // profondeur maximale de la recherche de ce que dessine un bloc
const DRAG_THRESHOLD = 4; // px avant de considérer que l'on déplace (vs. simple clic)
const HIDE_DELAY = 150; // laisse le temps d'atteindre la poignée depuis le bloc
const LEAVE_DELAY = 60; // un glisser venu de la page passe d'élément en élément : pas de clignement
const GHOST_MIN_HEIGHT = 24;
const GHOST_MAX_HEIGHT = 160; // l'emplacement d'un grand bloc reste lisible
const GHOST_EXTERNAL_HEIGHT = 80; // bloc venu de la page : sa taille n'est pas encore connue

export default {
    name: 'BlockControls',
    props: {
        editor: { type: Object, required: true },
        // Module extensions/DragDrop (enableDragDrop) ; null : sections seulement, repère en ligne
        dragDrop: { type: Object, default: null },
        // Repère de dépôt : { color, height }, valeurs de l'instance (vides = défauts) ;
        // height ne sert qu'au gabarit « Drop ghost »
        ghost: { type: Object, default: () => ({}) },
        // Sections fixes (extensions/FixedSections) : un titre du plan n'a pas de poignée
        fixedSections: { type: Boolean, default: false },
    },
    inject: {
        useDropGhostLayout: { from: 'useDropGhostLayout', default: false },
        dropGhostLayoutElement: { from: 'dropGhostLayoutElement', default: null },
    },
    data() {
        return {
            blockEl: null, // bloc de premier niveau survolé (élément du DOM de l'éditeur)
            blockKind: null, // section, image, table, embed, block
            blockAtom: false, // bloc sans texte : poignée en haut, pas sur la première ligne
            handle: null, // { top, left } de la poignée
            drag: null,
            external: null, // bloc glissé depuis la page : { y, points, target, payload }
            menu: null, // menu de la poignée : { el, kind, up, down }
            menuStyle: null,
        };
    },
    computed: {
        label() {
            const fr = currentLang() === 'fr';
            if (this.blockKind === 'section') return fr ? 'Déplacer la section' : 'Move section';
            return fr ? 'Déplacer le bloc' : 'Move block';
        },
        // Les actions du menu de la poignée, dans la langue de l'app
        menuItems() {
            const menu = this.menu;
            if (!menu) return [];
            const fr = currentLang() === 'fr';
            const section = menu.kind === 'section';
            return [
                { key: 'up', label: fr ? 'Monter' : 'Move up', icon: 'fas fa-arrow-up', disabled: menu.up == null },
                { key: 'down', label: fr ? 'Descendre' : 'Move down', icon: 'fas fa-arrow-down', disabled: menu.down == null },
                { separator: true },
                {
                    key: 'delete',
                    label: section ? (fr ? 'Supprimer la section' : 'Delete section') : fr ? 'Supprimer' : 'Delete',
                    icon: 'fas fa-trash',
                    danger: true,
                },
            ];
        },
        handleStyle() {
            if (!this.handle) return null;
            return {
                top: `${this.handle.top}px`,
                left: `${this.handle.left}px`,
                width: `${HANDLE_WIDTH}px`,
                height: `${HANDLE_HEIGHT}px`,
            };
        },
        // Le bloc tiré, en fond discret
        movedStyle() {
            const box = this.drag?.active ? this.drag.box : null;
            if (!box) return null;
            return {
                top: `${box.top - 4}px`,
                left: `${box.left - 8}px`,
                width: `${box.right - box.left + 16}px`,
                height: `${box.bottom - box.top + 8}px`,
            };
        },
        // Où le bloc va se poser : { y, left, right, height, info } ; null quand il ne bougerait pas
        preview() {
            const drag = this.drag;
            if (drag?.active) {
                if (drag.target == null || !drag.block) return null;
                if (drag.target >= drag.block.from && drag.target <= drag.block.to) return null;
                const point = drag.points.find(item => item.pos === drag.target);
                return point ? { ...point, height: drag.height, info: drag.info } : null;
            }
            const external = this.external;
            if (!external || external.target == null) return null;
            const point = external.points.find(item => item.pos === external.target);
            if (!point) return null;
            const payload = external.payload || {};
            return {
                ...point,
                height: GHOST_EXTERNAL_HEIGHT,
                info: { kind: 'embed', type: payload.type || '', data: payload.data || {}, external: true },
            };
        },
        // La ligne de dépôt, centrée sur l'interstice, à la largeur du texte voisin
        lineStyle() {
            const preview = this.preview;
            if (!preview) return null;
            return {
                top: `${preview.y - 1}px`,
                left: `${preview.left}px`,
                width: `${preview.right - preview.left}px`,
                '--drop-line-color': this.ghostColor,
            };
        },
        // Gabarit « Drop ghost » du projet actif (useDropGhostLayout et son conteneur)
        ghostTemplate() {
            return !!(unref(this.useDropGhostLayout) && unref(this.dropGhostLayoutElement));
        },
        // Le gabarit part de l'interstice et recouvre ce qui suit, sans le pousser
        ghostBox() {
            const preview = this.preview;
            if (!preview) return null;
            const fixed = parseFloat(this.ghost?.height);
            return {
                top: preview.y - 2,
                left: preview.left,
                width: preview.right - preview.left,
                height: fixed > 0 ? fixed : preview.height,
            };
        },
        ghostInfo() {
            return { ...(this.preview?.info || {}), height: this.ghostBox?.height || 0 };
        },
        // Couleur de la ligne : prop de l'instance, sinon variable globale du projet, sinon défaut
        ghostColor() {
            return this.ghost?.color || 'var(--rich-drop-ghost-color, var(--btn-focus-border, #1784DE))';
        },
    },
    watch: {
        // Éditeur rechargé (loadEditor) : le composant reste, les écouteurs changent d'éditeur
        editor(next, previous) {
            this.reset();
            this.detach(previous);
            this.attach(next);
        },
        // Glisser-déposer chargé ou retiré : écouteurs et repère changent
        dragDrop() {
            this.reset();
            this.detach(this.editor);
            this.attach(this.editor);
        },
    },
    mounted() {
        this.attach(this.editor);
        window.addEventListener('scroll', this.onScroll, true);
        window.addEventListener('resize', this.onViewportChange);
    },
    beforeUnmount() {
        this.closeMenu();
        this.detach(this.editor);
        window.removeEventListener('scroll', this.onScroll, true);
        window.removeEventListener('resize', this.onViewportChange);
        this.reset();
        cancelAnimationFrame(this.measureFrame);
    },
    methods: {
        attach(editor) {
            const dom = editor?.view?.dom;
            if (!dom) return;
            dom.addEventListener('mousemove', this.onEditorMove);
            dom.addEventListener('mouseleave', this.scheduleHide);
            editor.on('update', this.onViewportChange);
            // Le nom de l'événement vient du module : gardé pour se détacher
            this.dropEvent = this.dragDrop?.DROP_EVENT || null;
            if (this.dropEvent) editor.on(this.dropEvent, this.onRichDrop);
        },
        detach(editor) {
            editor?.view?.dom?.removeEventListener('mousemove', this.onEditorMove);
            editor?.view?.dom?.removeEventListener('mouseleave', this.scheduleHide);
            editor?.off?.('update', this.onViewportChange);
            if (this.dropEvent) editor?.off?.(this.dropEvent, this.onRichDrop);
            this.dropEvent = null;
        },
        reset() {
            this.closeMenu();
            this.probeEl = null;
            this.stopDrag();
            this.clearExternal();
            this.hide();
            clearTimeout(this.hideTimer);
        },

        /* Blocs du document */

        // Le bloc de premier niveau qui contient l'élément survolé. Sans instanceof :
        // dans l'éditeur WeWeb, la page vit dans une iframe
        topLevelElement(target) {
            const dom = this.editor.view.dom;
            let element = target?.nodeType === 1 ? target : null;
            while (element && element.parentElement !== dom) element = element.parentElement;
            return element;
        },
        // Souris dans la marge ou entre deux blocs (sur l'éditeur lui-même) : le
        // bloc de premier niveau à cette hauteur, pour que la poignée reste là
        // quand on va la chercher
        topLevelElementAt(y) {
            const view = this.editor.view;
            const box = view.dom.getBoundingClientRect();
            const found = view.posAtCoords({ left: box.left + box.width / 2, top: y });
            if (!found) return null;
            const pos = found.inside >= 0 ? found.inside : found.pos;
            const $pos = view.state.doc.resolve(pos);
            const element = view.nodeDOM($pos.depth ? $pos.before(1) : pos);
            return element?.parentElement === view.dom ? element : null;
        },
        topLevelPos(element) {
            const view = this.editor.view;
            let found = null;
            view.state.doc.forEach((node, pos) => {
                if (found == null && view.nodeDOM(pos) === element) found = pos;
            });
            return found;
        },
        // Le bloc qui se déplace depuis cet élément : une section (titre H2 / H3),
        // ou avec le glisser-déposer un bloc seul ; null sinon
        resolveBlock(element) {
            if (!element?.isConnected) return null;
            const pos = this.topLevelPos(element);
            if (pos == null) return null;
            const doc = this.editor.state.doc;
            if (sectionLevel(doc.nodeAt(pos))) {
                if (this.fixedSections) return null;
                const section = sectionStartingAt(doc, pos);
                return section ? { ...section, kind: 'section' } : null;
            }
            return this.dragDrop ? this.dragDrop.blockAt(doc, pos) : null;
        },

        /* Survol */

        onEditorMove(event) {
            if (this.drag || this.external || this.menu) return;
            if (!this.editor.isEditable) {
                this.hide();
                return;
            }
            const element =
                event.target === this.editor.view.dom
                    ? this.topLevelElementAt(event.clientY)
                    : this.topLevelElement(event.target);
            if (element && element === this.blockEl && this.handle) {
                this.cancelHide();
                return;
            }
            // Sorte relue seulement quand l'élément survolé change (ou le document)
            if (element !== this.probeEl) {
                const block = element ? this.resolveBlock(element) : null;
                this.probeEl = element;
                this.probeKind = block?.kind || null;
                this.probeAtom = !!block?.atom;
            }
            const kind = this.probeKind;
            if (!kind) {
                this.scheduleHide();
                return;
            }
            this.cancelHide();
            this.blockEl = element;
            this.blockKind = kind;
            this.blockAtom = this.probeAtom;
            this.measureHandle();
        },
        scheduleHide() {
            if (this.drag || this.menu) return;
            clearTimeout(this.hideTimer);
            this.hideTimer = setTimeout(this.hide, HIDE_DELAY);
        },
        cancelHide() {
            clearTimeout(this.hideTimer);
        },
        hide() {
            this.blockEl = null;
            this.blockKind = null;
            this.blockAtom = false;
            this.handle = null;
        },

        /* Géométrie (coordonnées viewport) */

        // Au défilement, la souris quitte le bloc : la poignée s'en va (elle
        // suit le bloc pendant un glisser)
        onScroll() {
            if (this.drag?.active || this.external) this.onViewportChange();
            else if (!this.drag) {
                this.closeMenu();
                this.hide();
            }
        },
        onViewportChange() {
            // Le document a pu changer : un paragraphe devenu titre, un bloc retiré
            this.probeEl = null;
            if (!this.blockEl && !this.drag && !this.external) return;
            cancelAnimationFrame(this.measureFrame);
            this.measureFrame = requestAnimationFrame(() => {
                if (this.drag?.active) this.measureDrag();
                else if (this.external) this.measureExternal();
                else this.measureHandle();
            });
        },
        measureHandle() {
            const element = this.blockEl;
            if (!element?.isConnected) {
                this.hide();
                return;
            }
            const rect = element.getBoundingClientRect();
            const gap = this.blockKind === 'table' ? TABLE_HANDLE_GAP : HANDLE_GAP;
            const left = this.textLeft(element) - HANDLE_WIDTH - gap;
            if (this.blockAtom) {
                this.handle = { top: this.drawnTop(element) + BLOCK_HANDLE_TOP, left };
                return;
            }
            // Bloc de texte (titre, paragraphe, liste…) : poignée centrée sur sa première ligne
            const style = getComputedStyle(element);
            const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2 || HANDLE_HEIGHT;
            const paddingTop = parseFloat(style.paddingTop) || 0;
            this.handle = { top: rect.top + paddingTop + (lineHeight - HANDLE_HEIGHT) / 2, left };
        },
        // Le haut de ce que dessine un bloc sans texte : en descendant par le premier
        // enfant visible, le premier élément qui a une bordure, un fond ou une image
        // (la carte d'un bloc embarqué, l'image), à défaut le haut du bloc
        drawnTop(element) {
            let node = element;
            for (let depth = 0; node && depth < VISIBLE_DEPTH; depth++) {
                const rect = node.getBoundingClientRect();
                const style = getComputedStyle(node);
                const bordered = parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none';
                const filled = style.backgroundImage !== 'none' || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor);
                if (rect.height && (bordered || filled || DRAWN_TAGS.has(node.tagName.toUpperCase()))) return rect.top;
                node = Array.from(node.children).find(child => child.getBoundingClientRect().height > 0) || null;
            }
            return element.getBoundingClientRect().top;
        },
        // Le bord gauche du texte : celui du premier paragraphe ou titre de premier
        // niveau (marge et padding compris), la colonne commune à toutes les
        // poignées ; à défaut, le début du contenu du bloc lui-même
        textLeft(element) {
            const reference =
                Array.from(this.editor.view.dom.children).find(child => TEXT_TAGS.has(child.tagName)) || element;
            const rect = reference.getBoundingClientRect();
            const style = getComputedStyle(reference);
            return rect.left + (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.paddingLeft) || 0);
        },
        rectAt(pos) {
            const dom = this.editor.view.nodeDOM(pos);
            if (!(dom instanceof Element)) return null;
            const rect = dom.getBoundingClientRect();
            // Bloc masqué (frontmatter) : sans place à l'écran
            return rect.height ? rect : null;
        },
        // Une place : entre le bloc qui la précède et celui qui la suit, à la
        // largeur du texte voisin. { pos, y, left, right }, null hors écran
        targetPoint(pos) {
            const { doc } = this.editor.state;
            const $pos = doc.resolve(pos);
            const before = $pos.nodeBefore ? this.rectAt(pos - $pos.nodeBefore.nodeSize) : null;
            const after = $pos.nodeAfter ? this.rectAt(pos) : null;
            const near = after || before;
            if (!near) return null;
            let y = before ? before.bottom + 4 : after.top - 4;
            if (before && after) y = (before.bottom + after.top) / 2;
            return { pos, y, left: near.left, right: near.right };
        },
        // Le bloc tiré et ses places, relus du document
        measureTargets(element) {
            const block = this.resolveBlock(element);
            if (!block) return null;
            const doc = this.editor.state.doc;
            const targets = block.kind === 'section' ? dropTargets(doc, block) : this.dragDrop.blockTargets(doc);
            return { block, points: targets.map(this.targetPoint).filter(Boolean) };
        },
        measureDrag() {
            const drag = this.drag;
            if (!drag) return;
            const measured = this.measureTargets(drag.el);
            if (!measured) {
                this.cancelDrag();
                return;
            }
            const { block, points } = measured;
            const $end = this.editor.state.doc.resolve(block.to);
            const first = this.rectAt(block.from);
            const last = $end.nodeBefore ? this.rectAt(block.to - $end.nodeBefore.nodeSize) : null;
            drag.block = block;
            drag.points = points;
            drag.box = first
                ? { top: first.top, bottom: (last || first).bottom, left: first.left, right: first.right }
                : null;
            // L'emplacement fantôme a la hauteur du bloc (le titre pour une section), bornée
            const shown = block.kind === 'section' ? first : drag.box;
            const height = shown ? shown.bottom - shown.top : GHOST_MIN_HEIGHT;
            drag.height = Math.min(GHOST_MAX_HEIGHT, Math.max(GHOST_MIN_HEIGHT, height));
            drag.info = this.dragDrop ? this.dragDrop.blockInfo(this.editor.state.doc, block) : null;
            drag.target = nearestTarget(points, drag.y);
        },

        /* Déplacement d'un bloc à la poignée */

        startDrag(event) {
            if (event.button !== 0 || !this.blockEl || !this.editor.isEditable) return;
            this.drag = {
                el: this.blockEl,
                startX: event.clientX,
                startY: event.clientY,
                y: event.clientY,
                active: false,
                block: null,
                points: [],
                box: null,
                height: 0,
                info: null,
                target: null,
            };
            window.addEventListener('mousemove', this.onDragMove);
            window.addEventListener('mouseup', this.onDragEnd);
            window.addEventListener('keydown', this.onDragKey);
        },
        onDragMove(event) {
            const drag = this.drag;
            if (!drag) return;
            drag.y = event.clientY;
            if (!drag.active) {
                const moved = Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY);
                if (moved < DRAG_THRESHOLD) return;
                drag.active = true;
                document.body.classList.add('ww-rich-text-block-dragging');
                this.measureDrag();
                return;
            }
            drag.target = nearestTarget(drag.points, event.clientY);
        },
        onDragKey(event) {
            if (event.key === 'Escape' && this.drag) this.cancelDrag();
        },
        onDragEnd(event) {
            const drag = this.drag;
            this.stopDrag();
            if (!drag) return;
            // Un clic, sans glisser : le bloc est sélectionné en entier, et son menu s'ouvre
            if (!drag.active) {
                this.selectBlock(drag.el);
                this.openMenu(drag.el);
                return;
            }
            // Le document a pu changer pendant le glisser (modification d'un
            // autre participant) : bloc et places relus avant de poser
            const measured = this.measureTargets(drag.el);
            const target = measured && nearestTarget(measured.points, event.clientY);
            this.hide();
            if (target == null || !this.editor.isEditable) return;
            applyBlockMove(this.editor, measured.block, target);
            this.editor.view.focus();
        },
        // Sélectionne le bloc de premier niveau de cet élément (le titre pour une section)
        selectBlock(element) {
            const block = this.resolveBlock(element);
            if (!block || !this.editor.isEditable) return;
            const { state, view } = this.editor;
            view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, block.from)));
            view.focus();
        },
        cancelDrag() {
            this.stopDrag();
            this.hide();
        },

        /* Menu de la poignée */

        // Les places où monter ou descendre le bloc d'un cran (celles du glisser), relues du document
        stepTargets(block) {
            const doc = this.editor.state.doc;
            const targets = block.kind === 'section' ? undefined : this.dragDrop?.blockTargets(doc) || [];
            return { up: stepTarget(doc, block, 'up', targets), down: stepTarget(doc, block, 'down', targets) };
        },
        openMenu(element) {
            const block = this.resolveBlock(element);
            this.closeMenu();
            if (!block || !this.editor.isEditable) return;
            this.menu = { el: element, kind: block.kind, ...this.stepTargets(block) };
            this.menuStyle = { visibility: 'hidden' };
            document.addEventListener('mousedown', this.onMenuOutside, true);
            window.addEventListener('keydown', this.onMenuKey);
            this.$nextTick(this.placeMenu);
        },
        async placeMenu() {
            const { handle, menu } = this.$refs;
            if (!handle || !menu) return;
            const { x, y } = await computePosition(handle, menu, {
                placement: 'bottom-start',
                strategy: 'fixed',
                middleware: [offset(4), flip(), shift({ padding: 8 })],
            });
            if (this.menu) this.menuStyle = { top: `${y}px`, left: `${x}px` };
        },
        closeMenu() {
            if (!this.menu) return;
            this.menu = null;
            this.menuStyle = null;
            document.removeEventListener('mousedown', this.onMenuOutside, true);
            window.removeEventListener('keydown', this.onMenuKey);
        },
        onMenuOutside(event) {
            if (this.$refs.menu?.contains(event.target) || this.$refs.handle?.contains(event.target)) return;
            this.closeMenu();
            this.scheduleHide();
        },
        onMenuKey(event) {
            if (event.key !== 'Escape') return;
            this.closeMenu();
            this.editor.view.focus();
        },
        // Le document a pu changer depuis l'ouverture (autre participant) : bloc et places relus
        runMenu(item) {
            const element = this.menu?.el;
            this.closeMenu();
            this.hide();
            const block = element ? this.resolveBlock(element) : null;
            if (item.disabled || !block || !this.editor.isEditable) return;
            if (item.key === 'delete') {
                const { state, view } = this.editor;
                view.dispatch(state.tr.delete(block.from, block.to).scrollIntoView());
            } else {
                const target = this.stepTargets(block)[item.key];
                if (target != null) applyBlockMove(this.editor, block, target);
            }
            this.editor.view.focus();
        },
        stopDrag() {
            this.drag = null;
            window.removeEventListener('mousemove', this.onDragMove);
            window.removeEventListener('mouseup', this.onDragEnd);
            window.removeEventListener('keydown', this.onDragKey);
            document.body.classList.remove('ww-rich-text-block-dragging');
        },

        /* Bloc glissé depuis la page (extensions/DragDrop, événement richDrop) */

        onRichDrop({ phase, event, payload }) {
            if (phase === 'leave') {
                clearTimeout(this.leaveTimer);
                this.leaveTimer = setTimeout(this.clearExternal, LEAVE_DELAY);
                return;
            }
            clearTimeout(this.leaveTimer);
            if (!this.dragDrop || !this.editor.isEditable) return;
            if (phase === 'over') {
                if (!this.external) {
                    this.hide();
                    this.external = { y: event.clientY, points: [], target: null, payload };
                    this.measureExternal();
                }
                this.external.y = event.clientY;
                if (payload) this.external.payload = payload;
                this.external.target = nearestTarget(this.external.points, event.clientY);
                return;
            }
            // Lâché : places relues, le document a pu changer pendant le survol
            this.measureExternal();
            const target = this.external ? nearestTarget(this.external.points, event.clientY) : null;
            this.clearExternal();
            if (target == null || !payload) return;
            this.dragDrop.insertDroppedEmbed(this.editor, target, payload);
        },
        measureExternal() {
            const external = this.external;
            if (!external) return;
            external.points = this.dragDrop.blockTargets(this.editor.state.doc).map(this.targetPoint).filter(Boolean);
            external.target = nearestTarget(external.points, external.y);
        },
        clearExternal() {
            clearTimeout(this.leaveTimer);
            this.external = null;
        },
    },
};
</script>

<style scoped>
.block-controls {
    position: fixed;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    pointer-events: none;
    z-index: 30;
}

.block-controls__handle {
    position: fixed;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: #a1a1aa;
    cursor: grab;
    pointer-events: auto;
    transition: background-color 0.12s ease, color 0.12s ease;
}

.block-controls__handle svg {
    display: block;
    fill: currentColor;
}

.block-controls__handle:hover,
.block-controls__handle.-active {
    background-color: rgba(0, 0, 0, 0.05);
    color: #61656d;
}

.block-controls__handle.-active {
    cursor: grabbing;
}

.block-controls__moved {
    position: fixed;
    border-radius: 8px;
    background-color: rgba(0, 0, 0, 0.04);
    pointer-events: none;
}

.block-controls__drop {
    position: fixed;
    height: 2px;
    border-radius: 2px;
    background-color: var(--drop-line-color, #1784de);
    pointer-events: none;
}

/* Menu de la poignée : même aspect que le menu des tableaux (TableContextMenu) */
.block-controls__menu {
    position: fixed;
    min-width: 180px;
    padding: 4px;
    display: flex;
    flex-direction: column;
    background: white;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    pointer-events: auto;
}

.block-controls__menu-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 6px 10px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: #1f2329;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
}

.block-controls__menu-item:hover:not(:disabled) {
    background: #f2f4f7;
}

.block-controls__menu-item:disabled {
    opacity: 0.4;
    cursor: default;
}

.block-controls__menu-item.-danger {
    color: #d64545;
}

.block-controls__menu-icon {
    width: 14px;
    font-size: 11px;
    text-align: center;
    opacity: 0.7;
}

.block-controls__menu-separator {
    height: 1px;
    margin: 4px 6px;
    background: #ebecf0;
}
</style>
