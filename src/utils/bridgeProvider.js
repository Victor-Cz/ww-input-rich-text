// Collaboration par la session de la page (propriété `collabBridge`).
//
// Un autre composant de la page tient déjà une session de collaboration sur le
// même document et l'éditeur s'y branche au lieu d'ouvrir sa propre
// connexion : une seule connexion, une seule présence pour la page. Deux
// façons de la trouver :
// - posé dans un ww-collab-wrapper : la session du wrapper
//   (`inject('wwCollab')`, cf. wrapperRegistry) ;
// - sinon, le pont de la fenêtre, `window.__wwCollabBridge`, ouvert par le
//   canevas ww-vueflow-wrapper (propriété `collabBridge`).
//
// BridgeProvider tient la place du HocuspocusProvider : mêmes événements
// (`connect`, `disconnect`, `synced`, `status`), mêmes champs lus par
// useCollaboration (`awareness`, `isConnected`, `isSynced`…), pour que le reste
// de la collaboration tourne sans rien savoir du pont.
//
// Rien de Yjs ne traverse le pont : chaque composant embarque sa propre copie de
// Yjs, deux copies ne peuvent pas se partager un document mais se comprennent
// par leurs mises à jour binaires, comme deux clients par le réseau. L'éditeur
// garde donc son propre document, aligné sur celui de la session.
//
// Contrat du pont, partagé avec ww-vueflow-wrapper (composables/useCollabBridge) :
// à ne pas changer d'un seul côté.
// - `window.__wwCollabBridge` : `{ version, get(name), watch(callback) }` ;
//   `watch` prévient à chaque ouverture et fermeture d'une session
//   (`callback(name, session | null)`), d'abord pour celles déjà ouvertes ;
// - une session : `{ name, readOnly(), join(onUpdate) }` ; `join` rend
//   `{ state(), apply(update), leave() }`.
//
// Limites de cette première version : l'awareness est locale (les curseurs des
// collaborateurs ne passent pas encore par le pont), et les messages du serveur
// (enregistrement, canaux) arrivent par le composant qui tient la session.

import { Awareness } from 'y-protocols/awareness';
import * as Y from 'yjs';

/** La clé du pont sur la fenêtre de l'app */
export const BRIDGE_KEY = '__wwCollabBridge';

/** La fenêtre de l'app (celle de l'iframe dans l'éditeur WeWeb), ou l'environnement courant */
const hostWindow = () => globalThis.wwLib?.getFrontWindow?.() ?? globalThis;

/**
 * @name bridgeRegistry
 * @description Le registre des sessions ouvertes de la page, créé au premier
 * besoin : l'éditeur peut être monté avant le composant qui tient la session.
 */
export function bridgeRegistry(target = hostWindow()) {
    if (target[BRIDGE_KEY]) return target[BRIDGE_KEY];
    const sessions = new Map();
    const watchers = new Set();
    const notify = (name, session) => {
        for (const watcher of [...watchers]) {
            try {
                watcher(name, session);
            } catch (error) {
                console.error('Pont de collaboration : un invité a échoué', error);
            }
        }
    };
    target[BRIDGE_KEY] = {
        version: 1,
        get: name => sessions.get(name) ?? null,
        watch: callback => {
            watchers.add(callback);
            for (const [name, session] of sessions) callback(name, session);
            return () => watchers.delete(callback);
        },
        // Réservé aux composants qui tiennent une session
        _open: (name, session) => {
            sessions.set(name, session);
            notify(name, session);
        },
        _close: (name, session) => {
            if (sessions.get(name) !== session) return;
            sessions.delete(name);
            notify(name, null);
        },
    };
    return target[BRIDGE_KEY];
}

/**
 * @name wrapperRegistry
 * @description Le registre d'une seule session : celle du ww-collab-wrapper où
 * l'éditeur est posé (`inject('wwCollab')`, contrat v1 du wrapper), sous la
 * forme du pont de la fenêtre, pour BridgeProvider. Le wrapper ne tient qu'un
 * document : sa session est donnée sous le nom de celui de l'éditeur (`name`).
 * `collab.document` est une ref, non nulle tant que la session est
 * synchronisée ; elle repasse par null à chaque coupure, et la session
 * suivante est neuve. `watchRef` : le `watch` de Vue (passé en argument, pour
 * garder ce module sans Vue).
 */
