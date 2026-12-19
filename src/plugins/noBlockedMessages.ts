/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's NoBlockedMessages. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";

export default definePlugin({
    name: "NoBlockedMessages",
    description: "Hides the \"blocked messages\" bars completely, so you don't see that blocked people said anything.",
    authors: [Devs.Equiflux],
    tags: ["Chat"],
    css: `[data-flx="channel.blocked-message-groups.container"] { display: none !important; }`,
});
