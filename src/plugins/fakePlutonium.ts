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
import { ChannelStore } from "../webpack/common";
import { findByCodeLazy } from "../webpack/webpack";

const getEmojiURL: (opts: { id: string; animated?: boolean; }) => string = findByCodeLazy("isAnimatable", ".webp");

const settings = definePluginSettings({
    enableEmojiBypass: {
        description: "Let you pick emoji from other communities and send them as image links",
        type: OptionType.BOOLEAN,
        default: true,
    },
    emojiSize: {
        description: "Size of emoji sent as links (pixels)",
        type: OptionType.SELECT,
        options: [32, 48, 64, 96, 128].map(n => ({ label: String(n), value: n, default: n === 48 })),
    },
    transformEmojis: {
        description: "Send the link with the emoji name as link text: [name](url), so it reads nicely",
        type: OptionType.BOOLEAN,
        default: true,
    },
    enableStreamQualityBypass: {
        description: "Unlock higher screen share and camera quality (up to 4K, 60+ fps). Restart the stream after changing.",
        type: OptionType.BOOLEAN,
        default: true,
    },
});

/** emoji id -> its community, for emoji the plugin unlocked */
const unlocked = new Map<string, string>();

export default definePlugin({
    name: "FakePlutonium",
    description: "Use any emoji by sending it as an image link, and stream in higher quality. Plutonium perks the server checks stay Plutonium-only.",
    authors: [Devs.Ven, Devs.Equiflux],
    tags: ["Emotes", "Voice"],
    settings,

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
        if (!this.started || !settings.store.enableEmojiBypass || !result?.isLockedByPremium) return result;
        unlocked.set(emoji.id, emoji.guildId);
        return { ...result, canUse: true, isLockedByPremium: false, lockReason: undefined };
    },

    streamUnlocked() {
        return this.started && settings.store.enableStreamQualityBypass;
    },

    onBeforeMessageSend(channelId, msg) {
        if (!settings.store.enableEmojiBypass || !unlocked.size) return;
        const guildId = ChannelStore.getChannel(channelId)?.guildId ?? null;
        msg.content = msg.content.replace(/<(a?):([\w~-]+):(\d+)>/g, (token, a, name, id) => {
            if (!unlocked.has(id) || unlocked.get(id) === guildId) return token;
            const url = new URL(getEmojiURL({ id, animated: !!a }));
            url.searchParams.set("size", String(settings.store.emojiSize ?? 48));
            url.searchParams.set("name", name);
            return settings.store.transformEmojis ? `[${name}](${url})` : url.toString();
        });
    },
});
