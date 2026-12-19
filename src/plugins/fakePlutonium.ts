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
import { ChannelStore, GuildStore, MessageStore, React, ReactDOMClient, SelectedChannelStore } from "../webpack/common";
import { findByCodeLazy, findComponentByCode, findStoreLazy } from "../webpack/webpack";

const EmojiStore: { getEmojiById(id: string): any; } = findStoreLazy("getGuildEmoji", "getEmojiById");
/** The emoji's details if you're in its community; never throws, so a lookup problem can't break rendering */
function knownEmoji(id: string): any {
    try {
        const f = EmojiStore.getEmojiById;
        return typeof f === "function" ? f.call(EmojiStore, id) : undefined;
    } catch { return undefined; }
}

/** Locked stickers the user picked anyway: sticker id -> its server id */
const unlockedStickers = new Map<string, string | null>();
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
    maskedEmojiLinks: {
        description: "Send emoji as [name](link) instead of a plain link. Off by default: Fluxer shows these as \"name (link)\" to people without Equiflux.",
        type: OptionType.BOOLEAN,
        default: false,
    },
    showFakeEmojisInline: {
        description: "Show emoji other people sent with FakePlutonium (or FakeNitro-style links) as real inline emoji",
        type: OptionType.BOOLEAN,
        default: true,
    },
    hardwareEncoding: {
        description: "Encode screen shares on your graphics card (H.264, H.265, AV1) where it can, for smoother streams. Can stop screen sharing from starting on some graphics cards. Restart Fluxer after changing.",
        type: OptionType.BOOLEAN,
        default: false,
    },
    enableStreamQualityBypass: {
        description: "Unlock higher screen share and camera quality (up to 4K, 60+ fps). Restart the stream after changing.",
        type: OptionType.BOOLEAN,
        default: true,
    },
});

let observer: MutationObserver | undefined;

const EMOJI_PATH = /\/emojis\/(\d+)\.(?:webp|png|gif|jpe?g|avif)$/i;
const SUPPRESS = '[data-flx*="suppress-embeds"]';

function emojiIdFromSrc(src: string) {
    let d = src;
    try { d = decodeURIComponent(src); } catch { }
    return d.match(/\/emojis\/(\d+)\.(?:webp|png|gif|jpe?g|avif)/i)?.[1] ?? null;
}

/** Hide a preview box (the wrapper with Fluxer's "remove embed" button) if everything in it is one of our emoji */
function hidePreviews(m: Element, isOurs: (img: HTMLImageElement) => boolean) {
    const boxes: HTMLElement[] = [];
    for (const img of m.querySelectorAll<HTMLImageElement>("img:not(.equiflux-fake-emoji)")) {
        if (!isOurs(img)) continue;
        let box: HTMLElement | null = img.parentElement;
        while (box && box !== m && !box.querySelector(SUPPRESS)) box = box.parentElement;
        if (!box || box === m) box = img.closest<HTMLElement>('[data-flx^="channel.embeds"]');
        if (box && box !== m && !box.classList.contains("equiflux-hidden-embed") && [...box.querySelectorAll("img")].every(i => isOurs(i as HTMLImageElement))) {
            box.classList.add("equiflux-hidden-embed");
            boxes.push(box);
        }
    }
    return boxes;
}

/** The message behind a rendered message element, from the open channel */
function messageOf(m: Element) {
    const channelId = SelectedChannelStore.getChannelId?.() ?? SelectedChannelStore.currentChannelId;
    return channelId ? MessageStore.getMessage(channelId, m.getAttribute("data-message-id")!) : null;
}
/** True when the message has previews and every one of them is an emoji link */
function allEmbedsAreEmoji(msg: any) {
    const embeds = (msg?.embeds ?? []) as any[];
    if (!embeds.length) return false;
    if (embeds.every(e => [e?.url, e?.image?.url, e?.thumbnail?.url].some(u => u && emojiIdFromSrc(u)))) return true;
    // The preview's own addresses can be rewritten by Fluxer's media proxy; then go by the links in the text
    const links = String(msg?.content ?? "").match(/https?:\/\/\S+/g) ?? [];
    return links.length > 0 && links.every(u => emojiIdFromSrc(u)) && embeds.length <= links.length;
}

