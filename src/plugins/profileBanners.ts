/*
 * Equiflux, a port of Equicord to Fluxer
 * ProfileBanners: a free profile banner that other Equiflux users can see.
 * The image link is hidden at the end of your bio in invisible characters, so plain Fluxer just shows your bio.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import definePlugin, { OptionType } from "../utils/types";
import { findStoreLazy } from "../webpack/webpack";

const ProfileStore: { getProfile(userId: string, guildId?: string): any; } = findStoreLazy("getProfile", "retainProfile");

// Invisible Unicode "tag" characters: ASCII 0x20-0x7E shifted to U+E0020-U+E007E
const enc = (s: string) => [...s].map(c => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join("");
const dec = (s: string) => [...s].map(c => String.fromCharCode(c.codePointAt(0)! - 0xE0000)).join("");
const TAG_RUN = /[\u{E0020}-\u{E007E}]+/u;
// Short codes keep the bio small: "EFBi" + Imgur file, or "EFBc" + Catbox file (e.g. EFBiAbC123.gif)
const PREFIX = "EFB";
const HOSTS: Record<string, string> = { i: "https://i.imgur.com/", c: "https://files.catbox.moe/" };
const FILE = /^[A-Za-z0-9_-]{3,40}\.(png|jpe?g|gif|webp)$/i;
function shorten(url: string): string | null {
    const m = /^https:\/\/(i\.imgur\.com|files\.catbox\.moe)\/([^/?#]+)/i.exec(url.trim());
    if (!m || !FILE.test(m[2])) return null;
    return (m[1].toLowerCase().startsWith("i.") ? "i" : "c") + m[2];
}

const settings = definePluginSettings({
    bannerUrl: {
        type: OptionType.STRING,
        description: "Your banner: upload an image or GIF to imgur.com or catbox.moe, copy its direct link (i.imgur.com/... or files.catbox.moe/...) and paste it here. A short invisible code is copied for you to paste at the very end of your bio.",
        default: "",
        onChange: (v: string) => {
            const url = String(v ?? "").trim();
            if (!url) return;
            const code = shorten(url);
            if (!code) { showToast("Use a direct i.imgur.com or files.catbox.moe image link", "error"); return; }
            navigator.clipboard.writeText(enc(PREFIX + code)).then(
                () => showToast("Banner code copied. Paste it at the end of your bio and save.", "success", 6000),
                () => showToast("Couldn't copy the banner code", "error"));
        },
    },
});

function bannerFor(userId: string): string | null {
    const bio: string = ProfileStore.getProfile?.(userId)?.userProfile?.bio ?? "";
    const run = TAG_RUN.exec(bio)?.[0];
    if (!run) return null;
    const text = dec(run);
    if (!text.startsWith(PREFIX)) return null;
    const code = text.slice(PREFIX.length), host = HOSTS[code[0]], file = code.slice(1);
    return host && FILE.test(file) ? host + file : null;
}

/** Find the user a profile element belongs to by walking up React's tree */
function userIdOf(el: Element): string | null {
    const key = Object.keys(el).find(k => k.startsWith("__reactFiber"));
    let f = key ? (el as any)[key] : null;
    for (let i = 0; f && i < 40; i++, f = f.return) {
        const p = f.memoizedProps;
        const id = p?.user?.id ?? p?.userId ?? p?.profile?.userId ?? p?.profile?.user?.id;
        if (typeof id === "string") return id;
    }
    return null;
}

const blobs = new Map<string, Promise<string | null>>();
function blobFor(url: string) {
    let p = blobs.get(url);
    if (!p) {
        p = (window as any).EquifluxNative?.fetchMedia?.(url)
            .then(({ bytes, type }: { bytes: Uint8Array; type: string; }) => URL.createObjectURL(new Blob([bytes as any], { type })))
            .catch(() => null) ?? Promise.resolve(null);
        blobs.set(url, p!);
    }
    return p!;
}

const SEL = '[class*="ProfileCardBanner.module__banner___"], [class*="UserProfileModal.module__bannerContainer___"]';
async function apply(el: HTMLElement) {
    const id = userIdOf(el);
    const url = id && bannerFor(id);
    if (!url) return;
    const src = await blobFor(url);
    if (!src || !el.isConnected) return;
    el.style.setProperty("background", `url("${src}") center / cover no-repeat`, "important");
    el.dataset.equifluxBanner = "1";
}

let observer: MutationObserver | undefined;
export default definePlugin({
    name: "ProfileBanners",
    description: "Free profile banners that other Equiflux users can see. Your banner link hides invisibly at the end of your bio.",
    tags: ["Appearance"],
    authors: [{ name: "Potatoes9411" }],
    settings,
    start() {
        const scan = () => document.querySelectorAll<HTMLElement>(SEL).forEach(el => { if (!el.dataset.equifluxBanner) void apply(el); });
        observer = new MutationObserver(scan);
        observer.observe(document.body, { childList: true, subtree: true });
        scan();
    },
    stop() {
        observer?.disconnect(); observer = undefined;
        document.querySelectorAll<HTMLElement>("[data-equiflux-banner]").forEach(el => { el.style.removeProperty("background"); delete el.dataset.equifluxBanner; });
        for (const p of blobs.values()) void p.then(u => u && URL.revokeObjectURL(u));
        blobs.clear();
    },
});
