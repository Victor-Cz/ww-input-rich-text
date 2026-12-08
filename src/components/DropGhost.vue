<template>
    <!-- Le gabarit « Drop ghost » du projet, là où le bloc va se poser, par-dessus
         le texte (il ne le pousse pas). Sans gabarit, le repère est la ligne de
         components/BlockControls. -->
    <div v-if="layoutElement" class="drop-ghost" :style="ghostStyle">
        <wwLocalContext elementKey="drop" :data="info">
            <wwObject v-bind="layoutElement" />
        </wwLocalContext>
    </div>
</template>

<script>
// Gabarit du glisser-déposer (cf. extensions/DragDrop), chargé avec lui.
// `box` : { top, left, width, height } en coordonnées viewport ; `info` : ce
// que lit le gabarit, { kind, type, data, height }.
import { unref } from 'vue';

export default {
    name: 'DropGhost',
    props: {
        box: { type: Object, required: true },
        info: { type: Object, default: () => ({}) },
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
            };
        },
    },
};
</script>

<style scoped>
.drop-ghost {
    position: fixed;
    box-sizing: border-box;
    overflow: hidden;
    pointer-events: none;
}
</style>