/** A message that is only an emoji link: Fluxer hides the link and shows just the preview. Show the emoji in its place. */
function previewsToEmoji(m: Element) {
    if (m.querySelector("a[data-equiflux-emoji]")) return;
    // Preview images go through Fluxer's media proxy, so read the emoji links from the message itself
    const msgId = m.getAttribute("data-message-id")!;
    const channelId = SelectedChannelStore.getChannelId?.() ?? SelectedChannelStore.currentChannelId;
    const msg = channelId ? MessageStore.getMessage(channelId, msgId) : null;
    const urls: string[] = [];
    for (const e of (msg?.embeds ?? []) as any[]) urls.push(e?.url, e?.image?.url, e?.thumbnail?.url);
    urls.push(...(String(msg?.content ?? "").match(/https?:\/\/\S+/g) ?? []));
    const ids: string[] = [];
    // id -> the link that was sent (Fluxer's emoji server, or another site like Discord's)
    const src = new Map<string, string>();
    for (const u of urls) {
        const id = u && emojiIdFromSrc(u);
        if (id && !ids.includes(id)) { ids.push(id); src.set(id, u); }
    }
    const allEmoji = allEmbedsAreEmoji(msg);
    if (!ids.length || !allEmoji) return;
    const boxes = hidePreviews(m, img => !!img.closest('[data-flx^="channel.embeds"]'));
    if (!boxes.length) return;
    const row = document.createElement("div");
    row.className = "equiflux-fake-emoji-row";
    for (const id of ids) {
        const known = knownEmoji(id);
        const img = document.createElement("img");
        img.src = src.get(id) ?? getEmojiURL({ id, animated: !!known?.animated });
        img.className = "equiflux-fake-emoji equiflux-fake-emoji-jumbo";
        img.alt = img.title = `:${known?.name ?? "emoji"}:`;
        img.dataset.equifluxEmoji = id;
        row.append(img);
    }
    boxes[0].before(row);
}

/** Card like Fluxer's real emoji card: name, and which community it's from when you're in it */
let card: HTMLElement | null = null;
function closeCard() { cardRoot?.unmount(); cardRoot = null; card?.remove(); card = null; }
// Fluxer's own emoji card (features/expressions/components/ExpressionInfoCard.tsx): it shows the community,
// whether it's public or invite-only, and a Join button. Looked up on first use; null if not found.
let FluxerCard: any;
let cardRoot: { unmount(): void; } | null = null;
function fluxerCard() {
    if (FluxerCard === undefined) {
        try { FluxerCard = findComponentByCode('"data-flx":"expressions.expression-info-card.card"') ?? null; } catch { FluxerCard = null; }
    }
    return FluxerCard;
}

