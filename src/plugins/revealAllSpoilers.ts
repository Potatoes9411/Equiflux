/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's RevealAllSpoilers. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";

const SPOILERS = '[data-flx="app.spoiler-overlay.overlay-button.reveal"], [data-flx="messaging.markdown.renderers.common.formatting-elements.spoiler-renderer.button.click"]';

function onClick(e: MouseEvent) {
    if (!e.shiftKey) return;
    const hit = (e.target as Element)?.closest?.(SPOILERS);
    if (!hit) return;
    const scope = e.ctrlKey ? document : hit.closest("[data-message-id]") ?? document;
    // Let Fluxer reveal the clicked one, then click the rest
    setTimeout(() => scope.querySelectorAll<HTMLElement>(SPOILERS).forEach(s => s !== hit && s.click()));
}

export default definePlugin({
    name: "RevealAllSpoilers",
    description: "Shift+click a spoiler to reveal every spoiler in that message. Ctrl+Shift+click reveals all spoilers on screen.",
    authors: [Devs.Equiflux],
    tags: ["Chat"],
    start() { document.addEventListener("click", onClick, true); },
    stop() { document.removeEventListener("click", onClick, true); },
});
