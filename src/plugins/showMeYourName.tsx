/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's ShowMeYourName. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { React } from "../webpack/common";

const settings = definePluginSettings({
    onlyWhenDifferent: {
        description: "Only add the username when it's different from the name shown",
        type: OptionType.BOOLEAN,
        default: true,
    },
});

export default definePlugin({
    name: "ShowMeYourName",
    description: "Shows usernames next to nicknames and display names in chat.",
    authors: [Devs.Equiflux],
    tags: ["Chat", "Appearance"],
    settings,

    css: `.equiflux-smyn { font-weight: 500; opacity: .6; margin-left: .25em; font-size: .9em; }`,

    patches: [{
        find: '"data-flx":"channel.user-message.message-username"',
        replacement: {
            match: /(\(0,\i\.jsx\)\(\i\.\i,\{user:(\i),message:\i,guild:\i,member:(\i)\?\?void 0,[^}]{0,200}?"data-flx":"channel\.user-message\.message-username"\}\))/,
            replace: "$1,$self.renderUsername($2,$3)",
        },
    }],

    renderUsername(user: any, member: any) {
        if (!this.started || !user?.username) return null;
        const shown: string = member?.nick || user.globalName || user.username;
        if (settings.store.onlyWhenDifferent && shown.toLowerCase() === user.username.toLowerCase()) return null;
        return <span className="equiflux-smyn">({user.username})</span>;
    },
});