function openCard(target: HTMLElement, id: string) {
    closeCard();
    const known = knownEmoji(id);
    const name = known?.name ?? target.querySelector("img")?.alt?.replace(/:/g, "") ?? (target as HTMLImageElement).alt?.replace(/:/g, "") ?? "emoji";
    const url = (target.querySelector("img") as HTMLImageElement | null)?.src ?? (target as HTMLImageElement).src ?? getEmojiURL({ id });
    card = document.createElement("div");
    card.className = "equiflux-emoji-card";
    const Card = fluxerCard();
    if (Card) {
        card.classList.add("equiflux-emoji-card-native");
        document.body.append(card);
        try {
            const root = ReactDOMClient.createRoot(card);
            root.render(React.createElement(Card, { kind: "emoji", expressionId: id, guildId: known?.guildId ?? null, displayName: `:${name}:`, previewUrl: url, onClose: closeCard }));
            cardRoot = root;
            requestAnimationFrame(() => placeCard(target));
            setTimeout(() => placeCard(target), 300);
            return;
        } catch { card.remove(); card = document.createElement("div"); card.className = "equiflux-emoji-card"; }
    }
    const guild = known?.guildId ? GuildStore.getGuild(known.guildId) : null;
    const top = document.createElement("div"); top.className = "equiflux-emoji-card-top";
    const big = document.createElement("img"); big.src = getEmojiURL({ id, animated: !!known?.animated });
    const info = document.createElement("div");
    const title = document.createElement("strong"); title.textContent = `:${name}:`;
    const desc = document.createElement("div");
    desc.textContent = guild ? "A custom emoji, sent with FakePlutonium." : "A custom emoji from a community you're not in, sent with FakePlutonium.";
    info.append(title, desc); top.append(big, info); card.append(top);
    if (guild) {
        const from = document.createElement("div"); from.className = "equiflux-emoji-card-from";
        const label = document.createElement("div"); label.textContent = "This emoji is from";
        const gname = document.createElement("strong"); gname.textContent = guild.name;
        from.append(label, gname); card.append(from);
    }
    document.body.append(card);
    placeCard(target);
}
function placeCard(target: HTMLElement) {
    if (!card) return;
    const r = target.getBoundingClientRect(), c = card.getBoundingClientRect();
    card.style.left = `${Math.max(8, Math.min(innerWidth - c.width - 8, r.left))}px`;
    card.style.top = `${r.top - c.height - 8 > 8 ? r.top - c.height - 8 : r.bottom + 8}px`;
}
function onClick(e: MouseEvent) {
    const t = (e.target as HTMLElement)?.closest?.<HTMLElement>("[data-equiflux-emoji]");
    if (t) {
        e.preventDefault(); e.stopPropagation();
        openCard(t, t.dataset.equifluxEmoji!);
    } else if (card && !card.contains(e.target as Node)) closeCard();
}

