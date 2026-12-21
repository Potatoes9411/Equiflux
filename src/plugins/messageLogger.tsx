/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { addInterceptor } from "../api/Gateway";
import { definePluginSettings } from "../api/Settings";
import { removeStyle, setStyle } from "../api/Styles";
import { openModal } from "../components/Modal";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { ChannelStore, GuildStore, MessageStore, React, SelectedChannelStore, UserStore } from "../webpack/common";
import { Menu } from "../api/ContextMenu";
import { Logger } from "../utils/Logger";

const logger = new Logger("MessageLogger");

const settings = definePluginSettings({
    logScope: {
        description: "Which deleted messages to keep in the deleted messages log (Ctrl+Shift+L)",
        type: OptionType.SELECT,
        options: [
            { label: "Everywhere: every server, group and DM since Fluxer opened", value: "all", default: true },
            { label: "Only the channel you have open, DMs, and messages that ping you", value: "focused" },
        ],
    },
    keepImages: {
        description: "Keep a copy of images in the channel you have open and in DMs, so they still show after being deleted (up to about 150 MB, cleared when Fluxer closes)",
        type: OptionType.BOOLEAN,
        default: true,
    },
    deleteStyle: {
        description: "How deleted messages look",
        type: OptionType.SELECT,
        options: [
            { label: "Red background", value: "background", default: true },
            { label: "Faded", value: "faded" },
        ],
        onChange: () => updateStyles(),
    },
    editColor: {
        description: "Color of the bar on edited messages",
        type: OptionType.SELECT,
        options: [
            { label: "Purple", value: "#a855f7", default: true },
            { label: "Green", value: "#3ba55c" },
            { label: "Yellow", value: "#f0b232" },
            { label: "Blue", value: "#3b82f6" },
        ],
        onChange: () => updateStyles(),
    },
    logEdits: {
        description: "Keep a history of edited messages.",
        type: OptionType.BOOLEAN,
        default: true,
    },
    ignoreSelf: {
        description: "Ignore your own deleted messages.",
        type: OptionType.BOOLEAN,
        default: false,
    },
    ignoreBots: {
        description: "Ignore messages from bots.",
        type: OptionType.BOOLEAN,
        default: false,
    },
    ignoreUsers: {
        description: "User ids to ignore (separated by commas or spaces).",
        type: OptionType.STRING,
        default: "",
    },
    ignoreChannels: {
        description: "Channel ids to ignore (separated by commas or spaces).",
        type: OptionType.STRING,
        default: "",
    },
});

interface Edit { content: string; time: number; }

/** message id -> channel id */
const deleted = new Map<string, string>();
/** message id -> previous versions, oldest first */
const edits = new Map<string, Edit[]>();
/** message id -> content before it changed. Fluxer updates your own edits in its store before the
 *  server's MESSAGE_UPDATE arrives, so by then the store already holds the new text. */
const knownContent = new Map<string, string>();
/** Every message the server sent since Fluxer opened, in any channel, so deletes in channels you never opened can be kept */
const seen = new Map<string, any>();
const SEEN_MAX = 3000;
/** Deleted messages from anywhere, newest last */
const deletedLog: { message: any; channelId: string; time: number; }[] = [];
const LOG_MAX = 2000;

/** With the "focused" scope: the open channel, DMs, and messages that ping you */
function inScope(m: any) {
    if (settings.store.logScope !== "focused") return true;
    const me = UserStore.currentUserId;
    if (m.channel_id === SelectedChannelStore.currentChannelId) return true;
    if (!m.guild_id && !ChannelStore.getChannel(m.channel_id)?.guildId) return true;
    if (m.mention_everyone) return true;
    return (m.mentions ?? []).some((u: any) => (u?.id ?? u) === me);
}

