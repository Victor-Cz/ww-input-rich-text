import { ref, shallowRef, markRaw, computed, watch, onBeforeUnmount } from 'vue';
import { HocuspocusProvider } from '@hocuspocus/provider';
import * as Y from 'yjs';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import { YChangeMark, YChangeNodeAttrs } from '../extensions/YChange.js';
import { AGENT } from '../agent.js';
import { SAVE_REQUEST, applyChannelMessage, lastMessage, saveStatusOf } from '../utils/collabChannels.js';
import { createCursorAwareness } from '../utils/cursorAwareness.js';
import { BridgeProvider } from '../utils/bridgeProvider.js';
import { brandColorOf } from '../utils/collabUsers.js';
import { AGENT_FOLLOW_GRACE_MS, FOLLOW_AGENT, followedPresent, nextAgentFollow } from '../utils/follow.js';

// Curseurs des collaborateurs sur une awareness filtrée (cf. utils/cursorAwareness),
// libérée avec l'éditeur : l'extension n'enlève jamais son écouteur
const FilteredCollaborationCursor = CollaborationCursor.extend({
    onDestroy() {
        this.options.provider.awareness.destroy();
    },
});

/**
 * Composable pour gérer la collaboration Hocuspocus/Yjs dans l'éditeur Tiptap
 * @param {Object} props - Props du composant parent
 * @param {Object} content - Contenu de la configuration
 * @param {Function} emit - Fonction emit du composant parent
 * @param {Function} setCollaborationStatus - Fonction pour mettre à jour le statut
 */
