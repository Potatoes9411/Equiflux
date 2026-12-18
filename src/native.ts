/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


/**
 * Bridge to privileged helpers. On desktop, the preload exposes EquifluxNative (fetches go through the main process). In the browser extension, the content script relays requests
 * to the background worker, which isn't bound by Fluxer's connect-src CSP. Falls back to plain fetch.
 */

type Bridge = (url: string) => Promise<unknown>;

let pending = 0;
const callbacks = new Map<number, { resolve(v: unknown): void; reject(e: unknown): void; }>();

window.addEventListener("message", e => {
    if (e.source !== window || e.data?.type !== "equiflux:fetchJson:result") return;
    const cb = callbacks.get(e.data.id);
    if (!cb) return;
    callbacks.delete(e.data.id);
    e.data.error ? cb.reject(new Error(e.data.error)) : cb.resolve(e.data.result);
});

const extensionBridge: Bridge = url => new Promise((resolve, reject) => {
    const id = ++pending;
    callbacks.set(id, { resolve, reject });
    window.postMessage({ type: "equiflux:fetchJson", id, url }, location.origin);
});

export async function fetchJson(url: string): Promise<unknown> {
    const desktop = (window as any).EquifluxNative as { fetchJson: Bridge; } | undefined;
    if (desktop) return desktop.fetchJson(url);
    if (IS_EXTENSION) return extensionBridge(url);
    return fetch(url).then(r => r.json());
}
