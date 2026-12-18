/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { ChannelStore, GuildMemberStore, MessageStore } from "../webpack/common";

const settings = definePluginSettings({
    userList: {
        description: "List of user ids to allow or exempt pings for (separated by commas or spaces).",
        type: OptionType.STRING,
        default: "",
        multiline: true
    },
    roleList: {
        description: "List of role ids to allow or exempt pings for (separated by commas or spaces).",
        type: OptionType.STRING,
        default: "",
        multiline: true
    },
    shouldPingListed: {
        description: "Behaviour",
        type: OptionType.SELECT,
        options: [
            { label: "Do not ping the listed users / roles", value: false },
            { label: "Only ping the listed users / roles", value: true, default: true },
        ],
    },
});

const toIds = (s: string) => s.split(/[\s,]+/).filter(Boolean);

export default definePlugin({
    name: "NoReplyMention",
    description: "Disables reply pings by default. You can still turn the ping back on per reply.",
    tags: ["Chat", "Notifications"],
    authors: [Devs.DustyAngel47, Devs.rae, Devs.pylix, Devs.outfoxxed],
    settings,

    shouldMention(channelId: string, messageId: string, mentioning: boolean) {
        if (!this.started || !mentioning) return mentioning;

        const message = MessageStore.getMessage(channelId, messageId);
        if (!message) return mentioning;

        const authorId: string = message.author.id;
        let isListed = toIds(settings.store.userList).includes(authorId);

        const guildId = ChannelStore.getChannel(channelId)?.guildId;
        if (guildId && !isListed) {
            const roles: Iterable<string> | undefined = GuildMemberStore.getMember(guildId, authorId)?.roles;
            const roleList = toIds(settings.store.roleList);
            isListed = !!roles && [...roles].some(role => roleList.includes(role));
        }

        return settings.store.shouldPingListed ? isListed : !isListed;
    },

    patches: [
        {
            // startReply(channelId, messageId, mentioning) in features/messaging/commands/MessageCommands.tsx
            find: "Starting reply to message",
            replacement: {
                match: /(function \i\((\i),(\i),(\i)\)\{)(?=\i\.debug\(`Starting reply to message)/,
                replace: "$1$4=$self.shouldMention($2,$3,$4);"
            }
        }
    ],
});
