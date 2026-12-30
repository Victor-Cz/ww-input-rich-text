<template>
    <div class="ww-rich-text" :class="{
        '-readonly': isReadonly,
        editing: isEditing,
        'version-preview': isVersionPreview,
    }" data-capture
        @mouseover="onVersionDiffHover" :style="{
        '--primary-color': content.parameterAiMenuPrimaryColor ?? '#007bff',
        '--primary-color-1A': (content.parameterAiMenuPrimaryColor ?? '#007bff') + '1A', // 10%
        '--primary-color-33': (content.parameterAiMenuPrimaryColor ?? '#007bff') + '33', // 20%
        '--primary-color-inactive': (content.parameterAiMenuPrimaryColor ?? '#007bff') + '4D', // 30%
        '--primary-color-40': (content.parameterAiMenuPrimaryColor ?? '#007bff') + '66', // 40%
        '--primary-color-active': (content.parameterAiMenuPrimaryColor ?? '#007bff') + '99', // 60%
        '--primary-color-hover': (content.parameterAiMenuPrimaryColor ?? '#007bff') + 'CC', // 80%
        '--brispr-color': agentColor,
        '--brispr-direct-color': agentParamColor,
        ...cssVariables,
        ...columnStyles
    }">
        <template v-if="richEditor">
                <!-- En-tête : l'en-tête, le menu et le texte défilent ensemble, le
                     menu reste collé en haut une fois l'en-tête passé. Sans
                     en-tête, ces deux enveloppes s'effacent (display: contents) -->
                <div class="ww-rich-text__scroll" :class="{ '-header': hasHeader, '-menu-bottom': menuAtBottom }">
                <div class="ww-rich-text__header" :class="{ '-aligned': content.headerAlignText ?? true }"
                    v-if="hasHeader">
                    <wwElement v-bind="content.headerElement" />
                </div>
                <div class="ww-rich-text__sticky" ref="stickyBar">
                <!-- Mode historique : le menu n'est jamais masqué par le plugin
                     (l'utilisateur pilote sa visibilité via isVersionPreview) ;
                     la frise apparaît par-dessus le slot, ou dans le conteneur
                     externe si un sélecteur est fourni -->
                <div class="ww-rich-text__menu-slot" ref="menuSlot"
                    :class="{ '-history': versionHistory.active, '-centered': content.centerMenu }">
                <div class="ww-rich-text__menu native-menu" v-if="!hideMenu && !content.customMenu" :style="menuStyles">
                    <!-- Texte type (normal, ...) -->
                    <select id="rich-size" v-model="currentTextType" :disabled="!isEditable" v-if="menu.textType">
                        <option v-for="option in textTypeOptions" :key="option.value" :value="option.value">
                            {{ option.label }}
                        </option>
                    </select>

                    <span class="separator" v-if="menu.textType"></span>

                    <!-- Bold, Italic, Underline -->
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleBold"
                        :class="{ 'is-active': editorUi.bold }" :disabled="!isEditable" v-if="menu.bold">
                        <i class="fas fa-bold"></i>
                    </button>
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleItalic"
                        :class="{ 'is-active': editorUi.italic }" :disabled="!isEditable"
                        v-if="menu.italic">
                        <i class="fas fa-italic"></i>
                    </button>
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleUnderline"
                        :class="{ 'is-active': editorUi.underline }" :disabled="!isEditable"
                        v-if="menu.underline">
                        <i class="fas fa-underline"></i>
                    </button>
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleStrike"
                        :class="{ 'is-active': editorUi.strike }" :disabled="!isEditable"
                        v-if="menu.strike">
                        <i class="fas fa-strikethrough"></i>
                    </button>

                    <!-- Show the separator only if at least on of the previous block are visible -->
                    <span class="separator" v-if="menu.bold || menu.italic || menu.underline || menu.strike"></span>

                    <!-- Text align -->
                    <button type="button" class="ww-rich-text__menu-item" @click="setTextAlign('left')"
                        :class="{ 'is-active': editorUi.textAlign === 'left' }" :disabled="!isEditable"
                        v-if="menu.alignLeft">
                        <i class="fas fa-align-left"></i>
                    </button>

                    <button type="button" class="ww-rich-text__menu-item" @click="setTextAlign('center')"
                        :class="{ 'is-active': editorUi.textAlign === 'center' }" :disabled="!isEditable"
                        v-if="menu.alignCenter">
                        <i class="fas fa-align-center"></i>
                    </button>

                    <button type="button" class="ww-rich-text__menu-item" @click="setTextAlign('right')"
                        :class="{ 'is-active': editorUi.textAlign === 'right' }" :disabled="!isEditable"
                        v-if="menu.alignRight">
                        <i class="fas fa-align-right"></i>
                    </button>

                    <button type="button" class="ww-rich-text__menu-item" @click="setTextAlign('justify')"
                        :class="{ 'is-active': editorUi.textAlign === 'justify' }" :disabled="!isEditable"
                        v-if="menu.alignJustify">
                        <i class="fas fa-align-justify"></i>
                    </button>

                    <span class="separator"
                        v-if="menu.alignLeft || menu.alignCenter || menu.alignRight || menu.alignJustify"></span>

                    <!-- Color -->
                    <label class="ww-rich-text__menu-item" :for="`rich-color-${randomUid}`"
                        @click="richEditor.commands.focus()" v-if="menu.textColor">
                        <i class="fas fa-palette"></i>
                        <input :id="`rich-color-${randomUid}`" type="color" @input="setColor($event.target.value)"
                            :value="editorUi.textStyleColor" style="display: none"
                            :disabled="!isEditable" />
                    </label>

                    <span class="separator" v-if="menu.textColor"></span>

                    <!-- List (Bullet, number) -->
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleBulletList"
                        :class="{ 'is-active': editorUi.bulletList }" :disabled="!isEditable"
                        v-if="menu.bulletList">
                        <i class="fas fa-list-ul"></i>
                    </button>
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleOrderedList"
                        :class="{ 'is-active': editorUi.orderedList }" :disabled="!isEditable"
                        v-if="menu.orderedList">
                        <i class="fas fa-list-ol"></i>
                    </button>
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleTaskList"
                        :class="{ 'is-active': editorUi.taskList }" :disabled="!isEditable"
                        v-if="menu.taskList">
                        <i class="fas fa-check-square"></i>
                    </button>

                    <!-- Table -->
                    <span class="separator" v-if="menu.table"></span>

                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="insertTable"
                        :disabled="!isEditable" v-if="menu.table">
                        <table-icon icon="table-insert" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="insertRow('before')"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="row-insert-before" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="insertRow('after')"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="row-insert-after" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="insertColumn('before')"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="column-inster-before" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="insertColumn('after')"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="column-insert-after" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="deleteRow"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="row-delete" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="deleteColumn"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="column-delete" />
                    </button>
                    <button type="button" class="ww-rich-text__menu-item"
                        :class="{ 'is-highlighted': editorUi.table }" @click="deleteTable"
                        :disabled="!isEditable" v-if="menu.table && editorUi.table">
                        <table-icon icon="table-delete" />
                    </button>

                    <span class="separator" v-if="menu.bulletList || menu.orderedList || menu.taskList"></span>

                    <!-- Link -->
                    <button type="button" class="ww-rich-text__menu-item" @click="setLink()"
                        :class="{ 'is-active': editorUi.link }" :disabled="!isEditable" v-if="menu.link">
                        <i class="fas fa-link"></i>
                    </button>

                    <!-- Image -->
                    <button type="button" class="ww-rich-text__menu-item" @click="setImage()" :disabled="!isEditable"
                        v-if="menu.image">
                        <i class="fas fa-image"></i>
                    </button>

                    <!-- Code -->
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleCodeBlock"
                        :class="{ 'is-active': editorUi.codeBlock }" :disabled="!isEditable"
                        v-if="menu.codeBlock">
                        <i class="fas fa-code"></i>
                    </button>

                    <!-- Quote -->
                    <button type="button" class="ww-rich-text__menu-item" @click="toggleBlockquote"
                        :class="{ 'is-active': editorUi.blockquote }" :disabled="!isEditable"
                        v-if="menu.blockquote">
                        <i class="fas fa-quote-left"></i>
                    </button>

                    <span class="separator" v-if="menu.link || menu.image || menu.codeBlock || menu.blockquote"></span>

                    <!-- Undo/Redo -->
                    <button type="button" class="ww-rich-text__menu-item" @click="undo" :disabled="!isEditable"
                        v-if="menu.undo">
                        <i class="fas fa-undo"></i>
                    </button>
                    <button type="button" class="ww-rich-text__menu-item" @click="redo" :disabled="!isEditable"
                        v-if="menu.redo">
                        <i class="fas fa-redo"></i>
                    </button>

                    <span class="separator" v-if="menu.undo || menu.redo"></span>

                    <!-- AI Menu Button -->
                    <button type="button" class="ww-rich-text__menu-item" @click="openAiMenu" :disabled="!isEditable"
                        v-if="menu.aiMenu">
                        <i class="fas fa-magic"></i>
                    </button>
                </div>
                <wwElement class="ww-rich-text__menu" v-else-if="content.customMenu"
                    v-bind="content.customMenuElement" />
                <version-timeline v-if="showVersionTimeline && !timelineTargetEl"
                    class="ww-rich-text__menu-timeline"
                    :versions="versionHistory.versions"
                    :selected-id="versionHistory.selectedId"
                    :loading="versionHistory.loadingList"
                    :selected-color="content.timelineSelectedColor"
                    @select="selectTimelineVersion" />
                </div>

                <!-- Frise téléportée dans un conteneur de la page (sélecteur
                     CSS fourni) : le conteneur — et le menu qu'il abrite —
                     reste entièrement sous le contrôle de l'utilisateur -->
                <teleport v-if="showVersionTimeline && timelineTargetEl" :to="timelineTargetEl">
                    <version-timeline v-show="versionHistory.active" ref="teleportedTimeline"
                        class="ww-rich-text__menu-timeline -teleported"
                        :versions="versionHistory.versions"
                        :selected-id="versionHistory.selectedId"
                        :loading="versionHistory.loadingList"
                        :selected-color="content.timelineSelectedColor"
                        @select="selectTimelineVersion" />
                </teleport>

                <!-- Indicateur de section visible (fil d'Ariane des titres). Rendu
                     dès qu'il y a un sommaire, même sans section active :
                     apparaître/disparaître au scroll décalerait le texte. -->
                <div class="ww-rich-text__outline" v-if="showOutlineIndicator && outlineItems.length"
                    :style="outlineIndicatorStyles">
                    <template v-for="(entry, entryIndex) in currentHeadingPath" :key="entry.id">
                        <span class="ww-rich-text__outline-separator" v-if="entryIndex">›</span>
                        <span class="ww-rich-text__outline-entry">{{ entry.text }}</span>
                    </template>
                </div>
                </div>

                <editor-content class="ww-rich-text__input" :class="{ '-empty-layout': showEmptyLayout }"
                    ref="editorContent" :editor="richEditor" :style="richStyles" />
                </div>

                <!-- État vide (useEmptyLayout) : les éléments WeWeb de l'utilisateur
                     par-dessus la zone de texte, rendus dans la racine
                     d'editor-content (qui ne rend pas d'enfants Vue) pour la
                     couvrir sans la mesurer. Le placeholder natif s'efface -->
                <teleport v-if="showEmptyLayout && emptyLayoutTarget" :to="emptyLayoutTarget">
                    <div class="ww-rich-text__empty" contenteditable="false" @mousedown="onEmptyLayoutMouseDown">
                        <div class="ww-rich-text__empty-content">
                            <wwElement v-bind="content.emptyLayoutElement" />
                        </div>
                    </div>
                </teleport>

                <!-- Réglette des modifications : carte du document le long du
                     bord droit, active pendant une comparaison de versions -->
                <diff-rail v-if="showDiffRail" :editor="richEditor"
                    :active="isVersionPreview || versionHistory.active" />

                <!-- Overlay de chargement d'une époque archivée -->
                <div v-if="versionHistory.epochOverlay.visible" class="ww-rich-text__epoch-overlay">
                    <div class="ww-rich-text__epoch-overlay-box">
                        <template v-if="!versionHistory.epochOverlay.loading">
                            <button type="button" class="ww-rich-text__epoch-overlay-btn" @click="confirmLoadEpoch">
                                {{ content.epochLoadButtonText || "Charger l'époque" }} {{ versionHistory.epochOverlay.targetEpoch }}
                            </button>
                            <button type="button" class="ww-rich-text__epoch-overlay-cancel" @click="cancelLoadEpoch">
                                Annuler
                            </button>
                        </template>
                        <div v-else class="ww-rich-text__epoch-spinner"></div>
                    </div>
                </div>

                <!-- Link Popover pour afficher/modifier les liens -->
                <!-- Liens façon Markdown (linkEditing = inline) : pas de popup -->
                <link-popover
                    v-if="richEditor && content.linkEditing !== 'inline'"
                    :editor="richEditor"
                    ref="linkPopover"
                />

                <!-- Poignées de ligne/colonne (survol + glisser-déposer) et
                     menu contextuel des tableaux -->
                <template v-if="richEditor && tableToolsEnabled">
                    <table-controls :editor="richEditor" :enabled="tableToolsEnabled"
                        @contextmenu="openTableContextMenu" />
                    <table-context-menu ref="tableContextMenu" :editor="richEditor"
                        :enabled="tableToolsEnabled" />
                </template>

                <!-- Poignée des blocs au survol : un titre H2 / H3 déplace sa
                     section ; avec le glisser-déposer, images, tableaux et blocs
                     embarqués aussi, et les blocs glissés depuis la page.
                     Téléportée dans le body : ses éléments sont en `fixed`
                     (coordonnées viewport), qu'un ancêtre transformé (canvas
                     zoomé, carte animée) prendrait sinon pour repère -->
                <teleport v-if="richEditor && sectionToolsEnabled" to="body">
                    <block-controls
                        :editor="richEditor"
                        :drag-drop="dragDropActive ? dragDropModule : null"
                        :ghost="dropGhostOptions"
                        :fixed-sections="editorConfig.fixedSections"
                    />
                </teleport>

                <!-- Utilisation du composant AiMenu personnalisé -->
                <ai-menu ref="aiMenu" :rich-editor="richEditor" :is-read-only="content.parameterAiMenuReadOnly ?? true"
                    :parameter-ai-menu-primary-color="content.parameterAiMenuPrimaryColor ?? '#007bff'"
                    :custom-modification-types="content.parameterAiMenuCustomTypes ?? []"
                    :placeholders="content.parameterAiMenuPlaceholders ?? {}"
                    :force-display="content.parameterAiMenuForceDisplay ?? false"
                    @ai-prompt="handleAiPrompt"
                    @ai-suggestion-applied="handleAiSuggestionApplied"
                    v-if="richEditor && content.enableAiMenu && !isMagicMenu" />

                <!-- Variante Magic : input léger docké en bas de l'élément -->
                <magic-menu ref="aiMenu" :rich-editor="richEditor" :is-read-only="content.parameterAiMenuReadOnly ?? true"
                    :parameter-ai-menu-primary-color="content.parameterAiMenuPrimaryColor ?? '#007bff'"
                    :button-color="content.parameterMagicMenuButtonColor ?? ''"
                    :show-type-label="content.parameterMagicMenuShowTypeLabel ?? false"
                    :default-type-index="content.parameterMagicMenuDefaultTypeIndex"
                    :show-types-on-focus="content.parameterMagicMenuShowTypesOnFocus ?? 'no'"
                    :custom-modification-types="content.parameterAiMenuCustomTypes ?? []"
                    :placeholders="content.parameterAiMenuPlaceholders ?? {}"
                    @ai-prompt="handleAiPrompt"
                    @ai-suggestion-applied="handleAiSuggestionApplied"
                    v-if="richEditor && content.enableAiMenu && isMagicMenu" />
            </template>
        </div>
</template>

<script>
import { Editor, EditorContent } from '@tiptap/vue-3';
import { getHTMLFromFragment } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Mention from '@tiptap/extension-mention';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Image from '@tiptap/extension-image';
import TaskItem from '@tiptap/extension-task-item';
import TextAlign from '@tiptap/extension-text-align';
import TaskList from '@tiptap/extension-task-list';
import { Table } from './extensions/Table.js';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';


import { computed, inject, provide, onBeforeUnmount } from 'vue';
import suggestion from './suggestion.js';
import * as Y from 'yjs';
import { ySyncPluginKey, relativePositionToAbsolutePosition } from 'y-prosemirror';
import { useCollaboration } from './composables/useCollaboration.js';
import * as ImageManager from './composables/useImageManager.js';
import { Markdown } from 'tiptap-markdown';
import TableIcon from './icons/table-icon.vue';

import AiMenu from './components/AiMenu.vue';
import MagicMenu from './components/MagicMenu.vue';
import LinkPopover from './components/LinkPopover.vue';
import TableControls from './components/TableControls.vue';
import TableContextMenu from './components/TableContextMenu.vue';
import BlockControls from './components/BlockControls.vue';
import VersionTimeline from './components/VersionTimeline.vue';
import DiffRail from './components/DiffRail.vue';
import { SelectionHighlighter } from './extensions/SelectionHighlighter.js';
import { SeoHighlighter } from './extensions/SeoHighlighter.js';
import { TextSuggestion } from './extensions/TextSuggestion.js';
import { TextStrike } from './extensions/TextStrike.js';
import { AgentReveal, agentRevealKey } from './extensions/AgentReveal.js';
import { MousePresence } from './extensions/MousePresence.js';
import { AgentSelection, agentSelectionKey } from './extensions/AgentSelection.js';
import { AGENT } from './agent.js';
import { CustomImage } from './extensions/CustomImage.js';
import { SeoLink } from './extensions/SeoLink.js';
import { LinkReveal } from './extensions/LinkReveal.js';
import { LinkOpenCursor } from './extensions/LinkOpenCursor.js';
import { frontmatterExtensions, readFrontmatter } from './extensions/Frontmatter.js';
import { sectionExtensions } from './extensions/Sections.js';
import { BlockIds } from './extensions/BlockIds.js';
import { BlocBadges } from './extensions/BlocBadges.js';
import { exportedContent } from './utils/sectionNotes.js';
import { sanitizeLinkUrl, sanitizeImageSrc, safeOpenUrl, isDangerousUrl } from './utils/sanitizeUrl.js';
import { buildOutline, resolveOutlineLevels, toPublicOutline, toPublicHeading } from './utils/outline.js';
import { EMPTY_EDITOR_UI, readEditorUi, TEXT_TYPES, uiInputsChanged } from './utils/editorUi.js';
import { mentionIds } from './utils/mentions.js';
import { isDocEmpty } from './utils/emptyDoc.js';
import { sameValue, shallowEqual } from './utils/sameValue.js';
import { whenIdle } from './utils/idle.js';
import { bindWrapperHistory } from './utils/wrapperHistory.js';
import {
    bandScrollDelta,
    easeOutCubic,
    FOLLOW_AGENT,
    followScrollDuration,
    insideBand,
    followedCursorMoved,
    nextFollowing,
} from './utils/follow.js';
import { currentLang } from './i18n/lang.js';

// Analyse SEO / GEO : elle parcourt tout le document, lancée après ce délai
// sans modification, au moment où le navigateur est libre
const SEO_ANALYSIS_DELAY_MS = 1500;

// Rédaction en direct : un défilement de l'utilisateur suspend le suivi du
// caret de Brispr, qui reprend après ce délai sans défilement
const AGENT_FOLLOW_RESUME_MS = 3000;
// Suivi de quelqu'un (clic sur son avatar) : un défilement de l'utilisateur le
// met en pause, pour regarder ailleurs ; il reprend, et revient sur la personne
// suivie, après ce délai sans défilement
const FOLLOW_RESUME_MS = 8000;
// Bande où le suivi garde le caret (de l'agent, ou de la personne suivie), en
// fraction de la hauteur visible : il y reste plutôt que de longer le bord de l'écran
const AGENT_FOLLOW_BAND = { top: 0.3, bottom: 0.6 };

/**
 * Ce qui fait défiler `el` : le conteneur défilant le plus proche, sinon la
 * fenêtre de son document (`scroller`), et sa zone visible { top, height }
 * en coordonnées écran
 */
function scrollArea(el) {
    const doc = el.ownerDocument;
    const win = doc.defaultView || window;
    for (let node = el.parentElement; node && node !== doc.body; node = node.parentElement) {
        const { overflowY } = win.getComputedStyle(node);
        if (/auto|scroll|overlay/.test(overflowY) && node.scrollHeight > node.clientHeight) {
            return { scroller: node, top: node.getBoundingClientRect().top + node.clientTop, height: node.clientHeight };
        }
    }
    return { scroller: win, top: 0, height: win.innerHeight };
}

const TAGS_MAP = {
    p: 0,
    h1: 1,
    h2: 2,
    h3: 3,
    h4: 4,
    h5: 5,
    h6: 6,
};

