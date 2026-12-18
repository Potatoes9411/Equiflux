/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's Dearrow. Copyright (c) Vendicated, Equicord and contributors
 * Titles come from DeArrow (https://dearrow.ajay.app), a community database of non-clickbait titles.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";

const cache = new Map<string, Promise<string | null>>();
let observer: MutationObserver | null = null;

function videoId(href: string) {
    try {
        const u = new URL(href);
        if (u.hostname === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
        if (!/(^|\.)youtube\.com$/.test(u.hostname)) return null;
        return u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1] ?? null;
    } catch { return null; }
}

function getTitle(id: string) {
    let p = cache.get(id);
    if (!p) {
        p = (window as any).EquifluxNative.fetchJson(`https://sponsor.ajay.app/api/branding?videoID=${encodeURIComponent(id)}`)
            .then((r: any) => {
                const t = r?.titles?.find((t: any) => !t.original && (t.locked || t.votes >= 0));
                return t?.title ? String(t.title).replace(/(^|\s)>(\S)/g, "$1$2") : null;
            })
            .catch(() => null);
        cache.set(id, p!);
    }
    return p!;
}

function scan() {
    for (const embed of document.querySelectorAll<HTMLElement>('[data-flx="channel.embeds.embed.container"]:not([data-equiflux-dearrow])')) {
        if (!embed.querySelector('[data-flx*="you-tube"]')) continue;
        embed.dataset.equifluxDearrow = "1";
        const link = [...embed.querySelectorAll<HTMLAnchorElement>("a[href]")].find(a => videoId(a.href) && a.textContent!.trim());
        const id = link && videoId(link.href);
        if (!link || !id) continue;
        const original = link.textContent!;
        getTitle(id).then(t => {
            if (!t || !link.isConnected) return;
            link.textContent = t;
            link.title = `Original title: ${original}\n(Title from DeArrow)`;
        });
    }
}

export default definePlugin({
    name: "Dearrow",
    description: "Replaces clickbait YouTube titles in embeds with better ones from DeArrow. Hover the title to see the original.",
    authors: [Devs.Equiflux],
    tags: ["Media"],
    start() {
        scan();
        observer = new MutationObserver(scan);
        observer.observe(document.body, { childList: true, subtree: true });
    },
    stop() { observer?.disconnect(); observer = null; },
});
