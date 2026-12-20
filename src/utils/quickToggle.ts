/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { showToast } from "../api/Toasts";

/** Alt+Shift+<key> flips a plugin's "active" setting without opening settings. Returns a stop function. */
export function quickToggle(name: string, key: string, store: { active: boolean; }) {
    const onKey = (e: KeyboardEvent) => {
        if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || e.code !== `Key${key.toUpperCase()}`) return;
        e.preventDefault();
        store.active = !store.active;
        showToast(`${name} ${store.active ? "on" : "off"}`, store.active ? "success" : "info");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
}
