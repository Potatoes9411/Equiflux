/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


const CONTAINER_ID = "equiflux-toasts";

/** Shows a small toast at the bottom of the screen */
export function showToast(message: string, type: "info" | "success" | "error" = "info", durationMs = 3000) {
    let container = document.getElementById(CONTAINER_ID);
    if (!container) {
        container = document.createElement("div");
        container.id = CONTAINER_ID;
        document.body.append(container);
    }
    const toast = document.createElement("div");
    toast.className = `equiflux-toast equiflux-toast-${type}`;
    toast.textContent = message;
    container.append(toast);
    setTimeout(() => {
        toast.classList.add("equiflux-toast-leaving");
        setTimeout(() => toast.remove(), 200);
    }, durationMs);
}
