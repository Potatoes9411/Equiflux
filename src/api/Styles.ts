/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const styles = new Map<string, HTMLStyleElement>();

function whenHeadReady(cb: () => void) {
    if (document.head) cb();
    else document.addEventListener("DOMContentLoaded", cb, { once: true });
}

export function setStyle(id: string, css: string) {
    let el = styles.get(id);
    if (!el) {
        el = document.createElement("style");
        el.id = `equiflux-${id}`;
        styles.set(id, el);
        whenHeadReady(() => document.head.append(el!));
    }
    el.textContent = css;
}

export function removeStyle(id: string) {
    styles.get(id)?.remove();
    styles.delete(id);
}
