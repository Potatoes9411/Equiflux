/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";

let observer: MutationObserver | null = null;

function seconds(t: string | null) {
    if (!t) return 0;
    if (/^\d+$/.test(t)) return +t;
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    return m ? (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + (+(m[3] ?? 0)) : 0;
}

function startOf(href: string) {
    try {
        const u = new URL(href);
        if (!/(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname)) return 0;
        return seconds(u.searchParams.get("t") ?? u.searchParams.get("start") ?? new URLSearchParams(u.hash.slice(1)).get("t"));
    } catch { return 0; }
}

function scan() {
    for (const f of document.querySelectorAll<HTMLIFrameElement>('iframe[data-flx="channel.embeds.media.embed-you-tube.iframe"]:not([data-equiflux-yt])')) {
        f.dataset.equifluxYt = "1";
        const msg = f.closest("[data-message-id]");
        const start = [...(msg?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [])].map(a => startOf(a.href)).find(s => s > 0);
        if (!start) continue;
        try {
            const u = new URL(f.src);
            if (u.searchParams.get("start")) continue;
            u.searchParams.set("start", String(start));
            f.src = u.toString();
        } catch { }
    }
}

export default definePlugin({
    name: "YouTubeTimestamps",
    description: "YouTube links with a time in them (like ?t=1m30s) start the embedded player at that time.",
    authors: [Devs.Equiflux],
    tags: ["Media"],
    start() {
        scan();
        observer = new MutationObserver(scan);
        observer.observe(document.body, { childList: true, subtree: true });
    },
    stop() { observer?.disconnect(); observer = null; },
});
