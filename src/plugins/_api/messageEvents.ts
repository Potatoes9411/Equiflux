/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin, { Devs } from "../../utils/types";

// Hooks Fluxer's send() and edit() in features/messaging/commands/MessageCommands.tsx
export default definePlugin({
    name: "MessageEventsAPI",
    description: "API to add message send and edit listeners.",
    authors: [Devs.Vendicated, Devs.Equiflux],
    tags: ["API"],
    patches: [
        {
            find: "Enqueueing message for channel",
            replacement: {
                // After the local rate limit check in send(channelId, params)
                match: /\.rejectLocalRateLimitedSend\((\i),(\i)\.nonce,\2\.hasAttachments\),null;/,
                replace: "$&if(!await Equiflux.Api.MessageEvents._handlePreSend($1,$2))return null;"
            }
        },
        {
            find: "Editing message ${",
            replacement: {
                // edit(channelId, messageId, content, flags, allowedMentions, attachments)
                match: /(async function \i\((\i),(\i),(\i)(?:,\i)*\)\{)(?=\i\.debug\(`Editing message \$\{)/,
                replace: "$1$4=await Equiflux.Api.MessageEvents._handlePreEdit($2,$3,$4);if($4===null)return null;"
            }
        }
    ]
});
