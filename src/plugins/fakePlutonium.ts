/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's FakeNitro. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Emoji you can't use are sent as image links (anyone can open them), and screen share quality
 * limits, which Fluxer only applies in the app, are lifted. Nothing the server checks is touched.
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { ChannelStore } from "../webpack/common";
import { findByCodeLazy } from "../webpack/webpack";

const getEmojiURL: (opts: { id: string; animated?: boolean; }) => string = findByCodeLazy("isAnimatable", ".webp");

const settings = definePluginSettings({
    enableEmojiBypass: {
        description: "Let you pick emoji from other communities and send them as image links",
        type: OptionType.BOOLEAN,
        default: true,
    },
    bypassServerEmojiRule: {
        description: "Also show other communities' emoji in servers that turned off external emoji (they're sent as plain image links, which anyone can post)",
        type: OptionType.BOOLEAN,
        default: true,
    },
    emojiSize: {
        description: "Size of emoji sent as links (pixels)",
        type: OptionType.SELECT,
        options: [32, 48, 64, 96, 128].map(n => ({ label: String(n), value: n, default: n === 48 })),
    },
    transformEmojis: {
        description: "Send the link with the emoji name as link text: [name](url), so it reads nicely",
        type: OptionType.BOOLEAN,
        default: true,
    },
    showFakeEmojisInline: {
        description: "Show emoji other people sent with FakePlutonium (or FakeNitro-style links) as real inline emoji",
        type: OptionType.BOOLEAN,
        default: true,
    },
    enableStreamQualityBypass: {
        description: "Unlock higher screen share and camera quality (up to 4K, 60+ fps). Restart the stream after changing.",
        type: OptionType.BOOLEAN,
        default: true,
    },
});

let observer: MutationObserver | undefined;

/** "https://media.host/emojis/" for this instance, worked out from Fluxer's own emoji URL helper */
function emojiUrlPrefix() {
    try {
        const u = new URL(getEmojiURL({ id: "0" }));
        return u.origin + u.pathname.replace(/0\.\w+$/, "");
    } catch { return null; }
}

/** Turns links to emoji images into inline emoji, like a real custom emoji */
function renderFakeEmojis(root: ParentNode) {
    const prefix = emojiUrlPrefix();
    if (!prefix) return;
    for (const a of root.querySelectorAll<HTMLAnchorElement>(`a[href^="${CSS.escape(prefix).replace(/\\/g, "")}"]:not([data-equiflux-emoji])`)) {
        let url: URL;
        try { url = new URL(a.href); } catch { continue; }
        const id = url.pathname.match(/(\d+)\.\w+$/)?.[1];
        if (!id) continue;
        const name = url.searchParams.get("name") ?? (a.textContent?.trim() || "emoji");
        const img = document.createElement("img");
        img.src = a.href;
        img.alt = img.title = `:${name}:`;
        img.className = "equiflux-fake-emoji";
        img.draggable = false;
        a.dataset.equifluxEmoji = id;
        a.replaceChildren(img);
        a.title = `:${name}: (sent with FakePlutonium)`;
        // Big emoji when the message is only emoji, like Fluxer's jumbo emoji
        const content = a.closest("[id^='message-content'], [data-flx*='message-content']");
        if (content && !content.textContent?.replace(/\s/g, "")) img.classList.add("equiflux-fake-emoji-jumbo");
    }
}

/** emoji id -> its community, for emoji the plugin unlocked */
const unlocked = new Map<string, string>();

export default definePlugin({
    name: "FakePlutonium",
    description: "Use any emoji by sending it as an image link, and stream in higher quality. Plutonium perks the server checks stay Plutonium-only.",
    authors: [Devs.Ven, Devs.Equiflux],
    tags: ["Emotes", "Voice"],
    settings,

    css: `
        .equiflux-fake-emoji { width: 1.375em; height: 1.375em; object-fit: contain; vertical-align: bottom; margin: 0 .05em; }
        .equiflux-fake-emoji-jumbo { width: 3em; height: 3em; }
        a[data-equiflux-emoji] { text-decoration: none !important; }
    `,

    start() {
        if (!settings.store.showFakeEmojisInline) return;
        renderFakeEmojis(document);
        observer = new MutationObserver(records => {
            for (const r of records) for (const n of r.addedNodes) if (n instanceof Element) renderFakeEmojis(n.parentElement ?? n);
        });
        observer.observe(document.body, { childList: true, subtree: true });
    },

    stop() {
        observer?.disconnect();
        observer = undefined;
    },

    patches: [
        {
            // checkEmojiAvailabilityWithGuildFallback(i18n, emoji, channel, guildIdFallback)
            find: "isLockedByPremium:!0",
            replacement: {
                match: /function (\i)\((\i),(\i),(\i),(\i)\)\{(?=if\(!\3\.guildId\)return\{canUse:!0)/,
                replace: "function $1($2,$3,$4,$5){return $self.checkEmoji($1_eqf($2,$3,$4,$5),$3)}function $1_eqf($2,$3,$4,$5){",
            },
        },
        {
            find: 'max_screen_share_bitrate",fallback',
            replacement: [
                {
                    match: /(function \i\(\)\{return)(?=\(0,\i\.\i\)\(\)\|\|\(0,\i\.\i\)\(\{feature_higher_video_quality)/,
                    replace: "$1 $self.streamUnlocked()||",
                },
                {
                    match: /(\i\.\i\.resolve\(\{key:"max_screen_share_bitrate",fallback:\i\.\i\}\))/,
                    replace: "($self.streamUnlocked()?Math.max(2e7,$1):$1)",
                },
            ],
        },
    ],

    checkEmoji(result: any, emoji: any) {
        if (!this.started || !settings.store.enableEmojiBypass || result?.canUse !== false) return result;
        if (!result.isLockedByPremium && !(result.isLockedByPermission && settings.store.bypassServerEmojiRule)) return result;
        unlocked.set(emoji.id, emoji.guildId);
        return { ...result, canUse: true, isLockedByPremium: false, isLockedByPermission: false, lockReason: undefined };
    },

    streamUnlocked() {
        return this.started && settings.store.enableStreamQualityBypass;
    },

    onBeforeMessageSend(channelId, msg) {
        if (!settings.store.enableEmojiBypass || !unlocked.size) return;
        const guildId = ChannelStore.getChannel(channelId)?.guildId ?? null;
        msg.content = msg.content.replace(/<(a?):([\w~-]+):(\d+)>/g, (token, a, name, id) => {
            if (!unlocked.has(id) || unlocked.get(id) === guildId) return token;
            const url = new URL(getEmojiURL({ id, animated: !!a }));
            url.searchParams.set("size", String(settings.store.emojiSize ?? 48));
            url.searchParams.set("name", name);
            return settings.store.transformEmojis ? `[${name}](${url})` : url.toString();
        });
    },
});
