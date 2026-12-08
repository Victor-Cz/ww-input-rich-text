<template>
    <node-view-wrapper
        :as="inline ? 'span' : 'div'"
        class="embed-node"
        :class="{ '-inline': inline, '-selected': selected }"
        contenteditable="false"
    >
        <!-- Le gabarit du projet, avec le bloc dans le contexte local `embed` -->
        <wwLocalContext v-if="layoutElement" elementKey="embed" :data="embedContextData">
            <wwObject v-bind="layoutElement" />
        </wwLocalContext>
        <span v-else class="embed-node__fallback">{{ node.attrs.type || 'embed' }}</span>
    </node-view-wrapper>
</template>

<script>
import { unref } from 'vue';
import { NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3';
import { INLINE_EMBED, embedContext } from '../utils/embeds.js';

export default {
    name: 'EmbedNode',
    components: {
        NodeViewWrapper,
    },
    props: nodeViewProps,
    inject: {
        embedLayoutElement: {
            from: 'embedLayoutElement',
            default: null,
        },
        inlineEmbedLayoutElement: {
            from: 'inlineEmbedLayoutElement',
            default: null,
        },
    },
    computed: {
        inline() {
            return this.node.type.name === INLINE_EMBED;
        },
        // Lu par le gabarit : context.local.data.embed
        embedContextData() {
            return { ...embedContext(this.node), selected: !!this.selected };
        },
        layoutElement() {
            return unref(this.inline ? this.inlineEmbedLayoutElement : this.embedLayoutElement) || null;
        },
    },
};
</script>

<style scoped>
/* Le gabarit garde ses styles : rien du texte ne s'hérite (les règles du
   texte l'excluent déjà, cf. wwElement), on repart des valeurs de la page */
.embed-node {
    display: block;
    font-size: 1rem;
    font-weight: normal;
    font-style: normal;
    line-height: normal;
    letter-spacing: normal;
    text-align: start;
    text-decoration: none;
    text-transform: none;
    white-space: normal;
}

.embed-node.-inline {
    display: inline-flex;
    vertical-align: baseline;
}

.embed-node__fallback {
    opacity: 0.6;
    font-size: 0.85em;
}
</style>
