/*
 * Equiflux, a port of Equicord to Fluxer
 * Inspired by Equicord's BypassStatus: still hear from chosen people and channels while on Do Not Disturb.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Menu } from "../api/ContextMenu";
import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import definePlugin, { OptionType } from "../utils/types";
import { ChannelStore, GuildStore, React, SelectedChannelStore, UserStore } from "../webpack/common";
import { findStoreLazy } from "../webpack/webpack";

const PresenceStore: { getStatus(id: string): string | undefined; } = findStoreLazy("getStatus", "isMobile");

const settings = definePluginSettings({
    mentions: { type: OptionType.BOOLEAN, description: "Also let through any message that @mentions you", default: false },
    sound: { type: OptionType.BOOLEAN, description: "Play a short sound with the notification", default: true },
    users: { type: OptionType.STRING, description: "People (right-click someone to add or remove them)", default: "", hidden: true },
    channels: { type: OptionType.STRING, description: "Channels and servers (right-click one to add or remove it)", default: "", hidden: true },
});

const list = (k: "users" | "channels") => new Set(settings.store[k].split(",").filter(Boolean));
function toggle(k: "users" | "channels", id: string, label: string) {
    const s = list(k);
    const on = !s.has(id);
    on ? s.add(id) : s.delete(id);
    settings.store[k] = [...s].join(",");
    showToast(on ? `${label} will reach you on Do Not Disturb.` : `${label} is back to normal.`, "success");
}

function myStatus() {
    try { return PresenceStore.getStatus(UserStore.currentUserId); } catch { return undefined; }
}

let ctx: AudioContext | undefined;
function ding() {
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    for (const [f, d] of [[880, 0], [1320, 0.09]] as const) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.2, t + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25);
        o.connect(g).connect(ctx.destination); o.start(t + d); o.stop(t + d + 0.3);
    }
}

function onMessage(m: any) {
    if (!m?.author || m.author.id === UserStore.currentUserId || myStatus() !== "dnd") return;
    const ch = ChannelStore.getChannel(m.channel_id);
    const guildId = m.guild_id ?? ch?.guild_id;
    const mentioned = settings.store.mentions && (m.mentions ?? []).some((u: any) => (u?.id ?? u) === UserStore.currentUserId);
    if (!(list("users").has(m.author.id) || list("channels").has(m.channel_id) || (guildId && list("channels").has(guildId)) || mentioned)) return;
    if (document.hasFocus() && m.channel_id === SelectedChannelStore.currentChannelId) return;

    const who = m.author.global_name ?? m.author.username ?? "Someone";
    const where = ch?.name ? ` in #${ch.name}${guildId ? ` (${GuildStore.getGuild(guildId)?.name ?? "server"})` : ""}` : "";
    const body = (m.content || "Sent an attachment").slice(0, 200);
    if ("Notification" in window && Notification.permission === "granted") new Notification(`${who}${where}`, { body });
    else showToast(`${who}${where}: ${body}`, "info", 8000);
    if (settings.store.sound) ding();
}

export default definePlugin({
    name: "BypassStatus",
    description: "Still get notified by chosen people, channels or servers while you're on Do Not Disturb. Right-click to choose them.",
    tags: ["Notifications", "Friends"],
    authors: [{ name: "Potatoes9411" }],
    dependencies: ["GatewayAPI", "ContextMenuAPI"],
    settings,

    contextMenus: {
        user: ({ user }) => user?.id && (
            <Menu.MenuItem key="bypass-status-user" label={list("users").has(user.id) ? "Stop bypassing Do Not Disturb" : "Bypass Do Not Disturb"}
                onSelect={() => toggle("users", user.id, user.globalName ?? user.global_name ?? user.username ?? "They")} />
        ),
        channel: ({ channel }) => channel?.id && (
            <Menu.MenuItem key="bypass-status-channel" label={list("channels").has(channel.id) ? "Stop bypassing Do Not Disturb" : "Bypass Do Not Disturb"}
                onSelect={() => toggle("channels", channel.id, channel.name ? `#${channel.name}` : "This channel")} />
        ),
        guild: ({ guild }) => guild?.id && (
            <Menu.MenuItem key="bypass-status-guild" label={list("channels").has(guild.id) ? "Stop bypassing Do Not Disturb" : "Bypass Do Not Disturb"}
                onSelect={() => toggle("channels", guild.id, guild.name ?? "This server")} />
        ),
    },

    gateway: { MESSAGE_CREATE: onMessage },

    start() { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); },
    stop() { ctx?.close(); ctx = undefined; },
});
