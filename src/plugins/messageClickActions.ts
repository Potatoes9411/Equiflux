/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { MessageStore, SelectedChannelStore, UserStore } from "../webpack/common";
import { filters, mapMangledModuleLazy } from "../webpack/webpack";

// features/messaging/commands/MessageCommands.tsx
const MessageCommands = mapMangledModuleLazy("Starting edit for message", {
    startEdit: filters.byCode("Starting edit for message"),
    startReply: filters.byCode("Starting reply to message"),
    remove: filters.byCode("Successfully deleted message"),
});

const settings = definePluginSettings({
    enableDoubleClickToEdit: {
        type: OptionType.BOOLEAN,
        description: "Double click your own messages to edit them.",
        default: true,
    },
    enableDoubleClickToReply: {
        type: OptionType.BOOLEAN,
        description: "Double click other people's messages to reply.",
        default: true,
    },
    enableDeleteOnClick: {
        type: OptionType.BOOLEAN,
        description: "Hold Backspace and click your own message to delete it, without confirming.",
        default: true,
    },
    replyMention: {
        type: OptionType.BOOLEAN,
        description: "Ping the author when replying by double click.",
        default: true,
    },
});

let isBackspaceHeld = false;
const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Backspace") isBackspaceHeld = true; };
const onKeyUp = (e: KeyboardEvent) => { if (e.key === "Backspace") isBackspaceHeld = false; };
const onBlur = () => isBackspaceHeld = false;

const INTERACTIVE = "a, button, input, textarea, select, video, audio, img, [role=button], [contenteditable=true]";

function getMessage(e: MouseEvent) {
    const target = e.target as HTMLElement | null;
    if (!target || target.closest(INTERACTIVE)) return null;
    const el = target.closest<HTMLElement>("[data-message-id]");
    const channelId: string | null = SelectedChannelStore.currentChannelId;
    if (!el || !channelId) return null;
    const message = MessageStore.getMessage(channelId, el.dataset.messageId!);
    return message ? { message, channelId } : null;
}

function onClick(e: MouseEvent) {
    if (!isBackspaceHeld || !settings.store.enableDeleteOnClick) return;
    const found = getMessage(e);
    if (!found || found.message.author.id !== UserStore.currentUserId) return;
    e.preventDefault();
    e.stopPropagation();
    MessageCommands.remove(found.channelId, found.message.id);
}

// A double click selects a word, so only skip when text was already selected before it (the user is selecting text)
let hadSelection = false;
const onMouseDown = (e: MouseEvent) => { if (e.detail === 1) hadSelection = !!window.getSelection()?.toString(); };

function onDoubleClick(e: MouseEvent) {
    if (hadSelection) return;
    const found = getMessage(e);
    if (!found) return;
    const { message, channelId } = found;
    const isMine = message.author.id === UserStore.currentUserId;
    window.getSelection()?.removeAllRanges();

    if (isMine && settings.store.enableDoubleClickToEdit) {
        MessageCommands.startEdit(channelId, message.id, message.content ?? "");
    } else if (!isMine && settings.store.enableDoubleClickToReply) {
        MessageCommands.startReply(channelId, message.id, settings.store.replyMention);
    } else {
        return;
    }
    window.getSelection()?.removeAllRanges();
    e.preventDefault();
}

export default definePlugin({
    name: "MessageClickActions",
    description: "Double click to edit your messages or reply to others. Hold Backspace and click to delete your own.",
    authors: [Devs.Ven],
    tags: ["Chat", "Utility"],
    settings,

    start() {
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", onBlur);
        document.addEventListener("click", onClick, true);
        document.addEventListener("dblclick", onDoubleClick, true);
        document.addEventListener("mousedown", onMouseDown, true);
    },

    stop() {
        document.removeEventListener("keydown", onKeyDown);
        document.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("dblclick", onDoubleClick, true);
        document.removeEventListener("mousedown", onMouseDown, true);
    },
});
