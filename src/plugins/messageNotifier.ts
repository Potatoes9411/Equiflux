/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { ChannelStore, GuildStore, SelectedChannelStore, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    users: {
        type: OptionType.STRING,
        description: "User ids to get notified about (separated by commas or spaces).",
        default: "",
    },
});

export default definePlugin({
    name: "MessageNotifier",
    description: "Get a notification when chosen users send a message, even in muted channels.",
    authors: [{ name: "cassie" }, { name: "mochienya" }],
    tags: ["Chat", "Notifications"],
    dependencies: ["GatewayAPI"],
    settings,

    start() {
        if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    },

    gateway: {
        MESSAGE_CREATE(message: any) {
            const ids = settings.store.users.split(/[\s,]+/).filter(Boolean);
            const authorId: string | undefined = message?.author?.id;
            if (!authorId || !ids.includes(authorId) || authorId === UserStore.currentUserId) return;
            if (SelectedChannelStore.currentChannelId === message.channel_id && document.hasFocus()) return;

            const name = message.author.global_name ?? message.author.username;
            const channel = ChannelStore.getChannel(message.channel_id);
            const guild = message.guild_id ? GuildStore.getGuild(message.guild_id) : null;
            const where = guild ? `${guild.name} #${channel?.name ?? "unknown"}` : "your DMs";

            const n = new Notification(`${name} sent a message`, {
                body: `${message.content?.slice(0, 200) || "(attachment)"}\n\nin ${where}. Click to open.`,
                tag: `equiflux-${message.id}`,
            });
            n.onclick = () => {
                window.focus();
                SelectedChannelStore.selectChannel(message.guild_id ?? undefined, message.channel_id);
            };
        },
    },
});