function remember(m: any) {
    if (!m?.id) return;
    cacheImages(m);
    if (!inScope(m)) return;
    seen.delete(m.id);
    // Keep only what the deleted-message log shows, not Fluxer's whole message object (embeds, members, etc.)
    seen.set(m.id, { id: m.id, channel_id: m.channel_id, guild_id: m.guild_id, content: m.content, timestamp: m.timestamp,
        attachments: m.attachments?.map((a: any) => ({ id: a.id, url: a.url, proxy_url: a.proxy_url, filename: a.filename, content_type: a.content_type, size: a.size })),
        author: m.author && { id: m.author.id, username: m.author.username, global_name: m.author.global_name, avatar: m.author.avatar } });
    if (seen.size > SEEN_MAX) seen.delete(seen.keys().next().value!);
}
// Image copies: original URL -> blob URL, oldest first, capped by total size
const imageCache = new Map<string, { blob: string; size: number; }>();
const fetching = new Set<string>();
let cacheBytes = 0;
const CACHE_MAX = 150 * 1024 * 1024;
const isImage = (a: any) => /^(image|video)\//.test(a?.content_type ?? "") || /\.(png|jpe?g|gif|webp|avif|mp4|webm)(\?|$)/i.test(a?.url ?? "");

function cacheImages(m: any) {
    if (!settings.store.keepImages || !m?.attachments?.length) return;
    const native = (window as any).EquifluxNative;
    if (!native?.fetchMedia) return;
    const open = m.channel_id === SelectedChannelStore.currentChannelId;
    const dm = !m.guild_id && !ChannelStore.getChannel(m.channel_id)?.guildId;
    if (!open && !dm) return;
    for (const a of m.attachments) {
        const url = a.url;
        if (!url || !isImage(a) || (a.size ?? 0) > 10 * 1024 * 1024 || imageCache.has(url) || fetching.has(url)) continue;
        fetching.add(url);
        native.fetchMedia(url).then(({ bytes, type }: { bytes: Uint8Array; type: string; }) => {
            const blob = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
            imageCache.set(url, { blob, size: bytes.byteLength });
            cacheBytes += bytes.byteLength;
            while (cacheBytes > CACHE_MAX && imageCache.size) {
                const [k, v] = imageCache.entries().next().value!;
                URL.revokeObjectURL(v.blob); cacheBytes -= v.size; imageCache.delete(k);
            }
        }, (e: any) => logger.warn(`Couldn't keep a copy of ${a.filename ?? url}:`, e?.message ?? e)).finally(() => fetching.delete(url));
    }
}

const pathOf = (u: string) => { try { return new URL(u).pathname; } catch { return u; } };
/** Point images of a deleted message at our copies, in the log and on screen */
function restoreImages(m: any, channelId: string) {
    const swaps: [string, string][] = [];
    // Fluxer's own copy of the message, which the chat and the image viewer read from
    let live: any;
    try { live = MessageStore.getMessage(channelId, m.id); } catch { }
    for (const a of m?.attachments ?? []) {
        const c = imageCache.get(a.url);
        if (!c) continue;
        a.proxy_url = c.blob;
        swaps.push([pathOf(a.url), c.blob]);
        for (const la of live?.attachments ?? []) {
            if (la?.url !== a.url && la?.id !== a.id) continue;
            try { la.url = c.blob; la.proxy_url = c.blob; la.proxyUrl = c.blob; } catch { }
        }
    }
    if (!swaps.length) return;
    const fix = () => {
        for (const el of document.querySelectorAll<HTMLImageElement | HTMLVideoElement>("img[src], video[src], source[src]")) {
            const p = pathOf((el as any).src);
            for (const [path, blob] of swaps) if (p === path || p.endsWith(path.split("/").slice(-2).join("/"))) { if ((el as any).src !== blob) (el as any).src = blob; }
        }
    };
    fix(); setTimeout(fix, 300); setTimeout(fix, 1500);
}

function logDeleted(id: string, channelId: string) {
    const m = seen.get(id) ?? MessageStore.getMessage(channelId, id);
    if (!m || shouldIgnore(m, channelId) || m.content?.endsWith?.("\u2063\u2064\u2063")) return; // Poke messages vanish on purpose
    restoreImages(m, channelId);
    deletedLog.push({ message: m, channelId, time: Date.now() });
    if (deletedLog.length > LOG_MAX) deletedLog.shift();
}

