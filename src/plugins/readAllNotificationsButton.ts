/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's ReadAllNotificationsButton. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";
import { ChannelStore, GuildStore } from "../webpack/common";
import { findByPropsLazy } from "../webpack/webpack";

const ReadStates: {
    hasUnread(id: string): boolean;
    lastMessageId(id: string): string | null;
    handleBulkChannelAck(entries: { channelId: string; messageId: string; }[]): void;
    flushPendingAcks(): Promise<void>;
} = findByPropsLazy("handleBulkChannelAck", "flushPendingAcks");

async function readAll() {
    const entries: { channelId: string; messageId: string; }[] = [];
    const ids = new Set<string>();
    for (const g of GuildStore.getGuilds?.() ?? []) for (const c of ChannelStore.getGuildChannels(g.id) ?? []) ids.add(c.id);
    for (const c of ChannelStore.getPrivateChannels?.() ?? []) ids.add(c.id);
    for (const id of ids) {
        if (!ReadStates.hasUnread(id)) continue;
        const messageId = ReadStates.lastMessageId(id) ?? ChannelStore.getChannel(id)?.lastMessageId;
        if (messageId) entries.push({ channelId: id, messageId });
    }
    for (let i = 0; i < entries.length; i += 100) {
        ReadStates.handleBulkChannelAck(entries.slice(i, i + 100));
        await ReadStates.flushPendingAcks();
    }
}

const LIST = '[data-flx="app.guilds-layout.guild-list.guild-list-scroll-container"]';
let observer: MutationObserver | null = null;

function inject() {
    const list = document.querySelector(LIST);
    if (!list || list.parentElement?.querySelector(".equiflux-read-all")) return;
    const b = document.createElement("button");
    b.className = "equiflux-read-all";
    b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12l5 5L18 6"/><path d="M12 15l2 2L22 8"/></svg>`;
    b.title = "Mark every channel and DM as read";
    b.onclick = () => { b.disabled = true; readAll().finally(() => { b.disabled = false; }); };
    list.before(b);
}

export default definePlugin({
    name: "ReadAllNotificationsButton",
    description: "Adds a button above your server list that marks everything as read.",
    authors: [Devs.Equiflux],
    tags: ["Utility"],

    css: `.equiflux-read-all { display: flex; align-items: center; justify-content: center; margin: 6px auto; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; cursor: pointer;
        background: var(--background-modifier-hover, rgba(255,255,255,.08)); color: var(--text-primary, #dbdee1); font-size: 11px; font-weight: 600; }
        .equiflux-read-all:hover { background: var(--brand-primary, #5865f2); color: #fff; }
        .equiflux-read-all:disabled { opacity: .5; cursor: default; }`,

    start() {
        inject();
        observer = new MutationObserver(inject);
        observer.observe(document.body, { childList: true, subtree: true });
    },
    stop() {
        observer?.disconnect();
        observer = null;
        document.querySelectorAll(".equiflux-read-all").forEach(e => e.remove());
    },
});
