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
import { MessageStore, React, UserStore } from "../webpack/common";
import { Menu } from "../api/ContextMenu";
import { Logger } from "../utils/Logger";

const logger = new Logger("MessageLogger");

const settings = definePluginSettings({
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

function updateStyles() {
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
            if (!markDeleted(data.channel_id, data.id)) {
                logger.info(`Not keeping deleted message ${data.id}: not loaded or ignored`);
                return;
            }
            logger.info(`Kept deleted message ${data.id}`);
            updateStyles();
            return true;
        }
        case "MESSAGE_DELETE_BULK": {
            const kept = (data.ids as string[]).filter(id => markDeleted(data.channel_id, id));
            if (!kept.length) return;
            updateStyles();
            // Let Fluxer delete the ones we don't keep
            if (kept.length === data.ids.length) return true;
            data.ids = data.ids.filter((id: string) => !kept.includes(id));
            return;
        }
        case "MESSAGE_CREATE": {
            if (data.id && typeof data.content === "string") knownContent.set(data.id, data.content);
            return;
        }
        case "MESSAGE_UPDATE": {
            if (!settings.store.logEdits || data.content == null || !data.channel_id) return;
            const old = MessageStore.getMessage(data.channel_id, data.id);
            const previous = knownContent.get(data.id) ?? old?.content;
            knownContent.set(data.id, data.content);
            if (previous == null || previous === data.content || shouldIgnore(old ?? data, data.channel_id)) {
                logger.info(`Edit of ${data.id} not logged: ${previous == null ? "message wasn't loaded" : previous === data.content ? "text unchanged" : "ignored"}`);
                return;
            }
            addEdit(data.id, previous);
            logger.info(`Logged edit of ${data.id}`);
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

export default definePlugin({
    name: "MessageLogger",
    description: "Keeps deleted messages on screen and logs edits. Only works for messages loaded while Fluxer is open.",
    authors: [Devs.Ven, Devs.Equiflux],
    tags: ["Chat", "Utility"],
    dependencies: ["GatewayAPI", "ContextMenuAPI"],
    settings,

    start() {
        unintercept = addInterceptor(intercept);
    },

    // Your own edits: remember the text before Fluxer changes it locally
    onBeforeMessageEdit(channelId, messageId) {
        if (!settings.store.logEdits) return;
        const old = MessageStore.getMessage(channelId, messageId);
        if (old?.content != null && !knownContent.has(messageId)) knownContent.set(messageId, old.content);
    },

    stop() {
        unintercept?.();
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
            if (deleted.size) {
                items.push(<Menu.MenuItem key="ml-clear" label="Clear all deleted messages" onSelect={() => { for (const id of [...deleted.keys()]) removeDeleted(id); }} />);
            }
            return items;
        }
    },
});