function addEdit(messageId: string, previous: string) {
    const history = edits.get(messageId) ?? [];
    if (history.at(-1)?.content === previous) return;
    history.push({ content: previous, time: Date.now() });
    edits.set(messageId, history);
    updateStyles();
}

const ids = (s: string) => s.split(/[\s,]+/).filter(Boolean);
const escape = (id: string) => id.replace(/["\\]/g, "");

function shouldIgnore(message: any, channelId: string) {
    if (!message) return true;
    const authorId: string | undefined = message.author?.id;
    if (settings.store.ignoreSelf && authorId === UserStore.currentUserId) return true;
    if (settings.store.ignoreBots && message.author?.bot) return true;
    if (authorId && ids(settings.store.ignoreUsers).includes(authorId)) return true;
    return ids(settings.store.ignoreChannels).includes(channelId);
}

// Edits and deletes arrive from every server; rebuilding the stylesheet on each one froze the app on busy
// servers (long enough for Fluxer's connection to drop), so updates are batched and the lists are capped
const MARK_MAX = 500;
let styleTimer: ReturnType<typeof setTimeout> | undefined;
function updateStyles() {
    if (styleTimer) return;
    styleTimer = setTimeout(() => { styleTimer = undefined; writeStyles(); }, 400);
}
function trim<K, V>(map: Map<K, V>, max: number) {
    while (map.size > max) map.delete(map.keys().next().value!);
}
function writeStyles() {
    // The oldest kept messages are let go properly, so they don't stay in chat without their red mark
    while (deleted.size > MARK_MAX) removeDeleted(deleted.keys().next().value!);
    trim(edits, MARK_MAX);
    if (!deleted.size && !edits.size) return removeStyle("messagelogger");
    const del = [...deleted.keys()].map(id => `[data-message-id="${escape(id)}"]`).join(",");
    const edited = [...edits.keys()].map(id => `[data-message-id="${escape(id)}"]`).join(",");
    const deletedCss = settings.store.deleteStyle === "faded"
        ? "opacity: .5;"
        : "background: color-mix(in srgb, var(--status-danger, #da373c) 15%, transparent) !important; box-shadow: inset 2px 0 0 var(--status-danger, #da373c);";
    setStyle("messagelogger", [
        del && `${del} { ${deletedCss} }`,
        edited && `${edited} { box-shadow: inset 2px 0 0 ${settings.store.editColor ?? "#a855f7"}; }`,
    ].filter(Boolean).join("\n"));
}

function markDeleted(channelId: string, messageId: string) {
    const message = MessageStore.getMessage(channelId, messageId);
    if (shouldIgnore(message, channelId)) return false;
    deleted.set(messageId, channelId);
    return true;
}

function intercept(type: string, data: any) {
    switch (type) {
        case "MESSAGE_DELETE": {
            logDeleted(data.id, data.channel_id);
            if (!markDeleted(data.channel_id, data.id)) {
                return;
            }
            updateStyles();
            return true;
        }
        case "MESSAGE_DELETE_BULK": {
            for (const id of data.ids as string[]) logDeleted(id, data.channel_id);
            const kept = (data.ids as string[]).filter(id => markDeleted(data.channel_id, id));
            if (!kept.length) return;
            updateStyles();
            // Let Fluxer delete the ones we don't keep
            if (kept.length === data.ids.length) return true;
            data.ids = data.ids.filter((id: string) => !kept.includes(id));
            return;
        }
        case "MESSAGE_CREATE": {
            if (data.id && typeof data.content === "string") {
                knownContent.set(data.id, data.content);
                if (knownContent.size > SEEN_MAX) knownContent.delete(knownContent.keys().next().value!);
            }
            remember(data);
            return;
        }
        case "MESSAGE_UPDATE": {
            if (!settings.store.logEdits || data.content == null || !data.channel_id) return;
            const old = MessageStore.getMessage(data.channel_id, data.id);
            const previous = knownContent.get(data.id) ?? old?.content;
            knownContent.set(data.id, data.content);
            const cached = seen.get(data.id);
            if (cached) remember({ ...cached, ...data, author: data.author ?? cached.author });
            if (previous == null || previous === data.content || shouldIgnore(old ?? data, data.channel_id)) {
                return;
            }
            addEdit(data.id, previous);
            return;
        }
    }
}

function removeDeleted(messageId: string) {
    const channelId = deleted.get(messageId);
    if (!channelId) return;
    deleted.delete(messageId);
    MessageStore.handleMessageDelete({ channelId, id: messageId });
    updateStyles();
}

/** Word-level diff (longest common subsequence), like GitHub's - + view */
function diffWords(before: string, after: string): { text: string; type: "same" | "add" | "del"; }[] {
    const a = before.split(/(\s+)/), b = after.split(/(\s+)/);
    if (a.length * b.length > 250_000) return [{ text: before, type: "del" }, { text: after, type: "add" }];
    const dp = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--)
        for (let j = b.length - 1; j >= 0; j--)
            dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out: { text: string; type: "same" | "add" | "del"; }[] = [];
    const push = (text: string, type: "same" | "add" | "del") => {
        const last = out.at(-1);
        if (last?.type === type) last.text += text; else out.push({ text, type });
    };
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { push(a[i], "same"); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) push(a[i++], "del");
        else push(b[j++], "add");
    }
    while (i < a.length) push(a[i++], "del");
    while (j < b.length) push(b[j++], "add");
    return out;
}

