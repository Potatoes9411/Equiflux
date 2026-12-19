/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's AlwaysAnimate. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";

const settings = definePluginSettings({
    icons: { type: OptionType.BOOLEAN, description: "Always animate server icons, avatars and more", default: true, restartNeeded: true },
    statusEmojis: { type: OptionType.BOOLEAN, description: "Always animate status emojis", default: true, restartNeeded: true },
    serverBanners: { type: OptionType.BOOLEAN, description: "Always animate server banners", default: true, restartNeeded: true },
    whenUnfocused: { type: OptionType.BOOLEAN, description: "Keep animating while Fluxer isn't the focused window", default: false, restartNeeded: true },
});

export default definePlugin({
    name: "AlwaysAnimate",
    description: "Animates anything that can be animated",
    tags: ["Appearance", "Fun"],
    authors: [{ name: "FieryFlames" }],
    settings,

    patches: [
        {
            // useShouldAnimate: avatars, server icons, banners and status emoji only animate on hover
            find: 'case"custom_status_emoji":return"ON_INTERACTION"',
            replacement: [
                {
                    match: /case"avatar":case"guild_icon":case"banner":case"custom_status_emoji":return"ON_INTERACTION"/,
                    replace: 'case"avatar":case"guild_icon":case"banner":case"custom_status_emoji":return $self.allowance(e)',
                },
                {
                    match: /windowActive:(\i)\}\)\{return!!(\i)&&!!\1&&/,
                    replace: "windowActive:$1}){return!!$2&&($self.unfocused()||!!$1)&&",
                },
            ],
        },
    ],

    allowance(kind: string) {
        const s = settings.store;
        const on = kind === "custom_status_emoji" ? s.statusEmojis : kind === "banner" ? s.serverBanners : s.icons;
        return on ? "ALWAYS" : "ON_INTERACTION";
    },

    unfocused() {
        return settings.store.whenUnfocused;
    },
});