export function wrapperRegistry(collab, name, watchRef) {
    const sessionOf = link => ({
        name,
        readOnly: () => collab.readOnly?.value === true,
        join: onUpdate => link.join(onUpdate),
    });
    return {
        watch: callback =>
            watchRef(
                () => collab.document?.value ?? null,
                (link, previous) => {
                    if (previous) callback(name, null);
                    if (link) callback(name, sessionOf(link));
                },
                { immediate: true }
            ),
    };
}

/**
 * @name BridgeProvider
 * @description Le provider de l'éditeur quand il se branche sur la session de
 * la page. `connect()` attend la session du document `name`, s'y aligne puis
 * échange les mises à jour dans les deux sens. Une session qui se ferme coupe
 * le lien ; à la suivante, `onReset` demande de repartir d'un document neuf
 * (celui de l'éditeur porte l'état de l'ancienne session).
 */
export class BridgeProvider {
    constructor({ name, document, onReset = () => {}, target, registry } = {}) {
        this.name = name;
        this.document = document;
        this.onReset = onReset;
        this.target = target;
        // La session du wrapper où l'éditeur est posé (cf. wrapperRegistry), sinon le pont de la fenêtre
        this.registry = registry ?? null;
        this.awareness = new Awareness(document);
        this.isConnected = false;
        this.isSynced = false;
        this.listeners = new Map();
        this.session = null;
        this.link = null;
        this.unwatch = null;
        this.startTimer = null;
        this.joinedOnce = false;
        this.destroyed = false;
        // Ce que l'éditeur écrit part dans la session ; ce qui en vient (origine : ce provider) n'y repart pas
        this.onLocalUpdate = (update, origin) => {
            if (origin === this || !this.link) return;
            this.link.apply(update);
        };
    }

    /** Le serveur n'accorde que la lecture à la session (un invité viewer) */
    get authorizedScope() {
        return this.session?.readOnly?.() === true ? 'readonly' : 'read-write';
    }

    on(event, handler) {
        if (!this.listeners.has(event)) this.listeners.set(event, new Set());
        this.listeners.get(event).add(handler);
        return this;
    }

    off(event, handler) {
        this.listeners.get(event)?.delete(handler);
        return this;
    }

    emit(event, payload = {}) {
        for (const handler of [...(this.listeners.get(event) ?? [])]) handler(payload);
    }

    /**
     * Se met à l'écoute du pont. Différé d'un tour : les écouteurs de
     * useCollaboration et l'éditeur sont posés avant le premier événement,
     * comme avec une connexion réseau.
     */
    connect() {
        if (this.destroyed || this.unwatch || this.startTimer) return;
        this.emit('status', { status: 'connecting' });
        this.startTimer = setTimeout(() => {
            this.startTimer = null;
            if (this.destroyed) return;
            const registry = this.registry ?? bridgeRegistry(this.target);
            this.unwatch = registry.watch((name, session) => {
                if (name !== this.name) return;
                if (session) this.opened(session);
                else this.closed();
            });
        }, 0);
    }

    /** Une session du document s'ouvre */
    opened(session) {
        if (this.destroyed || this.link) return;
        // Une session après une coupure : son document est neuf, celui de
        // l'éditeur porte l'ancien état. On repart d'un document neuf
        if (this.joinedOnce) {
            this.onReset();
            return;
        }
        this.joinedOnce = true;
        this.session = session;
        this.link = session.join(update => {
            if (!this.destroyed) Y.applyUpdate(this.document, update, this);
        });
        Y.applyUpdate(this.document, this.link.state(), this);
        this.document.on('update', this.onLocalUpdate);
        this.isConnected = true;
        this.emit('connect', {});
        this.emit('status', { status: 'connected' });
        this.isSynced = true;
        this.emit('synced', { state: true });
    }

    /** La session se ferme (coupure, changement de document) */
    closed() {
        if (!this.link) return;
        this.link.leave();
        this.link = null;
        this.session = null;
        this.document.off('update', this.onLocalUpdate);
        this.isConnected = false;
        this.isSynced = false;
        this.emit('disconnect', { event: { reason: 'bridge-closed' } });
        this.emit('status', { status: 'disconnected' });
    }

    disconnect() {
        clearTimeout(this.startTimer);
        this.startTimer = null;
        this.unwatch?.();
        this.unwatch = null;
        this.closed();
    }

    /** Rien à forcer : le lien est local, toujours aligné */
    forceSync() {}

    /** Les messages au serveur partent du composant qui tient la session */
    sendStateless() {
        return false;
    }

    destroy() {
        if (this.destroyed) return;
        this.disconnect();
        this.destroyed = true;
        this.awareness.destroy();
        this.listeners.clear();
    }
}
