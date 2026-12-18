/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Hooks Fluxer's message send and edit commands (features/messaging/commands/MessageCommands.tsx).
 * The patches live in plugins/_api/messageEvents.ts.
 */

import { Logger } from "../utils/Logger";

const logger = new Logger("MessageEvents");

/** The part of Fluxer's SendMessageParams plugins may change */
export interface MessageObject {
    content: string;
    [key: string]: any;
}

type MaybePromise<T> = T | Promise<T>;
export type SendListener = (channelId: string, message: MessageObject) => MaybePromise<void | { cancel: boolean }>;
export type EditListener = (channelId: string, messageId: string, message: MessageObject) => MaybePromise<void | { cancel: boolean }>;

const sendListeners = new Set<SendListener>();
const editListeners = new Set<EditListener>();

export function addMessagePreSendListener(listener: SendListener) {
    sendListeners.add(listener);
    return listener;
}
export const removeMessagePreSendListener = (listener: SendListener) => sendListeners.delete(listener);

export function addMessagePreEditListener(listener: EditListener) {
    editListeners.add(listener);
    return listener;
}
export const removeMessagePreEditListener = (listener: EditListener) => editListeners.delete(listener);

/** Called by the patched send(channelId, params). Returns false if the message should be dropped */
export async function _handlePreSend(channelId: string, params: MessageObject) {
    for (const listener of sendListeners) {
        try {
            const result = await listener(channelId, params);
            if (result?.cancel) return false;
        } catch (err) {
            logger.error("MessageSendHandler: Listener encountered an unknown error\n", err);
        }
    }
    return true;
}

/** Called by the patched edit(channelId, messageId, content, ...). Returns the new content, or null to cancel */
export async function _handlePreEdit(channelId: string, messageId: string, content: string | undefined): Promise<string | undefined | null> {
    if (content == null) return content;
    const message: MessageObject = { content };
    for (const listener of editListeners) {
        try {
            const result = await listener(channelId, messageId, message);
            if (result?.cancel) return null;
        } catch (err) {
            logger.error("MessageEditHandler: Listener encountered an unknown error\n", err);
        }
    }
    return message.content;
}