export function useCollaboration(props, content, emit, setCollaborationStatus) {
    // États réactifs
    // Note: On stocke ydoc comme une propriété directe au lieu d'une ref
    // pour éviter les problèmes de référence avec Tiptap
    let ydocInstance = null;
    const ydoc = computed(() => ydocInstance);
    // Le provider hors réactivité (shallowRef + markRaw) : l'awareness et les
    // messages, très fréquents, ne passent pas par les proxys de Vue
    const provider = shallowRef(null);
    const isCollaborating = ref(false);
    const connectionAttempts = ref(0);

    // Versionnage : attribution par utilisateur (Y.PermanentUserData) et
    // époque courante du document (compaction côté serveur)
    let permanentUserDataInstance = null;
    let currentEpoch = null;
    // Incrémenté quand le serveur signale un changement des versions
    // (création, publication) : le composant recharge alors la liste
    const versionsChangedCount = ref(0);

    // Aperçu d'archive : document d'une époque passée chargé temporairement
    // à la place du document vivant, pour le diff annoté des vieilles versions
    let archiveDocInstance = null;
    let archivePermanentUserData = null;

    // État local du statut de collaboration (pour éviter les problèmes de closure)
    let currentStatus = {
        connected: false,
        synced: false,
        syncing: false,
        saving: false,
        saved: false,
        error: null,
        connectionId: null,
        users: [],
        userCount: 0,
        epoch: null,
        staleEpoch: false,
        agentWriting: false,
        agentName: null,
        agentIcon: null,
        channels: {},
        // La personne suivie (id d'un utilisateur, ou 'agent'), cf. setFollowing
        following: null,
        // L'agent suivi est parti un moment : le suivi l'attend (cf. nextAgentFollow)
        followingAway: false,
    };

    // Helper pour mettre à jour le statut
    const updateStatus = updates => {
        currentStatus = { ...currentStatus, ...updates };
        setCollaborationStatus(currentStatus);
    };

    // Couleur de Brispr : paramètre du composant, prioritaire sur celle du collab
    const agentColor = () => content.value.agentColor || AGENT.color;

    // Mémorise l'époque courante et la propage aux paramètres de reconnexion :
    // si le serveur compacte le document pendant une coupure, la reconnexion
    // avec une époque périmée sera rejetée (stale-epoch) au lieu de fusionner
    // un état local obsolète (ce qui dupliquerait tout le contenu)
    const setEpoch = epoch => {
        currentEpoch = epoch;
        const wsParams = provider.value?.configuration?.websocketProvider?.configuration?.parameters;
        if (wsParams) wsParams.epoch = epoch;
        updateStatus({ epoch });
    };

    // Configuration de collaboration
    const collabConfig = computed(() => ({
        enabled: content.value.enableCollaboration || false,
        websocketUrl: content.value.websocketUrl || '',
        documentId: content.value.documentId || '',
        authToken: content.value.authToken || '',
        userName: content.value.userName || 'Anonymous',
        userId: content.value.userId || '',
        // La couleur de l'utilisateur, celle de son avatar (hex) : son curseur
        // et sa sélection la prennent chez tout le monde
        userColor: /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(content.value.userColor || '').trim())
            ? String(content.value.userColor).trim()
            : '',
        versionDiffColorMode: content.value.versionDiffColorMode || 'default',
        autoConnect: content.value.autoConnect ?? true,
        saveMode: content.value.saveMode || 'manual',
        saveDebounce: content.value.saveDebounce ?? 2000,
        maxConnectionAttempts: content.value.maxConnectionAttempts || 5,
        // Branché sur la session de la page (cf. utils/bridgeProvider) : aucune
        // connexion propre, et le comportement du serveur du template (pas de
        // versions, l'enregistrement est tenu par le composant de la session)
        bridge: content.value.collabBridge === true,
        protocol:
            content.value.collabBridge === true || content.value.collabProtocol === 'template' ? 'template' : 'brispr',
    }));

    // Serveur de collaboration du template (Search, Image…) : enregistrement et
    // états du serveur par canaux, écriture du serveur annoncée par l'awareness
    // (user.writer), pas de versions. Sinon brispr-collab, comme avant
    const isTemplate = () => collabConfig.value.protocol === 'template';

    // L'agent qui écrit : Brispr (brispr-collab) ou l'écrivain du serveur du
    // template (POST /collab/write : { user: { name, writer: true } }, sans id)
    const isAgentUser = user => !!user && (user.id === AGENT.id || user.writer === true);

    // L'agent écrit-il ? Brispr écrit tant qu'il est là ; l'auteur du serveur
    // du template le dit (writing faux : il lit le document, POST /collab/presence)
    const isWritingAgent = user => user.id === AGENT.id || user.writing === true;

    // L'icône d'un agent (favicon de son fournisseur…) : une adresse https, sinon rien
    const agentIconOf = user => (typeof user.icon === 'string' && /^https:\/\//.test(user.icon) ? user.icon : null);

    // Vérification si la collaboration doit être activée
    const shouldEnableCollaboration = computed(() => {
        // Branché sur la session de la page : pas d'adresse de serveur à donner
        return (
            collabConfig.value.enabled &&
            collabConfig.value.documentId &&
            (collabConfig.value.bridge || collabConfig.value.websocketUrl)
        );
    });

    // Palette de couleurs utilisateurs (couleurs foncées et saturées)
    const USER_COLORS = [
        '#6B46C1', // Violet foncé
        '#DC2626', // Rouge foncé
        '#EA580C', // Orange foncé
        '#CA8A04', // Jaune moutarde
        '#0284C7', // Bleu foncé
        '#0D9488', // Teal foncé
        '#16A34A', // Vert foncé
        '#65A30D', // Vert lime foncé
        '#C026D3', // Magenta foncé
        '#DB2777', // Rose foncé
        '#7C3AED', // Indigo foncé
        '#0891B2', // Cyan foncé
    ];

    const getRandomColor = () => USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];

    // Clé d'identité de l'utilisateur local (stable) : id, fallback nom
    const localUserKey = () => collabConfig.value.userId || collabConfig.value.userName || 'Anonymous';

    // Utilisateur local sans identité propre : le hash sur 'Anonymous'
    // donnerait la même couleur à tous les anonymes
    const isAnonymousLocal = () =>
        !collabConfig.value.userId && (collabConfig.value.userName || 'Anonymous') === 'Anonymous';

    // Couleur du curseur local : déterministe pour un utilisateur identifié,
    // dérivée du clientID Yjs (unique par session) pour un anonyme
    const localCursorColor = () =>
        collabConfig.value.userColor ||
        (isAnonymousLocal() && ydocInstance
            ? colorForUser(`anon-${ydocInstance.clientID}`)
            : colorForUser(localUserKey()));

    // Garantit des couleurs distinctes entre anonymes : si un autre
    // participant (de clientID inférieur — un seul des deux bouge) a la même
    // couleur, l'utilisateur local prend la première couleur libre de la
    // palette. Convergence assurée jusqu'à 12 participants simultanés.
    const resolveAnonymousColorCollision = () => {
        if (!isAnonymousLocal() || !provider.value?.awareness) return;
        const awareness = provider.value.awareness;
        const myClientId = awareness.clientID;
        const states = awareness.getStates();
        const me = states.get(myClientId)?.user;
        if (!me?.color) return;

        const others = [...states.entries()].filter(([clientId, state]) => clientId !== myClientId && state.user?.color);
        const conflict = others.some(([clientId, state]) => state.user.color === me.color && clientId < myClientId);
        if (!conflict) return;

        const used = new Set(others.map(([, state]) => state.user.color));
        const free = USER_COLORS.find(color => !used.has(color));
        if (free && free !== me.color) {
            awareness.setLocalStateField('user', { ...me, color: free });
        }
    };

    // Différencie les sessions simultanées d'un même utilisateur identifié
    // (deux onglets → deux couleurs de curseur). Même logique de convergence
    // que pour les anonymes : seule la session au clientID supérieur bouge,
    // et une couleur attribuée reste figée tant qu'il n'y a pas de conflit.
    // La couleur de remplacement décale depuis la couleur de base dans la
    // palette (base+1, base+2, …), garantie distincte des autres sessions.
    const resolveDuplicateSessionColorCollision = () => {
        if (isAnonymousLocal() || !provider.value?.awareness) return;
        const awareness = provider.value.awareness;
        const myClientId = awareness.clientID;
        const states = awareness.getStates();
        const me = states.get(myClientId)?.user;
        if (!me?.color) return;

        const myKey = String(localUserKey());
        const siblings = [...states.entries()].filter(
            ([clientId, state]) =>
                clientId !== myClientId &&
                state.user?.color &&
                String(state.user.id || state.user.name || '') === myKey
        );
        const conflict = siblings.some(
            ([clientId, state]) => state.user.color === me.color && clientId < myClientId
        );
        if (!conflict) return;

        const used = new Set(siblings.map(([, state]) => state.user.color));
        // Le premier écran garde sa couleur (celle de son avatar si elle est
        // donnée, cf. userColor) ; les suivants en prennent une autre de la palette
        const baseIndex = Math.max(0, USER_COLORS.indexOf(colorForUser(myKey)));
        for (let offset = 1; offset < USER_COLORS.length; offset++) {
            const candidate = USER_COLORS[(baseIndex + offset) % USER_COLORS.length];
            if (!used.has(candidate)) {
                awareness.setLocalStateField('user', { ...me, color: candidate });
                return;
            }
        }
    };

    // Couleur déterministe par utilisateur : même id → même couleur,
    // partout (curseurs, liste users, diffs de version) et à chaque session
    const colorForUser = key => {
        if (key === AGENT.id) return agentColor();
        const str = String(key || 'anonymous');
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash * 31 + str.charCodeAt(i)) | 0;
        }
        return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
    };

    // Mapping utilisateur → couleur pour les diffs de version (ySync).
    // Clé = la même que PermanentUserData (userId, fallback userName),
    // alimenté pour soi à l'init et pour les autres via l'awareness.
    const ychangeColorMapping = new Map();
    const registerUserColor = (key, color = null) => {
        if (!key) return;
        // La couleur annoncée par l'utilisateur (son avatar), sinon dérivée de son identité
        const dark = (key !== AGENT.id && color) || colorForUser(key);
        // La couleur de Brispr est un paramètre : peut-être pas un hex (couleur de thème)
        const light = /^#[0-9a-f]{6}$/i.test(dark) ? `${dark}26` : `color-mix(in srgb, ${dark} 15%, transparent)`;
        ychangeColorMapping.set(String(key), { light, dark });
    };
    watch(agentColor, () => registerUserColor(AGENT.id));

    // Brispr reste dans la liste des utilisateurs après son départ : le temps
    // que son texte finisse de se dévoiler (releaseAgent, appelé par
    // l'éditeur), puis agentLingerDelay secondes
    let lingeringAgent = null;
    let agentLingerTimer = null;
    // La liste des utilisateurs publiée en dernier (cf. awareness)
    let lastUsersSignature = null;

    // Utilisateurs présents d'après l'awareness, Brispr avec la couleur du paramètre
    const readUsers = () =>
        Array.from(provider.value?.awareness?.getStates().entries() ?? [])
            .filter(([, state]) => state.user)
            .map(([clientId, state]) => ({
                // La connexion (un écran) : une même personne sur deux écrans en
                // a deux ; self, celle de cet éditeur (on ne la suit pas)
                clientId,
                ...(clientId === provider.value?.awareness?.clientID ? { self: true } : {}),
                name: state.user.name,
                color: isAgentUser(state.user) ? agentColor() : state.user.color,
                id: state.user.id || null,
                ...(isAgentUser(state.user)
                    ? {
                          agent: true,
                          writing: isWritingAgent(state.user),
                          ...(agentIconOf(state.user) ? { icon: agentIconOf(state.user) } : {}),
                          // Couleur de sa marque, donnée par le serveur (Claude…) ;
                          // `color` reste celle du paramètre de l'agent
                          ...(brandColorOf(state.user) ? { brandColor: brandColorOf(state.user) } : {}),
                      }
                    : {}),
            }));

    // Le suivi de l'agent : son nom et depuis quand il est parti (cf.
    // nextAgentFollow) ; le minuteur relit la liste à la fin de l'attente
    let followedAgent = null;
    let agentFollowTimer = null;

    // Qui suivre après un changement de la liste : un collaborateur qui part
    // est lâché ; l'agent est attendu AGENT_FOLLOW_GRACE_MS (il s'absente
    // entre deux appels), s'il revient sous le même nom
    const followUpdate = users => {
        const key = currentStatus.following;
        if (!key) return {};
        if (key !== FOLLOW_AGENT) {
            return followedPresent(users, key, provider.value?.awareness?.clientID ?? null) ? {} : { following: null };
        }
        clearTimeout(agentFollowTimer);
        followedAgent = nextAgentFollow(followedAgent, users, Date.now());
        if (!followedAgent) return { following: null, followingAway: false };
        const { awaySince } = followedAgent;
        if (awaySince != null) {
            agentFollowTimer = setTimeout(() => publishUsers(), awaySince + AGENT_FOLLOW_GRACE_MS - Date.now() + 50);
        }
        return { followingAway: awaySince != null };
    };

    // Publie la liste (statut + collab:awareness-update), avec Brispr tant
    // qu'il s'attarde après son départ, et qui suivre (cf. followUpdate)
    const publishUsers = (users = readUsers()) => {
        if (lingeringAgent && !users.some(user => user.agent)) {
            users = [...users, { ...lingeringAgent, color: agentColor() }];
        }

        updateStatus({
            users,
            userCount: users.length,
            ...followUpdate(users),
        });

        emit('trigger-event', {
            name: 'collab:awareness-update',
            event: {
                users,
                count: users.length,
                timestamp: new Date().toISOString(),
            },
        });
    };

    const clearAgentLinger = () => {
        clearTimeout(agentLingerTimer);
        agentLingerTimer = null;
    };

    const releaseAgent = () => {
        if (!lingeringAgent || currentStatus.agentWriting) return;
        clearAgentLinger();
        const delay = Number(content.value.agentLingerDelay ?? 10) * 1000;
        agentLingerTimer = setTimeout(() => {
            agentLingerTimer = null;
            lingeringAgent = null;
            publishUsers();
        }, Math.max(0, delay));
    };

    // Un message des canaux du serveur du template : les canaux tenus dans
    // collaborationStatus.channels, l'enregistrement (canal save) dans le
    // statut. Les événements ne partent que pour un message en direct, pas
    // pour l'instantané rejoué à chaque (re)connexion
    const handleChannelMessage = data => {
        const applied = applyChannelMessage(currentStatus.channels, data);
        if (!applied) return;
        const save = applied.live ? (applied.channel === 'save' ? applied.message : null) : lastMessage(applied.channels, 'save');
        updateStatus({ channels: applied.channels, ...(saveStatusOf(save) ?? {}) });

        emit('trigger-event', {
            name: 'collab:channels-update',
            event: {
                channels: applied.channels,
                channel: applied.channel,
                message: applied.message,
                timestamp: new Date().toISOString(),
            },
        });
        if (!applied.live || applied.channel !== 'save') return;
        const timestamp = new Date().toISOString();
        if (save?.state === 'saving') {
            emit('trigger-event', { name: 'collab:saving', event: { timestamp, saveId: null } });
        } else if (save?.state === 'saved') {
            emit('trigger-event', { name: 'collab:saved', event: { timestamp, saveId: null } });
        } else if (save?.state === 'error') {
            emit('trigger-event', {
                name: 'collab:error',
                event: { error: 'save-error', message: 'save-error', timestamp, saveId: null },
            });
        }
    };

    // Configuration des event listeners du provider
    const setupCollaborationListeners = () => {
        if (!provider.value) return;

        // Événement de connexion
        provider.value.on('connect', () => {
            connectionAttempts.value = 0;

            // LOG DE SUCCÈS CLAIR
            console.log('✅ [Collaboration] Successfully connected to Hocuspocus server!', {
                documentId: collabConfig.value.documentId,
                websocketUrl: collabConfig.value.websocketUrl,
                userName: collabConfig.value.userName,
            });

            updateStatus({
                connected: true,
                error: null,
            });

            emit('trigger-event', {
                name: 'collab:connected',
                event: {
                    documentId: collabConfig.value.documentId,
                    timestamp: new Date().toISOString(),
                    connectionId: provider.value.connection?.connectionId || null,
                },
            });
        });

        // Événement de déconnexion
        provider.value.on('disconnect', ({ event }) => {
            updateStatus({
                connected: false,
                synced: false,
            });

            emit('trigger-event', {
                name: 'collab:disconnected',
                event: {
                    documentId: collabConfig.value.documentId,
                    timestamp: new Date().toISOString(),
                    reason: event?.reason || 'unknown',
                },
            });
        });

        // Événement de synchronisation
        provider.value.on('synced', () => {
            // LOG DE SUCCÈS POUR LA SYNC
            console.log('✅ [Collaboration] Document synced successfully!', {
                documentId: collabConfig.value.documentId,
            });

            updateStatus({
                synced: true,
                syncing: false,
            });

            // Demander l'époque courante au serveur (versionnage/compaction,
            // brispr-collab seulement)
            if (!isTemplate()) {
                try {
                    provider.value.sendStateless(JSON.stringify({ action: 'get-epoch' }));
                } catch (e) {
                    console.warn('[Collaboration] Failed to request epoch:', e);
                }
            }

            emit('trigger-event', {
                name: 'collab:synced',
                event: {
                    documentId: collabConfig.value.documentId,
                    timestamp: new Date().toISOString(),
                    state: 'synced',
                },
            });
        });

        // Événement de synchronisation en cours
        provider.value.on('status', ({ status }) => {
            if (status === 'connecting' || status === 'syncing') {
                updateStatus({
                    syncing: true,
                });

                emit('trigger-event', {
                    name: 'collab:syncing',
                    event: {
                        documentId: collabConfig.value.documentId,
                        timestamp: new Date().toISOString(),
                        state: status,
                    },
                });
            }
        });

        // Événement d'erreur
        provider.value.on('error', ({ error }) => {
            connectionAttempts.value++;

            // Utiliser console.warn au lieu de console.error pour les premières tentatives
            const logLevel = connectionAttempts.value < collabConfig.value.maxConnectionAttempts ? 'warn' : 'error';

            console[logLevel](
                `[Collaboration] Connection ${logLevel} (attempt ${connectionAttempts.value}/${collabConfig.value.maxConnectionAttempts}):`,
                {
                    errorName: error.name,
                    errorMessage: error.message,
                    documentId: collabConfig.value.documentId,
                    websocketUrl: collabConfig.value.websocketUrl,
                }
            );

            updateStatus({
                error: error.message,
            });

            emit('trigger-event', {
                name: 'collab:error',
                event: {
                    error: error.name,
                    message: error.message,
                    timestamp: new Date().toISOString(),
                    attempt: connectionAttempts.value,
                    maxAttempts: collabConfig.value.maxConnectionAttempts,
                },
            });

            // Retry logic avec nombre de tentatives configurable
            if (connectionAttempts.value < collabConfig.value.maxConnectionAttempts) {
                const retryDelay = 2000 * connectionAttempts.value;
                console.log(`[Collaboration] Retrying in ${retryDelay}ms...`);
                setTimeout(() => {
                    if (provider.value && !provider.value.isConnected) {
                        provider.value.connect();
                    }
                }, retryDelay);
            } else {
                console.error(`[Collaboration] Max connection attempts reached. Stopping retries.`);
            }
        });

        // Awareness (présence des utilisateurs)
        if (provider.value.awareness) {
            provider.value.awareness.on('change', () => {
                const users = readUsers();

                // Curseurs et souris changent l'awareness à chaque mouvement :
                // rien n'est republié tant que la liste des utilisateurs ne
                // change pas
                const signature = JSON.stringify(users);
                if (signature === lastUsersSignature) {
                    resolveAnonymousColorCollision();
                    resolveDuplicateSessionColorCollision();
                    return;
                }
                lastUsersSignature = signature;

                // Alimenter le mapping de couleurs des diffs de version
                // avec les utilisateurs présents (même clé que PermanentUserData)
                users.forEach(user => registerUserColor(user.id || user.name, user.color));

                // Un agent qui écrit (Brispr, ou l'auteur d'une écriture du
                // serveur) : gardé pour rester affiché un moment après son
                // départ. Un agent qui ne fait que lire part avec sa présence
                const agent = users.find(user => user.agent && user.writing);
                if (agent) {
                    lingeringAgent = agent;
                    clearAgentLinger();
                }
                const agentWriting = !!agent;
                if (agentWriting !== !!currentStatus.agentWriting) {
                    updateStatus({ agentWriting });
                }
                if (agent && agent.name !== currentStatus.agentName) {
                    updateStatus({ agentName: agent.name || null });
                }
                if (agent && (agent.icon || null) !== currentStatus.agentIcon) {
                    updateStatus({ agentIcon: agent.icon || null });
                }

                // Éviter que deux anonymes partagent la même couleur
                resolveAnonymousColorCollision();

                // Éviter que deux sessions d'un même utilisateur identifié
                // partagent la même couleur de curseur
                resolveDuplicateSessionColorCollision();

                publishUsers(users);
            });
        }

        // Écouter les messages stateless du serveur (save-state)
        provider.value.on('stateless', ({ payload }) => {
            try {
                const data = JSON.parse(payload);
                if (isTemplate()) {
                    handleChannelMessage(data);
                    return;
                }
                if (data.action === 'save-state') {
                    // Le serveur DOIT renvoyer le saveId pour permettre le tracking
                    const saveId = data.saveId || null;

                    if (data.state === 'saving') {
                        updateStatus({ saving: true, saved: false });
                        emit('trigger-event', {
                            name: 'collab:saving',
                            event: {
                                timestamp: new Date().toISOString(),
                                saveId,
                            },
                        });
                    } else if (data.state === 'saved') {
                        updateStatus({ saving: false, saved: true });
                        emit('trigger-event', {
                            name: 'collab:saved',
                            event: {
                                timestamp: new Date().toISOString(),
                                saveId,
                            },
                        });
                    } else if (data.state === 'error') {
                        updateStatus({ saving: false, saved: false, error: data.message });
                        emit('trigger-event', {
                            name: 'collab:error',
                            event: {
                                error: 'save-error',
                                message: data.message,
                                timestamp: new Date().toISOString(),
                                saveId,
                            },
                        });
                    }
                } else if (data.action === 'epoch') {
                    setEpoch(data.epoch);
                } else if (data.action === 'version-created') {
                    if (data.created) versionsChangedCount.value++;
                    emit('trigger-event', {
                        name: 'collab:version-created',
                        event: {
                            created: !!data.created,
                            versionNumber: data.versionNumber ?? null,
                            label: data.label ?? null,
                            error: data.error ?? null,
                            timestamp: new Date().toISOString(),
                        },
                    });
                } else if (data.action === 'versions-changed') {
                    versionsChangedCount.value++;
                } else if (data.action === 'content-replaced') {
                    emit('trigger-event', {
                        name: 'collab:content-replaced',
                        event: {
                            documentName: data.documentName ?? null,
                            timestamp: new Date().toISOString(),
                        },
                    });
                }
            } catch (e) {
                console.warn('[Collaboration] Failed to parse stateless message:', e);
            }
        });

        // Rejet d'authentification — cas particulier : époque périmée.
        // L'état Yjs local appartient à une époque compactée côté serveur,
        // il faut repartir d'un document vierge (via le watcher staleEpoch
        // du composant, qui ré-initialise la collaboration ET l'éditeur).
        provider.value.on('authenticationFailed', ({ reason }) => {
            const message = typeof reason === 'string' ? reason : reason?.message || '';
            if (message.includes('stale-epoch')) {
                console.warn('[Collaboration] Stale epoch detected, local state must be reset:', message);
                emit('trigger-event', {
                    name: 'collab:stale-epoch',
                    event: {
                        documentId: collabConfig.value.documentId,
                        epoch: currentEpoch,
                        timestamp: new Date().toISOString(),
                    },
                });
                currentEpoch = null;
                updateStatus({ staleEpoch: true, error: 'stale-epoch' });
            } else {
                updateStatus({ error: message || 'authentication failed' });
                emit('trigger-event', {
                    name: 'collab:error',
                    event: {
                        error: 'authentication-failed',
                        message,
                        timestamp: new Date().toISOString(),
                    },
                });
            }
        });
    };

    // Initialisation de la collaboration
    const initializeCollaboration = () => {
        // Nettoyer si déjà existant
        destroyCollaboration();

        if (!shouldEnableCollaboration.value) {
            return;
        }

        try {
            // Créer le document Yjs et le stocker directement.
            // gc: false — conserve l'historique localement, indispensable pour
            // rendre les snapshots de versions dans l'éditeur (compare mode)
            ydocInstance = new Y.Doc({ gc: false });

            // Attribution durable par utilisateur (qui a écrit quoi) pour la
            // comparaison de versions — stockée dans le document lui-même.
            // Clé = userId (stable face aux renommages et homonymes),
            // fallback userName ; la résolution id → nom se fait côté UI.
            // Pas sur le serveur du template : PermanentUserData écrit dans
            // le Y.Doc (son état est gardé en base), sans versions à attribuer
            if (!isTemplate()) {
                permanentUserDataInstance = new Y.PermanentUserData(ydocInstance);
                permanentUserDataInstance.setUserMapping(
                    ydocInstance,
                    ydocInstance.clientID,
                    localUserKey()
                );
            }
            registerUserColor(localUserKey(), localCursorColor());
            // Brispr garde sa couleur dans les diffs, même une fois parti
            registerUserColor(AGENT.id);

            // Branché sur la session de la page : le provider du pont tient la
            // place du HocuspocusProvider. Il ne démarre qu'une fois les
            // écouteurs posés ; une nouvelle session (après une coupure)
            // demande un document neuf, par le même chemin qu'une époque
            // périmée (watcher staleEpoch du composant)
            if (collabConfig.value.bridge) {
                provider.value = markRaw(
                    new BridgeProvider({
                        name: collabConfig.value.documentId,
                        document: ydocInstance,
                        onReset: () => updateStatus({ staleEpoch: true }),
                    })
                );
                setupCollaborationListeners();
                provider.value.connect();
                isCollaborating.value = true;
                return;
            }

            // Nettoyer l'URL WebSocket (enlever les slashes finaux)
            const cleanBaseUrl = collabConfig.value.websocketUrl.replace(/\/+$/, '');

            // HocuspocusProvider attend:
            // - url: l'URL du serveur WebSocket
            // - name: le nom du document (sera ajouté à l'URL par le provider)
            const providerConfig = {
                url: cleanBaseUrl, // URL de base sans le documentId
                name: collabConfig.value.documentId, // Le provider ajoutera automatiquement /{name}
                document: ydocInstance,
                // Fonction, relue à chaque (re)connexion : le serveur réautorise
                // les connexions et refuse un JWT expiré, la reconnexion doit
                // donc reprendre le token courant, pas celui de l'ouverture.
                // Sans token, undefined : le provider n'envoie alors aucune
                // authentification (une fonction en enverrait une, vide, aussitôt
                // refusée) ; le watcher d'authToken relance quand il arrive
                token: collabConfig.value.authToken ? () => collabConfig.value.authToken || '' : undefined,
                // Ping toutes les 30s pour éviter les coupures par proxies/firewalls
                keepAlive: 30000,
                // Ajoute ?saveMode=...&userName=...&saveDebounce=... à l'URL WebSocket
                parameters: {
                    saveMode: collabConfig.value.saveMode,
                    saveDebounce: collabConfig.value.saveDebounce,
                    userName: collabConfig.value.userName,
                },
                // Garde onAuthenticate pour la logique de token
                onAuthenticate: () => ({
                    token: collabConfig.value.authToken,
                }),
            };

            console.log('[Collaboration] Initializing connection with config:', {
                baseUrl: cleanBaseUrl,
                documentId: providerConfig.name,
                willConnectTo: `${cleanBaseUrl}/${providerConfig.name}`,
                hasToken: !!collabConfig.value.authToken,
                saveMode: collabConfig.value.saveMode,
                saveDebounce: collabConfig.value.saveDebounce,
                userName: collabConfig.value.userName,
            });

            // Créer le provider Hocuspocus
            provider.value = markRaw(new HocuspocusProvider(providerConfig));

            // Configurer les event listeners
            setupCollaborationListeners();

            isCollaborating.value = true;
        } catch (error) {
            console.error('Error initializing collaboration:', error);
            emit('trigger-event', {
                name: 'collab:error',
                event: {
                    error: error.name,
                    message: error.message,
                    timestamp: new Date().toISOString(),
                },
            });
        }
    };

    // Destruction de la collaboration
    const destroyCollaboration = () => {
        if (provider.value) {
            provider.value.destroy();
            provider.value = null;
        }

        if (ydocInstance) {
            ydocInstance.destroy();
            ydocInstance = null;
        }

        exitArchivePreview();
        permanentUserDataInstance = null;
        currentEpoch = null;
        isCollaborating.value = false;
        connectionAttempts.value = 0;
        clearAgentLinger();
        lingeringAgent = null;
        lastUsersSignature = null;
        followedAgent = null;
        clearTimeout(agentFollowTimer);

        // Réinitialiser l'état local et le statut externe
        currentStatus = {
            connected: false,
            synced: false,
            syncing: false,
            saving: false,
            saved: false,
            error: null,
            connectionId: null,
            users: [],
            userCount: 0,
            epoch: null,
            staleEpoch: false,
            agentWriting: false,
            agentName: null,
            agentIcon: null,
            channels: {},
            following: null,
            followingAway: false,
        };
        setCollaborationStatus(currentStatus);
    };

    // Actions publiques
    const connectCollaboration = () => {
        if (!provider.value) {
            // Sera initialisé par le watcher ou manuellement
            return;
        } else if (!provider.value.isConnected) {
            provider.value.connect();
        }
    };

    const disconnectCollaboration = () => {
        if (provider.value && provider.value.isConnected) {
            provider.value.disconnect();
        }
    };

    const attemptConnection = () => {
        console.log('[Collaboration] Manually attempting connection (resetting retry counter)');
        // Réinitialiser le compteur de tentatives
        connectionAttempts.value = 0;
        // Réinitialiser et reconnecter
        initializeCollaboration();
    };

    const forceSync = () => {
        if (provider.value && provider.value.isConnected) {
            provider.value.forceSync();
        }
    };

    const getConnectionStatus = () => {
        return {
            connected: provider.value?.isConnected || false,
            synced: provider.value?.isSynced || false,
            documentId: collabConfig.value.documentId,
            users: currentStatus.users || [],
            userCount: currentStatus.userCount || 0,
        };
    };

    // Résolution id → nom des auteurs (infobulle des diffs, statistiques
    // des versions), via la propriété bindable versionDiffAuthors. Deux
    // formats acceptés : objet { userId: name } ou tableau
    // [{ id|user_id, name|display_name }]. Lue à l'usage : la table peut
    // arriver après le chargement.
    const resolveAuthor = user => {
        if (user === AGENT.id) return AGENT.name;
        const authors = content.value.versionDiffAuthors;
        if (!authors) return user;
        if (Array.isArray(authors)) {
            const found = authors.find(a => a && (a.id === user || a.user_id === user));
            return found?.name || found?.display_name || user;
        }
        if (typeof authors === 'object' && authors[user]) {
            return authors[user];
        }
        return user;
    };

    // Obtenir les extensions Tiptap pour la collaboration
    const getCollaborationExtensions = () => {
        if (!isCollaborating.value || !ydocInstance) return [];

        if (!provider.value) {
            console.warn('[Collaboration] ⚠️ Provider is null, CollaborationCursor may not work');
        }

        // IMPORTANT: Créer une référence stable pour éviter les problèmes de timing
        const doc = ydocInstance;
        const prov = provider.value;

        if (!doc) {
            console.error('[Collaboration] ❌ ydocInstance is null when creating extensions!');
            return [];
        }

        // Palette d'attribution pour la comparaison de versions : mêmes
        // couleurs que les curseurs, mapping déterministe par utilisateur
        // (ychangeColorMapping), fallback sur la palette pour les inconnus
        const ychangeColors = USER_COLORS.map(dark => ({ light: `${dark}26`, dark }));

        const ychangeOptions = {
            colorMode: collabConfig.value.versionDiffColorMode,
            resolveAuthor,
        };

        const extensions = [
            Collaboration.configure({
                // En aperçu d'archive, l'éditeur est branché sur le document
                // archivé (lecture seule) au lieu du document vivant
                document: archiveDocInstance || doc,
                field: 'default',
                ySyncOptions: {
                    permanentUserData:
                        archivePermanentUserData || permanentUserDataInstance,
                    colors: ychangeColors,
                    colorMapping: ychangeColorMapping,
                },
            }),
            // Schéma + rendu des annotations de versions (snapshot compare)
            YChangeMark.configure(ychangeOptions),
            YChangeNodeAttrs.configure(ychangeOptions),
        ];

        // Ajouter CollaborationCursor (pas en aperçu d'archive : les curseurs
        // temps réel appartiennent au document vivant). Il ne voit de
        // l'awareness que les curseurs et les utilisateurs : la souris des
        // collaborateurs ne lui fait pas dispatcher de transaction
        if (prov && !archiveDocInstance) {
            extensions.push(
                FilteredCollaborationCursor.configure({
                    provider: { awareness: createCursorAwareness(prov.awareness) },
                    user: {
                        name: collabConfig.value.userName || 'Anonymous',
                        color: localCursorColor(),
                        id: collabConfig.value.userId || null,
                    },
                })
            );
        }

        return extensions;
    };

    // Mettre à jour le nom d'utilisateur dans awareness. La couleur courante
    // est préservée (elle peut avoir été réattribuée par un résolveur de
    // collision) ; fallback sur la couleur dérivée de l'identité
    // La couleur de l'utilisateur changée (userColor) : son curseur la prend
    const updateUserColor = () => {
        const awareness = provider.value?.awareness;
        if (!awareness) return;
        const current = awareness.getStates().get(awareness.clientID)?.user;
        if (!current) return;
        const color = localCursorColor();
        if (current.color !== color) awareness.setLocalStateField('user', { ...current, color });
        registerUserColor(localUserKey(), color);
    };

    const updateUserName = newName => {
        if (provider.value?.awareness) {
            const awareness = provider.value.awareness;
            const current = awareness.getStates().get(awareness.clientID)?.user;
            awareness.setLocalStateField('user', {
                name: newName,
                color: current?.color || localCursorColor(),
                id: collabConfig.value.userId || null,
            });
        }
    };

    // Envoyer un signal de sauvegarde au serveur via stateless message
    // IMPORTANT: Le serveur DOIT renvoyer le saveId dans sa réponse stateless
    // pour permettre le tracking de sauvegardes multiples simultanées
    const sendSaveSignal = (force = false, saveId = null) => {
        // Serveur du template : { type: 'collab:save' }, sans saveId. Pas
        // d'état « saving » d'avance : le serveur ignore la demande d'un viewer
        // ou trop rapprochée, c'est le canal save qui dit l'enregistrement
        if (isTemplate()) {
            // Branché sur la session de la page : l'enregistrement se demande au
            // composant qui tient la session, rien ne part d'ici
            if (collabConfig.value.bridge) return false;
            if (!provider.value?.isConnected) return false;
            provider.value.sendStateless(SAVE_REQUEST);
            return true;
        }
        if (provider.value && provider.value.isConnected) {
            updateStatus({ saving: true, saved: false });
            provider.value.sendStateless(
                JSON.stringify({
                    action: 'save-document',
                    payload: { force, saveId },
                })
            );
            console.log('[Collaboration] Save signal sent to server', { force, saveId });
            return true;
        }
        console.warn('[Collaboration] Cannot send save signal: provider not connected');
        return false;
    };

    // Demander au serveur de créer une version nommée du document
    // Réponse : message stateless { action: "version-created", ... }
    const sendCreateVersionSignal = (label = null) => {
        if (isTemplate()) {
            console.warn('[Collaboration] Versions are not available on the template collaboration server');
            return false;
        }
        if (provider.value && provider.value.isConnected) {
            provider.value.sendStateless(
                JSON.stringify({
                    action: 'create-version',
                    payload: { label },
                })
            );
            console.log('[Collaboration] Create-version signal sent', { label });
            return true;
        }
        console.warn('[Collaboration] Cannot send create-version signal: provider not connected');
        return false;
    };

    // La personne suivie (collaborationStatus.following) : l'id d'un
    // utilisateur, 'agent', ou null. Le composant fait défiler et dit le
    // changement (collab:follow-change) ; la liste des utilisateurs arrête le
    // suivi de qui part, attend un moment l'agent (cf. followUpdate)
    const setFollowing = key => {
        const following = key || null;
        if ((currentStatus.following ?? null) === following) return;
        clearTimeout(agentFollowTimer);
        followedAgent = following === FOLLOW_AGENT ? nextAgentFollow(null, currentStatus.users, Date.now()) : null;
        updateStatus({ following, followingAway: false });
    };

    const getEpoch = () => currentEpoch;
    const getPermanentUserData = () => permanentUserDataInstance;

    // ===== Aperçu d'archive (diff annoté des époques passées) =====

    const enterArchivePreview = base64Binary => {
        exitArchivePreview();
        const binary = Uint8Array.from(atob(base64Binary), c => c.charCodeAt(0));
        archiveDocInstance = new Y.Doc({ gc: false });
        Y.applyUpdate(archiveDocInstance, binary);
        // L'attribution (PermanentUserData) est stockée dans le document
        // archivé lui-même : on la relit telle quelle
        archivePermanentUserData = new Y.PermanentUserData(archiveDocInstance);
        return archiveDocInstance;
    };

    const exitArchivePreview = () => {
        if (archiveDocInstance) {
            archiveDocInstance.destroy();
            archiveDocInstance = null;
            archivePermanentUserData = null;
        }
    };

    const isArchivePreview = () => !!archiveDocInstance;

    // Document sur lequel opèrent les comparaisons de versions :
    // l'archive quand un aperçu d'archive est actif, sinon le doc vivant
    const getCompareDoc = () => archiveDocInstance || ydocInstance;

    // La propriété collabBridge change en cours de route : on repart d'un
    // document neuf sur le bon provider, par le chemin d'une époque périmée
    // (le composant ré-initialise la collaboration et l'éditeur)
    watch(
        () => collabConfig.value.bridge,
        () => {
            if (isCollaborating.value && shouldEnableCollaboration.value) updateStatus({ staleEpoch: true });
        }
    );

    // Cleanup automatique
    onBeforeUnmount(() => {
        clearAgentLinger();
        clearTimeout(agentFollowTimer);
        if (provider.value) {
            provider.value.destroy();
        }
        if (ydocInstance) {
            ydocInstance.destroy();
        }
    });

    return {
        // États
        ydoc,
        provider,
        isCollaborating,
        collabConfig,
        shouldEnableCollaboration,
        isTemplate,
        versionsChangedCount,

        // Méthodes
        initializeCollaboration,
        destroyCollaboration,
        connectCollaboration,
        disconnectCollaboration,
        attemptConnection,
        forceSync,
        getConnectionStatus,
        getCollaborationExtensions,
        updateUserName,
        updateUserColor,
        getRandomColor,
        colorForUser,
        releaseAgent,
        setFollowing,
        sendSaveSignal,
        sendCreateVersionSignal,
        getEpoch,
        getPermanentUserData,
        resolveAuthor,
        enterArchivePreview,
        exitArchivePreview,
        isArchivePreview,
        getCompareDoc,
    };
}