export default {
    components: {
        EditorContent,
        TableIcon,
        AiMenu,
        MagicMenu,
        VersionTimeline,
        DiffRail,
        LinkPopover,
        TableControls,
        TableContextMenu,
        BlockControls,
    },
    props: {
        content: { type: Object, required: true },
        uid: { type: String, required: true },
        wwElementState: { type: Object, required: true },
        /* wwEditor:start */
        wwEditorState: { type: Object, required: true },
        wwFrontState: { type: Object, required: true },
        /* wwEditor:end */
        useForm: { type: Boolean, default: true },
    },
    emits: ['trigger-event', 'update:content:effect', 'update:sidepanel-content'],
    setup(props, { emit }) {
        const { value: variableValue, setValue: _setValue } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'value',
            type: 'string',
            defaultValue: computed(() => String(props.content.initialValue || '')),
        });

        const { value: variableMentions, setValue: _setMentions } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'mentions',
            type: 'array',
            defaultValue: [],
            readonly: true,
        });

        const { value: states, setValue: _setStates } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'states',
            type: 'object',
            defaultValue: {},
            readonly: true,
        });

        const { value: pendingChangesCount, setValue: _setPendingChangesCount } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'pendingChangesCount',
            type: 'number',
            defaultValue: 0,
            readonly: true,
        });

        const { value: collaborationStatus, setValue: _setCollaborationStatus } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'collaborationStatus',
            type: 'object',
            defaultValue: computed(() => ({
                connected: false,
                synced: false,
                syncing: false,
                saving: false,
                saved: false,
                error: null,
                connectionId: null,
                users: [],
                userCount: 0,
                agentWriting: false,
                agentName: null,
                agentIcon: null,
                channels: {},
                following: null,
            })),
            readonly: true,
        });

        const { value: seo, setValue: _setSeo } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'seo',
            type: 'object',
            defaultValue: null,
            readonly: true,
        });

        const { value: geo, setValue: _setGeo } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'geo',
            type: 'object',
            defaultValue: null,
            readonly: true,
        });

        // Champs du frontmatter { clé: valeur } (meta_title, meta_description, slug…), null sans frontmatter
        const { value: frontmatter, setValue: _setFrontmatter } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'frontmatter',
            type: 'object',
            defaultValue: null,
            readonly: true,
        });

        const { value: outline, setValue: _setOutline } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'outline',
            type: 'array',
            defaultValue: [],
            readonly: true,
        });

        const { value: currentHeading, setValue: _setCurrentHeading } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'currentHeading',
            type: 'object',
            defaultValue: null,
            readonly: true,
        });

        const { value: history, setValue: _setHistory } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'history',
            type: 'object',
            defaultValue: { canUndo: false, canRedo: false },
            readonly: true,
        });

        // true pendant un aperçu/comparaison de version (éditeur en lecture
        // seule sur un état passé), false en édition normale
        const { value: isVersionPreview, setValue: _setIsVersionPreview } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'isVersionPreview',
            type: 'boolean',
            defaultValue: false,
            readonly: true,
        });

        // Version sélectionnée dans la frise (id, numéro, date, auteur…),
        // à afficher librement dans l'UI (ex: la date dans le menu)
        const { value: currentVersion, setValue: _setCurrentVersion } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'currentVersion',
            type: 'object',
            defaultValue: null,
            readonly: true,
        });

        // Versions du document (triées desc, même forme que currentVersion),
        // chargées dès la synchro et rafraîchies à chaque version créée ou publiée
        const { value: versions, setValue: _setVersions } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'versions',
            type: 'array',
            defaultValue: [],
            readonly: true,
        });

        // Toutes les personnes qui ont modifié le document (cumul des versions)
        const { value: contributors, setValue: _setContributors } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'contributors',
            type: 'array',
            defaultValue: [],
            readonly: true,
        });

        // true quand le texte se réduit à un paragraphe vide (cf. utils/emptyDoc),
        // en collaboration seulement une fois le document synchronisé
        const { value: isEmpty, setValue: _setIsEmpty } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'isEmpty',
            type: 'boolean',
            defaultValue: false,
            readonly: true,
        });

        // Le bloc embarqué sélectionné dans le texte (useEmbeds) : { id, type, data, inline }, null sinon
        const { value: selectedEmbed, setValue: _setSelectedEmbed } = wwLib.wwVariable.useComponentVariable({
            uid: props.uid,
            name: 'selectedEmbed',
            type: 'object',
            defaultValue: null,
            readonly: true,
        });

        // Wrap setters to silently ignore calls after variable cleanup
        let _isDestroyed = false;
        onBeforeUnmount(() => { _isDestroyed = true; });
        // Une valeur identique à la valeur courante n'est pas republiée : chaque
        // publication réveille les bindings de WeWeb (et peut boucler avec eux)
        const unlessSame = (current, set) => value => {
            if (!_isDestroyed && !sameValue(current.value, value)) set(value);
        };
        const setValue = (...args) => { if (!_isDestroyed) _setValue(...args); };
        const setMentions = unlessSame(variableMentions, _setMentions);
        const setStates = unlessSame(states, _setStates);
        const setPendingChangesCount = (...args) => { if (!_isDestroyed) _setPendingChangesCount(...args); };
        const setCollaborationStatus = (...args) => { if (!_isDestroyed) _setCollaborationStatus(...args); };
        const setSeo = unlessSame(seo, _setSeo);
        const setGeo = unlessSame(geo, _setGeo);
        const setFrontmatter = (...args) => { if (!_isDestroyed) _setFrontmatter(...args); };
        const setHistory = unlessSame(history, _setHistory);
        const setOutline = unlessSame(outline, _setOutline);
        const setCurrentHeading = (...args) => { if (!_isDestroyed) _setCurrentHeading(...args); };
        const setIsVersionPreview = (...args) => { if (!_isDestroyed) _setIsVersionPreview(...args); };
        const setCurrentVersion = (...args) => { if (!_isDestroyed) _setCurrentVersion(...args); };
        const setVersions = unlessSame(versions, _setVersions);
        const setContributors = unlessSame(contributors, _setContributors);
        const setIsEmpty = unlessSame(isEmpty, _setIsEmpty);
        const setSelectedEmbed = unlessSame(selectedEmbed, _setSelectedEmbed);


        /* wwEditor:start */
        const { createElement } = wwLib.useCreateElement();
        /* wwEditor:end */

        const randomUid = wwLib.wwUtils.getUid();

        const useForm = inject('_wwForm:useForm', () => { });

        const fieldName = computed(() => props.content.fieldName);
        const validation = computed(() => props.content.validation);
        const customValidation = computed(() => props.content.customValidation);

        useForm(
            variableValue,
            { fieldName, validation, customValidation },
            { elementState: props.wwElementState, emit, sidepanelFormPath: 'form' }
        );

        // Initialiser la collaboration
        const contentRef = computed(() => props.content);
        const collaboration = useCollaboration(props, contentRef, emit, setCollaborationStatus);

        // Fournir les dépendances pour ImageNode.vue
        provide('useImageLayout', computed(() => props.content.useImageLayout || false));
        provide('imageLayoutElement', computed(() => props.content.imageLayoutElement));
        // Gabarits des blocs embarqués (useEmbeds), lus par components/EmbedNode
        provide('embedLayoutElement', computed(() => props.content.embedLayoutElement));
        provide('inlineEmbedLayoutElement', computed(() => props.content.inlineEmbedLayoutElement));
        // Gabarit « Drop ghost » (enableDragDrop), lu par components/DropGhost et BlockControls
        provide('useDropGhostLayout', computed(() => !!props.content.useDropGhostLayout));
        provide('dropGhostLayoutElement', computed(() => props.content.dropGhostLayoutElement));

        // Fournir les dépendances pour LinkPopover.vue
        provide('useLinkLayoutPopover', computed(() => props.content.useLinkLayoutPopover || false));
        provide('linkPopoverLayoutElement', computed(() => props.content.linkPopoverLayoutElement));
        provide('forceLinkPopoverDisplay', computed(() => props.content.forceLinkPopoverDisplay || false));
        provide('triggerLinkEvent', (eventName, eventData) => {
            emit('trigger-event', { name: eventName, event: eventData });
        });

        return {
            variableValue,
            setValue,
            variableMentions,
            setMentions,
            states,
            setStates,
            pendingChangesCount,
            setPendingChangesCount,
            collaborationStatus,
            setCollaborationStatus,
            seo,
            setSeo,
            geo,
            setGeo,
            frontmatter,
            setFrontmatter,
            history,
            setHistory,
            outline,
            setOutline,
            currentHeading,
            setCurrentHeading,
            isVersionPreview,
            setIsVersionPreview,
            currentVersion,
            setCurrentVersion,
            versions,
            setVersions,
            contributors,
            setContributors,
            isEmpty,
            setIsEmpty,
            selectedEmbed,
            setSelectedEmbed,
            randomUid,
            /* wwEditor:start */
            createElement,
            /* wwEditor:end */
            // Collaboration
            ...collaboration,
        };
    },
    data: () => ({
        richEditor: null,
        loading: false,
        // Module du glisser-déposer (extensions/DragDrop), chargé par loadDragDrop
        dragDropModule: null,
        // Module des sections fixes (extensions/FixedSections), chargé par loadFixedSections
        fixedSectionsModule: null,
        // Mode historique : frise chronologique des versions
        versionHistory: {
            active: false,
            loadingList: false,
            versions: [],
            // Toutes les personnes qui ont modifié le document (réponse API)
            contributors: [],
            selectedId: null,
            liveEpoch: null,
            loadedArchiveEpoch: null,
            epochOverlay: { visible: false, targetEpoch: null, loading: false, pendingVersion: null, returnId: null },
        },
        epochBinaryCache: {},
        // Snapshots déjà reçus, par id de version (immuables) : la liste
        // légère rechargée en fond ne les efface pas
        versionSnapshots: {},
        // Conteneur externe de la frise (résolu depuis timelineContainerSelector)
        timelineTargetEl: null,
        // Surveillance de l'attache de la frise pendant l'historique
        timelineTargetTimer: null,
        // État du menu natif et des variables states / history (cf. utils/editorUi),
        // relu seulement quand le document, la sélection ou les marques changent
        editorUi: EMPTY_EDITOR_UI,
        seoHighlightVisible: false, // reflété dans seo.highlighting
        outlineItems: [], // sommaire courant (avec positions doc, usage interne)
        activeOutlineIndex: -1, // titre visible au scroll (-1 = au-dessus du premier)
        activeHeadingSignature: '', // index:id:texte du titre courant, pour détecter un vrai changement
        // Rédaction en direct : texte de Brispr encore à dévoiler, suivi du défilement, icône
        agentRevealing: false,
        agentFollowPausedUntil: 0,
        lastAgentScroll: 0,
        // Suivi en pause après un défilement (cf. FOLLOW_RESUME_MS)
        followPausedUntil: 0,
        agentIconSvg: '',
        // Corps du document réduit à un paragraphe vide (cf. utils/emptyDoc),
        // relu à chaque modification du document
        docEmpty: false,
        // Document de collaboration synchronisé au moins une fois depuis la
        // création de l'éditeur : une coupure réseau ne le rend pas inconnu
        collabSyncedOnce: false,
        // Racine d'editor-content, où l'état vide est rendu
        emptyLayoutTarget: null,
    }),

    watch: {
        'content.initialValue'(value) {
            if (!this.shouldEnableCollaboration && value !== this.getContent()) {
                this.richEditor.chain().setContent(value).setMeta('addToHistory', false).run();
                this.setValue(value);
            }
            this.$emit('trigger-event', { name: 'initValueChange', event: { value } });

            if (this.isReadonly) this.handleOnUpdate();
        },

        isEditable(value) {
            this.richEditor.setEditable(value);
        },
        'content.agentIcon': {
            immediate: true,
            handler: 'resolveAgentIcon',
        },
        agentActive(locked) {
            if (locked) {
                this.agentFollowPausedUntil = 0;
                window.addEventListener('wheel', this.pauseFollowingAgent, { passive: true });
                window.addEventListener('touchmove', this.pauseFollowingAgent, { passive: true });
            } else {
                window.removeEventListener('wheel', this.pauseFollowingAgent);
                window.removeEventListener('touchmove', this.pauseFollowingAgent);
                // Brispr reste encore un moment dans la liste des utilisateurs
                this.releaseAgent();
            }
            this.$emit('trigger-event', {
                name: locked ? 'collab:agent-writing' : 'collab:agent-done',
                event: { agent: this.agentName, timestamp: new Date().toISOString() },
            });
        },
        // La personne suivie change (action, départ, collaboration rechargée) :
        // écouteurs du suivi rebranchés, changement annoncé
        'collaborationStatus.following'(key, previous) {
            const following = key || null;
            if (following === (previous || null)) return;
            this.detachFollowListeners();
            if (following) this.attachFollowListeners(following);
            this.$emit('trigger-event', { name: 'collab:follow-change', event: { following } });
        },
        variableValue(value, oldValue) {
            if (this.shouldEnableCollaboration) return;
            if (value !== this.getContent()) this.richEditor.chain().setContent(value).setMeta('addToHistory', false).run();
            // If format changed
            if (value !== this.getContent()) this.setValue(this.getContent());
        },
        /* wwEditor:start */
        // La computed rend un objet neuf à chaque remplacement de `content` :
        // l'éditeur n'est rechargé que si sa configuration a vraiment changé
        editorConfig(config, previous) {
            if (JSON.stringify(config) === JSON.stringify(previous)) return;
            this.loadEditor();
        },
        'wwEditorState.boundProps.mentionList'(isBind) {
            if (!isBind)
                this.$emit('update:content:effect', {
                    mentionIdPath: null,
                    mentionLabelPath: null,
                });
        },
        // For updating legacy elements before introduction of custom menu
        'content.customMenu': {
            async handler(value) {
                if (value && !this.content.customMenuElement) {
                    const element = await this.createElement('ww-flexbox', {
                        _state: {
                            name: 'Custom menu container',
                            style: {
                                default: {
                                    width: '100%',
                                },
                            },
                        },
                    });
                    this.$emit('update:content:effect', {
                        customMenuElement: element,
                    });
                }
            },
            immediate: true,
        },
        // Conteneur d'en-tête créé à la première activation (éléments existants)
        'content.showHeader': {
            async handler(value) {
                if (value && !this.content.headerElement) {
                    const element = await this.createElement('ww-flexbox', {
                        _state: {
                            name: 'Header container',
                            style: {
                                default: {
                                    width: '100%',
                                },
                            },
                        },
                    });
                    this.$emit('update:content:effect', {
                        headerElement: element,
                    });
                }
            },
            immediate: true,
        },
        // Auto-create imageLayoutElement when useImageLayout is enabled
        'content.useImageLayout': {
            async handler(value) {
                if (value && !this.content.imageLayoutElement) {
                    const element = await this.createElement('ww-flexbox', {
                        _state: {
                            name: 'Image template',
                            style: {
                                default: {
                                    width: '100%',
                                    height: '100%',
                                },
                            },
                        },
                    });
                    this.$emit('update:content:effect', {
                        imageLayoutElement: element,
                    });
                }
            },
            immediate: true,
        },
        // Gabarits des blocs embarqués créés à la première activation
        'content.useEmbeds': {
            async handler(value) {
                if (!value) return;
                const update = {};
                if (!this.content.embedLayoutElement) {
                    update.embedLayoutElement = await this.createElement('ww-flexbox', {
                        _state: { name: 'Embed template', style: { default: { width: '100%' } } },
                    });
                }
                if (!this.content.inlineEmbedLayoutElement) {
                    update.inlineEmbedLayoutElement = await this.createElement('ww-flexbox', {
                        _state: { name: 'Inline embed template', style: { default: { width: 'auto' } } },
                    });
                }
                if (Object.keys(update).length) this.$emit('update:content:effect', update);
            },
            immediate: true,
        },
        // Gabarit de l'emplacement fantôme créé à la première activation
        'content.useDropGhostLayout': {
            async handler(value) {
                if (!value || this.content.dropGhostLayoutElement) return;
                const element = await this.createElement('ww-flexbox', {
                    _state: { name: 'Drop ghost', style: { default: { width: '100%', height: '100%' } } },
                });
                this.$emit('update:content:effect', { dropGhostLayoutElement: element });
            },
            immediate: true,
        },
        // Conteneur de l'état vide créé à la première activation (éléments existants)
        'content.useEmptyLayout': {
            async handler(value) {
                if (value && !this.content.emptyLayoutElement) {
                    const element = await this.createElement('ww-flexbox', {
                        _state: {
                            name: 'Empty state',
                            style: {
                                default: {
                                    width: 'auto',
                                },
                            },
                        },
                    });
                    this.$emit('update:content:effect', {
                        emptyLayoutElement: element,
                    });
                }
            },
            immediate: true,
        },
        // Auto-create linkPopoverLayoutElement when useLinkLayoutPopover is enabled
        'content.useLinkLayoutPopover': {
            async handler(value) {
                if (value && !this.content.linkPopoverLayoutElement) {
                    const element = await this.createElement('ww-flexbox', {
                        _state: {
                            name: 'Link popover template',
                            style: {
                                default: {
                                    width: '100%',
                                    height: '100%',
                                },
                            },
                        },
                    });
                    this.$emit('update:content:effect', {
                        linkPopoverLayoutElement: element,
                    });
                }
            },
            immediate: true,
        },
        'wwEditorState.isSelected'() {
            this.$emit('update:sidepanel-content', { path: 'selectedTag', value: null });
        },
        /* wwEditor:end */
        documentIsEmpty: {
            immediate: true,
            handler(value) {
                this.setIsEmpty(value);
            },
        },
        // L'état vide est rendu dans la racine d'editor-content, présente
        // une fois l'éditeur créé
        richEditor() {
            this.$nextTick(() => {
                this.emptyLayoutTarget = this.$refs.editorContent?.$el || null;
            });
        },
        isReadonly: {
            immediate: true,
            handler(value) {
                if (value) {
                    this.$emit('add-state', 'readonly');
                } else {
                    this.$emit('remove-state', 'readonly');
                }
            },
        },
        // Recalculés quand editorUi change (ou les couleurs de content) ; une
        // valeur identique n'est pas republiée (cf. setStates, setHistory)
        editorStates: {
            immediate: true,
            handler(value) {
                this.setStates(value);
            },
        },
        historyStates: {
            immediate: true,
            handler(value) {
                this.setHistory(value);
            },
        },
        // Watchers de collaboration
        'collabConfig.documentId'(newId, oldId) {
            // La liste appartient à l'ancien document
            if (newId !== oldId) this.resetVersionList();
            if (newId !== oldId && this.collabConfig.autoConnect && this.shouldEnableCollaboration) {
                this.initializeCollaboration();
                // Recharger l'éditeur pour inclure les extensions de collaboration
                this.loadEditor();
            }
        },
        'collabConfig.websocketUrl'(newUrl, oldUrl) {
            if (newUrl !== oldUrl && this.collabConfig.autoConnect && this.shouldEnableCollaboration) {
                this.initializeCollaboration();
                // Recharger l'éditeur pour inclure les extensions de collaboration
                this.loadEditor();
            }
        },
        'collabConfig.authToken'(newToken, oldToken) {
            if (newToken !== oldToken && this.collabConfig.autoConnect && this.shouldEnableCollaboration) {
                this.initializeCollaboration();
                // Recharger l'éditeur pour inclure les extensions de collaboration
                this.loadEditor();
            }
        },
        'collabConfig.userColor'(color, previous) {
            if (color !== previous) this.updateUserColor();
        },
        'collabConfig.userName'(newName, oldName) {
            if (newName !== oldName) {
                this.updateUserName(newName);
            }
        },
        'collabConfig.versionDiffColorMode'(newMode, oldMode) {
            if (newMode !== oldMode && this.shouldEnableCollaboration) {
                // Les options des extensions ychange sont figées au chargement
                this.loadEditor();
            }
        },
        'content.showFrontmatter'(value, previous) {
            // Le rendu du frontmatter (masqué ou non) est figé au chargement
            if (!!value !== !!previous) this.loadEditor();
        },
        'content.timelineContainerSelector'() {
            this.resolveTimelineTarget();
        },
        // Historique des versions piloté par l'état bindé
        'content.showVersionHistory'(value) {
            if (value) {
                this.openVersionHistory();
            } else if (this.versionHistory.active) {
                this.closeVersionHistory();
            }
        },
        // La sélection initiale attend que le document soit synchronisé
        // (cas d'un binding déjà à true au chargement de la page)
        // Hors historique, la liste des versions est chargée dès la synchro
        // pour alimenter la variable versions
        'collaborationStatus.synced'(synced) {
            if (synced) this.collabSyncedOnce = true;
            if (!synced || !this.versionsAvailable) return;
            const vh = this.versionHistory;
            if (this.content.showVersionHistory && !vh.active) {
                this.openVersionHistory();
                return;
            }
            if (vh.active && !vh.selectedId && vh.versions.length) {
                this.selectTimelineVersion(vh.versions[0]);
            }
            if (!vh.active) {
                this.refreshVersionList().catch(e => console.warn('[Versions] Failed to load version list:', e));
            }
        },
        // Noms des auteurs arrivés ou modifiés après le chargement de la liste
        'content.versionDiffAuthors': {
            deep: true,
            handler() {
                this.updateVersionVariables();
            },
        },
        // Versions créées ou publiées (par n'importe quel participant)
        versionsChangedCount() {
            if (!this.versionsAvailable) return;
            this.refreshVersionList().catch(e => console.warn('[Versions] Failed to refresh version list:', e));
        },
        // Époque périmée (document compacté côté serveur pendant une coupure) :
        // l'état Yjs local est inutilisable, on repart d'un document vierge
        'collaborationStatus.staleEpoch'(stale) {
            if (stale && this.shouldEnableCollaboration) {
                console.warn('[Collaboration] Reinitializing after stale epoch...');
                this.initializeCollaboration();
                this.loadEditor();
            }
        },
        'collabConfig.enabled'(enabled) {
            if (enabled && this.collabConfig.autoConnect && this.shouldEnableCollaboration) {
                this.initializeCollaboration();
                // Recharger l'éditeur pour inclure les extensions de collaboration
                this.loadEditor();
            } else if (!enabled) {
                this.destroyCollaboration();
                // Recharger l'éditeur sans les extensions de collaboration
                this.loadEditor();
            }
        },
        'content.enableSpellcheck'(newValue) {
            // Mettre à jour l'attribut spellcheck en temps réel
            if (this.richEditor && this.richEditor.view && this.richEditor.view.dom) {
                this.richEditor.view.dom.setAttribute('spellcheck', (newValue ?? true) ? 'true' : 'false');
            }
        },
        // Sommaire : activation/désactivation à chaud
        outlineEnabled(enabled) {
            if (enabled) {
                this.attachOutlineListeners();
                this.updateOutline();
            } else {
                this.detachOutlineListeners();
                this.resetOutline();
            }
        },
        outlineLevels() {
            if (this.outlineEnabled) this.updateOutline();
        },
        outlineOffset() {
            if (this.outlineEnabled) this.updateActiveHeading();
        },
        // Analyse SEO : recalcul quand une entrée change, nettoyage quand désactivée.
        // La computed retourne un objet neuf à chaque réévaluation de `content` :
        // sans la garde par valeur, le watcher (deep) relancerait une analyse
        // complète à chaque remplacement de `content`, même sans changement réel.
        seoOptions: {
            deep: true,
            handler(options) {
                if (!options) {
                    this.cancelSeoAnalysis();
                    this.lastSeoOptionsKey = null;
                    this.seoRangesMap = null;
                    this.activeSeoHighlight = null;
                    this.seoHighlightVisible = false;
                    this.setSeo(null);
                    this.setGeo(null);
                    if (this.richEditor) this.richEditor.commands.clearSeoHighlights();
                    return;
                }
                const key = JSON.stringify(options);
                if (key === this.lastSeoOptionsKey) return;
                this.lastSeoOptionsKey = key;
                // Débouncé : une option bindée peut changer à chaque frappe
                // (ex. meta title lié à une variable) — une analyse synchrone
                // immédiate ici bloquerait la saisie.
                this.scheduleSeoAnalysis();
            },
        },
    },
    computed: {
        isEditing() {
            /* wwEditor:start */
            return this.wwEditorState.editMode === wwLib.wwEditorHelper.EDIT_MODES.EDITION;
            /* wwEditor:end */
            // eslint-disable-next-line no-unreachable
            return false;
        },
        editorStates() {
            if (!this.richEditor) return {};
            const ui = this.editorUi;
            const selectedTrimmed = ui.selectedText.trim();
            return {
                selected: {
                    text: ui.selectedText,
                    wordCount: selectedTrimmed ? selectedTrimmed.split(/\s+/).length : 0,
                    charCount: ui.selectedText.length,
                },
                textType: TEXT_TYPES[ui.textType].tag,
                textColor: this.currentColor,
                bold: ui.bold,
                italic: ui.italic,
                underline: ui.underline,
                strike: ui.strike,
                bulletList: ui.bulletList,
                orderedList: ui.orderedList,
                checkList: ui.taskList,
                link: ui.link,
                codeBlock: ui.codeBlock,
                blockquote: ui.blockquote,
                textAlign: ui.textAlign,
                table: ui.table,
            };
        },
        historyStates() {
            if (!this.richEditor) return { canUndo: false, canRedo: false };
            return {
                canUndo: this.editorUi.canUndo,
                canRedo: this.editorUi.canRedo,
            };
        },
        currentColor() {
            const ui = this.editorUi;
            if (ui.textStyleColor) return ui.textStyleColor;
            else if (ui.link) return this.content.a.color;
            else if (ui.codeBlock) return this.content.code.color;
            else if (ui.blockquote) return this.content.blockquote.color;
            else return this.content[TEXT_TYPES[ui.textType].tag]?.color;
        },
        mentionList() {
            const data = wwLib.wwCollection.getCollectionData(this.content.mentionList);
            if (!Array.isArray(data)) return [];
            return data.map(mention => ({
                id: wwLib.resolveObjectPropertyPath(mention, this.content.mentionIdPath || 'id') || '',
                label: wwLib.resolveObjectPropertyPath(mention, this.content.mentionLabelPath || 'label') || '',
            }));
        },
        mentionListLength() {
            if (!this.content.mentionListLength || isNaN(this.content.mentionListLength)) return 5;
            return this.content.mentionListLength;
        },
        isReadonly() {
            return this.wwElementState.props.readonly === undefined
                ? this.content.readonly
                : this.wwElementState.props.readonly;
        },
        isEditable() {
            return !this.isReadonly && this.content.editable && !this.agentLocked;
        },
        // L'agent écrit, ou son texte n'a pas fini de se dévoiler
        agentActive() {
            return !!this.collaborationStatus?.agentWriting || this.agentRevealing;
        },
        // Brispr : le collab refuse déjà les modifications, l'éditeur ne laisse
        // pas taper dans le vide. Serveur du template : on continue d'écrire,
        // le serveur n'écrit que les blocs qui changent
        agentLocked() {
            return this.agentActive && !this.isTemplate();
        },
        // Nom affiché sur le caret de l'agent : celui de l'écrivain du serveur, sinon Brispr
        agentName() {
            return this.collaborationStatus?.agentName || AGENT.name;
        },
        // L'icône de l'étiquette de l'agent : celle qu'il apporte (favicon de
        // son fournisseur, adresse https), sinon celle du paramètre agentIcon
        agentIconMarkup() {
            const url = this.collaborationStatus?.agentIcon;
            if (!url) return this.agentIconSvg;
            const src = String(url).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
            // Sur la couleur de sa marque, le logo en blanc (comme son avatar)
            const white = this.agentBrandColor ? ' class="-white"' : '';
            return `<img src="${src}" alt="" referrerpolicy="no-referrer"${white} />`;
        },
        // La couleur de marque de l'agent présent (Claude…), donnée par le serveur
        agentBrandColor() {
            const users = this.collaborationStatus?.users;
            return (Array.isArray(users) && users.find(user => user?.agent && user.brandColor)?.brandColor) || null;
        },
        // Versions : brispr-collab seulement
        versionsAvailable() {
            return this.shouldEnableCollaboration && !this.isTemplate();
        },
        // Frise des versions : masquable (showVersionTimeline), absente sans versions
        showVersionTimeline() {
            return this.versionsAvailable && (this.content.showVersionTimeline ?? true);
        },
        // La couleur de l'agent dans le texte (caret, dévoilement, sélection) :
        // celle de sa marque s'il en a une, comme son avatar, sinon le paramètre
        agentColor() {
            return this.agentBrandColor || this.content.agentColor || AGENT.color;
        },
        // La couleur du paramètre de l'agent (le violet de Search) : la teinte
        // d'un remplacement apparu d'un bloc, quelle que soit sa marque
        agentParamColor() {
            return this.content.agentColor || AGENT.color;
        },
        // Suivi du caret de Brispr (agentFollow) : toujours, en lecture seule,
        // jamais. Quelqu'un de suivi (action followUser) passe avant : l'agent
        // s'il est suivi, quel que soit agentFollow ; personne d'autre sinon
        followsAgent() {
            const following = this.collaborationStatus?.following;
            if (following) return following === FOLLOW_AGENT;
            const mode = this.content.agentFollow ?? 'always';
            return mode === 'always' || (mode === 'readonly' && (this.isReadonly || !this.content.editable));
        },
        // Menu en bas de l'éditeur (menuPosition), collé au bas de ce qui
        // défile : sur mobile et tablette, à portée du pouce
        menuAtBottom() {
            return this.content.menuPosition === 'bottom';
        },
        hideMenu() {
            return this.content.hideMenu || this.isReadonly;
        },
        // Poignées et menu contextuel : des affordances d'édition. Inutiles en
        // lecture seule, et inopérantes dans l'éditeur WeWeb où un calque
        // capture les clics sur le contenu.
        tableToolsEnabled() {
            return this.isEditable && !this.isEditing && (this.content.parameterTableTools ?? true);
        },
        // Poignée des sections : même raison, absente en lecture seule
        sectionToolsEnabled() {
            return this.isEditable && !this.isEditing;
        },
        // Glisser-déposer actif : option allumée et module chargé
        dragDropActive() {
            return this.editorConfig.dragDrop && !!this.dragDropModule;
        },
        // Repère de dépôt : valeurs de l'instance, vides = variable globale puis défaut
        dropGhostOptions() {
            return {
                color: this.content.dropGhostColor || '',
                height: this.content.dropGhostHeight || '',
            };
        },
        isMagicMenu() {
            return (this.content.parameterAiMenuVariant ?? 'classic') === 'magic';
        },
        menu() {
            return {
                textType: this.content.parameterTextType ?? true,
                bold: this.content.parameterBold ?? true,
                italic: this.content.parameterItalic ?? true,
                underline: this.content.parameterUnderline ?? true,
                strike: this.content.parameterStrike ?? true,
                alignLeft: this.content.parameterAlignLeft ?? false,
                alignCenter: this.content.parameterAlignCenter ?? false,
                alignRight: this.content.parameterAlignRight ?? false,
                alignJustify: this.content.parameterAlignJustify ?? false,
                textColor: this.content.parameterTextColor ?? true,
                bulletList: this.content.parameterBulletList ?? true,
                orderedList: this.content.parameterOrderedList ?? true,
                taskList: this.content.parameterTaskList ?? false,

                table: this.content.parameterTable ?? false,

                link: this.content.parameterLink ?? true,
                image: this.content.parameterImage ?? false,
                codeBlock: this.content.parameterCodeBlock ?? true,
                blockquote: this.content.parameterQuote ?? true,
                undo: this.content.parameterUndo ?? true,
                redo: this.content.parameterRedo ?? true,

                aiMenu: this.content.parameterAiMenu ?? true,
            };
        },
        // Ce que l'éditeur fige à sa création : un changement le recharge (éditeur WeWeb)
        editorConfig() {
            return {
                placeholder: wwLib.wwLang.getText(this.content.placeholder),
                autofocus: this.content.autofocus,
                // Nœud image : CustomImage (gabarit WeWeb) ou Image
                useImageLayout: !!this.content.useImageLayout,
                // Blocs embarqués : leurs nœuds font partie du schéma
                useEmbeds: !!this.content.useEmbeds,
                // Glisser-déposer : son extension capte les blocs glissés depuis la page
                dragDrop: !!this.content.enableDragDrop,
                // Sections fixes : son extension garde les titres du plan
                fixedSections: !!this.content.fixedSections,
                image: {
                    inline: this.content.img?.inline,
                    allowBase64: true,
                },
                mention: {
                    enabled: this.content.enableMention,
                    list: this.mentionList,
                    allowSpaces: this.content.mentionAllowSpaces,
                    char: this.content.mentionChar,
                },
            };
        },
        currentTextType: {
            get() {
                return this.editorUi.textType;
            },
            set(value) {
                this.setTag(value);
            },
        },
        textTypeOptions() {
            return TEXT_TYPES;
        },
        hasHeader() {
            return !!this.content.showHeader && !!this.content.headerElement;
        },
        // Document vide connu comme tel (variable isEmpty) : en collaboration,
        // le document est vide jusqu'à la synchro, il n'est pas dit vide avant
        // (puis une coupure réseau n'y change rien). Dans l'éditeur WeWeb, la
        // synchro peut ne jamais venir : pas d'attente
        documentIsEmpty() {
            if (!this.docEmpty) return false;
            if (!this.shouldEnableCollaboration || this.isEditing) return true;
            return this.collabSyncedOnce;
        },
        // État vide affiché : document vide, hors aperçu de version
        // (forceEmptyLayoutDisplay le montre toujours, dans l'éditeur WeWeb)
        showEmptyLayout() {
            if (!this.content.useEmptyLayout || !this.content.emptyLayoutElement) return false;
            /* wwEditor:start */
            if (this.content.forceEmptyLayoutDisplay) return true;
            /* wwEditor:end */
            return this.documentIsEmpty && !this.isVersionPreview && !this.versionHistory.active;
        },
        menuStyles() {
            return {
                '--menu-color': this.content.menuColor,
                'flex-wrap': this.content.wrapMenu ? 'wrap' : 'nowrap',
            };
        },
        richStyles() {
            return {
                display: 'flex',
                // En-tête : c'est l'enveloppe qui défile, le texte y prend sa hauteur
                flex: this.hasHeader ? '1 0 auto' : 1,
                overflow: this.hasHeader ? 'visible' : 'auto',
                // H1
                '--h1-fontSize': this.content.h1.fontSize,
                '--h1-fontFamily': this.content.h1.fontFamily,
                '--h1-fontWeight': this.content.h1.fontWeight,
                '--h1-textAlign': this.content.h1.textAlign,
                '--h1-color': this.content.h1.color,
                '--h1-lineHeight': this.content.h1.lineHeight,
                '--h1-margin-top': this.content.h1.marginTop,
                '--h1-margin-bottom': this.content.h1.marginBottom,
                // H2
                '--h2-fontSize': this.content.h2.fontSize,
                '--h2-fontFamily': this.content.h2.fontFamily,
                '--h2-fontWeight': this.content.h2.fontWeight,
                '--h2-textAlign': this.content.h2.textAlign,
                '--h2-color': this.content.h2.color,
                '--h2-lineHeight': this.content.h2.lineHeight,
                '--h2-margin-top': this.content.h2.marginTop,
                '--h2-margin-bottom': this.content.h2.marginBottom,
                // H3
                '--h3-fontSize': this.content.h3.fontSize,
                '--h3-fontFamily': this.content.h3.fontFamily,
                '--h3-fontWeight': this.content.h3.fontWeight,
                '--h3-textAlign': this.content.h3.textAlign,
                '--h3-color': this.content.h3.color,
                '--h3-lineHeight': this.content.h3.lineHeight,
                '--h3-margin-top': this.content.h3.marginTop,
                '--h3-margin-bottom': this.content.h3.marginBottom,
                // H4
                '--h4-fontSize': this.content.h4.fontSize,
                '--h4-fontFamily': this.content.h4.fontFamily,
                '--h4-fontWeight': this.content.h4.fontWeight,
                '--h4-textAlign': this.content.h4.textAlign,
                '--h4-color': this.content.h4.color,
                '--h4-lineHeight': this.content.h4.lineHeight,
                '--h4-margin-top': this.content.h4.marginTop,
                '--h4-margin-bottom': this.content.h4.marginBottom,
                // H5
                '--h5-fontSize': this.content.h5.fontSize,
                '--h5-fontFamily': this.content.h5.fontFamily,
                '--h5-fontWeight': this.content.h5.fontWeight,
                '--h5-textAlign': this.content.h5.textAlign,
                '--h5-color': this.content.h5.color,
                '--h5-lineHeight': this.content.h5.lineHeight,
                '--h5-margin-top': this.content.h5.marginTop,
                '--h5-margin-bottom': this.content.h5.marginBottom,
                // H6
                '--h6-fontSize': this.content.h6.fontSize,
                '--h6-fontFamily': this.content.h6.fontFamily,
                '--h6-fontWeight': this.content.h6.fontWeight,
                '--h6-textAlign': this.content.h6.textAlign,
                '--h6-color': this.content.h6.color,
                '--h6-lineHeight': this.content.h6.lineHeight,
                '--h6-margin-top': this.content.h6.marginTop,
                '--h6-margin-bottom': this.content.h6.marginBottom,
                // p
                '--p-fontSize': this.content.p.fontSize,
                '--p-fontFamily': this.content.p.fontFamily,
                '--p-fontWeight': this.content.p.fontWeight,
                '--p-textAlign': this.content.p.textAlign,
                '--p-color': this.content.p.color,
                '--p-lineHeight': this.content.p.lineHeight,
                '--p-margin-top': this.content.p.marginTop,
                '--p-margin-bottom': this.content.p.marginBottom,
                // mention
                '--mention-fontSize': this.content.mention.fontSize,
                '--mention-fontFamily': this.content.mention.fontFamily,
                '--mention-fontWeight': this.content.mention.fontWeight,
                '--mention-color': this.content.mention.color,
                '--mention-borderSize': this.content.mention.borderSize,
                '--mention-border-radius': this.content.mention.borderRadius,
                // a
                '--a-fontSize': this.content.a.fontSize,
                '--a-fontFamily': this.content.a.fontFamily,
                '--a-fontWeight': this.content.a.fontWeight,
                '--a-textAlign': this.content.a.textAlign,
                '--a-color': this.content.a.color,
                '--a-lineHeight': this.content.a.lineHeight,
                '--a-underline': this.content.a.isUnderline ? 'underline' : 'none',
                // blockquote
                '--blockquote-color': this.content.blockquote.color,
                '--blockquote-border-color': this.content.blockquote.borderColor,
                '--blockquote-margin-top': this.content.blockquote.marginTop,
                '--blockquote-margin-bottom': this.content.blockquote.marginBottom,
                // code
                '--code-color': this.content.code.color,
                '--code-bg-color': this.content.code.bgColor,
                '--code-border-radius': this.content.code.borderRadius,
                '--code-padding-y': this.content.code.paddingY,
                '--code-padding-x': this.content.code.paddingX,
                '--code-font-size': this.content.code.fontSize,
                // img
                '--img-max-width': this.content.img?.maxWidth,
                '--img-max-height': this.content.img?.maxHeight,
                // checkbox
                '--checkbox-color': this.content.checkbox?.color,
                // table
                '--table-border-color': this.content.table?.borderColor || '#C7C7C7',
                '--table-border-width': this.content.table?.borderWidth || '1px',
                '--table-header-bg-color': this.content.table?.headerBgColor || '#f5f5f5',
                '--table-header-color': this.content.table?.headerColor || '#000',
                '--table-pair-cell-bg-color': this.content.table?.pairCellBgColor || '#fff',
                '--table-odd-cell-bg-color': this.content.table?.oddCellBgColor || '#FDFDFD',
                '--table-cell-color': this.content.table?.cellColor || '#000',
                '--table-cell-padding-x': this.content.table?.cellPaddingX || '8px',
                '--table-cell-padding-y': this.content.table?.cellPaddingY || '6px',
                '--table-handle-color': this.content.table?.handleColor || '#099af2',
                // Note de section vide (plan de l'article) : texte d'exemple
                '--section-note-placeholder': JSON.stringify(
                    currentLang() === 'fr'
                        ? 'Objectif de la section, puis les points à couvrir'
                        : 'Section goal, then the points to cover'
                ),
                // tooltip
                '--tooltip-color': this.content.a?.tooltipColor || '#ffffff',
                '--tooltip-background-color': this.content.a?.tooltipBackgroundColor || '#393d45',
                '--tooltip-font-size': this.content.a?.tooltipFontSize || '12px',
            };
        },
        // Colonne de texte, posée à la racine : l'en-tête aligné la partage avec le texte
        columnStyles() {
            return {
                // editor padding
                '--editor-padding-top': this.content.editorPadding?.paddingTop || '12px',
                '--editor-padding-right': this.content.editorPadding?.paddingRight || '12px',
                '--editor-padding-bottom': this.content.editorPadding?.paddingBottom || '12px',
                '--editor-padding-left': this.content.editorPadding?.paddingLeft || '12px',
                // editor max width (100% = no constraint, keeps the padding calc valid)
                '--editor-max-width':
                    this.content.editorMaxWidth && this.content.editorMaxWidth !== 'none'
                        ? this.content.editorMaxWidth
                        : '100%',
            };
        },
        delay() {
            return wwLib.wwUtils.getLengthUnit(this.content.debounceDelay)[0];
        },
        // --- Sommaire (outline) ---
        outlineEnabled() {
            return !!this.content.enableOutline;
        },
        outlineLevels() {
            return resolveOutlineLevels(this.content.outlineLevels);
        },
        // Décalage de la ligne de détection : un en-tête fixe au-dessus de
        // l'éditeur masquerait sinon le titre au moment où il devient actif.
        outlineOffset() {
            const offset = Number(this.content.outlineOffset);
            return Number.isFinite(offset) ? offset : 0;
        },
        showOutlineIndicator() {
            return this.outlineEnabled && !!this.content.outlineIndicator;
        },
        // Réglette des modifications (comparaison de versions)
        // Posé dans un ww-collab-wrapper qui porte des commentaires, sur le serveur du template
        commentsEnabled() {
            return this.shouldEnableCollaboration && this.isTemplate() && !!this.wrapperSession?.anchors?.register;
        },
        showDiffRail() {
            return this.shouldEnableCollaboration && !!this.content.versionDiffRail;
        },
        currentHeadingPath() {
            const item = this.outlineItems[this.activeOutlineIndex];
            return item ? item.path : [];
        },
        outlineIndicatorStyles() {
            return {
                color: this.content.outlineIndicatorColor || 'rgba(0, 0, 0, 0.6)',
                backgroundColor: this.content.outlineIndicatorBgColor || 'transparent',
            };
        },
        // Analyse de contenu (catalogue commun SEO + GEO) : active si l'un des deux scores l'est
        contentAnalysisEnabled() {
            return !!(this.content.enableSeoAnalysis || this.content.enableGeoAnalysis);
        },
        // Libellés des champs du frontmatter { clé: libellé } (propriété « Frontmatter labels »)
        frontmatterLabels() {
            const labels = { meta_title: 'Meta title', meta_description: 'Meta description', slug: 'Slug' };
            for (const item of this.content.frontmatterLabels || []) {
                if (!item?.key) continue;
                const label = wwLib.wwLang.getText(item.label);
                if (label) labels[item.key] = label;
            }
            return labels;
        },
        seoOptions() {
            if (!this.contentAnalysisEnabled) return null;
            return {
                seoEnabled: !!this.content.enableSeoAnalysis,
                geoEnabled: !!this.content.enableGeoAnalysis,
                keyword: this.content.seoKeyword,
                synonyms: this.content.seoKeywordSynonyms,
                secondaryKeywords: this.content.seoSecondaryKeywords,
                // Meta du frontmatter quand le document en a un, sinon celle des propriétés
                metaTitle: this.frontmatter ? this.frontmatter.meta_title ?? '' : this.content.seoMetaTitle,
                metaDescription: this.frontmatter
                    ? this.frontmatter.meta_description ?? ''
                    : this.content.seoMetaDescription,
                // Le titre de l'en-tête (frontmatter), sinon la propriété : le H1 de l'article, hors du texte
                title: this.frontmatter?.title || this.content.seoTitle || '',
                // Image à la une du frontmatter : comptée avec les images du texte
                featuredImage: this.frontmatter
                    ? { src: this.frontmatter.featured_image ?? '', alt: this.frontmatter.featured_image_alt ?? '' }
                    : null,
                siteDomain: this.content.seoSiteDomain,
                lang: this.content.seoLang,
                uiLang: this.content.seoUiLang,
                wordLists: this.content.seoWordLists,
                expectH1: this.content.seoExpectH1,
                keywordMatching: this.content.seoKeywordMatching,
                secondaryMatching: this.content.seoSecondaryKeywordsMatching,
                questions: this.content.geoQuestions,
                evergreen: this.content.geoEvergreen,
                geoWordLists: this.content.geoWordLists,
            };
        },
    },
    methods: {
        /* wwEditor:start */
        // Écouté seulement dans l'éditeur WeWeb (cf. mounted), non passif
        onEditorWheel(event) {
            // In edit mode the click-blocking overlay (.editing::before) sits above the
            // ProseMirror, so wheel events never reach the scroll container — forward them
            if (!this.isEditing || !this.richEditor) return;
            const dom = this.richEditor.view.dom;
            if (!dom || dom.scrollHeight <= dom.clientHeight) return;
            const previousScrollTop = dom.scrollTop;
            dom.scrollTop += event.deltaY;
            if (dom.scrollTop !== previousScrollTop) event.preventDefault();
        },
        /* wwEditor:end */
        loadEditor() {
            if (this.loading) return;
            // Modules chargés à la demande (blocs embarqués, glisser-déposer).
            // L'éditeur les attend : sans le module des blocs embarqués, leurs
            // nœuds, inconnus du schéma, seraient perdus à la première modification
            const missing = [];
            if (this.editorConfig.useEmbeds && !this.embedsModule) missing.push(this.loadEmbeds());
            if (this.editorConfig.dragDrop && !this.dragDropModule) missing.push(this.loadDragDrop());
            if (this.editorConfig.fixedSections && !this.fixedSectionsModule) missing.push(this.loadFixedSections());
            if (this.commentsEnabled && !this.commentsModule) missing.push(this.loadComments());
            if (missing.length) {
                // Un seul rechargement, même si l'éditeur est redemandé entre-temps
                if (this.modulesWaiting) return;
                this.modulesWaiting = true;
                Promise.all(missing).then(modules => {
                    this.modulesWaiting = false;
                    if (modules.every(Boolean) && !this.isDestroying) this.loadEditor();
                });
                return;
            }
            this.loading = true;
            this.commentsBinding?.destroy();
            this.commentsBinding = null;
            this.historyBinding?.destroy();
            this.historyBinding = null;
            if (this.richEditor) this.richEditor.destroy();
            this.editorUiState = null;
            // Un éditeur fraîchement chargé repart en édition normale
            this.setIsVersionPreview(false);

            try {
                // Identifier quelle extension est undefined
                const undefinedExtensions = [];
                if (!StarterKit) undefinedExtensions.push('StarterKit');
                if (!SeoLink) undefinedExtensions.push('SeoLink');
                if (!TextStyle) undefinedExtensions.push('TextStyle');
                if (!Color) undefinedExtensions.push('Color');
                if (!Underline) undefinedExtensions.push('Underline');
                if (!Table) undefinedExtensions.push('Table');
                if (!TableCell) undefinedExtensions.push('TableCell');
                if (!TableHeader) undefinedExtensions.push('TableHeader');
                if (!TableRow) undefinedExtensions.push('TableRow');
                if (!TaskList) undefinedExtensions.push('TaskList');
                if (!TaskItem) undefinedExtensions.push('TaskItem');
                if (!TextAlign) undefinedExtensions.push('TextAlign');
                if (!Placeholder) undefinedExtensions.push('Placeholder');
                if (!Markdown) undefinedExtensions.push('Markdown');
                if (!Image) undefinedExtensions.push('Image');
                if (!SelectionHighlighter) undefinedExtensions.push('SelectionHighlighter');
                if (!TextSuggestion) undefinedExtensions.push('TextSuggestion');
                if (!TextStrike) undefinedExtensions.push('TextStrike');

                if (undefinedExtensions.length > 0) {
                    console.error('[Editor] ❌ Undefined extensions:', undefinedExtensions);
                    throw new Error(`Cannot load editor: ${undefinedExtensions.join(', ')} extension(s) are undefined. Check imports.`);
                }

                // Construire la liste des extensions
                // IMPORTANT: Désactiver History dans StarterKit si collaboration active
                // car History et Collaboration sont incompatibles
                const extensions = [
                    StarterKit.configure({
                        history: this.isCollaborating ? false : true,
                        // Remplacé par FrontmatterDocument (frontmatter optionnel en tête)
                        document: false,
                    }),
                    ...frontmatterExtensions({
                        labels: () => this.frontmatterLabels,
                        emptyText: () => (wwLib.wwLang?.lang === 'fr' ? 'Vide' : 'Empty'),
                        visible: () => !!this.content.showFrontmatter,
                    }),
                    // Plan de l'article : identifiants des H2 / H3, notes de section, déplacement des sections
                    ...sectionExtensions(),
                    // Les blocs prévus des notes en badges ([checklist] → « Checklist »)
                    BlocBadges,
                    SeoLink.configure({
                        // target/rel sont calculés par lien (interne = lien normal,
                        // externe = _blank + noopener noreferrer nofollow). Le domaine
                        // est bindable : on le lit au rendu via un getter.
                        siteDomain: () => this.content.seoSiteDomain,
                        openOnClick: false, // On gère l'ouverture manuellement avec Cmd/Ctrl+clic
                        // Protection injection (XSS) : ne jamais auto-linker ni accepter
                        // une URL utilisant un protocole dangereux (javascript:, data:, ...).
                        shouldAutoLink: url => !isDangerousUrl(url),
                        isAllowedUri: (url, ctx) => ctx.defaultValidate(url) && !isDangerousUrl(url),
                    }),
                    TextStyle,
                    Color,
                    Underline,
                    Table.configure({
                        resizable: true,
                    }),
                    TableCell,
                    TableHeader,
                    TableRow,
                    TaskList,
                    TaskItem.configure({
                        nested: true,
                    }),
                    TextAlign.configure({
                        types: ['heading', 'paragraph'],
                    }),
                    Placeholder.configure({
                        placeholder: this.editorConfig.placeholder,
                    }),
                    Markdown.configure({ breaks: true }),
                    // Use CustomImage if useImageLayout is enabled, otherwise standard Image
                    this.editorConfig.useImageLayout
                        ? CustomImage.configure({
                              ...this.editorConfig.image,
                              generateImageId: ImageManager.generateImageId,
                              useImageLayout: true,
                          })
                        : Image.configure({ ...this.editorConfig.image }),
                    SelectionHighlighter.configure({
                        defaultColor: 'var(--primary-color-33)',
                    }),
                    // Surlignage SEO multi-plages (inerte tant qu'aucune décoration n'est posée)
                    SeoHighlighter,
                    TextSuggestion.configure({
                        suggestionText: null,
                        position: 1,
                        className: 'suggestion-label',
                        color: 'var(--primary-color)',
                    }),
                    TextStrike.configure({
                        defaultStrikeColor: 'var(--primary-color)',
                        ranges: [],
                        color: 'var(--primary-color)',
                    }),
                    // Liens façon Markdown : [texte](url) au curseur, ⌘ au bout (linkEditing = inline)
                    LinkReveal.configure({
                        enabled: () => this.content.linkEditing === 'inline',
                        editable: () => this.isEditable,
                    }),
                    // La main sur un lien seulement pendant ⌘ (le clic seul place le curseur)
                    LinkOpenCursor,
                ];

                // Rédaction en direct : dévoile le texte que Brispr écrit
                if (this.shouldEnableCollaboration) {
                    extensions.push(
                        AgentReveal.configure({
                            label: () => this.agentName,
                            icon: () => this.agentIconMarkup,
                            wordsPerSecond: () => Math.max(1, Number(this.content.agentWritingSpeed) || 40),
                            shouldAnimate: () =>
                                !!this.collaborationStatus?.agentWriting && !!this.collaborationStatus?.synced,
                            onRevealingChange: revealing => {
                                this.agentRevealing = revealing;
                            },
                            // Le texte attend la fin d'un défilement de suivi pour se dévoiler
                            paused: () => !!this.followScrollFrame,
                            mode: () => this.content.agentRevealMode || 'auto',
                            onReveal: caret => this.followAgentCaret(caret),
                            onChange: range => this.followAgentChange(range),
                        }),
                        // Souris des collaborateurs (showMousePresence), pas sur une version affichée
                        MousePresence.configure({
                            awareness: () => this.provider?.awareness ?? null,
                            enabled: () =>
                                !!this.content.showMousePresence && !this.isVersionPreview && !this.isArchivePreview(),
                        }),
                        // Passages que l'agent montre ou remplace (sélection du serveur) :
                        // surlignés à sa couleur, pas sur une version affichée
                        AgentSelection.configure({
                            awareness: () => this.provider?.awareness ?? null,
                            color: () => this.agentColor,
                            enabled: () => !this.isVersionPreview && !this.isArchivePreview(),
                            onSelection: range => this.followAgentSelection(range),
                        })
                    );
                }

                // Blocs embarqués (useEmbeds) : rendus par les gabarits du projet
                if (this.editorConfig.useEmbeds) extensions.push(...this.embedsModule.embedExtensions());
                // Glisser-déposer : blocs glissés depuis la page (avant la ligne de dépôt de Tiptap)
                if (this.editorConfig.dragDrop) extensions.push(this.dragDropModule.dragDropExtension());
                // Sections fixes : les titres du plan séparent les parties du texte, sans se modifier
                if (this.editorConfig.fixedSections) extensions.push(this.fixedSectionsModule.FixedSections);
                // Serveur du template : un identifiant par bloc, que son schéma connaît aussi
                // (les commentaires s'y rattachent)
                if (this.shouldEnableCollaboration && this.isTemplate()) extensions.push(BlockIds);
                // Commentaires du wrapper : passages surlignés, ⌘⌥M sur une sélection
                if (this.commentsEnabled && this.commentsModule)
                    extensions.push(this.commentsModule.commentExtension({ session: this.wrapperSession }));

                // Ajouter mention si activé
                const mentionsEnabled = !!this.editorConfig.mention.enabled;
                if (mentionsEnabled) {
                    extensions.push(
                        Mention.configure({
                            HTMLAttributes: {
                                class: 'mention',
                            },
                            suggestion: {
                                items: ({ query }) =>
                                    this.editorConfig.mention.list
                                        .filter(({ label }) => label.toLowerCase().startsWith(query.toLowerCase()))
                                        .slice(0, this.mentionListLength),
                                render: suggestion.render,
                                allowSpaces: this.editorConfig.mention.allowSpaces,
                                char: this.editorConfig.mention.char,
                            },
                        })
                    );
                }

                // Ajouter les extensions de collaboration si actif
                const collabExtensions = this.getCollaborationExtensions();
                extensions.push(...collabExtensions);
                // Les steps ne s'accumulent (getAndClearChanges) que hors collaboration :
                // une modification distante remplace le document entier, chacune le
                // garderait en mémoire sans fin
                const recordSteps = collabExtensions.length === 0;

                // Déterminer le contenu initial
                // En mode collaboration, on laisse Y.js gérer le contenu (même si la connexion n'est pas encore établie)
                const initialContent = this.shouldEnableCollaboration ? undefined : String(this.content.initialValue || '');

                if (this.isCollaborating && !extensions.some(ext => ext.name === 'collaboration')) {
                    console.error('[Editor] ❌ Collaboration extension NOT found in extensions array!');
                }

                // En-tête : le menu collé en haut couvre le début de la zone qui
                // défile. Seuil et marge du défilement de ProseMirror passent sous
                // lui, pour que le curseur ne s'y cache pas. Accesseurs : la
                // hauteur est relue à chaque défilement.
                const stickyHeight = () =>
                    this.hasHeader && !this.menuAtBottom ? this.$refs.stickyBar?.offsetHeight || 0 : 0;
                // Menu en bas (menuPosition) : il couvre la fin de la zone visible
                const bottomBarHeight = () =>
                    this.hasHeader && this.menuAtBottom ? this.$refs.menuSlot?.offsetHeight || 0 : 0;

                this.richEditor = new Editor({
                    content: initialContent,
                    editable: this.isEditable,
                    autofocus: this.editorConfig.autofocus,
                    onFocus: ({ editor, event }) => {
                        this.$emit('trigger-event', { name: 'focus', event: { editor, event } });
                    },
                    onBlur: ({ editor, event }) => {
                        this.$emit('trigger-event', { name: 'blur', event: { editor, event } });
                    },
                    extensions,
                    onCreate: ({ editor }) => {
                        // Nouvel éditeur (autre document) : synchro à attendre à nouveau
                        this.collabSyncedOnce = !!this.collaborationStatus?.synced;
                        this.docEmpty = isDocEmpty(editor.state.doc);
                        this.setValue(this.getContent());
                        this.setMentions(mentionsEnabled ? mentionIds(editor.state.doc) : []);
                        this.syncFrontmatter();
                        // Initialiser l'accumulateur de diffs à vide lors de la création
                        this.pendingSteps = [];
                        this.setPendingChangesCount(0);
                        this.watchEditorUi(editor);
                        this.scheduleSeoAnalysis(true);
                        // Débouncé : `this.richEditor` n'est pas encore assigné ici
                        this.scheduleOutlineUpdate();
                    },
                    onUpdate: ({ transaction }) => {
                        if (this.isDestroying) return;
                        // Intercepter les transactions pour enregistrer les steps
                        if (recordSteps && transaction.docChanged) {
                            transaction.steps.forEach(step => {
                                this.pendingSteps.push(step.toJSON());
                            });
                            this.setPendingChangesCount(this.pendingSteps.length);
                        }
                        // Appeler la fonction handleOnUpdate existante
                        this.handleOnUpdate();
                    },
                    // Contrairement à onUpdate, onTransaction est appelé pour TOUTE
                    // modification du document, y compris setContent (contenu bindé)
                    // qui pose la meta `preventUpdate`. C'est ici — et uniquement ici —
                    // que l'état dérivé du document (sommaire, mentions, analyse SEO)
                    // est resynchronisé, quel que soit le chemin d'entrée du contenu.
                    // L'état du menu y est relu aussi, s'il peut avoir changé.
                    onTransaction: ({ editor, transaction }) => {
                        if (this.isDestroying) return;
                        this.watchEditorUi(editor);
                        if (!transaction.docChanged) return;
                        this.docEmpty = isDocEmpty(editor.state.doc);
                        if (mentionsEnabled) this.setMentions(mentionIds(editor.state.doc));
                        this.syncFrontmatter();
                        this.scheduleOutlineUpdate();
                        this.scheduleSeoAnalysis();
                    },
                    editorProps: {
                        attributes: {
                            spellcheck: (this.content.enableSpellcheck ?? true) ? 'true' : 'false',
                        },
                        scrollThreshold: {
                            get top() {
                                return stickyHeight();
                            },
                            right: 0,
                            get bottom() {
                                return bottomBarHeight();
                            },
                            left: 0,
                        },
                        scrollMargin: {
                            get top() {
                                return stickyHeight() + 5;
                            },
                            right: 5,
                            get bottom() {
                                return bottomBarHeight() + 5;
                            },
                            left: 5,
                        },
                        handleClickOn: (_view, _pos, node) => {
                            if (node.type.name === 'mention') {
                                this.$emit('trigger-event', {
                                    name: 'mention:click',
                                    event: { mention: { id: node.attrs.id, label: node.attrs.label } },
                                });
                            }
                        },
                        handleClick: (_view, _pos, event) => {
                            const link = event.target?.closest('a');
                            if (link && (event.metaKey || event.ctrlKey)) {
                                // Protection injection (XSS) : ne pas ouvrir un protocole dangereux.
                                safeOpenUrl(link.getAttribute('href'));
                                return true;
                            }
                            return false;
                        },
                    },
                });
                // L'éditeur dit au wrapper ce qu'il a sous la souris et où sont ses blocs
                if (this.commentsEnabled && this.commentsModule)
                    this.commentsBinding = this.commentsModule.bindCommentAnchors({
                        editor: this.richEditor,
                        session: this.wrapperSession,
                    });
                // Sa pile d'annulation rejoint l'historique du document du wrapper
                if (this.shouldEnableCollaboration && this.wrapperSession?.history?.register)
                    this.historyBinding = bindWrapperHistory({
                        editor: this.richEditor,
                        session: this.wrapperSession,
                    });
            } catch (error) {
                console.error('[Editor] Error creating editor:', error);
                // Créer un éditeur basique en fallback
                this.richEditor = new Editor({
                    content: String(this.content.initialValue || ''),
                    editable: this.isEditable,
                    extensions: [StarterKit],
                    onCreate: ({ editor }) => {
                        this.docEmpty = isDocEmpty(editor.state.doc);
                        this.watchEditorUi(editor);
                    },
                    onTransaction: ({ editor, transaction }) => {
                        if (transaction.docChanged) this.docEmpty = isDocEmpty(editor.state.doc);
                        this.watchEditorUi(editor);
                    },
                });
            }

            this.loading = false;
        },
        // Un clic dans l'état vide place le curseur dans le texte, sauf sur un
        // élément interactif qu'il contient (lien, bouton, champ). Dans
        // l'éditeur WeWeb, le clic sélectionne ses éléments : laissé tel quel
        onEmptyLayoutMouseDown(event) {
            if (this.isEditing || !this.isEditable || !this.richEditor) return;
            const interactive = 'a, button, input, textarea, select, label, [role="button"], [contenteditable="true"]';
            const hit = event.target.closest?.(interactive);
            if (hit && event.currentTarget.contains(hit)) return;
            event.preventDefault();
            this.richEditor.commands.focus('end');
        },
        // L'état du menu (editorUi) dépend du document, de la sélection et des
        // marques en attente : relu une fois par image, et seulement s'ils ont
        // changé depuis la dernière lecture. L'état lu est gardé hors réactivité
        watchEditorUi(editor) {
            const state = editor.view.state;
            if (!uiInputsChanged(this.editorUiState, state)) return;
            this.editorUiState = state;
            if (this.editorUiFrame) return;
            this.editorUiFrame = requestAnimationFrame(() => {
                this.editorUiFrame = null;
                this.refreshEditorUi();
            });
        },
        refreshEditorUi() {
            const editor = this.richEditor;
            if (!editor || editor.isDestroyed || this.isDestroying) return;
            const ui = readEditorUi(editor.view.state, {
                canUndo: editor.can().undo(),
                canRedo: editor.can().redo(),
            });
            if (!shallowEqual(ui, this.editorUi)) this.editorUi = ui;
            // Bloc embarqué sélectionné (variable selectedEmbed), lu par son module
            const embeds = this.editorConfig.useEmbeds ? this.embedsModule : null;
            this.setSelectedEmbed(embeds ? embeds.selectedEmbed(editor) : null);
        },
        handleOnUpdate() {
            if (this.isDestroying) return;
            let htmlValue = this.getContent();
            if (this.variableValue === htmlValue) return;
            this.setValue(htmlValue);
            if (this.content.debounce) {
                this.isDebouncing = true;
                if (this.debounce) {
                    clearTimeout(this.debounce);
                }
                this.debounce = setTimeout(() => {
                    if (this.isDestroying) return;
                    this.$emit('trigger-event', { name: 'change', event: { value: this.variableValue } });
                    this.isDebouncing = false;
                }, this.delay);
            } else {
                this.$emit('trigger-event', { name: 'change', event: { value: this.variableValue } });
            }
            // Sommaire, mentions et analyse SEO sont resynchronisés par le hook
            // onTransaction de l'éditeur (couvre aussi les chemins sans onUpdate).
        },
        setLink(url) {
            // Liens façon Markdown : le champ d'adresse s'ouvre sur place, sur le
            // lien du curseur ou sur la sélection (cf. extensions/LinkReveal)
            const hasUrl = url !== undefined && url !== null && url !== '';
            if (!hasUrl && this.content.linkEditing === 'inline') {
                this.richEditor.chain().focus().editLink().run();
                return;
            }

            if (this.richEditor.isActive('link')) {
                this.richEditor.chain().focus().unsetLink().run();
                return;
            }

            // Si l'URL est fournie directement (depuis un menu personnalisé par exemple)
            // url doit être une string non vide (pas undefined, null, ou '')
            if (url !== undefined && url !== null && url !== '') {
                // Protection injection (XSS) : refuser les protocoles dangereux.
                const safeUrl = sanitizeLinkUrl(url);
                if (!safeUrl) return;
                // update link
                this.richEditor.chain().focus().extendMarkRange('link').setLink({ href: safeUrl }).run();
                return;
            }

            // Si useLinkLayoutPopover est activé, afficher le popover
            if (this.content.useLinkLayoutPopover && this.$refs.linkPopover) {
                this.$refs.linkPopover.showForNewLink();
                return;
            }

            // Sinon, utiliser la popup native
            const previousUrl = this.richEditor.getAttributes('link').href;
            const selectedUrl = window.prompt('URL', previousUrl);

            // cancelled
            if (selectedUrl === null) {
                return;
            }

            // empty
            if (selectedUrl === '') {
                this.richEditor.chain().focus().extendMarkRange('link').unsetLink().run();
                return;
            }

            // Protection injection (XSS) : refuser les protocoles dangereux.
            const safeUrl = sanitizeLinkUrl(selectedUrl);
            if (!safeUrl) return;

            // update link
            this.richEditor.chain().focus().extendMarkRange('link').setLink({ href: safeUrl }).run();
        },
        setImage(src, alt = '', title = '') {
            // If using image layout system with IDs
            if (this.content.useImageLayout) {
                if (this.content.customMenu) {
                    // Custom menu provides the src, alt, title
                    // Protection injection (XSS) : refuser les sources dangereuses.
                    const safeSrc = sanitizeImageSrc(src);
                    if (!safeSrc) return;
                    const imageId = ImageManager.generateImageId();
                    this.richEditor.commands.setImageWithId({
                        src: safeSrc,
                        dataImageId: imageId,
                        alt: alt,
                        title: title,
                    });
                } else {
                    // Prompt for URL (editor mode)
                    let url;
                    /* wwEditor:start */
                    url = wwLib.getEditorWindow().prompt('Image URL');
                    /* wwEditor:end */
                    /* wwFront:start */
                    url = wwLib.getFrontWindow().prompt('Image URL');
                    /* wwFront:end */

                    const safeSrc = sanitizeImageSrc(url);
                    if (!safeSrc) return;

                    const imageId = ImageManager.generateImageId();
                    this.richEditor.commands.setImageWithId({
                        src: safeSrc,
                        dataImageId: imageId,
                        alt: alt,
                        title: title,
                    });
                }
            } else {
                // Standard behavior (no ID system)
                if (this.content.customMenu) {
                    // Protection injection (XSS) : refuser les sources dangereuses.
                    const safeSrc = sanitizeImageSrc(src);
                    if (!safeSrc) return;
                    this.richEditor.commands.setImage({ src: safeSrc, alt, title });
                } else {
                    let url;
                    /* wwEditor:start */
                    url = wwLib.getEditorWindow().prompt('Image URL');
                    /* wwEditor:end */
                    /* wwFront:start */
                    url = wwLib.getFrontWindow().prompt('Image URL');
                    /* wwFront:end */

                    const safeSrc = sanitizeImageSrc(url);
                    if (!safeSrc) return;
                    this.richEditor.chain().focus().setImage({ src: safeSrc }).run();
                }
            }
        },
        focusEditor() {
            this.richEditor.chain().focus().run();
        },
        setTag(tag) {
            if (typeof tag === 'string') {
                tag = tag.toLocaleLowerCase().trim();
                if (tag in TAGS_MAP) tag = TAGS_MAP[tag];
            }
            if (tag === 0) this.richEditor.chain().focus().setParagraph().run();
            if (tag !== 0)
                this.richEditor
                    .chain()
                    .focus()
                    .toggleHeading({ level: Number(tag) })
                    .run();
        },
        toggleUnderline() {
            this.richEditor.chain().focus().toggleMark('underline').run();
        },
        toggleBold() {
            this.richEditor.chain().focus().toggleBold().run();
        },
        toggleItalic() {
            this.richEditor.chain().focus().toggleItalic().run();
        },
        toggleStrike() {
            this.richEditor.chain().focus().toggleStrike().run();
        },
        setTextAlign(textAlign) {
            this.richEditor.chain().focus().setTextAlign(textAlign).run();
        },
        setColor(color) {
            this.richEditor.chain().focus().setColor(color).run();
        },
        toggleBulletList() {
            this.richEditor.chain().focus().toggleBulletList().run();
        },
        toggleOrderedList() {
            this.richEditor.chain().focus().toggleOrderedList().run();
        },
        toggleTaskList() {
            this.richEditor.chain().focus().toggleTaskList().run();
        },
        toggleCodeBlock() {
            this.richEditor.chain().focus().toggleCodeBlock().run();
        },
        toggleBlockquote() {
            this.richEditor.chain().focus().toggleBlockquote().run();
        },
        undo() {
            this.richEditor.chain().undo().run();
        },
        redo() {
            this.richEditor.chain().redo().run();
        },
        getContent() {
            // Ni le frontmatter (exposé à part, variable frontmatter) ni les notes de
            // section ne sont du contenu (Markdown : leur sérialisation est vide)
            if (this.content.output === 'markdown') return this.richEditor.storage.markdown.getMarkdown();
            return getHTMLFromFragment(exportedContent(this.richEditor.state.doc), this.richEditor.schema);
        },
        // Champs du frontmatter → variable `frontmatter` (seulement s'ils ont changé)
        syncFrontmatter() {
            if (!this.richEditor || this.isDestroying) return;
            const meta = readFrontmatter(this.richEditor.state.doc);
            if (JSON.stringify(meta) !== JSON.stringify(this.frontmatter ?? null)) this.setFrontmatter(meta);
        },
        // Action : modifier un champ du frontmatter par sa clé (meta_title, meta_description, slug…)
        setFrontmatterField(key, value) {
            if (!this.richEditor || !key) return;
            this.richEditor.commands.setFrontmatter({ [key]: value ?? '' });
        },
        /* Table */
        insertTable() {
            this.richEditor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        },
        insertRow(direction) {
            direction === 'before'
                ? this.richEditor.chain().focus().addRowBefore().run()
                : this.richEditor.chain().focus().addRowAfter().run();
        },
        insertColumn(direction) {
            direction === 'before'
                ? this.richEditor.chain().focus().addColumnBefore().run()
                : this.richEditor.chain().focus().addColumnAfter().run();
        },
        deleteRow() {
            this.richEditor.chain().focus().deleteRow().run();
        },
        deleteColumn() {
            this.richEditor.chain().focus().deleteColumn().run();
        },
        deleteTable() {
            this.richEditor.chain().focus().deleteTable().run();
        },
        openTableContextMenu(event) {
            this.$refs.tableContextMenu?.openAt(event);
        },

        // Rédaction en direct : le défilement accompagne le caret de Brispr
        // (selon agentFollow), sauf juste après un défilement de l'utilisateur
        followAgentCaret(caret, { force = false } = {}) {
            if (!caret?.isConnected) return;
            // Le dernier caret, pour y aller au début du suivi ou à la fin d'une pause
            this.lastAgentCaret = caret;
            if (!this.followsAgent) return;
            const now = Date.now();
            if (now < this.followPausedUntil) {
                this.followMissed = true;
                return;
            }
            if (!force && (now < this.agentFollowPausedUntil || now - this.lastAgentScroll < 250)) return;
            this.lastAgentScroll = now;
            // Le caret dans la bande centrale de ce qui défile, et dans la
            // fenêtre : rien à faire ; sinon ramené dans la bande
            const viewport = scrollArea(caret);
            const rect = caret.getBoundingClientRect();
            const windowHeight = (caret.ownerDocument.defaultView || window).innerHeight;
            if (insideBand(rect, viewport, AGENT_FOLLOW_BAND) && rect.top >= 0 && rect.bottom <= windowHeight) return;
            this.followScrollBy(viewport.scroller, bandScrollDelta(rect, viewport, AGENT_FOLLOW_BAND));
        },
        // Un changement de l'agent sans caret (une section écrite à la place
        // de sa note, une modification ciblée) : son début ramené dans la
        // bande centrale, aux mêmes conditions que le caret
        followAgentChange({ from }) {
            this.lastAgentCaret = null;
            if (!this.followsAgent) return;
            const now = Date.now();
            if (now < this.followPausedUntil) {
                this.followMissed = true;
                return;
            }
            if (now < this.agentFollowPausedUntil) return;
            this.lastAgentScroll = now;
            this.scrollIntoBand(from);
        },
        // La position `pos` du texte ramenée dans la bande centrale de ce qui
        // défile, sans animation, seulement si elle en sort
        scrollIntoBand(pos) {
            const view = this.richEditor?.view;
            if (!view || !view.dom.isConnected) return;
            try {
                const rect = view.coordsAtPos(Math.min(pos, view.state.doc.content.size));
                const area = scrollArea(view.dom);
                const delta = bandScrollDelta(rect, area, AGENT_FOLLOW_BAND);
                if (delta) this.followScrollBy(area.scroller, delta);
            } catch {
                // Position hors du rendu (document en cours de synchronisation) : rien
            }
        },
        pauseFollowingAgent() {
            this.stopFollowScroll();
            this.agentFollowPausedUntil = Date.now() + AGENT_FOLLOW_RESUME_MS;
        },
        // Une nouvelle sélection de l'agent (AgentSelection) : si on suit
        // l'agent, son début ramené dans la bande centrale, sans animation
        followAgentSelection({ from }) {
            if (this.collaborationStatus?.following !== FOLLOW_AGENT) return;
            if (Date.now() < this.followPausedUntil) {
                this.followMissed = true;
                return;
            }
            const view = this.richEditor?.view;
            if (!view || !view.dom.isConnected) return;
            try {
                const rect = view.coordsAtPos(Math.min(from, view.state.doc.content.size));
                const area = scrollArea(view.dom);
                const delta = bandScrollDelta(rect, area, AGENT_FOLLOW_BAND);
                if (delta) this.followScrollBy(area.scroller, delta);
            } catch {
                // Position hors du rendu (document en cours de synchronisation) : rien
            }
        },

        // ===== Suivre quelqu'un (clic sur son avatar) =====

        // Action : suivre un écran (le clientId d'une entrée de
        // collaborationStatus.users) ou l'agent ('agent'). Rappelée sur le
        // même, elle arrête ; son propre écran ou un absent ne changent rien
        followUser(userId) {
            const status = this.collaborationStatus || {};
            this.setFollowing(
                nextFollowing(status.following ?? null, userId, {
                    users: status.users || [],
                    localClientId: this.provider?.awareness?.clientID ?? null,
                })
            );
        },
        stopFollowing() {
            this.setFollowing(null);
        },
        // Pendant un suivi : un défilement ou une frappe de l'utilisateur dans
        // le document le met en pause (cf. pauseFollowing), un clic ne
        // l'arrête pas ; le curseur d'un
        // collaborateur suivi est lu à chaque changement de l'awareness
        attachFollowListeners(key) {
            this.followPausedUntil = 0;
            this.followMissed = false;
            window.addEventListener('wheel', this.pauseFollowing, { passive: true });
            window.addEventListener('touchmove', this.pauseFollowing, { passive: true });
            this.$el?.addEventListener('keydown', this.pauseFollowingInDocument, true);
            if (key === FOLLOW_AGENT) {
                // Tout de suite là où il est : il peut ne plus rien faire de longtemps
                this.jumpToAgent();
                return;
            }
            const awareness = this.provider?.awareness;
            if (!awareness) return;
            this.followAwareness = awareness;
            this.followedCursors = new Map();
            awareness.on('change', this.onFollowAwarenessChange);
            // L'écran suivi (son clientId), et tout de suite là où est son curseur
            this.followedClient = Number(key);
            if (followedCursorMoved(awareness.getStates(), [this.followedClient], this.followedClient, this.followedCursors)) {
                this.scheduleFollowScroll();
            }
        },
        detachFollowListeners() {
            window.removeEventListener('wheel', this.pauseFollowing);
            window.removeEventListener('touchmove', this.pauseFollowing);
            clearTimeout(this.followResumeTimer);
            this.followResumeTimer = null;
            this.followPausedUntil = 0;
            this.followMissed = false;
            this.$el?.removeEventListener('keydown', this.pauseFollowingInDocument, true);
            this.stopFollowScroll();
            this.followAwareness?.off('change', this.onFollowAwarenessChange);
            this.followAwareness = null;
            this.followedCursors = null;
            this.followedClient = null;
            if (this.followFrame) {
                cancelAnimationFrame(this.followFrame);
                this.followFrame = null;
            }
        },
        // Un défilement de l'utilisateur : le suivi attend FOLLOW_RESUME_MS
        // sans défilement (chaque défilement relance l'attente), puis revient
        // sur la personne suivie
        pauseFollowing() {
            this.stopFollowScroll();
            this.followPausedUntil = Date.now() + FOLLOW_RESUME_MS;
            clearTimeout(this.followResumeTimer);
            this.followResumeTimer = setTimeout(this.resumeFollowing, FOLLOW_RESUME_MS);
        },
        // Fin de la pause : rien ne bouge, sauf si la personne suivie a agi
        // pendant (texte ajouté ou modifié, curseur, sélection) : on y revient.
        // Ensuite, c'est sa prochaine action qui fait défiler
        resumeFollowing() {
            this.followResumeTimer = null;
            this.followPausedUntil = 0;
            const missed = this.followMissed;
            this.followMissed = false;
            const key = this.collaborationStatus?.following;
            if (!key || !missed) return;
            if (key !== FOLLOW_AGENT) {
                if (this.followedClient != null) this.scheduleFollowScroll();
                return;
            }
            this.jumpToAgent();
        },
        // L'agent suivi : là où il écrit (son caret de dévoilement), sinon le
        // début de la sélection qu'il montre en ce moment ; rien sinon
        jumpToAgent() {
            if (this.lastAgentCaret?.isConnected) {
                this.followAgentCaret(this.lastAgentCaret, { force: true });
                return;
            }
            const view = this.richEditor?.view;
            const shown = view ? agentSelectionKey.getState(view.state) : null;
            const first = shown?.find?.()[0];
            if (first) {
                this.followAgentSelection({ from: first.from });
                return;
            }
            // Son dernier changement (une section, une modification), relu
            // tel qu'il est maintenant dans le texte
            const last = view ? agentRevealKey.getState(view.state)?.last : null;
            if (last) this.scrollIntoBand(last.from);
        },
        // Une frappe dans le document : le suivi en pause, comme un défilement
        pauseFollowingInDocument(event) {
            if (this.richEditor?.view?.dom?.contains(event.target)) this.pauseFollowing();
        },
        // Défilement de suivi de `delta` px dans `scroller` (un élément ou la
        // fenêtre) : doux et court (cf. followScrollDuration), relancé depuis
        // la position atteinte si un autre arrive en route
        followScrollBy(scroller, delta) {
            if (!scroller || !delta) return;
            const win = this.$el?.ownerDocument?.defaultView || window;
            const isWindow = scroller === win;
            const position = () => (isWindow ? win.scrollY : scroller.scrollTop);
            const moveTo = y => (isWindow ? win.scrollTo(0, y) : (scroller.scrollTop = y));
            this.stopFollowScroll();
            const start = position();
            const duration = followScrollDuration(delta);
            const startedAt = performance.now();
            const step = now => {
                const progress = Math.min(1, (now - startedAt) / duration);
                moveTo(start + delta * easeOutCubic(progress));
                this.followScrollFrame = progress < 1 ? requestAnimationFrame(step) : null;
            };
            this.followScrollFrame = requestAnimationFrame(step);
        },
        stopFollowScroll() {
            if (this.followScrollFrame) cancelAnimationFrame(this.followScrollFrame);
            this.followScrollFrame = null;
        },
        // La souris des collaborateurs change aussi l'awareness : seul le
        // curseur de l'écran suivi qui bouge fait défiler
        onFollowAwarenessChange({ added, updated }) {
            const key = this.collaborationStatus?.following;
            if (!key || key === FOLLOW_AGENT || !this.followAwareness || !this.followedCursors) return;
            if (
                followedCursorMoved(
                    this.followAwareness.getStates(),
                    [...added, ...updated],
                    this.followedClient,
                    this.followedCursors
                )
            ) {
                this.scheduleFollowScroll();
            }
        },
        // Un défilement au plus par image, quel que soit le rythme de frappe
        scheduleFollowScroll() {
            if (Date.now() < this.followPausedUntil) {
                this.followMissed = true;
                return;
            }
            if (this.followFrame) return;
            this.followFrame = requestAnimationFrame(() => {
                this.followFrame = null;
                this.scrollToFollowedCursor();
            });
        },
        // Le curseur suivi ramené dans la bande centrale de ce qui défile, sans
        // animation, seulement s'il en sort (comme le caret de l'agent)
        scrollToFollowedCursor() {
            const view = this.richEditor?.view;
            const cursor = this.followAwareness?.getStates().get(this.followedClient)?.cursor;
            if (!view || !cursor?.head || this.isVersionPreview || this.isArchivePreview()) return;
            const ystate = ySyncPluginKey.getState(view.state);
            if (!ystate?.binding) return;
            try {
                const head = relativePositionToAbsolutePosition(
                    ystate.doc,
                    ystate.type,
                    Y.createRelativePositionFromJSON(cursor.head),
                    ystate.binding.mapping
                );
                if (head == null) return;
                const rect = view.coordsAtPos(Math.min(head, Math.max(view.state.doc.content.size - 1, 0)));
                const area = scrollArea(view.dom);
                const delta = bandScrollDelta(rect, area, AGENT_FOLLOW_BAND);
                if (delta) this.followScrollBy(area.scroller, delta);
            } catch {
                // Position introuvable (document en cours de synchronisation) : au prochain mouvement
            }
        },
        // Icône de Brispr : celle du paramètre (bibliothèque d'icônes WeWeb), sinon aucune
        async resolveAgentIcon(name) {
            let svg = '';
            if (name) {
                try {
                    svg = (await wwLib.useIcons?.().getIcon(name)) || '';
                } catch {
                    // Icône introuvable : pas d'icône
                }
            }
            // Une icône choisie entre-temps l'emporte
            if (name === this.content.agentIcon) this.agentIconSvg = svg;
        },

        // AI Menu actions

        openAiMenu(modificationType) {
            // Vérifier si le menu AI est activé avant de l'ouvrir
            if (!this.content.enableAiMenu) {
                return; // Ne pas ouvrir le menu si enableAiMenu est false
            }
            
            // Ouvrir directement le composant AiMenu
            if (this.$refs.aiMenu) {
                this.$refs.aiMenu.openWithType(modificationType ?? null);
            }
        },

        setResponse(response) {
            // Appeler la méthode setResponse du composant AiMenu
            if (this.$refs.aiMenu) {
                this.$refs.aiMenu.setResponse(response);
            }
        },

        handleAiPrompt(eventData) {
            // Déclencher l'événement WeWeb 'ai-prompt' via $emit
            this.$emit('trigger-event', { name: 'ai-prompt', event: eventData });
        },

        handleAiSuggestionApplied(eventData) {
            // Déclencher l'événement WeWeb 'ai-suggestion-applied' via $emit
            this.$emit('trigger-event', { name: 'ai-suggestion-applied', event: eventData });
        },

        // Gestion de l'accumulateur de diffs
        getAndClearChanges() {
            // Récupérer une copie des steps accumulés
            const steps = [...this.pendingSteps];

            // Vider l'accumulateur
            this.pendingSteps = [];
            this.setPendingChangesCount(0);

            // Retourner les steps pour que WeWeb puisse les envoyer à l'API
            return steps;
        },

        clearChanges() {
            // Vider l'accumulateur sans récupération
            this.pendingSteps = [];
            this.setPendingChangesCount(0);
        },

        saveDocument(saveId = null) {
            this.sendSaveSignal(true, saveId);
        },

        // Recharge le document collaboratif : nouveau Y.Doc et nouvelle connexion,
        // comme après une époque périmée (le serveur renvoie l'état qu'il tient)
        reloadCollaboration() {
            if (!this.shouldEnableCollaboration) return;
            this.initializeCollaboration();
            this.loadEditor();
        },

        // ===== Versionnage (snapshots Yjs) =====

        createVersion(label = null) {
            return this.sendCreateVersionSignal(label);
        },

        /**
         * Action WeWeb : affiche le mode versionnage.
         * @param {string|null} snapshot - état AFFICHÉ (base64 de la colonne
         *   ydoc_versions.snapshot). null/vide = état actuel du document.
         * @param {string|null} prevSnapshot - état de RÉFÉRENCE, plus ancien.
         *   null/vide = la version qui PRÉCÈDE celle affichée dans
         *   l'historique — le même diff que la sélection dans la frise.
         */
        async showVersionCompare(snapshot = null, prevSnapshot = null) {
            // Un id de version est accepté à la place d'un snapshot
            let shown = null;
            let previous = null;
            try {
                shown = await this.findVersionById(snapshot);
                previous = await this.findVersionById(prevSnapshot);
                if (shown) snapshot = shown.snapshot;
                if (previous) prevSnapshot = previous.snapshot;
            } catch (e) {
                console.error('[Versions] Compare failed:', e);
                this.$emit('trigger-event', {
                    name: 'collab:error',
                    event: { error: 'version-compare', message: e.message, timestamp: new Date().toISOString() },
                });
                return false;
            }

            // Versions retrouvées aussi par leur snapshot : une version d'une
            // époque archivée est comparée dans son archive, et la frise suit
            // la version affichée — ou, pour l'état courant comparé à une
            // version, cette version de référence (sinon la dernière)
            let liveEpoch = null;
            let followed = null;
            try {
                const list = await this.getVersionList();
                liveEpoch = list.liveEpoch;
                if (!shown && snapshot) shown = list.versions.find(v => v.snapshot === snapshot) ?? null;
                if (!previous && prevSnapshot) {
                    previous = list.versions.find(v => v.snapshot === prevSnapshot) ?? null;
                }
                followed = snapshot ? shown : previous ?? list.versions[0] ?? null;
            } catch (e) {
                console.warn('[Versions] Version list unavailable:', e);
            }

            let reference = prevSnapshot;
            if (!reference) {
                try {
                    reference = await this.getDefaultCompareReference(snapshot);
                } catch (e) {
                    console.warn('[Versions] Could not fetch default compare reference:', e);
                    reference = null;
                }
            }

            const vh = this.versionHistory;
            let ok;
            if (snapshot && shown && liveEpoch !== null && shown.epoch !== liveEpoch) {
                try {
                    let binary = this.epochBinaryCache[shown.epoch];
                    if (!binary) {
                        const res = await this.collabApiFetch(
                            `/documents/${encodeURIComponent(this.collabConfig.documentId)}/epochs/${shown.epoch}`
                        );
                        binary = res.binary_data;
                        this.epochBinaryCache[shown.epoch] = binary;
                    }
                    ok = this.showArchiveVersionCompare(binary, snapshot, reference);
                    if (ok) vh.loadedArchiveEpoch = shown.epoch;
                } catch (e) {
                    console.error('[Versions] Epoch load failed:', e);
                    this.$emit('trigger-event', {
                        name: 'collab:error',
                        event: { error: 'epoch-load', message: e.message, timestamp: new Date().toISOString() },
                    });
                    return false;
                }
            } else {
                // Une archive était affichée : retour au document vivant
                if (this.isArchivePreview()) {
                    this.exitArchivePreview();
                    this.loadEditor();
                    vh.loadedArchiveEpoch = null;
                }
                // Aucune référence trouvée : l'activation du mode doit rester
                // visible — comparer au document vide (tout apparaît en ajout),
                // comme avant. La frise, elle, garde le rendu sans annotations
                // pour une version sans prédécesseur.
                ok = this.renderVersionCompare(snapshot, reference, { emptyReference: !reference });
            }

            // La frise (téléportée ou non) et currentVersion suivent la version
            // comparée, historique ouvert ou non (il la gardera à l'ouverture),
            // sans réémettre version-history:select
            if (ok && followed) {
                this.dismissEpochOverlay();
                this.followTimelineCursor(followed);
            }
            return ok;
        },

        // Version désignée par son id (uuid) ; null pour un snapshot ou rien.
        // Liste rechargée une fois si l'id n'y est pas (version toute récente)
        async findVersionById(value) {
            if (!value || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
                return null;
            }
            const { versions } = await this.getVersionList();
            let version = versions.find(v => v.id === value);
            if (!version) {
                await this.refreshVersionList({ snapshots: true });
                version = this.versionHistory.versions.find(v => v.id === value);
            }
            if (!version?.snapshot) throw new Error(`Version introuvable : ${value}`);
            return version;
        },

        // Historique de versions (trié desc) avec les snapshots : celui déjà
        // chargé, sinon l'API
        async getVersionList() {
            const vh = this.versionHistory;
            if (!vh.versions.length || vh.versions.some(v => !v.snapshot)) {
                await this.refreshVersionList({ snapshots: true });
            }
            return { versions: vh.versions, liveEpoch: vh.liveEpoch };
        },

        // Charge la liste des versions (frise + variable versions). Les
        // snapshots, lourds, ne sont demandés que pour l'historique ouvert
        // (ou un compare) ; ceux déjà reçus restent en cache. Une réponse
        // arrivée après un changement de document est ignorée
        async refreshVersionList({ snapshots = this.versionHistory.active } = {}) {
            const documentId = this.collabConfig.documentId;
            const res = await this.collabApiFetch(
                `/documents/${encodeURIComponent(documentId)}/versions${snapshots ? '?snapshots=true' : ''}`
            );
            if (documentId !== this.collabConfig.documentId) return;
            const vh = this.versionHistory;
            vh.versions = (res.versions || []).map(v => {
                if (v.snapshot) this.versionSnapshots[v.id] = v.snapshot;
                return { ...v, snapshot: v.snapshot ?? this.versionSnapshots[v.id] ?? null };
            });
            vh.liveEpoch = res.currentEpoch ?? null;
            vh.contributors = res.contributors || [];
            this.updateVersionVariables();
        },

        resetVersionList() {
            this.versionSnapshots = {};
            this.versionHistory.versions = [];
            this.versionHistory.liveEpoch = null;
            this.versionHistory.contributors = [];
            this.updateVersionVariables();
        },

        // Variables versions / contributors (et currentVersion, dont le
        // statut a pu changer), noms résolus via versionDiffAuthors
        updateVersionVariables() {
            const vh = this.versionHistory;
            this.setVersions(vh.versions.map(v => this.toVersionInfo(v)));
            this.setContributors(
                vh.contributors.map(c => ({
                    user: c.user ?? null,
                    name: c.user ? this.resolveAuthor(c.user) : null,
                    inserted: c.inserted,
                    deleted: c.deleted,
                    versions: c.versions,
                    lastModifiedAt: c.lastModifiedAt ?? null,
                }))
            );
            const selected = vh.selectedId && vh.versions.find(v => v.id === vh.selectedId);
            if (selected) this.setCurrentVersion(this.toVersionInfo(selected));
        },

        // Référence par défaut du compare : la version qui précède celle
        // affichée (retrouvée par son snapshot, sinon la dernière), dans la
        // même époque — pour rendre le même diff que la frise. Sans
        // prédécesseur, la version s'affiche sans annotations.
        async getDefaultCompareReference(snapshot = null) {
            const { versions, liveEpoch } = await this.getVersionList();
            if (!versions.length) return null;
            let idx = snapshot ? versions.findIndex(v => v.snapshot === snapshot) : 0;
            if (idx === -1) idx = 0;
            const shown = versions[idx];
            // Le compare ne porte que sur l'époque du document affiché
            if (!snapshot && shown.epoch !== liveEpoch) return null;
            const prev = versions[idx + 1];
            return prev && prev.epoch === shown.epoch ? prev.snapshot : null;
        },

        /**
         * Rendu du diff annoté (colorés par auteur) entre deux états.
         * prevSnapshot null = comparaison de l'état à lui-même : rien n'est
         * annoté — le contenu initial est « là », pas ajouté (cas de la
         * toute première version, ou du début d'une époque).
         * emptyReference : sans prevSnapshot, comparer au document vide à la
         * place (tout apparaît en ajout) — repli du trigger showVersionCompare.
         * Limite : versions de l'époque du document affiché uniquement.
         */
        renderVersionCompare(snapshot = null, prevSnapshot = null, { emptyReference = false } = {}) {
            if (!this.shouldEnableCollaboration || !this.richEditor || !this.ydoc) {
                console.warn('[Versions] Compare requires active collaboration');
                return false;
            }
            try {
                const decode = b64 => {
                    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b64)) {
                        throw new Error(
                            "Un id de version (uuid) a été fourni au lieu du snapshot : passez le contenu de la colonne ydoc_versions.snapshot"
                        );
                    }
                    return Y.decodeSnapshot(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));
                };
                const view = this.richEditor.view;
                const compareDoc = this.getCompareDoc();
                const shown = snapshot ? decode(snapshot) : Y.snapshot(compareDoc);
                const reference = prevSnapshot ? decode(prevSnapshot) : emptyReference ? Y.emptySnapshot : shown;
                view.dispatch(
                    view.state.tr.setMeta(ySyncPluginKey, {
                        snapshot: shown,
                        prevSnapshot: reference,
                    })
                );
                this.richEditor.setEditable(false);
                this.setIsVersionPreview(true);
                return true;
            } catch (e) {
                console.error('[Versions] Compare failed:', e);
                this.$emit('trigger-event', {
                    name: 'collab:error',
                    event: {
                        error: 'version-compare',
                        message: e.message,
                        timestamp: new Date().toISOString(),
                    },
                });
                return false;
            }
        },

        /**
         * Diff annoté d'une version appartenant à une époque ARCHIVÉE :
         * charge temporairement l'archive de l'époque à la place du document
         * vivant, puis applique la comparaison dessus (attribution comprise —
         * elle est stockée dans l'archive elle-même).
         * @param {string} epochBinary - binaire base64 de l'époque
         *   (colonne ydoc_epochs.binary_data, lisible via Supabase)
         * @param {string|null} snapshot - version affichée (null = fin de l'époque)
         * @param {string|null} prevSnapshot - version de référence
         */
        showArchiveVersionCompare(epochBinary, snapshot = null, prevSnapshot = null) {
            if (!this.shouldEnableCollaboration || !epochBinary) {
                console.warn('[Versions] Archive compare requires active collaboration and an epoch binary');
                return false;
            }
            try {
                this.enterArchivePreview(epochBinary);
                this.loadEditor();
                const ok = this.renderVersionCompare(snapshot, prevSnapshot);
                if (!ok) {
                    this.exitArchivePreview();
                    this.loadEditor();
                }
                return ok;
            } catch (e) {
                console.error('[Versions] Archive compare failed:', e);
                this.exitArchivePreview();
                this.loadEditor();
                this.$emit('trigger-event', {
                    name: 'collab:error',
                    event: {
                        error: 'archive-version-compare',
                        message: e.message,
                        timestamp: new Date().toISOString(),
                    },
                });
                return false;
            }
        },

        hideVersionPreview() {
            if (!this.richEditor) return;
            // Hors historique, plus aucune version n'est affichée
            if (!this.versionHistory.active) {
                this.versionHistory.selectedId = null;
                this.setCurrentVersion(null);
            }
            // Sortie d'un aperçu d'archive : rebrancher l'éditeur sur le
            // document vivant
            if (this.isArchivePreview()) {
                this.exitArchivePreview();
                this.loadEditor();
                this.versionHistory.loadedArchiveEpoch = null;
                return;
            }
            const binding = ySyncPluginKey.getState(this.richEditor.view.state)?.binding;
            if (binding) binding.unrenderSnapshot();
            this.richEditor.setEditable(this.isEditable);
            this.setIsVersionPreview(false);
        },

        // ===== Mode historique (frise chronologique) =====

        collabApiFetch(path) {
            // Le serveur du template n'a pas de routes de versions
            if (this.isTemplate()) return Promise.reject(new Error('versions-unavailable'));
            const base = (this.collabConfig.websocketUrl || '').replace(/^ws/, 'http').replace(/\/+$/, '');
            const token = this.collabConfig.authToken || '';
            const auth = token.startsWith('Bearer') ? token : `Bearer ${token}`;
            return fetch(`${base}${path}`, { headers: { Authorization: auth } }).then(async response => {
                if (!response.ok) {
                    const body = await response.json().catch(() => ({}));
                    throw new Error(body.error || `HTTP ${response.status}`);
                }
                return response.json();
            });
        },

        // Résout le conteneur externe de la frise (peut apparaître après le
        // montage : surveillé tant que l'historique est actif)
        resolveTimelineTarget(quiet = false) {
            const selector = (this.content.timelineContainerSelector || '').trim();
            if (!selector) {
                this.timelineTargetEl = null;
                return;
            }
            try {
                const doc = wwLib.getFrontDocument?.() || document;
                this.timelineTargetEl = doc.querySelector(selector) || null;
            } catch {
                this.timelineTargetEl = null;
            }
            if (!this.timelineTargetEl && !quiet) {
                console.warn(`[Versions] Timeline container not found: ${selector}`);
            }
        },

        // WeWeb peut re-rendre le conteneur après nous : soit le nœud est
        // remplacé, soit il est conservé mais ses enfants — dont la frise
        // téléportée — sont éjectés. Tant que l'historique est actif, on
        // vérifie l'attache réelle et on force un remontage si besoin.
        startTimelineTargetWatch() {
            this.stopTimelineTargetWatch();
            this.resolveTimelineTarget();
            this.timelineTargetTimer = setInterval(() => this.ensureTimelineAttached(), 500);
        },

        stopTimelineTargetWatch() {
            if (this.timelineTargetTimer) {
                clearInterval(this.timelineTargetTimer);
                this.timelineTargetTimer = null;
            }
        },

        ensureTimelineAttached() {
            const wanted = (this.content.timelineContainerSelector || '').trim();
            if (!wanted) return;
            const target = this.timelineTargetEl;
            const timelineEl = this.$refs.teleportedTimeline?.$el;
            const targetGone = !target || !target.isConnected;
            const timelineGone =
                !targetGone && (!timelineEl || !timelineEl.isConnected || !target.contains(timelineEl));
            if (targetGone || timelineGone) {
                // Démontage puis remontage complet du teleport : la frise
                // remontée se recentre elle-même sur la sélection
                this.timelineTargetEl = null;
                this.$nextTick(() => this.resolveTimelineTarget(true));
            }
        },

        async openVersionHistory() {
            if (!this.versionsAvailable) {
                console.warn('[Versions] History requires collaboration on a server with versions');
                return false;
            }
            this.startTimelineTargetWatch();
            const vh = this.versionHistory;
            vh.active = true;
            vh.loadingList = true;
            try {
                await this.refreshVersionList();
                vh.loadingList = false;
                // Une version déjà affichée (action compare, avant ou pendant
                // l'ouverture) reste sélectionnée. Sinon la dernière, seulement
                // si le doc est synchronisé ; sinon le watcher
                // collaborationStatus.synced s'en chargera
                const shown =
                    this.isVersionPreview && vh.selectedId ? vh.versions.find(v => v.id === vh.selectedId) : null;
                const latest = vh.versions[0];
                if (shown) {
                    this.followTimelineCursor(shown);
                } else if (latest && this.collaborationStatus?.synced) {
                    await this.selectTimelineVersion(latest);
                }
                return true;
            } catch (e) {
                console.error('[Versions] Failed to load history:', e);
                vh.loadingList = false;
                vh.active = false;
                this.$emit('trigger-event', {
                    name: 'collab:error',
                    event: { error: 'version-history', message: e.message, timestamp: new Date().toISOString() },
                });
                return false;
            }
        },

        closeVersionHistory() {
            this.stopTimelineTargetWatch();
            const vh = this.versionHistory;
            vh.active = false;
            vh.selectedId = null;
            vh.loadedArchiveEpoch = null;
            vh.epochOverlay = { visible: false, targetEpoch: null, loading: false, pendingVersion: null, returnId: null };
            this.setCurrentVersion(null);
            this.hideVersionPreview();
        },

        // Liste triée desc : la version « précédente » est la suivante du
        // tableau, si elle appartient à la même époque
        previousVersionInEpoch(version) {
            const versions = this.versionHistory.versions;
            const idx = versions.findIndex(v => v.id === version.id);
            if (idx === -1) return null;
            const prev = versions[idx + 1];
            return prev && prev.epoch === version.epoch ? prev : null;
        },

        async selectTimelineVersion(version) {
            const vh = this.versionHistory;
            const prev = this.previousVersionInEpoch(version);

            if (version.epoch === vh.liveEpoch) {
                // Époque courante : comparaison sur le document vivant
                this.dismissEpochOverlay();
                if (this.isArchivePreview()) {
                    this.exitArchivePreview();
                    this.loadEditor();
                    vh.loadedArchiveEpoch = null;
                }
                if (this.renderVersionCompare(version.snapshot, prev?.snapshot ?? null)) {
                    this.markTimelineSelection(version);
                }
            } else if (vh.loadedArchiveEpoch === version.epoch) {
                // Archive déjà chargée dans l'éditeur
                this.dismissEpochOverlay();
                if (this.renderVersionCompare(version.snapshot, prev?.snapshot ?? null)) {
                    this.markTimelineSelection(version);
                }
            } else if (this.epochBinaryCache[version.epoch]) {
                // Binaire déjà téléchargé : pas d'overlay ; le curseur suit
                // tout de suite, le rendu confirmera la sélection
                this.followTimelineCursor(version);
                await this.loadArchiveEpoch(version);
            } else {
                // Époque archivée à télécharger : demander confirmation. Le
                // curseur continue de suivre le geste (le contenu affiché ne
                // change pas) ; on retient la version rendue pour pouvoir y
                // revenir si l'utilisateur annule
                const overlay = vh.epochOverlay;
                const returnId = overlay.visible ? overlay.returnId : vh.selectedId;
                vh.epochOverlay = {
                    visible: true,
                    targetEpoch: version.epoch,
                    loading: overlay.loading,
                    pendingVersion: version,
                    returnId,
                };
                this.followTimelineCursor(version);
            }
        },

        // Retire l'overlay de confirmation quand la sélection revient sur
        // une époque déjà affichable (sauf pendant un chargement en cours)
        dismissEpochOverlay() {
            const vh = this.versionHistory;
            if (vh.epochOverlay.visible && !vh.epochOverlay.loading) {
                vh.epochOverlay = { visible: false, targetEpoch: null, loading: false, pendingVersion: null, returnId: null };
            }
        },

        // Le curseur suit une version (rendue ou non) : sélection visuelle
        // + variable currentVersion. L'événement de sélection, lui, n'est
        // émis qu'au rendu réel (markTimelineSelection)
        followTimelineCursor(version) {
            this.versionHistory.selectedId = version.id;
            this.setCurrentVersion(this.toVersionInfo(version));
        },

        // Forme exposée d'une version (variables currentVersion et versions).
        // inserted / deleted : caractères ajoutés / retirés depuis la version
        // précédente (null si pas encore calculés), détaillés par auteur
        // (user null = modification non attribuée). status : live, draft,
        // publishing ou error selon les publications
        toVersionInfo(version) {
            const publication = version.publication;
            return {
                id: version.id,
                versionNumber: version.version_number,
                epoch: version.epoch,
                source: version.source ?? null,
                label: version.label ?? null,
                createdAt: version.created_at ?? null,
                createdBy: version.created_by ?? null,
                createdByName: version.created_by_name ?? null,
                status: version.status ?? 'draft',
                publication: publication
                    ? {
                          status: publication.status,
                          error: publication.error ?? null,
                          contentVerified: publication.contentVerified ?? true,
                          updatedAt: publication.updatedAt ?? null,
                      }
                    : null,
                inserted: version.stats?.inserted ?? null,
                deleted: version.stats?.deleted ?? null,
                authors: (version.stats?.authors || []).map(a => ({
                    user: a.user ?? null,
                    name: a.user ? this.resolveAuthor(a.user) : null,
                    inserted: a.inserted,
                    deleted: a.deleted,
                })),
            };
        },

        markTimelineSelection(version) {
            this.followTimelineCursor(version);
            this.$emit('trigger-event', {
                name: 'version-history:select',
                event: {
                    id: version.id,
                    versionNumber: version.version_number,
                    epoch: version.epoch,
                    timestamp: new Date().toISOString(),
                },
            });
        },

        async loadArchiveEpoch(version) {
            let binary = this.epochBinaryCache[version.epoch];
            if (!binary) {
                const res = await this.collabApiFetch(
                    `/documents/${encodeURIComponent(this.collabConfig.documentId)}/epochs/${version.epoch}`
                );
                binary = res.binary_data;
                this.epochBinaryCache[version.epoch] = binary;
            }
            const prev = this.previousVersionInEpoch(version);
            if (this.showArchiveVersionCompare(binary, version.snapshot, prev?.snapshot ?? null)) {
                this.versionHistory.loadedArchiveEpoch = version.epoch;
                this.markTimelineSelection(version);
            }
        },

        async confirmLoadEpoch() {
            const vh = this.versionHistory;
            const version = vh.epochOverlay.pendingVersion;
            if (!version) return;
            vh.epochOverlay.loading = true;
            try {
                await this.loadArchiveEpoch(version);
                vh.epochOverlay = { visible: false, targetEpoch: null, loading: false, pendingVersion: null, returnId: null };
            } catch (e) {
                console.error('[Versions] Epoch load failed:', e);
                vh.epochOverlay.loading = false;
                this.$emit('trigger-event', {
                    name: 'collab:error',
                    event: { error: 'epoch-load', message: e.message, timestamp: new Date().toISOString() },
                });
            }
        },

        cancelLoadEpoch() {
            const vh = this.versionHistory;
            const returnId = vh.epochOverlay.returnId;
            vh.epochOverlay = { visible: false, targetEpoch: null, loading: false, pendingVersion: null, returnId: null };
            // Retour élastique du curseur sur la version qui était affichée
            const back = returnId ? vh.versions.find(v => v.id === returnId) : null;
            if (back) this.selectTimelineVersion(back);
        },

        // Ancre la bulle d'attribution à droite quand l'élément survolé est
        // dans la moitié droite du composant (sinon elle déborderait)
        onVersionDiffHover(event) {
            const el = event.target?.closest?.('[data-ychange-label]');
            if (!el || !this.$el) return;
            const containerRect = this.$el.getBoundingClientRect();
            const elRect = el.getBoundingClientRect();
            const isRightHalf = elRect.left - containerRect.left > containerRect.width / 2;
            el.setAttribute('data-ychange-align', isRightHalf ? 'right' : 'left');
        },

        // ===== Blocs embarqués (useEmbeds) =====
        // Charge le module à la demande, une seule fois. Rend null si le
        // chargement échoue : le prochain appel réessaie
        loadEmbeds() {
            if (!this.embedsLoading) {
                this.embedsLoading = import('./extensions/Embeds.js')
                    .then(module => {
                        this.embedsModule = module;
                        return module;
                    })
                    .catch(error => {
                        console.error('[Editor] Embeds could not be loaded:', error);
                        this.embedsLoading = null;
                        return null;
                    });
            }
            return this.embedsLoading;
        },
        // ===== Glisser-déposer (enableDragDrop) =====
        // Charge le module à la demande, une seule fois. Rend null si le
        // chargement échoue : le prochain appel réessaie
        loadDragDrop() {
            if (!this.dragDropLoading) {
                this.dragDropLoading = import('./extensions/DragDrop.js')
                    .then(module => {
                        // Un module n'est pas extensible : Vue le garde tel quel, sans proxy
                        this.dragDropModule = module;
                        return module;
                    })
                    .catch(error => {
                        console.error('[Editor] Drag and drop could not be loaded:', error);
                        this.dragDropLoading = null;
                        return null;
                    });
            }
            return this.dragDropLoading;
        },
        // ===== Sections fixes (fixedSections) =====
        // Charge le module à la demande, une seule fois. Rend null si le
        // chargement échoue : le prochain appel réessaie
        loadFixedSections() {
            if (!this.fixedSectionsLoading) {
                this.fixedSectionsLoading = import('./extensions/FixedSections.js')
                    .then(module => {
                        this.fixedSectionsModule = module;
                        return module;
                    })
                    .catch(error => {
                        console.error('[Editor] Fixed sections could not be loaded:', error);
                        this.fixedSectionsLoading = null;
                        return null;
                    });
            }
            return this.fixedSectionsLoading;
        },
        // ===== Commentaires du wrapper de collaboration =====
        // Charge le module à la demande, une seule fois. Rend null si le
        // chargement échoue : le prochain appel réessaie
        loadComments() {
            if (!this.commentsLoading) {
                this.commentsLoading = import('./extensions/Comments.js')
                    .then(module => {
                        this.commentsModule = module;
                        return module;
                    })
                    .catch(error => {
                        console.error('[Editor] Comments could not be loaded:', error);
                        this.commentsLoading = null;
                        return null;
                    });
            }
            return this.commentsLoading;
        },
        // Action : commente le passage sélectionné (le wrapper ouvre le fil à poser)
        commentSelection() {
            return this.commentsBinding ? this.commentsBinding.commentSelection() : false;
        },
        // Le module, ou null (avec un avertissement) quand useEmbeds est éteint
        activeEmbeds() {
            if (this.editorConfig.useEmbeds && this.embedsModule && this.richEditor) return this.embedsModule;
            console.warn('Embeds are not enabled. Enable "Embedded blocks" in settings.');
            return null;
        },
        // Action : pose un bloc au curseur et rend son identifiant
        insertEmbed(type = '', data = {}, inline = false) {
            const embeds = this.activeEmbeds();
            return embeds ? embeds.insertEmbed(this.richEditor, { type, data, inline: !!inline }) : null;
        },
        // Action : remplace les réglages d'un bloc (et son type s'il est donné)
        updateEmbed(id, data = null, type = '') {
            const embeds = this.activeEmbeds();
            return embeds ? embeds.updateEmbed(this.richEditor, id, { type, data }) : false;
        },
        // Action : retire un bloc
        removeEmbed(id) {
            const embeds = this.activeEmbeds();
            return embeds ? embeds.removeEmbed(this.richEditor, id) : false;
        },
        // Action : les blocs du document, dans l'ordre
        getEmbeds() {
            const embeds = this.activeEmbeds();
            return embeds ? embeds.listEmbeds(this.richEditor) : [];
        },

        // Image Layout actions
        insertEmptyImage(caption = null, position = null, refresh = false) {
            if (!this.content.useImageLayout) {
                console.warn('Image Layout system is not enabled. Enable "Use image layout system" in settings.');
                return null;
            }
            return ImageManager.insertEmptyImage(this.richEditor, caption, position, refresh);
        },

        updateImageById(imageId, url, alt = '', title = '', caption = null, position = null, refresh = null) {
            if (!this.content.useImageLayout) {
                console.warn('Image Layout system is not enabled. Enable "Use image layout system" in settings.');
                return;
            }
            ImageManager.updateImageById(this.richEditor, imageId, url, alt, title, caption, position, refresh);
        },

        getImageById(imageId) {
            if (!this.content.useImageLayout) {
                console.warn('Image Layout system is not enabled. Enable "Use image layout system" in settings.');
                return null;
            }
            return ImageManager.getImageById(this.richEditor, imageId);
        },

        removeImageById(imageId) {
            if (!this.content.useImageLayout) {
                console.warn('Image Layout system is not enabled. Enable "Use image layout system" in settings.');
                return;
            }
            ImageManager.removeImageById(this.richEditor, imageId);
        },

        // Retire le bloc image du document (removeImageById ne vide que son adresse)
        deleteImageById(imageId) {
            if (!this.content.useImageLayout) {
                console.warn('Image Layout system is not enabled. Enable "Use image layout system" in settings.');
                return;
            }
            ImageManager.deleteImageById(this.richEditor, imageId);
        },

        getAllImagesMapping() {
            if (!this.content.useImageLayout) {
                console.warn('Image Layout system is not enabled. Enable "Use image layout system" in settings.');
                return {};
            }
            return ImageManager.getAllImages(this.richEditor);
        },

        // Link Popover actions
        openCurrentLink() {
            if (!this.$refs.linkPopover) {
                console.warn('Link popover is not available.');
                return;
            }
            this.$refs.linkPopover.openLink();
        },

        editCurrentLink(newUrl) {
            if (!this.$refs.linkPopover) {
                console.warn('Link popover is not available.');
                return;
            }
            this.$refs.linkPopover.editLink(newUrl);
        },

        removeCurrentLink() {
            if (!this.$refs.linkPopover) {
                console.warn('Link popover is not available.');
                return;
            }
            this.$refs.linkPopover.removeLink();
        },

        getCurrentLinkUrl() {
            if (!this.$refs.linkPopover) {
                console.warn('Link popover is not available.');
                return null;
            }
            return this.$refs.linkPopover.linkUrl;
        },

        closeCurrentLinkPopover() {
            if (!this.$refs.linkPopover) {
                console.warn('Link popover is not available.');
                return;
            }
            this.$refs.linkPopover.closePopover();
        },

        // SEO analysis
        scheduleSeoAnalysis(immediate = false) {
            if (!this.contentAnalysisEnabled || !this.richEditor || this.isDestroying) return;
            this.cancelSeoAnalysis();
            if (immediate) {
                this.runSeoAnalysis();
                return;
            }
            // Après SEO_ANALYSIS_DELAY_MS sans modification, quand le navigateur est libre
            this.seoDebounce = setTimeout(() => {
                this.seoDebounce = null;
                this.cancelSeoIdle = whenIdle(() => {
                    this.cancelSeoIdle = null;
                    this.runSeoAnalysis();
                });
            }, SEO_ANALYSIS_DELAY_MS);
        },

        cancelSeoAnalysis() {
            clearTimeout(this.seoDebounce);
            this.seoDebounce = null;
            this.cancelSeoIdle?.();
            this.cancelSeoIdle = null;
        },

        async runSeoAnalysis() {
            if (!this.contentAnalysisEnabled || !this.richEditor || this.isDestroying) return;
            try {
                // Import dynamique : le module d'analyse n'est chargé que si l'extension est activée
                if (!this.seoAnalyzerPromise) {
                    this.seoAnalyzerPromise = import('./seo/analyzer.js');
                }
                const { analyzeContent } = await this.seoAnalyzerPromise;
                if (!this.contentAnalysisEnabled || !this.richEditor || this.isDestroying) return;

                // Garder la garde du watcher seoOptions en phase : cette analyse
                // couvre déjà les options courantes, inutile d'en relancer une.
                this.lastSeoOptionsKey = JSON.stringify(this.seoOptions);
                const options = this.seoOptions || {};
                const { seo, geo, rangesMap } = analyzeContent(this.richEditor.state.doc, options);
                this.seoRangesMap = rangesMap;
                // Surlignage persistant : ré-appliquer les plages fraîches du check actif,
                // puis refléter l'état de surlignage dans les objets exposés
                this.refreshSeoHighlight();
                this.publishScore('seo', options.seoEnabled ? seo : null);
                this.publishScore('geo', options.geoEnabled ? geo : null);
            } catch (error) {
                console.error('[SEO] Analysis error:', error);
            }
        },

        // Expose un score (seo | geo) et émet `<score>:change` à la 1re analyse puis
        // à chaque changement de score ou de grade. null : score désactivé.
        publishScore(key, result) {
            const previous = this[key];
            const setter = key === 'seo' ? this.setSeo : this.setGeo;
            if (!result) {
                if (previous) setter(null);
                return;
            }
            result.highlighting = this.seoHighlightVisible;
            setter(result);
            if (!previous || previous.score !== result.score || previous.grade !== result.grade) {
                this.$emit('trigger-event', {
                    name: `${key}:change`,
                    event: { score: result.score, grade: result.grade, scores: result.scores },
                });
            }
        },

        // checkId : id d'un check (SEO ou GEO), d'un mot-clé secondaire
        // (seo.keywords.secondary[].id) ou d'un passage (geo.passages[].id)
        highlightSeoCheck(checkId, color = null) {
            if (!this.richEditor || !this.seoRangesMap) return false;
            const ranges = this.seoRangesMap[checkId];
            if (!ranges || !ranges.length) return false;

            // Couleur : argument de l'action > seoHighlightColor (settings) > défaut de l'extension
            const effectiveColor = color || this.content.seoHighlightColor || null;

            // Mode persistant : le check reste surligné à travers les éditions
            // (mapping ProseMirror) et ses plages sont recalculées à chaque ré-analyse,
            // jusqu'à clearSeoHighlight ou un highlight sur un autre check.
            this.activeSeoHighlight = { checkId, color: effectiveColor };
            this.richEditor.commands.setSeoHighlights(ranges, effectiveColor || undefined);
            this.setSeoHighlightingState(true);

            this.scrollToSeoRange(ranges[0]);
            return true;
        },

        // Ré-applique le surlignage du check actif avec les plages de la dernière
        // analyse (sans scroll : appelé pendant que l'utilisateur tape).
        // Ré-applique le surlignage du check actif et met à jour le flag interne.
        // Ne touche PAS à la variable seo : appelé depuis runSeoAnalysis qui pose
        // ensuite result.highlighting.
        refreshSeoHighlight() {
            if (!this.richEditor) return;
            const active = this.activeSeoHighlight;
            const ranges = active ? this.seoRangesMap?.[active.checkId] || [] : [];
            if (ranges.length) {
                this.richEditor.commands.setSeoHighlights(ranges, active.color || undefined);
                this.seoHighlightVisible = true;
            } else {
                // Pas de mode actif, ou plus d'occurrence (corrigé) : rien de surligné,
                // mais le mode reste armé si de nouvelles occurrences apparaissent.
                // Ne dispatcher la transaction de nettoyage que si un surlignage
                // était réellement affiché (évite un re-render à chaque analyse).
                if (this.seoHighlightVisible) this.richEditor.commands.clearSeoHighlights();
                this.seoHighlightVisible = false;
            }
        },

        clearSeoHighlight() {
            this.activeSeoHighlight = null;
            if (this.richEditor) this.richEditor.commands.clearSeoHighlights();
            this.setSeoHighlightingState(false);
        },

        // Met à jour le flag interne + reflète `highlighting` dans l'objet seo exposé
        // (pour les actions déclenchées hors ré-analyse : highlight/clear au clic).
        setSeoHighlightingState(value) {
            this.seoHighlightVisible = value;
            if (this.seo) this.setSeo({ ...this.seo, highlighting: value });
            if (this.geo) this.setGeo({ ...this.geo, highlighting: value });
        },

        // Scroll vers une plage. Les plages de texte pointent à l'intérieur du
        // texte (domAtPos OK) ; les plages de bloc/nœud (titres, images) pointent
        // AVANT le nœud → domAtPos renvoie le conteneur parent et ne scrolle pas.
        // nodeDOM(pos) renvoie le DOM du nœud qui commence à cette position.
        scrollToSeoRange(range) {
            if (!this.richEditor || !range) return;
            try {
                const view = this.richEditor.view;
                const dom = view.nodeDOM(range.from) || view.domAtPos(range.from)?.node;
                const element = dom?.nodeType === Node.ELEMENT_NODE ? dom : dom?.parentElement;
                element?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
            } catch {
                // Position introuvable dans le DOM : le surlignage reste appliqué
            }
        },

        // --- Sommaire (outline) et section visible ---

        // Le sommaire suit le contenu : débouncé pendant la frappe, immédiat à
        // la création de l'éditeur et au changement de configuration.
        scheduleOutlineUpdate() {
            if (!this.outlineEnabled || this.isDestroying) return;
            if (this.outlineDebounce) clearTimeout(this.outlineDebounce);
            this.outlineDebounce = setTimeout(() => {
                this.outlineDebounce = null;
                this.updateOutline();
            }, 300);
        },

        updateOutline() {
            if (!this.outlineEnabled || !this.richEditor || this.isDestroying) return;
            this.outlineItems = buildOutline(this.richEditor.state.doc, this.outlineLevels);
            // Des titres ont pu disparaître : l'index actif est ramené dans les
            // bornes, sa fraîcheur est assurée par updateActiveHeading (la
            // signature du titre courant a changé s'il a été supprimé/renommé).
            this.activeOutlineIndex = Math.min(this.activeOutlineIndex, this.outlineItems.length - 1);
            this.publishOutline();
            // Les titres ont pu bouger : la section visible est remesurée dans le DOM
            this.updateActiveHeading();
        },

        resetOutline() {
            if (this.outlineDebounce) {
                clearTimeout(this.outlineDebounce);
                this.outlineDebounce = null;
            }
            this.outlineItems = [];
            this.activeOutlineIndex = -1;
            this.activeHeadingSignature = '';
            this.setOutline([]);
            this.setCurrentHeading(null);
        },

        publishOutline() {
            this.setOutline(toPublicOutline(this.outlineItems, this.activeOutlineIndex));
        },

        // Ligne de référence : le haut de la zone de texte visible. Quand le
        // texte défile dans l'éditeur, c'est le haut de l'éditeur ; quand c'est
        // la page qui défile, l'éditeur sort par le haut → on retombe sur le
        // haut du viewport.
        getOutlineRefTop() {
            const dom = this.richEditor?.view?.dom;
            if (!dom) return this.outlineOffset;
            // En-tête : le menu collé en haut masque le début de la zone qui
            // défile, la ligne passe sous lui
            const stickyBottom = this.hasHeader ? this.$refs.stickyBar?.getBoundingClientRect().bottom || 0 : 0;
            return Math.max(dom.getBoundingClientRect().top, stickyBottom, 0) + this.outlineOffset;
        },

        getHeadingElement(item) {
            if (!item || !this.richEditor) return null;
            try {
                const dom = this.richEditor.view.nodeDOM(item.from);
                return dom?.nodeType === Node.ELEMENT_NODE ? dom : null;
            } catch {
                // Position hors document (frappe entre deux recalculs)
                return null;
            }
        },

        // Le conteneur qui défile réellement : l'éditeur lui-même, un wrapper
        // scrollable, ou la page (null).
        getOutlineScrollElement() {
            const win = this.$el?.ownerDocument?.defaultView;
            let element = this.richEditor?.view?.dom;
            while (win && element && element !== win.document.body) {
                const overflowY = win.getComputedStyle(element).overflowY;
                if (/(auto|scroll|overlay)/.test(overflowY) && element.scrollHeight > element.clientHeight + 1) {
                    return element;
                }
                element = element.parentElement;
            }
            return null;
        },

        // La section visible = le dernier titre passé au-dessus de la ligne de
        // référence. Les titres sont en ordre doc : on s'arrête au premier qui
        // est encore en dessous.
        updateActiveHeading() {
            if (!this.outlineEnabled || !this.richEditor || this.isDestroying) return;
            if (!this.outlineItems.length) {
                this.setActiveOutlineIndex(-1);
                return;
            }
            const refTop = this.getOutlineRefTop();
            let active = -1;
            for (const item of this.outlineItems) {
                const element = this.getHeadingElement(item);
                if (!element) continue;
                // 1px de tolérance : le scroll produit des positions sous-pixel
                if (element.getBoundingClientRect().top - refTop > 1) break;
                active = item.index;
            }
            this.setActiveOutlineIndex(active);
        },

        setActiveOutlineIndex(index) {
            const item = index >= 0 ? this.outlineItems[index] || null : null;
            // La signature couvre le renommage et la suppression : à index égal,
            // le titre courant peut avoir changé entre deux recalculs.
            const signature = item ? `${item.index}:${item.id}:${item.text}` : '';
            if (signature === this.activeHeadingSignature && index === this.activeOutlineIndex) return;
            this.activeOutlineIndex = index;
            this.activeHeadingSignature = signature;
            const heading = toPublicHeading(item);
            this.setCurrentHeading(heading);
            // `active` change dans le sommaire exposé (pratique pour styliser la TOC)
            this.publishOutline();
            this.$emit('trigger-event', {
                name: 'heading:change',
                event: heading || { id: '', index: -1, level: 0, text: '', path: [] },
            });
        },

        attachOutlineListeners() {
            const document_ = this.$el?.ownerDocument;
            const win = document_?.defaultView;
            if (!document_ || !win || this.outlineListenersAttached) return;

            this.onOutlineScroll = () => {
                if (this.outlineFrame) return;
                this.outlineFrame = win.requestAnimationFrame(() => {
                    this.outlineFrame = null;
                    this.updateActiveHeading();
                });
            };
            // Capture : les événements scroll ne remontent pas, mais descendent
            // en capture — un seul écouteur couvre le défilement interne de
            // l'éditeur comme celui de la page ou d'un wrapper intermédiaire.
            document_.addEventListener('scroll', this.onOutlineScroll, { capture: true, passive: true });
            win.addEventListener('resize', this.onOutlineScroll, { passive: true });
            // Cibles mémorisées : au démontage, this.$el peut déjà avoir disparu
            this.outlineListenersAttached = { document_, win };
        },

        detachOutlineListeners() {
            const attached = this.outlineListenersAttached;
            if (attached?.win && this.outlineFrame) {
                attached.win.cancelAnimationFrame(this.outlineFrame);
                this.outlineFrame = null;
            }
            if (!attached || !this.onOutlineScroll) return;
            attached.document_.removeEventListener('scroll', this.onOutlineScroll, { capture: true });
            attached.win.removeEventListener('resize', this.onOutlineScroll);
            this.onOutlineScroll = null;
            this.outlineListenersAttached = null;
        },

        // Cible acceptée : id du titre, index, ou texte exact.
        findOutlineItem(target) {
            if (target === null || target === undefined || target === '') return null;
            if (typeof target === 'number') return this.outlineItems[target] || null;
            const key = String(target).trim();
            const byId = this.outlineItems.find(item => item.id === key);
            if (byId) return byId;
            if (/^\d+$/.test(key)) return this.outlineItems[Number(key)] || null;
            const lower = key.toLowerCase();
            return this.outlineItems.find(item => item.text.toLowerCase() === lower) || null;
        },

        scrollToHeading(target, focus = false) {
            if (!this.richEditor) return false;
            const item = this.findOutlineItem(target);
            if (!item) return false;

            // Le focus place d'abord le curseur (ProseMirror ramène la position
            // dans le viewport) ; le scroll ci-dessous ne fait plus qu'aligner.
            if (focus && this.isEditable) this.richEditor.chain().focus(item.from + 1).run();

            const element = this.getHeadingElement(item);
            if (!element) return false;
            const delta = element.getBoundingClientRect().top - this.getOutlineRefTop();
            const scrollElement = this.getOutlineScrollElement();
            if (scrollElement) scrollElement.scrollBy({ top: delta, behavior: 'smooth' });
            else this.$el?.ownerDocument?.defaultView?.scrollBy({ top: delta, behavior: 'smooth' });
            return true;
        },

        scrollToNextHeading() {
            return this.scrollToHeading(this.activeOutlineIndex + 1);
        },

        scrollToPreviousHeading() {
            // On repart du titre courant : à mi-section, « précédent » remonte
            // à celui qui vient d'être dépassé.
            return this.scrollToHeading(Math.max(this.activeOutlineIndex - 1, 0));
        },

        getOutline() {
            return toPublicOutline(this.outlineItems, this.activeOutlineIndex);
        },
    },
    created() {
        // Accumulateur de diffs (action getAndClearChanges), hors réactivité
        this.pendingSteps = [];
        // Module des blocs embarqués (extensions/Embeds), chargé par loadEmbeds
        this.embedsModule = null;
        this.embedsLoading = null;
        // Chargement du module du glisser-déposer (loadDragDrop)
        this.dragDropLoading = null;
        // Chargement du module des sections fixes (loadFixedSections)
        this.fixedSectionsLoading = null;
        // Module des commentaires du wrapper (extensions/Comments), chargé par loadComments,
        // et l'inscription de l'éditeur auprès du wrapper
        this.commentsModule = null;
        this.commentsLoading = null;
        this.commentsBinding = null;
        // L'inscription de sa pile d'annulation à l'historique du wrapper
        this.historyBinding = null;
        // L'éditeur attend un module chargé à la demande (loadEditor)
        this.modulesWaiting = false;
    },
    mounted() {
        // La collaboration, si elle est configurée, s'initialise avant l'éditeur :
        // il est créé avec ses extensions
        if (this.collabConfig.autoConnect && this.shouldEnableCollaboration) this.initializeCollaboration();
        this.loadEditor();

        // Suivi de la section visible (écouteurs en capture : indépendants de
        // l'instance d'éditeur, ils survivent à un rechargement de celle-ci)
        if (this.outlineEnabled) this.attachOutlineListeners();

        /* wwEditor:start */
        // Molette transmise au texte sous le calque d'édition. Seulement dans
        // l'éditeur WeWeb : un écouteur non passif à la racine ferait attendre
        // chaque défilement de la page publiée
        this.$el.addEventListener('wheel', this.onEditorWheel, { passive: false });
        /* wwEditor:end */
    },
    beforeUnmount() {
        this.isDestroying = true;

        window.removeEventListener('wheel', this.pauseFollowingAgent);
        window.removeEventListener('touchmove', this.pauseFollowingAgent);
        this.detachFollowListeners();
        /* wwEditor:start */
        this.$el?.removeEventListener('wheel', this.onEditorWheel);
        /* wwEditor:end */

        // Nettoyer le debounce en cours
        if (this.debounce) {
            clearTimeout(this.debounce);
            this.debounce = null;
        }

        // Nettoyer l'analyse SEO en attente
        this.cancelSeoAnalysis();

        // Et la lecture de l'état du menu
        if (this.editorUiFrame) {
            cancelAnimationFrame(this.editorUiFrame);
            this.editorUiFrame = null;
        }

        // Nettoyer le suivi du sommaire
        if (this.outlineDebounce) {
            clearTimeout(this.outlineDebounce);
            this.outlineDebounce = null;
        }
        this.detachOutlineListeners();

        // Arrêter la surveillance de l'attache de la frise
        this.stopTimelineTargetWatch();

        // Nettoyer la collaboration
        this.destroyCollaboration();

        // Nettoyer l'éditeur
        this.commentsBinding?.destroy();
        this.commentsBinding = null;
        this.historyBinding?.destroy();
        this.historyBinding = null;
        if (this.richEditor) this.richEditor.destroy();
    },
};
</script>

