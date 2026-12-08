<template>
    <!-- L'emplacement où le bloc va se poser, par-dessus le texte (il ne le
         pousse pas). Le gabarit « Drop ghost » du projet le remplace s'il est actif. -->
    <div class="drop-ghost" :class="{ '-template': !!layoutElement }" :style="ghostStyle">
        <wwLocalContext v-if="layoutElement" elementKey="drop" :data="info">
            <wwObject v-bind="layoutElement" />
        </wwLocalContext>
    </div>
</template>

<script>
// Emplacement fantôme du glisser-déposer (cf. extensions/DragDrop), chargé
// avec lui. `box` : { top, left, width, height } en coordonnées viewport ;
// `info` : ce que lit le gabarit, { kind, type, data, height } ; `color` et
// `radius` : valeurs CSS déjà résolues (prop de l'instance, sinon variable
// globale, sinon défaut).
import { unref } from 'vue';

export default {
    name: 'DropGhost',
    props: {
        box: { type: Object, required: true },
        info: { type: Object, default: () => ({}) },
        color: { type: String, default: '' },
        radius: { type: String, default: '' },
    },
    inject: {
        useDropGhostLayout: { from: 'useDropGhostLayout', default: false },
        dropGhostLayoutElement: { from: 'dropGhostLayoutElement', default: null },
    },
    computed: {
        layoutElement() {
            return (unref(this.useDropGhostLayout) && unref(this.dropGhostLayoutElement)) || null;
        },
        ghostStyle() {
            return {
                top: `${this.box.top}px`,
                left: `${this.box.left}px`,
                width: `${this.box.width}px`,
                height: `${this.box.height}px`,
                '--drop-ghost-color': this.color,
                '--drop-ghost-radius': this.radius,
            };
        },
    },
};
</script>

<style scoped>
.drop-ghost {
    position: fixed;
    box-sizing: border-box;
    border: 1.5px dashed var(--drop-ghost-color);
    border-radius: var(--drop-ghost-radius);
    background-color: color-mix(in srgb, var(--drop-ghost-color) 8%, transparent);
    pointer-events: none;
}

.drop-ghost.-template {
    border: none;
    background: none;
    overflow: hidden;
}
</style>
