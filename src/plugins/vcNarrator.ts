/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's VcNarrator. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { ChannelStore, GuildMemberStore, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    voice: {
        description: "Voice name to use (leave empty for your system's default). Examples: Microsoft Zira, Google UK English Female",
        type: OptionType.STRING,
        default: "",
    },
    volume: { description: "Volume (0 to 1)", type: OptionType.NUMBER, default: 1 },
    rate: { description: "Speed (0.5 to 2)", type: OptionType.NUMBER, default: 1 },
    sayOwnName: { description: "Say your own name (otherwise \"You joined\")", type: OptionType.BOOLEAN, default: false },
    latinOnly: { description: "Strip names down to letters and numbers, so fancy fonts and emoji aren't read out letter by letter", type: OptionType.BOOLEAN, default: false },
    joinMessage: { description: "Join message ({{USER}}, {{CHANNEL}})", type: OptionType.STRING, default: "{{USER}} joined" },
    leaveMessage: { description: "Leave message", type: OptionType.STRING, default: "{{USER}} left" },
    moveMessage: { description: "Move message", type: OptionType.STRING, default: "{{USER}} moved to {{CHANNEL}}" },
    muteMessage: { description: "Self mute message (leave empty to stay quiet)", type: OptionType.STRING, default: "{{USER}} muted" },
    unmuteMessage: { description: "Self unmute message", type: OptionType.STRING, default: "{{USER}} unmuted" },
});

/** user id -> { channel, muted } for everyone in voice we've heard about */
const states = new Map<string, { channelId: string | null; muted: boolean; }>();
let myChannel: string | null = null;

function name(userId: string, guildId: string | null) {
    const me = userId === UserStore.currentUserId;
    if (me && !settings.store.sayOwnName) return "You";
    const user = UserStore.getUser(userId);
    let n: string = (guildId && GuildMemberStore.getMember(guildId, userId)?.nick) || user?.globalName || user?.username || "Someone";
    if (settings.store.latinOnly) n = n.normalize("NFKC").replace(/[^\p{L}\p{N} ]/gu, "").trim() || "Someone";
    return n;
}

function speak(text: string) {
    if (!text) return;
    const u = new SpeechSynthesisUtterance(text);
    const wanted = settings.store.voice?.trim().toLowerCase();
    if (wanted) u.voice = speechSynthesis.getVoices().find(v => v.name.toLowerCase().includes(wanted)) ?? null;
    u.volume = settings.store.volume ?? 1;
    u.rate = settings.store.rate ?? 1;
    speechSynthesis.speak(u);
}

const fill = (tpl: string, user: string, channelId: string | null) =>
    tpl.replaceAll("{{USER}}", user).replaceAll("{{CHANNEL}}", (channelId && ChannelStore.getChannel(channelId)?.name) || "a channel");

export default definePlugin({
    name: "VcNarrator",
    description: "Reads out loud when people join, leave, move or mute in your voice channel.",
    authors: [Devs.Ven, Devs.Equiflux],
    tags: ["Voice", "Accessibility"],
    dependencies: ["GatewayAPI"],
    settings,

    gateway: {
        VOICE_STATE_UPDATE(data: any) {
            for (const s of Array.isArray(data?.voiceStates) ? data.voiceStates : [data]) {
                const userId: string | undefined = s?.user_id ?? s?.userId;
                if (!userId) continue;
                const channelId: string | null = s.channel_id ?? s.channelId ?? null;
                const guildId: string | null = s.guild_id ?? s.guildId ?? null;
                const muted = !!(s.self_mute ?? s.selfMute);
                const prev = states.get(userId);
                states.set(userId, { channelId, muted });
                const isMe = userId === UserStore.currentUserId;

                if (isMe) {
                    const old = myChannel;
                    myChannel = channelId;
                    if (old !== channelId) {
                        if (channelId) speak(fill(old ? settings.store.moveMessage : settings.store.joinMessage, name(userId, guildId), channelId));
                        else speak(fill(settings.store.leaveMessage, name(userId, guildId), old));
                    } else if (prev && prev.muted !== muted && channelId) {
                        speak(fill(muted ? settings.store.muteMessage : settings.store.unmuteMessage, name(userId, guildId), channelId));
                    }
                    continue;
                }
                if (!myChannel) continue;
                const was = prev?.channelId ?? null;
                if (was !== myChannel && channelId === myChannel) speak(fill(settings.store.joinMessage, name(userId, guildId), channelId));
                else if (was === myChannel && channelId !== myChannel) speak(fill(channelId ? settings.store.moveMessage : settings.store.leaveMessage, name(userId, guildId), channelId));
                else if (was === myChannel && channelId === myChannel && prev && prev.muted !== muted)
                    speak(fill(muted ? settings.store.muteMessage : settings.store.unmuteMessage, name(userId, guildId), channelId));
            }
        },
    },

    stop() {
        speechSynthesis.cancel();
    },
});