function Diff({ before, after }: { before: string; after: string; }) {
    return (
        <div className="equiflux-diff">
            {diffWords(before, after).map((p, k) =>
                p.type === "same" ? <span key={k}>{p.text}</span>
                    : <span key={k} className={p.type === "add" ? "equiflux-diff-add" : "equiflux-diff-del"}>{p.text}</span>)}
        </div>
    );
}

function showHistory(message: any) {
    const history = edits.get(message.id) ?? [];
    const versions = [...history.map(e => ({ content: e.content, time: e.time })), { content: message.content ?? "", time: null as number | null }];
    openModal("Edit history", () => (
        <div className="equiflux-history">
            <div className="equiflux-history-item">
                <time>Original</time>
                {versions[0].content || <em>(empty)</em>}
            </div>
            {versions.slice(1).map((v, i) => (
                <div key={i} className="equiflux-history-item">
                    <time>{v.time == null ? "Current" : `Edit ${i + 1} (replaced ${new Date(versions[i + 1].time ?? Date.now()).toLocaleTimeString()})`}</time>
                    <Diff before={versions[i].content} after={v.content} />
                </div>
            ))}
        </div>
    ), { width: 560 });
}

let unintercept: (() => void) | undefined;

function onLogKey(e: KeyboardEvent) {
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.key.toLowerCase() === "l") { e.preventDefault(); showLog(); }
}

function where(channelId: string) {
    const c = ChannelStore.getChannel(channelId);
    if (!c) return "Unknown channel";
    const g = c.guildId ?? c.guild_id;
    if (g) return `${GuildStore.getGuild(g)?.name ?? "Community"} #${c.name ?? "channel"}`;
    return c.name || "Direct message";
}