/** Turns links to emoji images into inline emoji, like a real custom emoji, and hides their image previews */
function renderFakeEmojis(root: ParentNode) {
    for (const a of root.querySelectorAll<HTMLAnchorElement>('a[href*="/emojis/"]:not([data-equiflux-emoji])')) {
        let url: URL;
        try { url = new URL(a.href); } catch { continue; }
        const id = url.pathname.match(EMOJI_PATH)?.[1];
        if (!id) continue;
        const name = url.searchParams.get("name") ?? (a.textContent?.trim() || "emoji");
        const img = document.createElement("img");
        img.src = a.href;
        img.alt = img.title = `:${name}:`;
        img.className = "equiflux-fake-emoji";
        img.draggable = false;
        a.dataset.equifluxEmoji = id;
        a.replaceChildren(img);
        a.title = `:${name}:`;
    }

    // Per message: jumbo when the text is only emoji, and hide the previews Fluxer adds for the links
    const messages = new Set<Element>();
    for (const a of root.querySelectorAll("a[data-equiflux-emoji]")) {
        const m = a.closest("[data-message-id]");
        if (m) messages.add(m);
    }
    if (root instanceof Element && root.closest("[data-message-id]")) messages.add(root.closest("[data-message-id]")!);
    for (const m of (root instanceof Element && root.matches("[data-message-id]") ? [root] : root.querySelectorAll("[data-message-id]"))) previewsToEmoji(m);
    for (const m of messages) {
        const links = [...m.querySelectorAll<HTMLElement>("a[data-equiflux-emoji]")];
        if (!links.length) continue;
        const ids = new Set(links.map(a => a.dataset.equifluxEmoji!));
        const text = links[0].parentElement;
        if (text) {
            const onlyEmoji = [...text.childNodes].every(n =>
                (n instanceof HTMLElement && (n.dataset.equifluxEmoji || n.querySelector("img[alt^=':']"))) ||
                (n.nodeType === Node.TEXT_NODE && !n.textContent!.trim()));
            for (const a of links) a.firstElementChild?.classList.toggle("equiflux-fake-emoji-jumbo", onlyEmoji);
        }
        // Preview images go through Fluxer's media proxy, so check the message's embeds, not the image addresses
        if (allEmbedsAreEmoji(messageOf(m))) hidePreviews(m, img => !!img.closest('[data-flx^="channel.embeds"]'));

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
        .equiflux-hidden-embed { display: none !important; }
        .equiflux-fake-emoji-row { display: flex; gap: 4px; flex-wrap: wrap; }
        [data-equiflux-emoji] { cursor: pointer; }
        .equiflux-emoji-card-native { background: transparent !important; border: 0 !important; box-shadow: none !important; width: auto !important; overflow: visible !important; }
        .equiflux-emoji-card { position: fixed; z-index: 10000; width: 320px; background: var(--background-floating, #2b2d31); color: var(--text-primary, #dbdee1);
            border: 1px solid rgba(255,255,255,.08); border-radius: 10px; box-shadow: 0 8px 24px rgba(0,0,0,.45); font-size: 14px; overflow: hidden; }
        .equiflux-emoji-card-top { display: flex; gap: 14px; padding: 16px; align-items: center; }
        .equiflux-emoji-card-top img { width: 48px; height: 48px; object-fit: contain; }
        .equiflux-emoji-card-top strong { display: block; font-size: 16px; margin-bottom: 4px; }
        .equiflux-emoji-card-from { border-top: 1px solid rgba(255,255,255,.08); padding: 12px 16px; }
        .equiflux-emoji-card-from div { font-size: 12px; opacity: .7; margin-bottom: 4px; }
    `,

    start() {
        if (!settings.store.showFakeEmojisInline) return;
        renderFakeEmojis(document);
        document.addEventListener("click", onClick, true);
        observer = new MutationObserver(records => {
            for (const r of records) for (const n of r.addedNodes) if (n instanceof Element) renderFakeEmojis(n.closest("[data-message-id]") ?? n.parentElement ?? n);
        });
        observer.observe(document.body, { childList: true, subtree: true });
    },

    stop() {
        observer?.disconnect();
        document.removeEventListener("click", onClick, true);
        closeCard();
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
            // checkStickerAvailability(i18n, sticker, channel)
            find: "USE_EXTERNAL_STICKERS,{guildId:",
            replacement: {
                match: /function (\i)\((\i),(\i),(\i)\)\{(?=if\(!\3\.guildId\)return\{canUse:!0)/,
                replace: "function $1($2,$3,$4){return $self.checkSticker($1_eqf($2,$3,$4),$3,$4)}function $1_eqf($2,$3,$4){",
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

    checkSticker(result: any, sticker: any, channel: any) {
        if (!this.started || !settings.store.enableEmojiBypass || result?.canUse !== false || !sticker?.id) return result;
        if (!result.isLockedByPremium && !(result.isLockedByPermission && settings.store.bypassServerEmojiRule)) return result;
        unlockedStickers.set(sticker.id, sticker.guildId ?? null);
        return { ...result, canUse: true, isLockedByPremium: false, isLockedByPermission: false, lockReason: undefined };
    },

    streamUnlocked() {
        return this.started && settings.store.enableStreamQualityBypass;
    },

    onBeforeMessageSend(channelId, msg) {
        if (!settings.store.enableEmojiBypass) return;
        const guildId = ChannelStore.getChannel(channelId)?.guildId ?? null;
        // Locked stickers: drop them from the message and send the sticker's image link instead
        if (Array.isArray(msg.stickers) && msg.stickers.length) {
            const links: string[] = [];
            msg.stickers = msg.stickers.filter((st: any) => {
                if (!unlockedStickers.has(st.id) || unlockedStickers.get(st.id) === guildId) return true;
                const url = new URL(`/stickers/${st.id}.webp`, getEmojiURL({ id: st.id }));
                url.search = "";
                url.searchParams.set("size", "160");
                if (st.animated) url.searchParams.set("animated", "true");
                url.searchParams.set("name", st.name ?? "sticker");
                links.push(url.toString());
                return false;
            });
            if (links.length) {
                msg.content = [msg.content, ...links].filter(Boolean).join("\n");
                if (!msg.stickers.length) delete msg.stickers;
            }
        }
        if (!unlocked.size) return;
        msg.content = msg.content.replace(/<(a?):([\w~-]+):(\d+)>/g, (token, a, name, id) => {
            if (!unlocked.has(id) || unlocked.get(id) === guildId) return token;
            const url = new URL(getEmojiURL({ id, animated: !!a }));
            url.searchParams.set("size", String(settings.store.emojiSize ?? 48));
            url.searchParams.set("name", name);
            return settings.store.maskedEmojiLinks ? `[${name}](${url})` : url.toString();
        });
    },
});
