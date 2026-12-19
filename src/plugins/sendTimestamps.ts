/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's SendTimestamps. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";

/** "[14:30]", "[2:30pm]", "[2026-12-25 18:00]" -> a timestamp everyone sees in their own time zone */
function toUnix(text: string) {
    const m = text.trim().match(/^(?:(\d{4})-(\d{1,2})-(\d{1,2})\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
    if (!m) return null;
    let h = +m[4];
    const min = +(m[5] ?? 0);
    if (m[6]) { if (h > 12 || h === 0) return null; h = (h % 12) + (m[6].toLowerCase() === "pm" ? 12 : 0); }
    else if (!m[5]) return null; // "[5]" alone isn't a time
    if (h > 23 || min > 59) return null;
    const d = m[1] ? new Date(+m[1], +m[2] - 1, +m[3], h, min) : new Date();
    if (!m[1]) d.setHours(h, min, 0, 0);
    return { unix: Math.floor(d.getTime() / 1000), withDate: !!m[1] };
}

export default definePlugin({
    name: "SendTimestamps",
    description: "Write a time in square brackets, like [14:30], [2:30pm] or [2026-12-25 18:00], and it's sent as a timestamp everyone sees in their own time zone.",
    authors: [Devs.Equiflux],
    tags: ["Chat", "Utility"],
    onBeforeMessageSend(_channelId, msg) {
        // Leave code alone
        msg.content = msg.content.split(/(```[\s\S]*?```|`[^`]*`)/).map((part, i) => i % 2 ? part : part.replace(/\[([^\[\]]{1,20})\](?!\()/g, (all, inner) => {
            const t = toUnix(inner);
            return t ? `<t:${t.unix}:${t.withDate ? "f" : "t"}>` : all;
        })).join("");
    },
});
