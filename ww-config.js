function showObjectPropertyPath(basePropertyKey, { content, boundProps }) {
    return (
        boundProps[basePropertyKey] &&
        content[basePropertyKey] &&
        typeof wwLib.wwUtils.getDataFromCollection(content[basePropertyKey])[0] === 'object'
    );
}
function getObjectPropertyPathOptions(basePropertyKey, { content }) {
    const data = wwLib.wwUtils.getDataFromCollection(content[basePropertyKey]);
    if (!data.length || typeof data[0] !== 'object') {
        return null;
    }

    return { object: data[0] };
}

import { textOptions } from './src/settings';

// Modes de correspondance des mots-clés SEO (voir findKeywordMatches)
const MATCHING_OPTIONS = [
    { value: 'exact', label: { en: 'Exact phrase', fr: 'Expression exacte' } },
    {
        value: 'stopWords',
        label: { en: 'Small words ignored (the, of…), same order', fr: 'Petits mots ignorés (de, la, des…), ordre conservé' },
    },
    {
        value: 'anyOrder',
        label: { en: 'All words in one sentence, any order', fr: 'Tous les mots dans une même phrase, n’importe quel ordre' },
    },
];

export default {
    editor: {
        label: {
            en: 'Rich text',
        },
        navigator: {
            groups: ['Header', 'Menu', 'Image', 'Embed', 'Drop', 'Link'],
        },
        customStylePropertiesOrder: [
            'showHeader',
            'headerAlignText',
            'customMenu',
            'menuWidth',
            'menuWidthStuck',
            'centerMenu',
            'menuPosition',
            'menuColor',
            'editorPadding',
            'editorMaxWidth',
            ['outlineIndicatorColor', 'outlineIndicatorBgColor'],
            ['dropGhostColor', 'dropGhostHeight'],
            [
                'selectedTag',
                'h1',
                'h2',
                'h3',
                'h4',
                'h5',
                'h6',
                'p',
                'mention',
                'a',
                'blockquote',
                'code',
                'img',
                'checkbox',
                'table',
            ],
        ],
        customSettingsPropertiesOrder: [
            'enableCollaboration',
            'collaborationInfobox',
            [
                'collabProtocol',
                'collabBridge',
                'websocketUrl',
                'documentId',
                'authToken',
                'userName',
                'userId',
                'userColor',
                'autoConnect',
                'saveMode',
                'saveDebounce',
                'maxConnectionAttempts',
                'showMousePresence',
                'commentRail',
            ],
            'versionsInfobox',
            [
                'showVersionTimeline',
                'showVersionHistory',
                'versionDiffColorMode',
                'versionDiffAuthors',
                'versionDiffRail',
                'timelineContainerSelector',
                'timelineSelectedColor',
                'epochLoadButtonText',
            ],
            'agentInfobox',
            ['agentColor', 'agentIcon', 'agentWritingSpeed', 'agentRevealMode', 'agentFollow', 'agentLingerDelay'],
            'formInfobox',
            ['fieldName', 'customValidation', 'validation'],
            'readonly',
            'editable',
            'enableSpellcheck',
            'hideMenu',
            'wrapMenu',
            'initialValue',
            'output',
            'placeholder',
            ['useEmptyLayout', 'forceEmptyLayoutDisplay'],
            'debounce',
            'debounceDelay',
            'autofocus',
            ['useImageTemplates', 'useImageLayout'],
            ['useEmbedTemplates', 'useEmbeds'],
            ['dragDropTitle', 'enableDragDrop', 'useDropGhostLayout', 'dragDropInfobox'],
            ['useLinkTemplates', 'linkEditing', 'useLinkLayoutPopover', 'forceLinkPopoverDisplay', 'seoSiteDomain'],
            'mentionInfobox',
            [
                'enableMention',
                'mentionChar',
                'mentionAllowSpaces',
                'mentionListLength',
                'mentionList',
                'mentionIdPath',
                'mentionLabelPath',
            ],
            [
                'parameterTitle',
                'parameterTextType',
                'parameterBold',
                'parameterItalic',
                'parameterUnderline',
                'parameterStrike',
                'parameterAlignLeft',
                'parameterAlignCenter',
                'parameterAlignRight',
                'parameterAlignJustify',
                'parameterTextColor',
                'parameterBulletList',
                'parameterOrderedList',
                'parameterTaskList',
                'parameterTable',
                'parameterTableTools',
                'parameterLink',
                'parameterImage',
                'parameterCodeBlock',
                'parameterQuote',
                'parameterUndo',
                'parameterRedo',
            ],
            [
                'aiMenuSection',
                'enableAiMenu',
                'parameterAiMenuVariant',
                'parameterAiMenuTitleGeneral',
                'parameterAiMenu',
                'parameterAiMenuReadOnly',
                'parameterAiMenuForceDisplay',
                'parameterAiMenuPrimaryColor',
                'parameterMagicMenuButtonColor',
                'parameterMagicMenuShowTypeLabel',
                'parameterMagicMenuDefaultTypeIndex',
                'parameterMagicMenuShowTypesOnFocus',
                'parameterAiMenuTitlePlaceholders',
                'parameterAiMenuPlaceholders',
                'parameterAiMenuCustomTypes',
            ],
            'outlineInfobox',
            ['enableOutline', 'outlineLevels', 'outlineOffset', 'outlineIndicator'],
            'seoInfobox',
            [
                'enableSeoAnalysis',
                'seoKeyword',
                'seoKeywordSynonyms',
                'seoKeywordMatching',
                'seoSecondaryKeywords',
                'seoSecondaryKeywordsMatching',
                'seoTitle',
                'seoMetaTitle',
                'seoMetaDescription',
                'seoLang',
                'seoUiLang',
                'seoExpectH1',
                'seoHighlightColor',
                'seoRail',
                'seoWordLists',
            ],
            'geoInfobox',
            ['enableGeoAnalysis', 'geoQuestions', 'geoEvergreen', 'geoWordLists'],
        ],
    },
    options: {
        displayAllowedValues: ['flex', 'inline-flex'],
    },
    triggerEvents: [
        { name: 'change', label: { en: 'On change' }, event: { value: '' } },
        { name: 'initValueChange', label: { en: 'On init value change' }, event: { value: '' } },
        { name: 'mention:click', label: { en: 'On mention click' }, event: { mention: { id: '', label: '' } } },
        { name: 'focus', label: { en: 'On focus' }, event: { value: '' } },
        { name: 'blur', label: { en: 'On blur' }, event: { value: '' } },
        {
            name: 'seo:change',
            label: { en: 'On SEO score change', fr: 'Au changement du score SEO' },
            event: { score: 0, grade: '', scores: {} },
        },
        {
            name: 'geo:change',
            label: { en: 'On GEO score change', fr: 'Au changement du score GEO' },
            event: { score: 0, grade: '', scores: {} },
        },
        {
            name: 'heading:change',
            label: { en: 'On visible heading change', fr: 'Au changement de section visible' },
            event: { id: '', index: 0, level: 2, text: '', path: [] },
        },
        {
            name: 'ai-prompt',
            label: { en: 'On AI prompt' },
            event: { prompt: '', modificationType: '', action: '', selectedText: '', htmlValue: '', timestamp: '' },
        },
        {
            name: 'ai-suggestion-applied',
            label: { en: 'On AI suggestion applied' },
            event: {
                response: '',
                formattedResponse: '',
                modificationType: '',
                action: '',
                selectedText: '',
                selectionRange: '',
                htmlValue: '',
                timestamp: '',
                position: '',
            },
        },
        // Collaboration events
        {
            name: 'collab:connected',
            label: { en: 'On connected to collaboration server', fr: 'Connecté au serveur de collaboration' },
            event: {
                documentId: '',
                timestamp: '',
                connectionId: '',
            },
        },
        {
            name: 'collab:disconnected',
            label: { en: 'On disconnected from collaboration server', fr: 'Déconnecté du serveur de collaboration' },
            event: {
                documentId: '',
                timestamp: '',
                reason: '',
            },
        },
        {
            name: 'collab:synced',
            label: { en: 'On document synced', fr: 'Document synchronisé' },
            event: {
                documentId: '',
                timestamp: '',
                state: 'synced',
            },
        },
        {
            name: 'collab:syncing',
            label: { en: 'On document syncing', fr: 'Document en cours de synchronisation' },
            event: {
                documentId: '',
                timestamp: '',
                state: 'syncing',
            },
        },
        {
            name: 'collab:error',
            label: { en: 'On collaboration error', fr: 'Erreur de collaboration' },
            event: {
                error: '',
                message: '',
                timestamp: '',
            },
        },
        {
            name: 'collab:awareness-update',
            label: { en: 'On awareness update (users)', fr: 'Mise à jour des utilisateurs' },
            event: {
                users: [],
                count: 0,
                timestamp: '',
            },
        },
        {
            name: 'collab:saving',
            label: { en: 'On document saving', fr: 'Document en cours de sauvegarde' },
            event: {
                timestamp: '',
                saveId: '',
            },
        },
        {
            name: 'collab:saved',
            label: { en: 'On document saved', fr: 'Document sauvegardé' },
            event: {
                timestamp: '',
                saveId: '',
            },
        },
        {
            name: 'collab:version-created',
            label: { en: 'On version created', fr: 'Version créée' },
            event: {
                created: true,
                versionNumber: 0,
                label: '',
                error: '',
                timestamp: '',
            },
        },
        {
            name: 'collab:content-replaced',
            label: { en: 'On content replaced by server', fr: 'Contenu remplacé par le serveur' },
            event: {
                documentName: '',
                timestamp: '',
            },
        },
        {
            name: 'collab:stale-epoch',
            label: { en: 'On stale epoch (local state reset)', fr: 'Époque périmée (état local réinitialisé)' },
            event: {
                documentId: '',
                epoch: 0,
                timestamp: '',
            },
        },
        {
            name: 'collab:channels-update',
            label: { en: 'On server channels update (template server)', fr: 'Mise à jour des canaux du serveur (serveur du template)' },
            event: {
                channels: {},
                channel: '',
                message: null,
                timestamp: '',
            },
        },
        {
            name: 'collab:agent-writing',
            label: { en: 'On Brispr starts writing', fr: 'Brispr commence à écrire' },
            event: {
                agent: '',
                timestamp: '',
            },
        },
        {
            name: 'collab:agent-done',
            label: { en: 'On Brispr done writing (animation finished)', fr: 'Brispr a fini d’écrire (animation terminée)' },
            event: {
                agent: '',
                timestamp: '',
            },
        },
        {
            name: 'collab:follow-change',
            label: { en: 'On followed user change', fr: 'Personne suivie changée' },
            event: {
                following: '',
            },
        },
        {
            name: 'version-history:select',
            label: { en: 'On version selected in timeline', fr: 'Version sélectionnée dans la frise' },
            event: {
                id: '',
                versionNumber: 0,
                epoch: 0,
                timestamp: '',
            },
        },
        // Image Layout events
        {
            name: 'image:added',
            label: { en: 'On image added' },
            event: {
                imageId: '',
                url: '',
                alt: '',
                title: '',
            },
        },
        {
            name: 'image:updated',
            label: { en: 'On image updated' },
            event: {
                imageId: '',
                url: '',
                alt: '',
                title: '',
            },
        },
        {
            name: 'image:removed',
            label: { en: 'On image removed' },
            event: {
                imageId: '',
            },
        },
        // Link Popover events
        {
            name: 'link:opened',
            label: { en: 'On link opened' },
            event: {
                url: '',
            },
        },
        {
            name: 'link:edited',
            label: { en: 'On link edited' },
            event: {
                oldUrl: '',
                newUrl: '',
            },
        },
        {
            name: 'link:removed',
            label: { en: 'On link removed' },
            event: {
                url: '',
            },
        },
    ],
    actions: [
        { label: 'Focus Rich text', action: 'focusEditor' },
        {
            label: 'Set Link',
            action: 'setLink',
            args: [
                {
                    name: 'URL',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Set Image',
            action: 'setImage',
            args: [
                {
                    name: 'Source',
                    type: 'Text',
                },
                {
                    name: 'Alt',
                    type: 'Text',
                },
                {
                    name: 'Title',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Set Tag',
            action: 'setTag',
            args: [
                {
                    name: 'Tag',
                    type: 'select',
                    options: [
                        { value: 0, label: { en: 'p' } },
                        { value: 1, label: { en: 'h1' } },
                        { value: 2, label: { en: 'h2' } },
                        { value: 3, label: { en: 'h3' } },
                        { value: 4, label: { en: 'h4' } },
                        { value: 5, label: { en: 'h5' } },
                        { value: 6, label: { en: 'h6' } },
                    ],
                },
            ],
        },
        { label: 'Toggle Bold', action: 'toggleBold' },
        { label: 'Toggle Italic', action: 'toggleItalic' },
        { label: 'Toggle Underline', action: 'toggleUnderline' },
        { label: 'Toggle Strike', action: 'toggleStrike' },
        {
            label: 'Set Text Align',
            action: 'setTextAlign',
            args: [
                {
                    name: 'Alignment',
                    type: 'select',
                    options: [
                        { value: 'left', label: { en: 'left' } },
                        { value: 'center', label: { en: 'center' } },
                        { value: 'right', label: { en: 'right' } },
                        { value: 'justify', label: { en: 'justify' } },
                    ],
                },
            ],
        },
        {
            label: 'Set Color',
            action: 'setColor',
            args: [
                {
                    name: 'Color',
                    type: 'color',
                },
            ],
        },
        { label: 'Toggle Bullet List', action: 'toggleBulletList' },
        { label: 'Toggle Ordered List', action: 'toggleOrderedList' },
        { label: 'Toggle Check List', action: 'toggleTaskList' },
        { label: 'Toggle Code Block', action: 'toggleCodeBlock' },
        { label: 'Toggle Blockquote', action: 'toggleBlockquote' },
        { label: 'Undo', action: 'undo' },
        { label: 'Redo', action: 'redo' },
        // Table
        {
            label: 'Insert Table',
            action: 'insertTable',
        },
        {
            label: 'Insert Row',
            action: 'insertRow',
            args: [
                {
                    name: 'Position',
                    type: 'select',
                    options: [
                        { value: 'before', label: { en: 'Before' } },
                        { value: 'after', label: { en: 'After' } },
                    ],
                },
            ],
        },
        {
            label: 'Insert Column',
            action: 'insertColumn',
            args: [
                {
                    name: 'Position',
                    type: 'select',
                    options: [
                        { value: 'before', label: { en: 'Before' } },
                        { value: 'after', label: { en: 'After' } },
                    ],
                },
            ],
        },
        {
            label: 'Delete Row',
            action: 'deleteRow',
        },
        {
            label: 'Delete Column',
            action: 'deleteColumn',
        },
        {
            label: 'Delete Table',
            action: 'deleteTable',
        },
        {
            label: 'Open AI Menu',
            action: 'openAiMenu',
            args: [
                {
                    name: 'Default type key (optional)',
                    type: 'Text',
                    options: {
                        bindable: true,
                    },
                    description:
                        'Optional: Specify a modification type key to open the AI menu with. Leave empty to open the menu without a preselected type.',
                },
            ],
        },
        {
            label: 'Set AI Response',
            action: 'setResponse',
            args: [
                {
                    name: 'Response',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Get and Clear Changes',
            action: 'getAndClearChanges',
            returnType: 'Array',
        },
        {
            label: 'Clear Changes',
            action: 'clearChanges',
        },
        // Collaboration actions
        {
            label: { en: 'Collab: Connect to collaboration', fr: 'Collab: Connecter à la collaboration' },
            action: 'connectCollaboration',
        },
        {
            label: { en: 'Collab: Attempt connection', fr: 'Collab: Tenter la connexion' },
            action: 'attemptConnection',
        },
        {
            label: { en: 'Collab: Disconnect from collaboration', fr: 'Collab: Déconnecter de la collaboration' },
            action: 'disconnectCollaboration',
        },
        {
            label: { en: 'Collab: Force sync', fr: 'Collab: Forcer la synchronisation' },
            action: 'forceSync',
        },
        {
            label: { en: 'Collab: Get connection status', fr: 'Collab: Obtenir le statut de connexion' },
            action: 'getConnectionStatus',
        },
        {
            label: { en: 'Collab: Reload document', fr: 'Collab: Recharger le document' },
            action: 'reloadCollaboration',
        },
        {
            label: { en: 'Collab: Save document', fr: 'Collab: Sauvegarder le document' },
            action: 'saveDocument',
            args: [
                {
                    name: 'Save ID',
                    type: 'Text',
                    optional: true,
                    options: {
                        bindable: true,
                    },
                },
            ],
        },
        {
            label: { en: 'Collab: Follow a user (toggle)', fr: 'Collab: Suivre quelqu’un (bascule)' },
            action: 'followUser',
            args: [
                {
                    name: "User id (collaborationStatus.users[].id), or 'agent'",
                    type: 'Text',
                    options: {
                        bindable: true,
                    },
                },
            ],
        },
        {
            label: { en: 'Collab: Stop following', fr: 'Collab: Arrêter de suivre' },
            action: 'stopFollowing',
        },
        {
            label: { en: 'Collab: Create version', fr: 'Collab: Créer une version' },
            action: 'createVersion',
            args: [
                {
                    name: 'Label',
                    type: 'Text',
                    optional: true,
                    options: {
                        bindable: true,
                    },
                },
            ],
        },
        {
            label: { en: 'Collab: Show version compare', fr: 'Collab: Comparer des versions' },
            action: 'showVersionCompare',
            args: [
                {
                    name: 'Version id or snapshot (newer state, empty = current)',
                    type: 'Text',
                    optional: true,
                    options: {
                        bindable: true,
                    },
                },
                {
                    name: 'Previous version id or snapshot (empty = previous version)',
                    type: 'Text',
                    optional: true,
                    options: {
                        bindable: true,
                    },
                },
            ],
        },
        {
            label: { en: 'Collab: Show archive version compare', fr: 'Collab: Comparer des versions archivées' },
            action: 'showArchiveVersionCompare',
            args: [
                {
                    name: 'Epoch binary (ydoc_epochs.binary_data)',
                    type: 'Text',
                    options: {
                        bindable: true,
                    },
                },
                {
                    name: 'Snapshot (newer state, empty = end of epoch)',
                    type: 'Text',
                    optional: true,
                    options: {
                        bindable: true,
                    },
                },
                {
                    name: 'Previous snapshot (reference state)',
                    type: 'Text',
                    optional: true,
                    options: {
                        bindable: true,
                    },
                },
            ],
        },
        {
            label: { en: 'Collab: Hide version preview', fr: 'Collab: Quitter l’aperçu de version' },
            action: 'hideVersionPreview',
        },
        // Commentaires du wrapper de collaboration (posé dans un ww-collab-wrapper)
        {
            label: { en: 'Collab: Comment selection', fr: 'Collab : Commenter la sélection' },
            action: 'commentSelection',
            returnType: 'Boolean',
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    "Ouvre un commentaire à poser sur le passage sélectionné (même chose que ⌘⌥M) : le wrapper de collaboration dans lequel l'éditeur est posé l'affiche, le passage est surligné et le commentaire le suit quand son bloc est déplacé. Rend false sans sélection, hors d'un wrapper, ou si l'utilisateur ne peut pas commenter.",
            },
            /* wwEditor:end */
        },
        // Blocs embarqués (useEmbeds)
        {
            label: 'Insert Embed',
            action: 'insertEmbed',
            args: [
                { name: 'Type', type: 'Text' },
                { name: 'Data (object or JSON text)', type: 'Text', optional: true },
                { name: 'Inline', type: 'OnOff', optional: true },
            ],
            returnType: 'String', // L'identifiant du bloc posé
        },
        {
            label: 'Update Embed',
            action: 'updateEmbed',
            args: [
                { name: 'Embed ID', type: 'Text' },
                { name: 'Data (object or JSON text)', type: 'Text', optional: true },
                { name: 'Type', type: 'Text', optional: true },
            ],
        },
        {
            label: 'Remove Embed',
            action: 'removeEmbed',
            args: [{ name: 'Embed ID', type: 'Text' }],
        },
        {
            label: 'Get Embeds',
            action: 'getEmbeds',
            returnType: 'Array', // [{ id, type, data, inline }]
        },
        // Image Layout actions
        {
            label: 'Insert Empty Image',
            action: 'insertEmptyImage',
            args: [
                {
                    name: 'Caption',
                    type: 'Text',
                    optional: true,
                },
                {
                    name: 'Position',
                    type: 'Text',
                    optional: true,
                },
                {
                    name: 'Refresh',
                    type: 'OnOff',
                    optional: true,
                },
            ],
            returnType: 'String', // Returns the generated image ID
        },
        {
            label: 'Update Image by ID',
            action: 'updateImageById',
            args: [
                {
                    name: 'Image ID',
                    type: 'Text',
                },
                {
                    name: 'New URL',
                    type: 'Text',
                },
                {
                    name: 'Alt text',
                    type: 'Text',
                },
                {
                    name: 'Title',
                    type: 'Text',
                },
                {
                    name: 'Caption',
                    type: 'Text',
                },
                {
                    name: 'Position',
                    type: 'Text',
                },
                {
                    name: 'Refresh',
                    type: 'OnOff',
                    optional: true,
                },
            ],
        },
        {
            label: 'Get Image Data by ID',
            action: 'getImageById',
            args: [
                {
                    name: 'Image ID',
                    type: 'Text',
                },
            ],
            returnType: 'Object',
        },
        {
            label: 'Remove Image by ID',
            action: 'removeImageById',
            args: [
                {
                    name: 'Image ID',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Delete Image by ID',
            action: 'deleteImageById',
            args: [
                {
                    name: 'Image ID',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Get All Images Mapping',
            action: 'getAllImagesMapping',
            returnType: 'Object',
        },
        // Link Popover actions
        {
            label: 'Open Current Link',
            action: 'openCurrentLink',
        },
        {
            label: 'Edit Current Link',
            action: 'editCurrentLink',
            args: [
                {
                    name: 'New URL',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Remove Current Link',
            action: 'removeCurrentLink',
        },
        {
            label: 'Get Current Link URL',
            action: 'getCurrentLinkUrl',
            returnType: 'String',
        },
        {
            label: 'Close Current Link Popover',
            action: 'closeCurrentLinkPopover',
        },
        // Outline actions
        {
            label: { en: 'Scroll to heading', fr: 'Aller au titre' },
            action: 'scrollToHeading',
            args: [
                {
                    name: 'Heading (id, index or text)',
                    type: 'Text',
                    options: {
                        bindable: true,
                    },
                },
                {
                    name: 'Place cursor in the heading',
                    type: 'OnOff',
                    optional: true,
                },
            ],
            returnType: 'Boolean',
        },
        {
            label: { en: 'Scroll to next heading', fr: 'Aller au titre suivant' },
            action: 'scrollToNextHeading',
            returnType: 'Boolean',
        },
        {
            label: { en: 'Scroll to previous heading', fr: 'Aller au titre précédent' },
            action: 'scrollToPreviousHeading',
            returnType: 'Boolean',
        },
        {
            label: { en: 'Get outline', fr: 'Obtenir le sommaire' },
            action: 'getOutline',
            returnType: 'Array',
        },
        // SEO actions
        {
            label: 'Highlight SEO/GEO check',
            action: 'highlightSeoCheck',
            args: [
                {
                    name: 'Check ID',
                    type: 'Text',
                },
                {
                    name: 'Color',
                    type: 'Text',
                },
            ],
        },
        {
            label: 'Clear SEO/GEO highlight',
            action: 'clearSeoHighlight',
        },
        {
            label: 'Set frontmatter field',
            action: 'setFrontmatterField',
            args: [
                {
                    name: 'Key',
                    type: 'Text',
                },
                {
                    name: 'Value',
                    type: 'Text',
                },
            ],
        },
    ],
    properties: {
        readonly: {
            section: 'settings',
            label: {
                en: 'Read only',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
        },
        showHeader: {
            label: {
                en: 'Header',
                fr: 'En-tête',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'Adds a container above the menu. The header, the menu and the text scroll together inside the element (give it a height), and the menu sticks to the top once the header has scrolled away.',
                fr: "Ajoute un conteneur au-dessus du menu. L'en-tête, le menu et le texte défilent ensemble dans l'élément (donnez-lui une hauteur), et le menu reste collé en haut une fois l'en-tête passé.",
            },
        },
        headerAlignText: {
            label: {
                en: 'Align header with text',
                fr: "Aligner l'en-tête sur le texte",
            },
            type: 'OnOff',
            defaultValue: true,
            bindable: true,
            hidden: content => !content.showHeader,
            description: {
                en: 'The header takes the width and position of the text column (Editor padding, Text max width). Turn off for a full-width header, e.g. a cover image.',
                fr: "L'en-tête prend la largeur et la position de la colonne de texte (Editor padding, Largeur max du texte). Désactiver pour un en-tête pleine largeur, par exemple une image de couverture.",
            },
        },
        customMenu: {
            label: {
                en: 'Custom menu',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
        },
        menuWidth: {
            label: { en: 'Menu width', fr: 'Largeur du menu' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'wide', label: { en: 'Full width', fr: 'Pleine largeur' } },
                    { value: 'text', label: { en: 'Text width', fr: 'Largeur du texte' } },
                    { value: 'fit', label: { en: 'Own width, centered', fr: 'Sa propre largeur, centré' } },
                ],
            },
            defaultValue: null,
            bindable: true,
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: "'wide', 'text' or 'fit'" },
            propertyHelp: {
                tooltip:
                    "Full width (default): the whole editor. Text width: the text column, edge to edge with the aligned header (the side margins of the custom menu container are ignored). Own width, centered: the menu keeps its own width, centered on the text column; give the custom menu container an auto width.",
            },
            /* wwEditor:end */
        },
        menuWidthStuck: {
            label: { en: 'Menu width when stuck', fr: 'Largeur du menu collé en haut' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'wide', label: { en: 'Full width', fr: 'Pleine largeur' } },
                    { value: 'text', label: { en: 'Text width', fr: 'Largeur du texte' } },
                    { value: 'fit', label: { en: 'Own width, centered', fr: 'Sa propre largeur, centré' } },
                ],
            },
            defaultValue: null,
            bindable: true,
            hidden: content => !content.showHeader || content.menuPosition === 'bottom',
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: "'wide', 'text' or 'fit'" },
            propertyHelp: {
                tooltip:
                    'Width once the header has scrolled away and the menu sticks to the top. Empty: same as Menu width. The menu slides from one width to the other.',
            },
            /* wwEditor:end */
        },
        centerMenu: {
            label: {
                en: 'Center menu on text',
                fr: 'Centrer le menu sur le texte',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            // Remplacé par menuWidth : encore montré là où il sert
            hidden: content => !content.centerMenu || !!content.menuWidth,
            description: {
                en: 'Replaced by Menu width. The menu keeps its own width and is centered on the text column: it can be wider than the column, never wider than the editor. Give the custom menu container an auto width.',
                fr: "Remplacé par Largeur du menu. Le menu garde sa propre largeur et se centre sur la colonne de texte : il peut être plus large que la colonne, jamais que l'éditeur. Donnez une largeur auto au conteneur du menu personnalisé.",
            },
        },
        menuPosition: {
            label: { en: 'Menu position', fr: 'Position du menu' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'top', label: { en: 'Top', fr: 'En haut' } },
                    { value: 'bottom', label: { en: 'Bottom', fr: 'En bas' } },
                ],
            },
            defaultValue: 'top',
            bindable: true,
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: "'top' or 'bottom'" },
            propertyHelp: {
                tooltip:
                    'Top: the menu sticks to the top of the text. Bottom: it sticks to the bottom of the editor, within thumb reach (bind it to the breakpoint: bottom on mobile and tablet).',
            },
            /* wwEditor:end */
        },
        initialValue: {
            section: 'settings',
            label: {
                en: 'Init value',
            },
            type: 'Textarea',
            defaultValue: '',
            bindable: true,
            hidden: content => !!content.enableCollaboration,
        },
        output: {
            label: {
                en: 'Output',
                fr: 'Output',
            },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'html', label: { en: 'html' } },
                    { value: 'markdown', label: { en: 'markdown' } },
                ],
            },
            section: 'settings',
            defaultValue: 'html',
        },
        debounce: {
            label: { en: 'Debounce' },
            type: 'OnOff',
            section: 'settings',
            defaultValue: false,
        },
        debounceDelay: {
            type: 'Length',
            label: {
                en: 'Delay',
            },
            options: {
                unitChoices: [{ value: 'ms', label: 'ms', min: 1, max: 5000 }],
            },
            section: 'settings',
            defaultValue: '500ms',
            responsive: true,
            hidden: content => !content.debounce,
        },
        placeholder: {
            section: 'settings',
            label: {
                en: 'Placeholder',
            },
            type: 'Textarea',
            defaultValue: 'Type here...',
            bindable: true,
        },
        // --- État vide : des éléments WeWeb à la place du placeholder ---
        useEmptyLayout: {
            section: 'settings',
            label: { en: 'Empty state layout', fr: "Mise en page de l'état vide" },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'Show your own WeWeb elements (the "Empty state" container in the navigator) over the text area while the document is empty, instead of the placeholder. Hidden as soon as there is content. A click on it places the cursor in the text, except on a link, button or field inside it.',
                fr: "Affiche vos propres éléments WeWeb (le conteneur « Empty state » du navigateur) sur la zone de texte tant que le document est vide, à la place du placeholder. Masqué dès qu'il y a du contenu. Un clic dessus place le curseur dans le texte, sauf sur un lien, un bouton ou un champ qu'il contient.",
            },
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'true: shows the "Empty state" container while the document is empty (see the isEmpty variable)',
            },
            /* wwEditor:end */
        },
        forceEmptyLayoutDisplay: {
            section: 'settings',
            label: { en: 'Preview empty state', fr: "Aperçu de l'état vide" },
            type: 'OnOff',
            defaultValue: false,
            hidden: content => !content.useEmptyLayout,
            description: {
                en: 'WeWeb editor only: always show the empty state, even over text, to build it. No effect on the published app.',
                fr: "Éditeur WeWeb seulement : affiche toujours l'état vide, même sur du texte, pour le construire. Sans effet sur l'app publiée.",
            },
        },
        // --- Outline / navigation par titres (extension activable) ---
        enableOutline: {
            section: 'settings',
            label: { en: 'Headings outline', fr: 'Sommaire des titres' },
            type: 'OnOff',
            defaultValue: false,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip:
                    'Track headings: exposes an `outline` variable (the table of contents) and a `currentHeading` variable updated while scrolling, plus scroll-to-heading actions.',
            },
            /* wwEditor:end */
        },
        outlineLevels: {
            section: 'settings',
            label: { en: 'Outline: levels', fr: 'Sommaire : niveaux' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'h2', label: { en: 'H2 only', fr: 'H2 uniquement' } },
                    { value: 'h2h3', label: { en: 'H2 + H3' } },
                    { value: 'h1h2h3', label: { en: 'H1 + H2 + H3' } },
                    { value: 'all', label: { en: 'All headings', fr: 'Tous les titres' } },
                ],
            },
            defaultValue: 'h2h3',
            bindable: true,
            hidden: content => !content.enableOutline,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'Heading levels kept in the outline ("h2", "h2h3", "h1h2h3" or "all").',
            },
            /* wwEditor:end */
        },
        outlineOffset: {
            section: 'settings',
            label: { en: 'Outline: detection offset (px)', fr: 'Sommaire : décalage de détection (px)' },
            type: 'Number',
            options: {
                min: -200,
                max: 400,
                step: 1,
            },
            defaultValue: 0,
            bindable: true,
            hidden: content => !content.enableOutline,
            /* wwEditor:start */
            bindingValidation: {
                type: 'number',
                tooltip:
                    'Moves the line at which a heading becomes the visible section (and where "scroll to heading" lands it). Increase it when a fixed header covers the top of the text.',
            },
            /* wwEditor:end */
        },
        outlineIndicator: {
            section: 'settings',
            label: { en: 'Outline: show current section', fr: 'Sommaire : afficher la section courante' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableOutline,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip:
                    'Built-in breadcrumb pinned above the text showing the visible section (H2 › H3). Leave off to build your own UI from the `currentHeading` variable.',
            },
            /* wwEditor:end */
        },
        outlineIndicatorColor: {
            label: { en: 'Current section color', fr: 'Couleur de la section courante' },
            type: 'Color',
            defaultValue: 'rgba(0, 0, 0, 0.6)',
            bindable: true,
            responsive: true,
            hidden: content => !content.enableOutline || !content.outlineIndicator,
        },
        outlineIndicatorBgColor: {
            label: { en: 'Current section background', fr: 'Fond de la section courante' },
            type: 'Color',
            defaultValue: 'transparent',
            bindable: true,
            responsive: true,
            hidden: content => !content.enableOutline || !content.outlineIndicator,
        },
        // --- SEO analysis (extension activable) ---
        enableSeoAnalysis: {
            section: 'settings',
            label: { en: 'SEO analysis', fr: 'Analyse SEO' },
            type: 'OnOff',
            defaultValue: false,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'Enable the SEO analysis: exposes a `seo` variable with a global score, per-category scores and detailed checks.',
            },
            /* wwEditor:end */
        },
        seoKeyword: {
            section: 'settings',
            label: { en: 'SEO: focus keyword', fr: 'SEO : mot-clé principal' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'The main keyword the content should rank for (one per page).',
            },
            /* wwEditor:end */
        },
        seoKeywordSynonyms: {
            section: 'settings',
            label: { en: 'SEO: keyword synonyms', fr: 'SEO : synonymes du mot-clé' },
            type: 'Array',
            options: { item: { type: 'Text' } },
            defaultValue: [],
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'array',
                tooltip: 'Close variants of the focus keyword, counted as equivalent in every check. Array of strings or comma-separated string.',
            },
            /* wwEditor:end */
        },
        seoKeywordMatching: {
            section: 'settings',
            label: { en: 'SEO: focus keyword matching', fr: 'SEO : correspondance du mot-clé principal' },
            type: 'TextSelect',
            options: { options: MATCHING_OPTIONS },
            defaultValue: 'anyOrder',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip:
                    'How the focus keyword (and its synonyms) is found in the text: "exact" (the phrase as written), "stopWords" (same order, small words like "de", "la", "des" ignored: "notes frais" matches "notes de frais") or "anyOrder" (all words in one sentence, any order: "Indy synchronisation bancaire" matches "la synchronisation bancaire d\'Indy"). Case, accents and plurals are always tolerated.',
            },
            /* wwEditor:end */
        },
        seoSecondaryKeywords: {
            section: 'settings',
            label: { en: 'SEO: secondary keywords', fr: 'SEO : mots-clés secondaires' },
            type: 'Array',
            options: { item: { type: 'Text' } },
            defaultValue: [],
            bindable: true,
            hidden: content => !content.enableSeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'array',
                tooltip: 'Related keywords scored separately from the focus keyword. Array of strings or comma-separated string.',
            },
            /* wwEditor:end */
        },
        seoSecondaryKeywordsMatching: {
            section: 'settings',
            label: { en: 'SEO: secondary keywords matching', fr: 'SEO : correspondance des mots-clés secondaires' },
            type: 'TextSelect',
            options: { options: MATCHING_OPTIONS },
            defaultValue: 'exact',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip:
                    'How each secondary keyword is found in the text: "exact" (the phrase as written), "stopWords" (same order, small words like "de", "la", "des" ignored: "notes frais" matches "notes de frais") or "anyOrder" (all words in one sentence, any order: "Indy synchronisation bancaire" matches "la synchronisation bancaire d\'Indy"). Case, accents and plurals are always tolerated.',
            },
            /* wwEditor:end */
        },
        seoTitle: {
            section: 'settings',
            label: { en: 'SEO: title (H1)', fr: 'SEO : titre (H1)' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'The title of the article when it lives outside the text: it stands for the H1. The frontmatter title wins when the document has one.',
            },
            /* wwEditor:end */
        },
        seoMetaTitle: {
            section: 'settings',
            label: { en: 'SEO: meta title', fr: 'SEO : meta title' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'The page meta title. Scored only when provided.',
            },
            /* wwEditor:end */
        },
        seoMetaDescription: {
            section: 'settings',
            label: { en: 'SEO: meta description', fr: 'SEO : meta description' },
            type: 'Textarea',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'The page meta description. Scored only when provided.',
            },
            /* wwEditor:end */
        },
        seoSiteDomain: {
            section: 'settings',
            label: { en: 'Site domain', fr: 'Domaine du site' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'Your site domain or full URL (e.g. "example.com" or "https://www.example.com/page") to tell internal links from external ones. Relative URLs count as internal. Used by the SEO link checks AND to render internal links as plain links (no target/rel) while external ones get target="_blank" rel="noopener noreferrer nofollow".',
            },
            /* wwEditor:end */
        },
        seoLang: {
            section: 'settings',
            label: { en: 'SEO: content language', fr: 'SEO : langue du contenu' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'en', label: { en: 'English' } },
                    { value: 'fr', label: { en: 'French', fr: 'Français' } },
                ],
            },
            defaultValue: 'en',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'Language of the analyzed content: sentence thresholds, Flesch coefficients, default word lists, plural forms ("en" or "fr").',
            },
            /* wwEditor:end */
        },
        seoUiLang: {
            section: 'settings',
            label: { en: 'SEO: texts language', fr: 'SEO : langue des textes' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'auto', label: { en: 'Same as content', fr: 'Comme le contenu' } },
                    { value: 'en', label: { en: 'English' } },
                    { value: 'fr', label: { en: 'French', fr: 'Français' } },
                ],
            },
            defaultValue: 'auto',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'Language of each check\'s title, description and message ("auto", "en" or "fr"). "auto" follows the content language.',
            },
            /* wwEditor:end */
        },
        seoHighlightColor: {
            section: 'settings',
            label: { en: 'SEO: highlight color', fr: 'SEO : couleur de surlignage' },
            type: 'Color',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: 'Default color of the highlightSeoCheck action (any CSS color). The action Color argument overrides it per call.',
            },
            /* wwEditor:end */
        },
        seoRail: {
            section: 'settings',
            label: { en: 'SEO: highlight rail', fr: 'SEO : réglette du surlignage' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: { type: 'boolean', tooltip: 'Show a rail of the highlighted passages along the right edge' },
            propertyHelp: {
                tooltip:
                    'Thin rail along the right edge of the text while a check is highlighted (highlightSeoCheck action): one marker per highlighted line, in the highlight color, at its position in the document. Click a marker to scroll to it.',
            },
            /* wwEditor:end */
        },
        showFrontmatter: {
            section: 'settings',
            label: { en: 'Show frontmatter', fr: 'Afficher le frontmatter' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'Show the frontmatter fields (meta title, description, slug) at the top of the editor. Hidden, they stay readable through the frontmatter variable and editable with the Set frontmatter field action.',
            },
            /* wwEditor:end */
        },
        frontmatterLabels: {
            section: 'settings',
            label: { en: 'Frontmatter labels', fr: 'Libellés du frontmatter' },
            type: 'Array',
            defaultValue: [],
            bindable: true,
            options: {
                item: {
                    type: 'Object',
                    defaultValue: { key: '', label: '' },
                    options: {
                        item: {
                            key: { label: { en: 'Key' }, type: 'Text' },
                            label: { label: { en: 'Label' }, type: 'Text', multiLang: true },
                        },
                    },
                },
            },
            /* wwEditor:start */
            bindingValidation: {
                type: 'array',
                tooltip: 'Placeholder of each frontmatter field: [{ key: "meta_title", label: "Meta title" }]. Defaults: Meta title, Meta description, Slug.',
            },
            /* wwEditor:end */
        },
        seoExpectH1: {
            section: 'settings',
            label: { en: 'SEO: expect H1 in content', fr: 'SEO : H1 attendu dans le contenu' },
            type: 'OnOff',
            defaultValue: false,
            hidden: content => !content.enableSeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'Turn on if the H1 title is written inside the editor (off when the page provides it).',
            },
            /* wwEditor:end */
        },
        seoWordLists: {
            section: 'settings',
            label: { en: 'SEO: custom word lists', fr: 'SEO : listes de mots personnalisées' },
            type: 'Info',
            options: { text: 'Bind an object to override default word lists' },
            defaultValue: null,
            bindable: true,
            hidden: content => !content.enableSeoAnalysis && !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'object',
                tooltip: 'Overrides default fr/en lists: { stopWords, genericAnchors, powerWords, sentimentWords, transitionWords, complexWords } — each an array of strings.',
            },
            /* wwEditor:end */
        },
        // --- GEO analysis (score de citabilité, catalogue commun avec le SEO) ---
        enableGeoAnalysis: {
            section: 'settings',
            label: { en: 'GEO analysis', fr: 'Analyse GEO' },
            type: 'OnOff',
            defaultValue: false,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'Enable the GEO analysis (citability by AI engines): exposes a `geo` variable with the same shape as `seo`, plus `passages`. Shares the keyword, language and word list settings with the SEO analysis.',
            },
            /* wwEditor:end */
        },
        geoQuestions: {
            section: 'settings',
            label: { en: 'GEO: target questions', fr: 'GEO : questions cibles' },
            type: 'Array',
            options: { item: { type: 'Text' } },
            defaultValue: [],
            bindable: true,
            hidden: content => !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'array',
                tooltip: 'Questions the content should answer (People Also Ask, query fan-out, tracked prompts). Scored by the questionCoverage check. Array of strings or comma-separated string.',
            },
            /* wwEditor:end */
        },
        geoEvergreen: {
            section: 'settings',
            label: { en: 'GEO: evergreen content', fr: 'GEO : contenu intemporel' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'Evergreen content: the freshness check (recent years cited) is not applicable.',
            },
            /* wwEditor:end */
        },
        geoWordLists: {
            section: 'settings',
            label: { en: 'GEO: custom word lists', fr: 'GEO : listes de mots personnalisées' },
            type: 'Info',
            options: { text: 'Bind an object to override default word lists' },
            defaultValue: null,
            bindable: true,
            hidden: content => !content.enableGeoAnalysis,
            /* wwEditor:start */
            bindingValidation: {
                type: 'object',
                tooltip: 'Overrides default fr/en GEO lists: { attributionWords, vagueWords, anaphoraOpeners, backReferences, genericHeadings, procedureWords, comparisonWords, definitionVerbs, questionWords, knownAcronyms, experienceMarkers, takeawayMarkers } — each an array of strings.',
            },
            /* wwEditor:end */
        },
        editorPadding: {
            label: {
                en: 'Editor padding',
            },
            type: 'Object',
            options: {
                item: {
                    paddingTop: {
                        type: 'Length',
                        label: {
                            en: 'Padding top',
                        },
                        options: {
                            unitChoices: [
                                { value: 'px', label: 'px', min: 0, max: 100 },
                                { value: 'rem', label: 'rem', min: 0, max: 10 },
                            ],
                        },
                        bindable: true,
                    },
                    paddingRight: {
                        type: 'Length',
                        label: {
                            en: 'Padding right',
                        },
                        options: {
                            unitChoices: [
                                { value: 'px', label: 'px', min: 0, max: 100 },
                                { value: 'rem', label: 'rem', min: 0, max: 10 },
                            ],
                        },
                        bindable: true,
                    },
                    paddingBottom: {
                        type: 'Length',
                        label: {
                            en: 'Padding bottom',
                        },
                        options: {
                            unitChoices: [
                                { value: 'px', label: 'px', min: 0, max: 100 },
                                { value: 'rem', label: 'rem', min: 0, max: 10 },
                            ],
                        },
                        bindable: true,
                    },
                    paddingLeft: {
                        type: 'Length',
                        label: {
                            en: 'Padding left',
                        },
                        options: {
                            unitChoices: [
                                { value: 'px', label: 'px', min: 0, max: 100 },
                                { value: 'rem', label: 'rem', min: 0, max: 10 },
                            ],
                        },
                        bindable: true,
                    },
                },
            },
            defaultValue: {
                paddingTop: '12px',
                paddingRight: '12px',
                paddingBottom: '12px',
                paddingLeft: '12px',
            },
            bindable: true,
            responsive: true,
        },
        editorMaxWidth: {
            label: {
                en: 'Text max width',
                fr: 'Largeur max du texte',
            },
            type: 'Length',
            options: {
                unitChoices: [
                    { value: 'none', label: 'none', default: true },
                    { value: 'px', label: 'px', min: 200, max: 2000 },
                    { value: '%', label: '%', min: 10, max: 100 },
                ],
                noRange: true,
            },
            defaultValue: 'none',
            bindable: true,
            responsive: true,
        },
        enableMention: {
            section: 'settings',
            label: {
                en: 'Mentions',
            },
            type: 'OnOff',
            defaultValue: false,
        },
        mentionList: {
            section: 'settings',
            label: {
                en: 'Mentions List',
            },
            hidden: content => !content.enableMention,
            type: 'Array',
            options: {
                item: {
                    type: 'Object',
                    defaultValue: { id: '', label: '' },
                    options: {
                        item: {
                            id: {
                                label: { en: 'Id' },
                                type: 'Text',
                            },
                            label: {
                                label: { en: 'Label' },
                                type: 'Text',
                            },
                        },
                    },
                },
            },
            defaultValue: [],
            bindable: true,
        },
        mentionIdPath: {
            hidden: (content, sidepanelContent, boundProps) =>
                !showObjectPropertyPath('mentionList', { content, boundProps }),
            label: {
                en: 'Id property',
            },
            type: 'ObjectPropertyPath',
            options: content => getObjectPropertyPathOptions('mentionList', { content }),
            defaultValue: null,
            section: 'settings',
        },
        mentionLabelPath: {
            hidden: (content, sidepanelContent, boundProps) =>
                !showObjectPropertyPath('mentionList', { content, boundProps }),
            label: {
                en: 'Label property',
            },
            type: 'ObjectPropertyPath',
            options: content => getObjectPropertyPathOptions('mentionList', { content }),
            defaultValue: null,
            section: 'settings',
        },
        mentionAllowSpaces: {
            section: 'settings',
            hidden: content => !content.enableMention,
            label: {
                en: 'Allow spaces',
            },
            type: 'OnOff',
            defaultValue: false,
        },
        mentionChar: {
            section: 'settings',
            hidden: content => !content.enableMention,
            label: {
                en: 'Char trigger',
            },
            type: 'Text',
            defaultValue: '@',
        },
        mentionListLength: {
            section: 'settings',
            hidden: content => !content.enableMention,
            label: {
                en: 'Numbers of suggestion',
            },
            type: 'Number',
            options: {
                min: 1,
                max: 20,
                step: 1,
            },
            bindable: true,
            defaultValue: 5,
        },
        autofocus: {
            section: 'settings',
            label: {
                en: 'Autofocus',
            },
            type: 'OnOff',
            defaultValue: false,
        },
        useImageTemplates: {
            section: 'settings',
            type: 'Title',
            label: {
                en: 'Image templates',
            },
            editorOnly: true,
        },
        useImageLayout: {
            section: 'settings',
            label: {
                en: 'Use image layout system',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'Enable to use a custom wwLayout template for images with ID-based mapping. When enabled, images will be stored with unique IDs and rendered using the configured template.',
            },
        },
        useEmbedTemplates: {
            section: 'settings',
            type: 'Title',
            label: {
                en: 'Embedded blocks',
                fr: 'Blocs embarqués',
            },
            editorOnly: true,
        },
        useEmbeds: {
            section: 'settings',
            label: { en: 'Embedded blocks', fr: 'Blocs embarqués' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'Allow blocks rendered by your own WeWeb elements inside the text, between two paragraphs or within a sentence (a chart, a live figure, a card). Each block keeps an id, a type and its settings; the "Embed template" and "Inline embed template" containers of the navigator draw it and read it from the embed local context. Loaded only when enabled.',
                fr: "Autorise dans le texte des blocs rendus par vos propres éléments WeWeb, entre deux paragraphes ou dans une phrase (un graphique, un chiffre à jour, une fiche). Chaque bloc garde un id, un type et ses réglages ; les conteneurs « Embed template » et « Inline embed template » du navigateur le dessinent et le lisent dans le contexte local embed. Chargé seulement si l'option est active.",
            },
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip:
                    'true: the content may hold embedded blocks (<div data-embed> / <span data-embed>), rendered by the embed templates',
            },
            propertyHelp: {
                tooltip:
                    'Blocks drawn by your own elements inside the text (charts, live figures, cards). Insert them with the Insert Embed action.',
            },
            /* wwEditor:end */
        },
        dragDropTitle: {
            section: 'settings',
            type: 'Title',
            label: { en: 'Drag and drop', fr: 'Glisser-déposer' },
            editorOnly: true,
        },
        enableDragDrop: {
            section: 'settings',
            label: { en: 'Drag and drop', fr: 'Glisser-déposer' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'A handle on hover moves every block on its own (paragraph, list, quote, image, table, embedded block…), like the H2 / H3 handle moves a section; a line shows where the block lands. Elements of the page carrying data-rich-drop can be dropped into the text and become embedded blocks (needs Embedded blocks). Loaded only when enabled.',
                fr: "Une poignée au survol déplace chaque bloc seul (paragraphe, liste, citation, image, tableau, bloc embarqué…), comme celle des H2 / H3 déplace une section ; une ligne montre où le bloc se pose. Les éléments de la page qui portent data-rich-drop se déposent dans le texte et deviennent des blocs embarqués (Blocs embarqués requis). Chargé seulement si l'option est active.",
            },
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'true: every block gets a move handle, and page elements with data-rich-drop can be dropped in',
            },
            propertyHelp: {
                tooltip:
                    'Move handle for every block, drop ghost, and drops from the page: give an element the attribute data-rich-drop = {"type":"chart","data":{…}} and draggable = true. Edition only.',
            },
            /* wwEditor:end */
        },
        useDropGhostLayout: {
            section: 'settings',
            label: { en: 'Drop ghost template', fr: 'Gabarit du fantôme' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableDragDrop,
            /* wwEditor:start */
            bindingValidation: {
                type: 'boolean',
                tooltip: 'true: the "Drop ghost" container of the navigator replaces the drop line',
            },
            propertyHelp: {
                tooltip:
                    'Draw the drop ghost with your own elements: the "Drop ghost" container reads the drop local context { kind, type, data, height, external }.',
            },
            /* wwEditor:end */
        },
        dragDropInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'Dépôt depuis la page',
                content:
                    'Sur l\'élément à glisser : attributs draggable = true et data-rich-drop = {"type":"chart","data":{"key":"…"}}. Lâché dans le texte, il devient un bloc embarqué de ce type et de ces données (Blocs embarqués requis).',
            },
            hidden: content => !content.enableDragDrop,
        },
        dropGhostColor: {
            label: { en: 'Drop line color', fr: 'Couleur de la ligne de dépôt' },
            type: 'Color',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableDragDrop,
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: 'A CSS color; empty = --rich-drop-ghost-color, then --btn-focus-border, then #1784DE' },
            propertyHelp: {
                tooltip:
                    'Line showing where a dragged block lands (also the light fill of a selected block, at 10%). Empty: the project variable --rich-drop-ghost-color, then --btn-focus-border, then blue.',
            },
            /* wwEditor:end */
        },
        dropGhostHeight: {
            label: { en: 'Drop ghost height', fr: 'Hauteur du fantôme' },
            type: 'Length',
            options: { unitChoices: [{ value: 'px', label: 'px', min: 8, max: 600 }] },
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableDragDrop || !content.useDropGhostLayout,
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: 'A CSS length in px; empty = the height of the moved block' },
            propertyHelp: {
                tooltip:
                    'Fixed height of the "Drop ghost" template. Empty: the moved block height (the heading for a section), between 24 and 160 px; 80 px for a block dropped from the page.',
            },
            /* wwEditor:end */
        },
        useLinkTemplates: {
            section: 'settings',
            type: 'Title',
            label: {
                en: 'Link templates',
            },
            editorOnly: true,
        },
        linkEditing: {
            section: 'settings',
            label: { en: 'Link editing', fr: 'Édition des liens' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'popover', label: { en: 'Popover', fr: 'Popup' } },
                    { value: 'inline', label: { en: 'Inline (Markdown)', fr: 'Sur place (Markdown)' } },
                ],
            },
            defaultValue: 'popover',
            bindable: true,
            description: {
                en: 'Inline: a link under the cursor shows as [text](url), its address is edited in place (Enter applies, Escape cancels, empty removes the link), a small ⌘ marks Cmd/Ctrl + click to open. Read only: hover shows the address, press and hold shows [text](url). No popover.',
                fr: "Sur place : un lien sous le curseur s'affiche [texte](url), son adresse se modifie sur place (Entrée applique, Échap annule, vide retire le lien), un petit ⌘ rappelle Cmd/Ctrl + clic pour l'ouvrir. Lecture seule : le survol montre l'adresse, un clic maintenu montre [texte](url). Pas de popup.",
            },
            /* wwEditor:start */
            bindingValidation: {
                type: 'string',
                tooltip: '"popover" (default) or "inline"',
            },
            /* wwEditor:end */
        },
        useLinkLayoutPopover: {
            section: 'settings',
            label: {
                en: 'Use link layout popover',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'Enable to use a custom wwLayout template for the link popover. When enabled, the link popover will be rendered using the configured template instead of the default popover.',
            },
        },
        forceLinkPopoverDisplay: {
            section: 'settings',
            label: {
                en: 'Force link popover display',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: {
                en: 'Force the link popover to always be displayed, even when editing. Useful for custom link templates.',
            },
        },
        editable: {
            section: 'settings',
            label: {
                en: 'Editable',
            },
            type: 'OnOff',
            defaultValue: true,
            bindable: true,
        },
        enableSpellcheck: {
            section: 'settings',
            label: {
                en: 'Enable spellcheck',
                fr: 'Activer la correction orthographique',
            },
            type: 'OnOff',
            defaultValue: true,
            bindable: true,
        },
        hideMenu: {
            section: 'settings',
            label: {
                en: 'Hide menu',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => content.customMenu,
        },
        wrapMenu: {
            section: 'settings',
            label: {
                en: 'Wrap menu',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => content.customMenu,
        },
        menuColor: {
            label: {
                en: 'Menu color',
            },
            type: 'Color',
            defaultValue: '#000000ad',
            states: true,
            classes: true,
            responsive: true,
            hidden: content => content.customMenu,
        },
        selectedTag: {
            label: {
                en: 'Tag to edit',
                fr: 'Tag à éditer',
            },
            type: 'TextSelect',
            editorOnly: true,
            options: {
                options: [
                    { value: 'h1', label: { en: 'h1' } },
                    { value: 'h2', label: { en: 'h2' } },
                    { value: 'h3', label: { en: 'h3' } },
                    { value: 'h4', label: { en: 'h4' } },
                    { value: 'h5', label: { en: 'h5' } },
                    { value: 'h6', label: { en: 'h6' } },
                    { value: 'p', label: { en: 'p' } },
                    { value: 'a', label: { en: 'a' } },
                    { value: 'img', label: { en: 'image' } },
                    { value: 'blockquote', label: { en: 'blockquote' } },
                    { value: 'code', label: { en: 'code' } },
                    { value: 'mention', label: { en: 'mention' } },
                    { value: 'checkbox', label: { en: 'checkbox' } },
                    { value: 'table', label: { en: 'table' } },
                ],
            },
            defaultValue: null,
        },
        h1: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'h1';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '32px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        h2: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'h2';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '24px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        h3: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'h3';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '19px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        h4: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'h4';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '16px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        h5: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'h5';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '16px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        h6: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'h6';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '16px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        p: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'p';
            },
            options: {
                item: textOptions,
                singleLine: true,
            },
            defaultValue: {
                fontSize: '16px',
                fontFamily: '',
                fontWeight: '',
                textAlign: '',
                color: '',
                lineHeight: '',
                marginTop: '',
                marginBottom: '',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        mention: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'mention';
            },
            options: {
                item: {
                    fontSize: textOptions.fontSize,
                    fontFamily: textOptions.fontFamily,
                    fontWeight: textOptions.fontWeight,
                    color: textOptions.color,
                    borderSize: {
                        type: 'Length',
                        label: {
                            en: 'Border',
                            fr: 'Bordure',
                        },
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 10 }],
                            noRange: true,
                            useVar: true,
                        },
                        bindable: true,
                    },
                    borderRadius: {
                        type: 'Length',
                        label: {
                            en: 'Border radius',
                            fr: 'Border radius',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 10 }],
                            noRange: true,
                            useVar: true,
                        },
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                fontSize: '16px',
                fontFamily: '',
                fontWeight: '',
                color: '#099AF2',
                borderSize: '1px',
                borderRadius: '6px',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        a: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'a';
            },
            options: {
                item: {
                    fontSize: textOptions.fontSize,
                    fontFamily: textOptions.fontFamily,
                    color: {
                        type: 'Color',
                        label: {
                            en: 'Text color',
                            fr: 'Couleur du texte',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                    },
                    isUnderline: {
                        type: 'OnOff',
                        label: {
                            en: 'Underline',
                            fr: 'Soulingé',
                        },
                        bindable: true,
                    },
                    enableSafeLinks: {
                        type: 'OnOff',
                        label: {
                            en: 'Enable Safe Links',
                            fr: 'Activer les liens sécurisés',
                        },
                        bindable: true,
                        description: {
                            en: 'When enabled, users must hold Cmd (Mac) or Ctrl (Windows) to open links. This prevents accidental navigation while editing.',
                            fr: "Quand activé, les utilisateurs doivent maintenir Cmd (Mac) ou Ctrl (Windows) pour ouvrir les liens. Cela empêche la navigation accidentelle lors de l'édition.",
                        },
                    },
                    tooltipColor: {
                        type: 'Color',
                        label: {
                            en: 'Tooltip color',
                            fr: 'Couleur du tooltip',
                        },
                        bindable: true,
                        hidden: content => !content?.a?.enableSafeLinks,
                    },
                    tooltipBackgroundColor: {
                        type: 'Color',
                        label: {
                            en: 'Tooltip background color',
                            fr: 'Couleur de fond du tooltip',
                        },
                        bindable: true,
                        hidden: content => !content?.a?.enableSafeLinks,
                    },
                    tooltipFontSize: {
                        type: 'Length',
                        label: {
                            en: 'Tooltip font size',
                            fr: 'Taille de la police du tooltip',
                        },
                        bindable: true,
                        hidden: content => !content?.a?.enableSafeLinks,
                    },
                    tooltipText: {
                        type: 'Text',
                        label: {
                            en: 'Tooltip text (can use {keyboard} and {target})',
                            fr: 'Texte du tooltip (peut utiliser {keyboard} et {target})',
                        },
                        bindable: true,
                        hidden: content => !content?.a?.enableSafeLinks,
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                fontSize: '16px',
                fontFamily: '',
                color: '',
                isUnderline: true,
                enableSafeLinks: false,
                tooltipColor: '#393d45',
                tooltipBackgroundColor: '#393d45',
                tooltipFontSize: '12px',
                tooltipText: '{keyboard} > {target}',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        blockquote: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'blockquote';
            },
            options: {
                item: {
                    color: {
                        type: 'Color',
                        label: {
                            en: 'Text color',
                            fr: 'Couleur du texte',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                    },
                    borderColor: {
                        type: 'Color',
                        label: {
                            en: 'Blockquote color',
                            fr: 'Couleur de la bordure',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                    },
                    marginTop: {
                        type: 'Length',
                        label: {
                            en: 'Margin top',
                            fr: 'Margin top',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 100 }],
                            noRange: true,
                            useVar: true,
                        },
                    },
                    marginBottom: {
                        type: 'Length',
                        label: {
                            en: 'Margin bottom',
                            fr: 'Margin bottom',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 100 }],
                            noRange: true,
                            useVar: true,
                        },
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                color: 'rgb(153, 153, 153)',
                borderColor: 'rgb(223, 226, 229)',
                marginTop: '6px',
                marginBottom: '6px',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        code: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'code';
            },
            options: {
                item: {
                    fontSize: textOptions.fontSize,
                    color: {
                        type: 'Color',
                        label: {
                            en: 'Text color',
                            fr: 'Couleur du texte',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                    },
                    bgColor: {
                        type: 'Color',
                        label: {
                            en: 'Blockquote color',
                            fr: 'Couleur de la bordure',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                    },
                    borderRadius: {
                        type: 'Length',
                        label: {
                            en: 'Border radius',
                            fr: 'Border radius',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 10 }],
                            noRange: true,
                            useVar: true,
                        },
                    },
                    paddingX: {
                        type: 'Length',
                        label: {
                            en: 'Padding X',
                            fr: 'Padding X',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 100 }],
                            noRange: true,
                            useVar: true,
                        },
                    },
                    paddingY: {
                        type: 'Length',
                        label: {
                            en: 'Padding Y',
                            fr: 'Padding Y',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 100 }],
                            noRange: true,
                            useVar: true,
                        },
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                color: '#FFF',
                bgColor: '#0D0D0D',
                borderRadius: '8px',
                paddingX: '16px',
                paddingY: '12px',
                fontSize: '13px',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        img: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'img';
            },
            options: {
                item: {
                    maxWidth: {
                        type: 'Length',
                        label: {
                            en: 'Max width',
                            fr: 'Max width',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [
                                { value: 'auto', label: 'auto', default: true },
                                { value: 'px', label: 'px', min: 1, max: 300 },
                            ],
                            noRange: true,
                            useVar: true,
                        },
                    },
                    maxHeight: {
                        type: 'Length',
                        label: {
                            en: 'Max height',
                            fr: 'Max height',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [
                                { value: 'auto', label: 'auto', default: true },
                                { value: 'px', label: 'px', min: 1, max: 300 },
                            ],
                            noRange: true,
                            useVar: true,
                        },
                    },
                    inline: {
                        type: 'OnOff',
                        label: {
                            en: 'Inline',
                            fr: 'Inline',
                        },
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                maxWidth: 'auto',
                maxHeight: 'auto',
                inline: false,
            },
            states: true,
            classes: true,
            responsive: true,
        },
        checkbox: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'checkbox';
            },
            options: {
                item: {
                    color: {
                        type: 'Color',
                        label: {
                            en: 'Accent color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                color: '#000',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        customMenuElement: {
            hidden: true,
            defaultValue: {
                isWwObject: true,
                type: 'ww-flexbox',
                state: {
                    name: 'Custom menu container',
                    style: {
                        default: {
                            width: '100%',
                        },
                    },
                },
            },
            navigator: {
                group: 'Menu',
                hidden: content => !content.customMenu,
            },
        },
        headerElement: {
            hidden: true,
            defaultValue: {
                isWwObject: true,
                type: 'ww-flexbox',
                state: {
                    name: 'Header container',
                    style: {
                        default: {
                            width: '100%',
                        },
                    },
                },
            },
            navigator: {
                group: 'Header',
                hidden: content => !content.showHeader,
            },
        },
        imageLayoutElement: {
            hidden: true,
            defaultValue: {
                isWwObject: true,
                type: 'ww-flexbox',
                state: {
                    name: 'Image template',
                    style: {
                        default: {
                            width: '100%',
                            height: '100%',
                        },
                    },
                },
            },
            navigator: {
                group: 'Image',
                hidden: content => !content.useImageLayout,
            },
        },
        embedLayoutElement: {
            hidden: true,
            defaultValue: null,
            navigator: {
                group: 'Embed',
                hidden: content => !content.useEmbeds,
            },
        },
        inlineEmbedLayoutElement: {
            hidden: true,
            defaultValue: null,
            navigator: {
                group: 'Embed',
                hidden: content => !content.useEmbeds,
            },
        },
        dropGhostLayoutElement: {
            hidden: true,
            defaultValue: null,
            navigator: {
                group: 'Drop',
                hidden: content => !content.enableDragDrop || !content.useDropGhostLayout,
            },
        },
        linkPopoverLayoutElement: {
            hidden: true,
            defaultValue: null,
            navigator: {
                group: 'Link',
                hidden: content => !content.useLinkLayoutPopover,
            },
        },
        emptyLayoutElement: {
            hidden: true,
            defaultValue: {
                isWwObject: true,
                type: 'ww-flexbox',
                state: {
                    name: 'Empty state',
                    style: {
                        default: {
                            width: 'auto',
                        },
                    },
                },
            },
            navigator: {
                group: 'Empty state',
                hidden: content => !content.useEmptyLayout,
            },
        },
        table: {
            type: 'Object',
            hidden: (content, sidepanelContent) => {
                return sidepanelContent.selectedTag !== 'table';
            },
            options: {
                item: {
                    borderColor: {
                        type: 'Color',
                        label: {
                            en: 'Border color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                        defaultValue: '#099af2',
                    },
                    borderWidth: {
                        type: 'Length',
                        label: {
                            en: 'Border width',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 10 }],
                            noRange: true,
                            useVar: true,
                        },
                        classes: true,
                        states: true,
                        defaultValue: '1px',
                    },
                    headerBgColor: {
                        type: 'Color',
                        label: {
                            en: 'Header background color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                    },
                    headerColor: {
                        type: 'Color',
                        label: {
                            en: 'Header text color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                    },
                    pairCellBgColor: {
                        type: 'Color',
                        label: {
                            en: 'Pair row background color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                    },
                    oddCellBgColor: {
                        type: 'Color',
                        label: {
                            en: 'Impair row background color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                    },
                    cellColor: {
                        type: 'Color',
                        label: {
                            en: 'Cell text color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                    },
                    cellPaddingY: {
                        type: 'Length',
                        label: {
                            en: 'Cell padding Y',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 10 }],
                            noRange: true,
                            useVar: true,
                        },
                        classes: true,
                        states: true,
                    },
                    cellPaddingX: {
                        type: 'Length',
                        label: {
                            en: 'Cell padding X',
                        },
                        bindable: true,
                        options: {
                            unitChoices: [{ value: 'px', label: 'px', min: 1, max: 10 }],
                            noRange: true,
                            useVar: true,
                        },
                        classes: true,
                        states: true,
                    },
                    handleColor: {
                        type: 'Color',
                        label: {
                            en: 'Handle color',
                        },
                        bindable: true,
                        options: {
                            nullable: true,
                        },
                        classes: true,
                        states: true,
                    },
                },
                singleLine: true,
            },
            defaultValue: {
                borderColor: '#C7C7C7',
                borderWidth: '1px',
                headerBgColor: '#f5f5f5',
                headerColor: '#000',
                pairCellBgColor: '#fff',
                oddCellBgColor: '#FDFDFD',
                cellColor: '#000',
                cellPaddingY: '6px',
                cellPaddingX: '8px',
                handleColor: '#099af2',
            },
            states: true,
            classes: true,
            responsive: true,
        },
        parameterTitle: {
            section: 'settings',
            hidden: content => content.customMenu,
            type: 'Title',
            label: {
                en: 'Parameters',
            },
            editorOnly: true,
        },
        parameterTextType: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Text type',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterBold: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Bold',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterItalic: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Italic',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterUnderline: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Underline',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterStrike: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Strike',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterAlignLeft: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Align left',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        default: true,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: false,
        },
        parameterAlignCenter: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Align center',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        default: true,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: false,
        },
        parameterAlignRight: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Align right',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        default: true,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: false,
        },
        parameterAlignJustify: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Align justify',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        default: true,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: false,
        },
        parameterTextColor: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Text color',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterBulletList: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Bullet list',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterOrderedList: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Ordered list',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterTaskList: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Check list',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        default: true,
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: false,
        },
        parameterTable: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Table',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                        default: true,
                    },
                ],
            },
            defaultValue: true,
        },
        parameterTableTools: {
            section: 'settings',
            label: {
                en: 'Table handles & right click menu',
            },
            propertyHelp: {
                tooltip:
                    'Hover handles to select and drag rows/columns, column resizing, and a right click menu (insert, delete). Edition only.',
            },
            type: 'OnOff',
            bindable: true,
            defaultValue: true,
        },
        parameterLink: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Link',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterImage: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Image',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        default: true,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: false,
        },
        parameterCodeBlock: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Code block',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterQuote: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Quote',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterUndo: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Undo',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterRedo: {
            section: 'settings',
            hidden: content => content.customMenu,
            label: {
                en: 'Redo',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterAiMenu: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'AI Menu button',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Show',
                    },
                    {
                        value: false,
                        label: 'Hide',
                    },
                ],
            },
            defaultValue: true,
        },

        aiMenuSection: {
            section: 'settings',
            hidden: content => content.customMenu || !content.enableAiMenu,
            type: 'InfoBox',
            options: {
                variant: 'info',
                title: 'AI Menu',
                content: 'Configure the AI menu functionality for text modification.',
            },
        },
        enableAiMenu: {
            section: 'settings',
            label: {
                en: 'AI Menu',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
        },
        parameterAiMenuVariant: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'AI Menu style',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: 'classic',
                        default: true,
                        label: 'Classic',
                    },
                    {
                        value: 'magic',
                        label: 'Magic',
                    },
                ],
            },
            defaultValue: 'classic',
            description:
                'Classic: floating menu that follows the selection. Magic: a light, blurred prompt bar always docked at the bottom of the element.',
        },
        parameterAiMenuTitleGeneral: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'General Settings',
            },
            type: 'Title',
        },
        parameterAiMenuReadOnly: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'Switch text to read only while AI is processing',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: true,
                        default: true,
                        label: 'Yes',
                    },
                    {
                        value: false,
                        label: 'No',
                    },
                ],
            },
            defaultValue: true,
        },
        parameterAiMenuForceDisplay: {
            section: 'settings',
            hidden: content => !content.enableAiMenu || content.parameterAiMenuVariant === 'magic',
            label: {
                en: 'Force Display in Editor',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: false,
                        default: true,
                        label: 'No (Default behavior)',
                    },
                    {
                        value: true,
                        label: 'Yes (Always visible in editor)',
                    },
                ],
            },
            defaultValue: false,
            description:
                'When enabled, the AI menu will always be visible in the editor, regardless of text selection or focus state.',
        },
        parameterAiMenuPrimaryColor: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'Primary Color',
            },
            type: 'Color',
            defaultValue: '#007bff',
            bindable: true,
        },
        parameterMagicMenuButtonColor: {
            section: 'settings',
            hidden: content => !content.enableAiMenu || content.parameterAiMenuVariant !== 'magic',
            label: {
                en: 'Submit Button Color',
            },
            type: 'Color',
            defaultValue: '',
            bindable: true,
            description: 'Color of the magic menu submit button. Falls back to the primary color when empty.',
        },
        parameterMagicMenuShowTypeLabel: {
            section: 'settings',
            hidden: content => !content.enableAiMenu || content.parameterAiMenuVariant !== 'magic',
            label: {
                en: 'Display type label in badge',
            },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            description: 'Show the selected modification type label next to its icon in the badge.',
        },
        parameterMagicMenuDefaultTypeIndex: {
            section: 'settings',
            hidden: content => !content.enableAiMenu || content.parameterAiMenuVariant !== 'magic',
            label: {
                en: 'Default type index',
            },
            type: 'Number',
            defaultValue: 0,
            bindable: true,
            description:
                'Index of the modification type selected by default (0 = first). Leave empty for no default selection.',
        },
        parameterMagicMenuShowTypesOnFocus: {
            section: 'settings',
            hidden: content => !content.enableAiMenu || content.parameterAiMenuVariant !== 'magic',
            label: {
                en: 'Show types on focus',
            },
            type: 'TextRadioGroup',
            options: {
                choices: [
                    {
                        value: 'yes',
                        label: 'Yes',
                    },
                    {
                        value: 'no-type-selected',
                        label: 'If no type selected',
                    },
                    {
                        value: 'no',
                        default: true,
                        label: 'No',
                    },
                ],
            },
            defaultValue: 'no',
            bindable: true,
            description:
                'Automatically open the modification types list when the prompt input gets focused: always, only when no type is selected yet, or never.',
        },
        parameterAiMenuCustomTypes: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'Custom Modification Types',
            },
            type: 'Array',
            options: {
                item: {
                    type: 'Object',
                    bindable: true,
                    defaultValue: {
                        key: '',
                        label: '',
                        description: '',
                        icon: '',
                        defaultPrompt: '',
                        action: 'replace',
                        requireInput: true,
                    },
                    options: {
                        item: {
                            key: {
                                label: {
                                    en: 'Key (unique identifier)',
                                },
                                type: 'Text',
                                bindable: false,
                                description:
                                    'Unique identifier for this modification type (e.g., "summarize", "rewrite")',
                            },
                            label: {
                                label: {
                                    en: 'Display Label',
                                },
                                type: 'Text',
                                bindable: true,
                                description: 'Label shown in the dropdown menu',
                            },
                            icon: {
                                label: {
                                    en: 'Icon',
                                },
                                type: 'Icon',
                                bindable: true,
                                description: 'Icon shown in the dropdown menu',
                            },
                            promptPlaceholder: {
                                label: {
                                    en: 'Prompt Input Placeholder',
                                },
                                type: 'Text',
                                bindable: true,
                                defaultValue: '',
                                description:
                                    'Custom placeholder for the prompt input when this modification type is selected. If empty, the global placeholder will be used.',
                            },
                            defaultPrompt: {
                                label: {
                                    en: 'Default Prompt',
                                },
                                type: 'Textarea',
                                bindable: true,
                                defaultValue: 'Enter your instructions for the AI',
                                description: 'Default AI prompt for this modification type',
                            },
                            action: {
                                label: {
                                    en: 'Action',
                                },
                                type: 'TextSelect',
                                bindable: true,
                                options: {
                                    options: [
                                        { value: 'replace', label: { en: 'Replace selection' } },
                                        { value: 'replace-all', label: { en: 'Replace all text' } },
                                        { value: 'insert-before', label: { en: 'Insert before selection' } },
                                        { value: 'insert-after', label: { en: 'Insert after selection' } },
                                        { value: 'append', label: { en: 'Append to end' } },
                                        { value: 'prepend', label: { en: 'Prepend to beginning' } },
                                    ],
                                },
                                description: 'How the AI response should be applied to the text',
                            },
                            requireInput: {
                                label: {
                                    en: 'Require User Input',
                                },
                                type: 'OnOff',
                                bindable: true,
                                description: 'Whether the user must provide additional input before submitting',
                            },
                        },
                    },
                },
            },
            defaultValue: [
                {
                    key: 'rephrase',
                    label: 'Rephrase',
                    // Nom d'icône, comme le type Icon de l'item : un élément ww-icon serait
                    // créé dans chaque instance, menu IA éteint compris
                    icon: 'magic',
                    defaultPrompt: 'Reformule ce texte avec un style différent tout en gardant le même sens',
                    action: 'replace',
                    requireInput: true,
                },
            ],
            bindable: true,
            description:
                'Define custom modification types for the AI menu. Each type can have its own label, icon, default prompt, and action behavior. A "Rephrase" example is provided by default.',
        },
        parameterAiMenuTitlePlaceholders: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: 'Placeholders & Labels',
            },
            type: 'Title',
        },
        parameterAiMenuPlaceholders: {
            section: 'settings',
            hidden: content => !content.enableAiMenu,
            label: {
                en: '',
            },
            type: 'Object',
            options: {
                item: {
                    promptInput: {
                        label: {
                            en: 'Prompt Input Placeholder',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Enter your prompt...',
                        description:
                            'Placeholder text for the prompt input field. You can use simple text or formulas starting with "=" for multilingual support (e.g., "Enter your prompt..." or "=wwLib.wwUtils.getText(\'ai.promptInput\')")',
                    },
                    processing: {
                        label: {
                            en: 'Processing Message',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Processing...',
                        description:
                            'Message displayed while AI is processing the request. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    submitButton: {
                        label: {
                            en: 'Apply Button Text',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Apply',
                        description:
                            'Text displayed on the apply button. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    cancelButton: {
                        label: {
                            en: 'Cancel Button Text',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Cancel',
                        description:
                            'Text displayed on the cancel button. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    promptInputTooltip: {
                        label: {
                            en: 'Prompt Input Tooltip',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Enter your instructions for the AI',
                        description:
                            'Tooltip text displayed when hovering over the prompt input field. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    submitButtonTooltip: {
                        label: {
                            en: 'Apply Button Tooltip',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Apply the AI modification',
                        description:
                            'Tooltip text displayed when hovering over the apply button. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    cancelButtonTooltip: {
                        label: {
                            en: 'Cancel Button Tooltip',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Cancel the current operation',
                        description:
                            'Tooltip text displayed when hovering over the cancel button. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    chooseTypePlaceholder: {
                        label: {
                            en: 'Choose Type Placeholder',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: 'Select a type',
                        description:
                            'Text displayed in the modification type dropdown when no type is selected. You can use simple text or formulas starting with "=" for multilingual support.',
                    },
                    targetLost: {
                        label: {
                            en: 'Passage Removed Message',
                        },
                        type: 'Text',
                        bindable: true,
                        defaultValue: '',
                        description:
                            'Message displayed when the selected passage was removed while the AI was answering (nothing is applied). Empty: built-in text in the app language (English, French).',
                    },
                },
            },
            defaultValue: {
                promptInput: 'Enter your prompt...',
                processing: 'Processing...',
                submitButton: 'Apply',
                cancelButton: 'Cancel',
                promptInputTooltip: 'Enter your instructions for the AI',
                submitButtonTooltip: 'Apply the AI modification',
                cancelButtonTooltip: 'Cancel the current operation',
                chooseTypePlaceholder: 'Select a type',
            },
            bindable: false,
            description:
                'Customize the placeholder texts and messages displayed in the AI menu interface. You can use simple text or formulas starting with "=" for dynamic content and multilingual support.',
        },
        /* wwEditor:start */
        form: {
            editorOnly: true,
            hidden: true,
            defaultValue: false,
        },
        formInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: (_, sidePanelContent) => ({
                variant: sidePanelContent.form?.name ? 'success' : 'warning',
                icon: 'pencil',
                title: sidePanelContent.form?.name || 'Unnamed form',
                content: !sidePanelContent.form?.name && 'Give your form a meaningful name.',
            }),
            hidden: (_, sidePanelContent) => !sidePanelContent.form?.uid,
        },
        /* wwEditor:end */
        fieldName: {
            label: 'Field name',
            section: 'settings',
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: (_, sidePanelContent) => !sidePanelContent.form?.uid,
        },
        customValidation: {
            label: 'Custom validation',
            section: 'settings',
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: (_, sidePanelContent) => !sidePanelContent.form?.uid,
        },
        validation: {
            label: 'Validation',
            section: 'settings',
            type: 'Formula',
            defaultValue: '',
            bindable: true,
            hidden: (content, sidePanelContent) => !sidePanelContent.form?.uid || !content.customValidation,
        },
        // Collaboration properties
        enableCollaboration: {
            section: 'settings',
            label: { en: 'Collaboration', fr: 'Collaboration' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
        },
        collabProtocol: {
            section: 'settings',
            label: { en: 'Collaboration server', fr: 'Serveur de collaboration' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'brispr', label: { en: 'Brispr collab (versions)', fr: 'Collab Brispr (versions)' } },
                    { value: 'template', label: { en: 'Template server (Search, Image…)', fr: 'Serveur du template (Search, Image…)' } },
                ],
            },
            defaultValue: 'brispr',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    'Template server: saving and server states through channels (collaborationStatus.channels, collab:channels-update), server writes shown live, no versions. The saveDocument action asks the server to save now.',
            },
            /* wwEditor:end */
        },
        collabBridge: {
            section: 'settings',
            label: { en: 'Use the page session', fr: 'Se brancher sur la session de la page' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    'The editor opens no connection of its own: it syncs its text through the collaboration session the page already holds on the same document: the ww-collab-wrapper it is placed in, otherwise ww-vueflow-wrapper with its "Share the session with the page" option. Only Document ID is needed, the same document name as that session; WebSocket URL and token are ignored. Behaves like the template server (no versions); saving and server states come from the component that holds the session. Collaborators\' cursors are not shared yet in this mode. Off by default: nothing changes.',
            },
            /* wwEditor:end */
        },
        showMousePresence: {
            section: 'settings',
            label: { en: "Show collaborators' mouse", fr: 'Afficher la souris des collaborateurs' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip: 'Shows the mouse pointer of each collaborator over the text, with their name and color, and shares yours',
            },
            /* wwEditor:end */
        },
        showVersionTimeline: {
            section: 'settings',
            label: { en: 'Show version timeline', fr: 'Afficher la frise des versions' },
            type: 'OnOff',
            defaultValue: true,
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
        },
        websocketUrl: {
            section: 'settings',
            label: { en: 'WebSocket URL', fr: 'URL WebSocket' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: 'wss://your-hocuspocus-server.com',
            /* wwEditor:end */
        },
        documentId: {
            section: 'settings',
            label: { en: 'Document ID', fr: 'ID du document' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: 'document-123',
            /* wwEditor:end */
        },
        authToken: {
            section: 'settings',
            label: { en: 'Auth Token', fr: "Token d'authentification" },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: '= auth.accessToken',
            /* wwEditor:end */
        },
        userName: {
            section: 'settings',
            label: { en: 'User Name', fr: "Nom d'utilisateur" },
            type: 'Text',
            defaultValue: 'Anonymous',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: '= auth.user.name',
            /* wwEditor:end */
        },
        userColor: {
            section: 'settings',
            label: { en: 'User color', fr: "Couleur de l'utilisateur" },
            type: 'Color',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: 'Hex color (#rrggbb), the same as the user avatar' },
            propertyHelp: {
                tooltip:
                    "Color of this user's cursor and selection, seen by everyone: give the color of their avatar. Empty: a color derived from their id",
            },
            /* wwEditor:end */
        },
        userId: {
            section: 'settings',
            label: { en: 'User ID (attribution)', fr: 'ID utilisateur (attribution)' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: '= auth.user.id',
            propertyHelp: {
                tooltip:
                    'Stable identifier used to attribute each written character in version history (falls back to User Name if empty)',
            },
            /* wwEditor:end */
        },
        /* wwEditor:start */
        collaborationInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'Collaboration',
                content: 'Connexion au serveur de collaboration temps réel (Hocuspocus) et identité utilisateur.',
            },
            hidden: content => !content.enableCollaboration,
        },
        versionsInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'Versions',
                content: 'Historique des versions, affichage des diffs et frise chronologique.',
            },
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
        },
        agentInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'Rédaction en direct',
                content: 'Apparence de Brispr quand il écrit l’article dans l’éditeur, et suivi de son caret.',
            },
            hidden: content => !content.enableCollaboration,
        },
        mentionInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'Mentions',
                content: 'Mentions @utilisateur dans le texte, avec liste de suggestions.',
            },
        },
        outlineInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'Sommaire',
                content: 'Sommaire des titres du document et indicateur de section visible au scroll.',
            },
        },
        seoInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'SEO',
                content: 'Analyse SEO du contenu : mot-clé, lisibilité, structure, méta-données.',
            },
        },
        geoInfobox: {
            type: 'InfoBox',
            section: 'settings',
            options: {
                variant: 'info',
                title: 'GEO',
                content: 'Score de citabilité par les moteurs IA (réponses directes, passages autonomes, faits sourcés). Partage le mot-clé, la langue et les listes de mots du SEO.',
            },
        },
        /* wwEditor:end */
        showVersionHistory: {
            section: 'settings',
            label: { en: 'Show version history', fr: "Afficher l'historique des versions" },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    'Bind this to a variable: true opens the version timeline (replaces the menu), false returns to normal editing',
            },
            /* wwEditor:end */
        },
        versionDiffColorMode: {
            section: 'settings',
            label: { en: 'Version diff colors', fr: 'Couleurs des diffs de version' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'default', label: { en: 'Default (green added / red removed)', fr: 'Défaut (vert ajouté / rouge retiré)' } },
                    { value: 'author', label: { en: 'Author colors', fr: 'Couleurs par auteur' } },
                ],
            },
            defaultValue: 'default',
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    'How added/removed content is highlighted in version compare. In both modes, hovering shows the author in a tooltip.',
            },
            /* wwEditor:end */
        },
        versionDiffRail: {
            section: 'settings',
            label: { en: 'Version change rail', fr: 'Réglette des modifications' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    "Thin rail along the right edge of the text during a version compare: one marker per change, at its position in the document. Click a marker to scroll to it.",
            },
            /* wwEditor:end */
        },
        commentRail: {
            section: 'settings',
            label: { en: 'Comment rail', fr: 'Réglette des commentaires' },
            type: 'OnOff',
            defaultValue: false,
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol !== 'template',
            /* wwEditor:start */
            bindingValidation: { type: 'boolean', tooltip: 'Show a rail of the open comments along the right edge' },
            propertyHelp: {
                tooltip:
                    'Thin rail along the right edge of the text: one marker per open comment (text passage or block), in the comment color of the collaboration wrapper. Bind it to show it only when needed, e.g. on the Comments tab. Only inside a ww-collab-wrapper with comments. Click a marker to scroll to it.',
            },
            /* wwEditor:end */
        },
        timelineContainerSelector: {
            section: 'settings',
            label: { en: 'Timeline container (CSS selector)', fr: 'Conteneur de la frise (sélecteur CSS)' },
            type: 'Text',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: '.ma-box-menu',
            propertyHelp: {
                tooltip:
                    "Sélecteur CSS d'un conteneur de votre page (ex: une classe posée sur votre box de menu) : la frise y est rendue à la place du slot interne. Combinez avec la variable isVersionPreview pour masquer vos éléments de menu pendant l'historique.",
            },
            /* wwEditor:end */
        },
        timelineSelectedColor: {
            section: 'settings',
            label: { en: 'Timeline selected bar color', fr: 'Couleur de la barre sélectionnée' },
            type: 'Color',
            defaultValue: '#111827',
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
        },
        epochLoadButtonText: {
            section: 'settings',
            label: { en: 'Load epoch button text', fr: 'Texte du bouton de chargement d’époque' },
            type: 'Text',
            defaultValue: "Charger l'époque",
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
        },
        versionDiffAuthors: {
            section: 'settings',
            label: { en: 'Version diff authors', fr: 'Auteurs des diffs de version' },
            type: 'Object',
            defaultValue: {},
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
            /* eslint-disable-next-line */
            /* wwEditor:start */
            placeholder: '= { "user-uuid": "Display name" }',
            propertyHelp: {
                tooltip:
                    'Object mapping user ids to display names, used in the version compare tooltip (falls back to the raw id)',
            },
            /* wwEditor:end */
        },
        autoConnect: {
            section: 'settings',
            label: { en: 'Auto Connect', fr: 'Connexion automatique' },
            type: 'OnOff',
            defaultValue: true,
            bindable: true,
            hidden: content => !content.enableCollaboration,
        },
        saveMode: {
            section: 'settings',
            label: { en: 'Save Mode', fr: 'Mode de sauvegarde' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'on-change', label: { en: 'On Change', fr: 'Sur changement' } },
                    { value: 'on-unload', label: { en: 'On Unload', fr: 'Sur déchargement' } },
                    { value: 'auto-unload', label: { en: 'Auto + Unload', fr: 'Auto + Déchargement' } },
                    { value: 'manual', label: { en: 'Manual (trigger only)', fr: 'Manuel (trigger uniquement)' } },
                ],
            },
            defaultValue: 'manual',
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
        },
        saveDebounce: {
            section: 'settings',
            label: { en: 'Save Debounce (ms)', fr: 'Délai de sauvegarde (ms)' },
            type: 'Number',
            options: {
                min: 0,
                max: 60000,
                step: 100,
            },
            defaultValue: 2000,
            bindable: true,
            hidden: content => !content.enableCollaboration || content.collabProtocol === 'template',
        },
        agentColor: {
            section: 'settings',
            label: { en: 'Brispr color', fr: 'Couleur de Brispr' },
            type: 'Color',
            defaultValue: '#7611FA',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip: 'Caret, freshly written text, users list and version diffs',
            },
            /* wwEditor:end */
        },
        agentIcon: {
            section: 'settings',
            label: { en: 'Brispr icon', fr: 'Icône de Brispr' },
            type: 'SystemIcon',
            defaultValue: '',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip: 'Shown next to the name above the caret. Empty: no icon',
            },
            /* wwEditor:end */
        },
        agentWritingSpeed: {
            section: 'settings',
            label: { en: 'Brispr writing speed (words/s)', fr: 'Vitesse d’écriture de Brispr (mots/s)' },
            type: 'Number',
            options: {
                min: 1,
                max: 200,
                step: 1,
            },
            defaultValue: 40,
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    'Pace at which his text is revealed. Speeds up when more than 10 s behind what he has written, and once he is done',
            },
            /* wwEditor:end */
        },
        agentRevealMode: {
            section: 'settings',
            label: { en: 'Agent text appearance', fr: "Apparition du texte de l'agent" },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'auto', label: { en: 'Auto (by size)', fr: 'Auto (selon la taille)' } },
                    { value: 'block', label: { en: 'Appear at once', fr: "D'un bloc" } },
                    { value: 'words', label: { en: 'Word by word', fr: 'Mot à mot' } },
                ],
            },
            defaultValue: 'auto',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* wwEditor:start */
            bindingValidation: { type: 'string', tooltip: "'auto', 'block' or 'words'" },
            propertyHelp: {
                tooltip:
                    'How the text the agent writes appears. Auto: a big change (several paragraphs or more than 25 words: a section in place of its note, the whole text) at once, tinted with the agent color; a small one (a word replaced, a sentence) word by word, to show its precision. Waits for a follow scroll to end.',
            },
            /* wwEditor:end */
        },
        agentFollow: {
            section: 'settings',
            label: { en: 'Follow Brispr while writing', fr: 'Suivre Brispr pendant l’écriture' },
            type: 'TextSelect',
            options: {
                options: [
                    { value: 'always', label: { en: 'Always', fr: 'Toujours' } },
                    { value: 'readonly', label: { en: 'Only when read-only', fr: 'Uniquement en lecture seule' } },
                    { value: 'never', label: { en: 'Never', fr: 'Jamais' } },
                ],
            },
            defaultValue: 'always',
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip:
                    'Scrolls to keep the caret around the middle of the screen. Paused while the user scrolls, resumes after a few seconds without scrolling',
            },
            /* wwEditor:end */
        },
        agentLingerDelay: {
            section: 'settings',
            label: { en: 'Keep Brispr in users after writing (s)', fr: 'Garder Brispr dans les utilisateurs après écriture (s)' },
            type: 'Number',
            options: {
                min: 0,
                max: 600,
                step: 1,
            },
            defaultValue: 10,
            bindable: true,
            hidden: content => !content.enableCollaboration,
            /* eslint-disable-next-line */
            /* wwEditor:start */
            propertyHelp: {
                tooltip: 'Counted once his text has finished revealing (collaborationStatus.users, collab:awareness-update)',
            },
            /* wwEditor:end */
        },
        maxConnectionAttempts: {
            section: 'settings',
            label: { en: 'Max Connection Attempts', fr: 'Tentatives de connexion max' },
            type: 'Number',
            options: {
                min: 1,
                max: 20,
                step: 1,
            },
            defaultValue: 5,
            bindable: true,
            hidden: content => !content.enableCollaboration,
        },
    },
};