function DeletedLog() {
    const [filter, setFilter] = React.useState("");
    const f = filter.toLowerCase();
    const rows = [...deletedLog].reverse().filter(r => !f || JSON.stringify([r.message.content, r.message.author?.username, where(r.channelId)]).toLowerCase().includes(f));
    return (
        <div className="equiflux-dlog">
            <input placeholder="Search deleted messages" value={filter} onChange={e => setFilter(e.currentTarget.value)} />
            {!rows.length && <p>No deleted messages yet. Messages deleted anywhere after Fluxer opened show up here.</p>}
            {rows.map(({ message: m, channelId, time }) => {
                const files = (m.attachments ?? []) as any[];
                return (
                    <div key={m.id + time} className="equiflux-dlog-row">
                        <div className="equiflux-dlog-head">
                            <strong>{m.author?.global_name ?? m.author?.globalName ?? m.author?.username ?? "Unknown"}</strong>
                            <span>{where(channelId)} · deleted {new Date(time).toLocaleTimeString()}</span>
                        </div>
                        {m.content && <div className="equiflux-dlog-text">{m.content}</div>}
                        {files.map(a => /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(a.filename ?? a.url ?? "")
                            ? <img key={a.id} src={a.proxy_url ?? a.url} alt={a.filename} />
                            : <a key={a.id} href={a.url} target="_blank" rel="noreferrer">{a.filename}</a>)}
                    </div>
                );
            })}
        </div>
    );
}

function showLog() {
    openModal("Deleted messages", () => <DeletedLog />, { width: 640 });
}

export default definePlugin({
    name: "MessageLogger",
    description: "Keeps deleted messages on screen and logs edits. Messages deleted anywhere since Fluxer opened go in a log: Ctrl+Shift+L, or right-click a message.",
    authors: [Devs.Ven, Devs.Equiflux],
    tags: ["Chat", "Utility"],
    dependencies: ["GatewayAPI", "ContextMenuAPI"],
    settings,

    css: `
        .equiflux-dlog input { width: 100%; box-sizing: border-box; padding: 8px 10px; margin-bottom: 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,.1); background: rgba(0,0,0,.25); color: inherit; }
        .equiflux-dlog-row { padding: 10px 0; border-top: 1px solid rgba(255,255,255,.06); }
        .equiflux-dlog-head span { opacity: .6; font-size: 12px; margin-left: 8px; }
        .equiflux-dlog-text { white-space: pre-wrap; margin-top: 4px; }
        .equiflux-dlog img { max-width: 100%; max-height: 240px; border-radius: 6px; margin-top: 6px; display: block; }`,

    start() {
        unintercept = addInterceptor(intercept);
        window.addEventListener("keydown", onLogKey, true);
    },

    // Your own edits: remember the text before Fluxer changes it locally
    onBeforeMessageEdit(channelId, messageId) {
        if (!settings.store.logEdits) return;
        const old = MessageStore.getMessage(channelId, messageId);
        if (old?.content != null && !knownContent.has(messageId)) knownContent.set(messageId, old.content);
    },

    stop() {
        unintercept?.();
        clearTimeout(styleTimer);
        styleTimer = undefined;
        window.removeEventListener("keydown", onLogKey, true);
        seen.clear();
        deletedLog.length = 0;
        for (const v of imageCache.values()) URL.revokeObjectURL(v.blob);
        imageCache.clear(); cacheBytes = 0;
        for (const id of [...deleted.keys()]) removeDeleted(id);
        edits.clear();
        knownContent.clear();
        removeStyle("messagelogger");
    },

    contextMenus: {
        message: ({ message }) => {
            const items: React.ReactNode[] = [];
            if (deleted.has(message.id)) {
                items.push(<Menu.MenuItem key="ml-remove" label="Remove deleted message" danger onSelect={() => removeDeleted(message.id)} />);
            }
            if (edits.has(message.id)) {
                items.push(<Menu.MenuItem key="ml-history" label={`View edit history (${edits.get(message.id)!.length})`} onSelect={() => showHistory(message)} />);
            }
            if (deletedLog.length) {
                items.push(<Menu.MenuItem key="ml-log" label={`Deleted messages log (${deletedLog.length})`} onSelect={showLog} />);
            }
            if (deleted.size) {
                items.push(<Menu.MenuItem key="ml-clear" label="Clear all deleted messages" onSelect={() => { for (const id of [...deleted.keys()]) removeDeleted(id); }} />);
            }
            return items;
        }
    },
});