<style lang="scss">
/* Passage commenté (extensions/Comments) : à la couleur de surbrillance du wrapper de collaboration */
.ww-rich-comment-passage {
    background: color-mix(in srgb, var(--collab-highlight-color, #0090ff) 14%, transparent);
    border-bottom: 2px solid color-mix(in srgb, var(--collab-highlight-color, #0090ff) 60%, transparent);
    cursor: pointer;
    transition: background-color 0.12s ease, border-color 0.12s ease;
}

/* Le passage du fil mis en avant (repère survolé, fil ouvert, passage en train d'être commenté) */
.ww-rich-comment-passage.-focus {
    background: color-mix(in srgb, var(--collab-highlight-color, #0090ff) 30%, transparent);
    border-bottom-color: var(--collab-highlight-color, #0090ff);
}

.ww-rich-text {
    --menu-color: unset;
    /* Teintes de Brispr, dérivées de --brispr-color (paramètre agentColor,
       peut-être une couleur de thème : pas de suffixe hex) */
    --brispr-ink: color-mix(in srgb, var(--brispr-color) 18%, transparent);
    /* Remplacement apparu d'un bloc : la couleur du paramètre agentColor */
    --brispr-direct-ink: color-mix(in srgb, var(--brispr-direct-color) 18%, transparent);
    display: flex;
    flex-direction: column;
    min-height: 150px;
    position: relative;

    &.editing .ww-rich-text__input {
        position: relative;

        &::before {
            content: '';
            position: absolute;
            inset: 0;
            z-index: 1;
        }
    }

    &.editing .native-menu {
        position: relative;

        &::before {
            content: '';
            position: absolute;
            inset: 0;
            z-index: 1;
        }
    }

    .separator {
        background: rgb(235, 236, 240);
        width: 1px;
        height: 24px;
        margin: 0px 8px;

        &:last-child {
            display: none;
        }
    }

    &__menu {
        display: flex;
        flex-direction: row;
        align-items: center;
        margin-bottom: 4px;
        gap: 4px;
        overflow-x: auto;
        min-height: 32px;

        select {
            padding: 8px;
            appearance: none;
            border: none;
            font-weight: 700;
            cursor: pointer;
            color: var(--menu-color);
            background-color: transparent;

            &:hover {
                background-color: rgb(245, 245, 245);
            }
        }

        &-item {
            padding: 2px;
            color: var(--menu-color);
            cursor: pointer;
            text-align: center;
            border-radius: 4px;

            i {
                width: 24px;
            }

            .icon {
                color: var(--menu-color);
                display: flex;
                width: 24px;
                max-height: 16px;
            }

            &:hover {
                background-color: rgb(245, 245, 245);
            }

            &.is-active {
                color: white;
                background-color: var(--menu-color);
            }
        }
    }

    /* Indicateur de section visible : reste en haut de l'éditeur quand le texte
       défile à l'intérieur, colle au viewport quand c'est la page qui défile */
    &__outline {
        position: sticky;
        top: 0;
        z-index: 2;
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 24px;
        padding: 4px 12px;
        font-size: 13px;
        line-height: 1.3;
        white-space: nowrap;
        overflow: hidden;

        &-entry {
            overflow: hidden;
            text-overflow: ellipsis;

            &:last-child {
                flex: 0 1 auto;
                font-weight: 600;
            }
        }

        &-separator {
            flex: 0 0 auto;
            opacity: 0.5;
        }
    }

    /* Colonne de texte : marges de l'éditeur et largeur max centrée (le
       surplus va dans le padding, la barre de défilement reste au bord).
       Sélecteur plus précis que `.ww-rich-text .ProseMirror` : une autre
       feuille qui redéfinit le padding de `.ProseMirror` sous la même classe
       racine (ex. l'élément rich text natif de WeWeb, chargé dans l'éditeur)
       ne l'écrase plus, et le texte suit la même colonne que l'en-tête. */
    .ww-rich-text__input > .ProseMirror {
        padding-top: var(--editor-padding-top, 12px);
        padding-right: max(var(--editor-padding-right, 12px), calc((100% - var(--editor-max-width, 100%)) / 2));
        padding-bottom: var(--editor-padding-bottom, 12px);
        padding-left: max(var(--editor-padding-left, 12px), calc((100% - var(--editor-max-width, 100%)) / 2));
    }

    .ProseMirror {
        /* Frontmatter : meta title / description en tête du document */
        /* Tableau clé / valeur, à la façon des propriétés d'Obsidian */
        .rt-frontmatter {
            display: flex;
            flex-direction: column;
            gap: 2px;
            padding-bottom: 12px;
            margin-bottom: 24px;
            border-bottom: 1px solid #ebebeb;
        }
        .rt-frontmatter--hidden {
            display: none;
        }
        .rt-frontmatter-field {
            display: flex;
            align-items: baseline;
            gap: 12px;
            margin: 0;
            padding: 4px 6px;
            border-radius: 6px;
            font-size: 14px;
            line-height: 20px;
            color: var(--p-color);
            white-space: pre-wrap;
            &:hover {
                background-color: #f5f5f5;
            }
            /* Clé : colonne fixe, non éditable */
            &::before {
                content: attr(data-label);
                flex: 0 0 140px;
                color: #61656d;
                pointer-events: none;
                user-select: none;
            }
            /* Valeur vide */
            &:has(> br.ProseMirror-trailingBreak:only-child)::after {
                content: attr(data-placeholder);
                color: #a1a1aa;
                pointer-events: none;
                user-select: none;
            }
        }

        /* Note de section (plan de l'article, cf. extensions/Sections) : bloc
           gris, texte plus petit et discret, sous une étiquette « Plan ». Ce
           que la section doit dire, jamais dans la valeur */
        [data-section-note] {
            padding: 10px 14px 12px;
            border-radius: 8px;
            background-color: #f5f5f5;
            color: #61656d;
            font-size: 0.875em;
            line-height: 1.5;

            &::before {
                content: 'Plan';
                display: block;
                margin-bottom: 4px;
                font-size: 11px;
                font-weight: 600;
                letter-spacing: 0.04em;
                line-height: 16px;
                text-transform: uppercase;
                color: #a1a1aa;
                pointer-events: none;
                user-select: none;
            }

            /* Bloc prévu (cf. extensions/BlocBadges) : son préfixe [format]
               masqué, un badge à la place */
            .ww-bloc-badge__raw {
                display: none;
            }

            .ww-bloc-badge {
                display: inline-block;
                margin-right: 6px;
                padding: 0 6px;
                border-radius: 4px;
                background-color: #e4e4e7;
                color: #3f3f46;
                font-size: 11px;
                font-weight: 600;
                line-height: 18px;
                vertical-align: 1px;
                white-space: nowrap;
                user-select: none;
            }

            p,
            li {
                font-size: inherit;
                color: inherit;
                line-height: inherit;
                margin: 0;
            }

            /* Plus précis que `p` ci-dessus, qui remet ses marges à zéro */
            > :not(:first-child) {
                margin-top: 4px;
            }

            ul {
                margin: 0;
                padding-left: 1.25em;
            }

            /* Note vide : un exemple, jamais un champ vide */
            &:has(> p:only-child > br.ProseMirror-trailingBreak:only-child) > p::before {
                content: var(--section-note-placeholder);
                float: left;
                height: 0;
                color: #a1a1aa;
                pointer-events: none;
                user-select: none;
            }
        }

        /* Sections fixes (cf. extensions/FixedSections) : le titre du plan
           devient une séparation, son nom et une ligne ; sa note, un exemple
           gris à la place du texte tant qu'il n'y en a pas */
        h2.ww-fixed-section:not(.embed-node *) {
            display: flex;
            align-items: center;
            gap: 12px;
            margin: 32px 0 12px;
            font-size: 14px;
            line-height: 20px;
            text-align: left;
            cursor: default;
            user-select: none;

            &::after {
                content: '';
                flex: 1 1 auto;
                height: 1px;
                background-color: var(--rich-fixed-section-line, #ebebeb);
            }
        }

        [data-section-note].ww-fixed-section__note {
            display: none;

            /* Posée sur le paragraphe vide qui la suit, sans prendre de place */
            &:has(+ p > br.ProseMirror-trailingBreak:only-child) {
                display: block;
                height: 0;
                padding: 0;
                background-color: transparent;
                font-size: 1em;
                color: #a1a1aa;
                pointer-events: none;
                user-select: none;
            }

            &::before,
            .ww-bloc-badge {
                display: none;
            }

            p,
            li {
                color: inherit;
                font-size: var(--p-fontSize);
                line-height: var(--p-lineHeight);
            }

            p {
                margin: var(--p-margin-top) 0 0;
            }

            ul {
                margin: 0;
                padding: 0;
                list-style: none;
            }
        }

        /* Basic editor styles */
        cursor: text;
        height: 100%;
        min-height: 100px;
        width: 100%;
        overflow: auto;
        box-sizing: border-box;
        font-size: var(--p-fontSize);
        font-family: var(--p-fontFamily);
        font-weight: var(--p-fontSize);
        text-align: var(--p-textAlign);
        color: var(--p-color);
        line-height: var(--p-lineHeight);

        &-focused {
            outline: unset;
        }

        >*+* {
            margin-top: 0.75em;
        }

        /* Curseur posé entre deux blocs, devant ou derrière un bloc sans texte
           (bloc embarqué, image, tableau) : un trait vertical qui clignote, comme
           le curseur du texte, au lieu de la barre horizontale de ProseMirror.
           Sélecteur sur div : il passe devant toute règle .ProseMirror-gapcursor
           de même niveau chargée après (styles de Tiptap, CSS du projet), qui
           redonnait sinon sa largeur et son trait du haut (un coin) */
        > div.ProseMirror-gapcursor::after {
            top: -0.6em;
            width: 0;
            height: 1.2em;
            border-top: 0 none;
            border-left: 1px solid currentColor;
        }

        /* Bloc de texte sélectionné en entier (clic sur sa poignée) : un fond
           léger, de la couleur du repère de dépôt. Les blocs embarqués
           et les images se montrent sélectionnés par leur gabarit (contexte
           local selected), avec leur propre forme */
        > .ProseMirror-selectednode:not(.embed-node):not(.image-node-wrapper):not(.tableWrapper) {
            outline: none;
            border-radius: var(--rich-block-selected-radius, 6px);
            background-color: var(
                --rich-block-selected-bg,
                color-mix(in srgb, var(--rich-drop-ghost-color, var(--btn-focus-border, #1784de)) 10%, transparent)
            );
        }

        /* Bloc embarqué (useEmbeds) : le gabarit du projet garde ses styles.
           Les règles du texte l'excluent (:not(.embed-node *)) ; ce qui
           s'hérite (taille, interligne…) repart de la page, cf. EmbedNode */

        /* Placeholder (at the top) */
        & p.is-editor-empty:first-child::before {
            content: attr(data-placeholder);
            float: left;
            color: #adb5bd;
            pointer-events: none;
            height: 0;
        }

        h1:not(.embed-node *) {
            font-size: var(--h1-fontSize);
            font-family: var(--h1-fontFamily);
            font-weight: var(--h1-fontWeight);
            text-align: var(--h1-textAlign);
            color: var(--h1-color);
            line-height: var(--h1-lineHeight);
            margin-top: var(--h1-margin-top);
            margin-bottom: var(--h1-margin-bottom);
        }

        h2:not(.embed-node *) {
            font-size: var(--h2-fontSize);
            font-family: var(--h2-fontFamily);
            font-weight: var(--h2-fontWeight);
            text-align: var(--h2-textAlign);
            color: var(--h2-color);
            line-height: var(--h2-lineHeight);
            margin-top: var(--h2-margin-top);
            margin-bottom: var(--h2-margin-bottom);
        }

        h3:not(.embed-node *) {
            font-size: var(--h3-fontSize);
            font-family: var(--h3-fontFamily);
            font-weight: var(--h3-fontWeight);
            text-align: var(--h3-textAlign);
            color: var(--h3-color);
            line-height: var(--h3-lineHeight);
            margin-top: var(--h3-margin-top);
            margin-bottom: var(--h3-margin-bottom);
        }

        h4:not(.embed-node *) {
            font-size: var(--h4-fontSize);
            font-family: var(--h4-fontFamily);
            font-weight: var(--h4-fontWeight);
            text-align: var(--h4-textAlign);
            color: var(--h4-color);
            line-height: var(--h4-lineHeight);
            margin-top: var(--h4-margin-top);
            margin-bottom: var(--h4-margin-bottom);
        }

        h5:not(.embed-node *) {
            font-size: var(--h5-fontSize);
            font-family: var(--h5-fontFamily);
            font-weight: var(--h5-fontWeight);
            text-align: var(--h5-textAlign);
            color: var(--h5-color);
            line-height: var(--h5-lineHeight);
            margin-top: var(--h5-margin-top);
            margin-bottom: var(--h5-margin-bottom);
        }

        h6:not(.embed-node *) {
            font-size: var(--h6-fontSize);
            font-family: var(--h6-fontFamily);
            font-weight: var(--h6-fontWeight);
            text-align: var(--h6-textAlign);
            color: var(--h6-color);
            line-height: var(--h6-lineHeight);
            margin-top: var(--h6-margin-top);
            margin-bottom: var(--h6-margin-bottom);
        }

        p:not(.embed-node *) {
            font-size: var(--p-fontSize);
            font-family: var(--p-fontFamily);
            font-weight: var(--p-fontWeight);
            text-align: var(--p-textAlign);
            color: var(--p-color);
            line-height: var(--p-lineHeight);
            margin-top: var(--p-margin-top);
            margin-bottom: var(--p-margin-bottom);
        }

        a:not(.embed-node *) {
            display: initial;
            text-decoration: var(--a-underline);
            font-size: var(--a-fontSize);
            font-family: var(--a-fontFamily);
            font-weight: var(--a-fontWeight);
            text-align: var(--a-textAlign);
            color: var(--a-color);
            line-height: var(--a-lineHeight);
            // Le clic seul place le curseur : la main seulement avec ⌘ (cf. extensions/LinkOpenCursor)
            cursor: inherit;
        }

        &.-link-open a:not(.embed-node *) {
            cursor: pointer;
        }


        .mention {
            border: var(--mention-borderSize) solid var(--mention-color);
            border-radius: var(--mention-border-radius);
            padding: 0.1rem 0.3rem;
            box-decoration-break: clone;
            cursor: pointer;
            font-size: var(--mention-fontSize);
            font-family: var(--mention-fontFamily);
            font-weight: var(--mention-fontSize);
            color: var(--mention-color);
        }

        table:not(.embed-node *) {
            border-collapse: collapse;
            margin: 0;
            overflow: hidden;
            display: table;
            width: 100%;
            /* Indispensable pour que les largeurs de colonnes mémorisées
               (attribut colwidth du contenu) soient réellement appliquées */
            table-layout: fixed;

            td,
            th {
                text-align: left;
                border: var(--table-border-width) solid var(--table-border-color);
                box-sizing: border-box;
                min-width: 1em;
                padding: var(--table-cell-padding-y) var(--table-cell-padding-x);
                position: relative;
                vertical-align: top;

                >* {
                    margin-bottom: 0;
                }
            }

            th {
                color: var(--table-header-color);
                font-style: normal;
                font-weight: 500;
                font-size: 15px;
                line-height: 18px;
                letter-spacing: -0.08px;
                background-color: var(--table-header-bg-color);
            }

            td {
                background-color: var(--table-pair-cell-bg-color);
                color: var(--table-cell-color);
            }

            tr:nth-child(odd) td {
                background-color: var(--table-odd-cell-bg-color);
            }

            /*
            .selectedCell:after {
                background: blue;
                content: '';
                left: 0;
                right: 0;
                top: 0;
                bottom: 0;
                pointer-events: none;
                position: absolute;
                z-index: 2;
            }
                */

            /* Poignée de redimensionnement : ProseMirror ne la pose que
               lorsque le pointeur approche du bord d'une colonne */
            .column-resize-handle {
                background-color: var(--table-handle-color);
                bottom: -1px;
                pointer-events: none;
                position: absolute;
                right: -2px;
                top: 0;
                width: 3px;
                border-radius: 2px;
                z-index: 3;
            }

            .selectedCell:after {
                background: var(--table-handle-color);
                opacity: 0.12;
                content: '';
                inset: 0;
                pointer-events: none;
                position: absolute;
                z-index: 2;
            }
        }

        .tableWrapper {
            margin: 1.5rem 0;
            overflow-x: auto;
        }

        &.resize-cursor {
            cursor: ew-resize;
            cursor: col-resize;
        }

        blockquote:not(.embed-node *) {
            color: var(--blockquote-color);
            border-left: 0.2rem solid var(--blockquote-border-color);
            margin: 1rem 0;
            padding: 0.25rem 0 0.25rem 1rem;
            margin-top: var(--blockquote-margin-top);
            margin-bottom: var(--blockquote-margin-bottom);
        }

        pre:not(.embed-node *) {
            background: var(--code-bg-color);
            color: var(--code-color);
            font-family: 'JetBrainsMono', monospace;
            padding: var(--code-padding-y) var(--code-padding-x);
            border-radius: var(--code-border-radius);

            code {
                color: inherit;
                padding: 0;
                background: none;
                font-size: var(--code-font-size);
            }
        }

        img:not(.embed-node *) {
            max-width: var(--img-max-width);
            max-height: var(--img-max-height);
        }

        ul[data-type='taskList']:not(.embed-node *) {
            list-style: none;
            padding: 0;

            p {
                margin: 0;
            }

            li {
                display: flex;

                >label {
                    flex: 0 0 auto;
                    margin-right: var(--ww-spacing-01);
                    user-select: none;
                }

                >div {
                    flex: 1 1 auto;
                }

                ul li,
                ol li {
                    display: list-item;
                }

                ul[data-type='taskList']>li {
                    display: flex;
                }

                input[type='checkbox'] {
                    cursor: pointer;
                    accent-color: var(--checkbox-color);
                }
            }
        }
    }

    &.-readonly .ProseMirror {
        cursor: inherit;
    }

    // Liens façon Markdown (linkEditing = inline, cf. extensions/LinkReveal) :
    // `[`, `](url)` et ⌘ discrets, dans le gris des textes secondaires
    .ww-link-reveal__mark,
    .ww-link-reveal__url {
        font: inherit;
        color: var(--ww-link-reveal-color, #61656d);
    }
    .ww-link-reveal__mark {
        opacity: 0.7;
        user-select: none;
    }
    // L'adresse a l'allure du lien : sa couleur, souligné
    .ww-link-reveal__url {
        color: var(--a-color, #2563eb);
        text-decoration: underline;
        word-break: break-all;
        &.-editable {
            cursor: text;
        }
        // Modification de l'adresse : un champ sans cadre, à l'allure de l'adresse
        &.-editing {
            display: inline-block;
            vertical-align: top;
            max-width: 100%;
            margin: 0;
            padding: 0;
            border: none;
            outline: none;
            background: transparent;
            resize: none;
            overflow: hidden;
            line-height: inherit;
            cursor: text;
            &::placeholder {
                color: inherit;
                opacity: 0.5;
            }
        }
        &.-invalid {
            color: #b42318;
        }
    }

    // Style pour les liens sécurisés
    .safe-link {
        cursor: default !important;
        position: relative;
        
        &:hover {
            cursor: text !important;
            
            &::after {
                content: attr(data-tooltip);
                position: absolute;
                bottom: 100%;
                left: 50%;
                transform: translateX(-50%);
                background: var(--tooltip-background-color);
                color: var(--tooltip-color);
                padding: 4px 8px;
                border-radius: 4px;
                font-size: var(--tooltip-font-size);
                white-space: nowrap;
                z-index: 1000;
                pointer-events: none;
            }
        }
    }

    /* Sélection de l'agent (AgentSelection) : les passages qu'il montre ou
       remplace, sur un fond translucide de sa couleur avec un trait dessous.
       Pas de caret */
    .ww-agent-selection {
        --ww-agent-selection-tint: var(--ww-agent-selection-color, #7611fa);
        background-color: color-mix(in srgb, var(--ww-agent-selection-tint) 25%, transparent);
        box-shadow: inset 0 -2px 0 color-mix(in srgb, var(--ww-agent-selection-tint) 70%, transparent);
        border-radius: 2px;
        transition: background-color 0.2s ease;
    }

    /* Rédaction en direct (AgentReveal) : texte pas encore dévoilé, encre
       fraîche (même fondu que TextSuggestion), caret de Brispr */
    .brispr-pending {
        display: none !important;
    }

    /* Bloc en attente (apparition d'un coup) : sa place est gardée */
    .brispr-held {
        visibility: hidden;
    }

    .brispr-ink {
        animation: brispr-ink 1s ease-out;

        &.-direct {
            --brispr-ink: var(--brispr-direct-ink);
        }
    }

    /* Seule la barre pulse : l'étiquette reste pleine. La barre est un
       pseudo-élément posé sur la bordure (transparente, elle garde la place)
       dont seule l'opacité s'anime : le compositeur s'en charge, sans
       repeindre le texte à chaque image */
    .brispr-caret {
        position: relative;
        border-left: 2px solid transparent;
        margin-left: -1px;
        margin-right: -1px;
        pointer-events: none;
        width: 0;
        z-index: 99;

        &::before {
            content: '';
            position: absolute;
            top: 0;
            bottom: 0;
            left: -2px;
            width: 2px;
            background-color: var(--brispr-color);
            animation: brispr-caret-pulse 1s ease-in-out infinite;
        }
    }

    .brispr-caret__label {
        position: absolute;
        top: -1.8em;
        left: -2px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background-color: var(--brispr-color);
        font-size: 12px;
        font-style: normal;
        font-weight: 600;
        line-height: normal;
        user-select: none;
        color: #fff;
        padding: 2px 6px;
        border-radius: 3px 3px 3px 0;
        white-space: nowrap;
        pointer-events: none;
        z-index: 100;
    }

    .brispr-caret__icon {
        display: inline-flex;
        width: 12px;
        height: 12px;

        &:empty {
            display: none;
        }

        img.-white {
            filter: brightness(0) invert(1);
        }

        svg,
        img {
            display: block;
            width: 100%;
            height: 100%;
        }

        img {
            border-radius: 3px;
            object-fit: contain;
        }
    }

    /* Styles des curseurs de collaboration */
    /* Souris des collaborateurs (MousePresence) : par-dessus le texte, sans capter la souris */
    .ww-mouse-presence {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: visible;
        z-index: 101;
    }

    // Même style que les curseurs du canevas d'Image : flèche bordée de blanc avec
    // une ombre, nom dans une pastille ronde
    .ww-mouse-presence__pointer {
        position: absolute;
        top: 0;
        left: 0;
        transition: transform 80ms linear;
        will-change: transform;

        svg {
            display: block;
            filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.25));
        }
    }

    .ww-mouse-presence__name {
        position: absolute;
        left: 14px;
        top: 16px;
        padding: 2px 7px;
        border-radius: 999px;
        color: #fff;
        font: 500 11px/16px system-ui, sans-serif;
        white-space: nowrap;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
        user-select: none;
    }

    .collaboration-cursor__caret {
        position: relative;
        border-left: 2px solid;
        border-right: none;
        margin-left: -1px;
        margin-right: -1px;
        pointer-events: none;
        word-break: normal;
        width: 0;
        z-index: 99;
    }
    

    .collaboration-cursor__label {
        position: absolute;
        top: -1.8em;
        left: -2px;
        font-size: 12px;
        font-style: normal;
        font-weight: 600;
        line-height: normal;
        user-select: none;
        color: #fff;
        padding: 2px 6px;
        border-radius: 3px 3px 3px 0;
        white-space: nowrap;
        pointer-events: none;
        transition: top 0.2s ease, left 0.2s ease, right 0.2s ease, border-radius 0.2s ease;
        z-index: 100;
    }
}

/* ===== Aperçu de version — bulle d'attribution au survol =====
   Bulle CSS instantanée (le title natif est peu fiable dans l'éditeur). */
.ww-rich-text .ProseMirror ychange {
    border-radius: 2px;
}

.ww-rich-text .ProseMirror ychange[data-ychange-label] {
    position: relative;
}

.ww-rich-text .ProseMirror ychange[data-ychange-label]:hover::after,
.ww-rich-text .ProseMirror [data-ychange-type][data-ychange-label]:not(:has(ychange)):hover::after {
    content: attr(data-ychange-label);
    position: absolute;
    top: -1.9em;
    left: 0;
    /* Le conteneur est le span inline du texte modifié : sans largeur
       explicite, la bulle serait bornée à sa largeur */
    width: max-content;
    max-width: none;
    background: #1f2937;
    color: #fff;
    font-size: 12px;
    font-style: normal;
    font-weight: 600;
    line-height: normal;
    text-decoration: none;
    padding: 2px 6px;
    border-radius: 3px 3px 3px 0;
    white-space: nowrap;
    pointer-events: none;
    z-index: 100;
}

.ww-rich-text .ProseMirror [data-ychange-type][data-ychange-label] {
    position: relative;
}

/* Élément dans la moitié droite : bulle ancrée à droite, déployée vers la gauche */
.ww-rich-text .ProseMirror [data-ychange-label][data-ychange-align='right']:hover::after {
    left: auto;
    right: 0;
    border-radius: 3px 3px 0 3px;
}

/* ===== En-tête =====
   Sans en-tête, les deux enveloppes s'effacent : menu, indicateur et texte
   restent des enfants directs de la colonne, comme avant. Avec, l'enveloppe
   devient la zone qui défile (le texte ne défile plus lui-même) et le menu
   colle en haut une fois l'en-tête passé. */
.ww-rich-text__scroll,
.ww-rich-text__sticky {
    display: contents;
}

.ww-rich-text__scroll.-header {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    /* Défilement vertical seulement : ce qui déborde sur le côté (menu trop
       large…) ne doit pas élargir la zone qui défile */
    overflow-x: hidden;
    overflow-y: auto;
    /* Les éléments en absolu du texte défilent avec lui */
    position: relative;

    > .ww-rich-text__header {
        flex-shrink: 0;

        /* Même colonne que le texte : marges de l'éditeur, largeur max
           centrée (calcul identique au padding de .ProseMirror) */
        &.-aligned {
            padding-right: max(var(--editor-padding-right, 12px), calc((100% - var(--editor-max-width, 100%)) / 2));
            padding-left: max(var(--editor-padding-left, 12px), calc((100% - var(--editor-max-width, 100%)) / 2));
        }
    }

    > .ww-rich-text__sticky {
        display: block;
        flex-shrink: 0;
        position: sticky;
        top: 0;
        z-index: 10;
    }

    /* Sélecteurs enfants : un rich text posé dans l'en-tête garde les siens */

    /* Collé avec le menu : l'indicateur n'a plus à coller de lui-même */
    > .ww-rich-text__sticky > .ww-rich-text__outline {
        position: relative;
    }

    /* La marge sous le menu laisserait voir le texte défiler entre les deux */
    > .ww-rich-text__sticky > .ww-rich-text__menu-slot > .ww-rich-text__menu {
        margin-bottom: 0;
    }

    > .ww-rich-text__input > .ProseMirror {
        height: auto;
        overflow: visible;
        /* Plus défilant, le texte retrouverait la largeur minimale de son
           contenu (tableau large…) et déborderait au lieu de s'y adapter */
        min-width: 0;
    }
}

/* ===== État vide (useEmptyLayout) =====
   Rendu dans la racine d'editor-content, par-dessus le texte : centré, il
   laisse passer les clics vers le texte hors de ses éléments. Au-dessus du
   voile de l'éditeur WeWeb (.editing, z-index 1) pour qu'on y sélectionne
   ses éléments. Le placeholder natif s'efface tant qu'il est affiché. */
.ww-rich-text__input.-empty-layout {
    position: relative;

    > .ProseMirror p.is-editor-empty:first-child::before {
        content: none;
    }
}

.ww-rich-text__empty {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--editor-padding-top, 12px) var(--editor-padding-right, 12px) var(--editor-padding-bottom, 12px)
        var(--editor-padding-left, 12px);
    box-sizing: border-box;
    pointer-events: none;
}

.ww-rich-text__empty-content {
    max-width: 100%;
    max-height: 100%;
    pointer-events: auto;
}

/* ===== Menu en bas (menuPosition: bottom) =====
   Même DOM, autre ordre : l'indicateur de section reste en haut, le texte au
   milieu, le menu en bas. Avec en-tête (zone qui défile), le menu colle au
   bas de ce qui défile, au-dessus de la zone sûre de l'écran */
.ww-rich-text__scroll.-menu-bottom {
    > .ww-rich-text__sticky > .ww-rich-text__outline {
        order: 1;
    }

    > .ww-rich-text__input {
        order: 2;
    }

    > .ww-rich-text__sticky > .ww-rich-text__menu-slot {
        order: 3;
    }

    &.-header > .ww-rich-text__sticky {
        display: contents;
    }

    &.-header > .ww-rich-text__sticky > .ww-rich-text__outline {
        position: sticky;
        top: 0;
        z-index: 10;
    }

    &.-header > .ww-rich-text__sticky > .ww-rich-text__menu-slot {
        position: sticky;
        bottom: 0;
        z-index: 10;
        padding-bottom: env(safe-area-inset-bottom, 0px);

        > .ww-rich-text__menu {
            margin-top: 0;
            margin-bottom: 0;
        }
    }
}

/* ===== Mode historique =====
   Le plugin ne touche jamais au menu : sa visibilité pendant l'historique
   est pilotée par l'utilisateur (binding sur isVersionPreview). La frise
   apparaît par-dessus le slot, ou dans le conteneur externe (teleport). */
.ww-rich-text {
    position: relative;
}

.ww-rich-text__menu-slot {
    position: relative;
}

/* Menu centré sur l'axe de la colonne de texte : à sa largeur naturelle, il
   peut déborder de la colonne des deux côtés, sans dépasser l'éditeur (au-delà,
   il défile). Les marges de colonne inégales décalent le centre d'autant. */
.ww-rich-text__menu-slot.-centered {
    --column-left: max(var(--editor-padding-left, 12px), calc((100% - var(--editor-max-width, 100%)) / 2));
    --column-right: max(var(--editor-padding-right, 12px), calc((100% - var(--editor-max-width, 100%)) / 2));
    display: flex;
    justify-content: center;
    padding-left: max(0px, calc(var(--column-left) - var(--column-right)));
    padding-right: max(0px, calc(var(--column-right) - var(--column-left)));

    > .ww-rich-text__menu {
        min-width: 0;
        max-width: 100%;
    }
}

/* Sans menu du tout, réserver la place de la frise en mode historique
   (seulement si la frise est bien dans le slot, pas téléportée ailleurs) */
.ww-rich-text__menu-slot.-history:not(:has(.ww-rich-text__menu)):has(.ww-rich-text__menu-timeline) {
    min-height: 52px;
}

.ww-rich-text__menu-timeline {
    position: absolute;
    inset: 0;
    opacity: 0;
    transform: translateY(4px);
    pointer-events: none;
    transition: opacity 0.25s ease, transform 0.25s ease;
    z-index: 5;
}

.ww-rich-text__menu-slot.-history .ww-rich-text__menu-timeline {
    opacity: 1;
    transform: none;
    pointer-events: auto;
}

/* Frise téléportée dans un conteneur de la page : positionnement normal,
   elle épouse la boîte de l'utilisateur et laisse transparaître son style */
.ww-rich-text__menu-timeline.-teleported {
    position: relative;
    inset: auto;
    opacity: 1;
    transform: none;
    pointer-events: auto;
    width: 100%;
    height: 100%;
    min-height: 44px;
    background: transparent;
    z-index: auto;
}


/* ===== Overlay de chargement d'une époque archivée ===== */
.ww-rich-text__epoch-overlay {
    position: absolute;
    inset: 0;
    background: rgba(255, 255, 255, 0.75);
    backdrop-filter: blur(2px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 50;
}

.ww-rich-text__epoch-overlay-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    background: #fff;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 20px 28px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.ww-rich-text__epoch-overlay-btn {
    background: var(--primary-color, #007bff);
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 8px 16px;
    font-weight: 600;
    cursor: pointer;
}

.ww-rich-text__epoch-overlay-cancel {
    background: none;
    border: none;
    color: #6b7280;
    cursor: pointer;
    font-size: 12px;
}

.ww-rich-text__epoch-spinner {
    width: 28px;
    height: 28px;
    border: 3px solid #e5e7eb;
    border-top-color: var(--primary-color, #007bff);
    border-radius: 50%;
    animation: ww-epoch-spin 0.8s linear infinite;
}

@keyframes ww-epoch-spin {
    to {
        transform: rotate(360deg);
    }
}

/* Déplacement d'une ligne/colonne ou d'un bloc : curseur cohérent sur
   toute la page et pas de sélection de texte parasite pendant le glisser */
body.ww-rich-text-table-dragging,
body.ww-rich-text-table-dragging *,
body.ww-rich-text-block-dragging,
body.ww-rich-text-block-dragging * {
    cursor: grabbing !important;
    user-select: none !important;
}

@keyframes brispr-ink {
    0% {
        opacity: 0;
        background-color: var(--brispr-ink);
    }
    20% {
        opacity: 1;
    }
    100% {
        background-color: transparent;
    }
}

@keyframes brispr-caret-pulse {
    50% {
        opacity: 0.35;
    }
}
</style>