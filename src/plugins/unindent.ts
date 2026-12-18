/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import type { MessageObject } from "../api/MessageEvents";
import definePlugin, { Devs } from "../utils/types";

function unindent(str: string) {
    str = str.replace(/\t/g, "    ");
    const minIndent = str.match(/^ *(?=\S)/gm)?.reduce((prev, curr) => Math.min(prev, curr.length), Infinity) ?? 0;
    if (!minIndent || minIndent === Infinity) return str;
    return str.replace(new RegExp(`^ {${minIndent}}`, "gm"), "");
}

function unindentMsg(msg: MessageObject) {
    msg.content = msg.content.replace(/```(.|\n)*?```/g, m => {
        const lines = m.split("\n");
        if (lines.length < 2) return m;
        let suffix = "";
        if (lines[lines.length - 1] === "```") suffix = lines.pop()!;
        return `${lines[0]}\n${unindent(lines.slice(1).join("\n"))}\n${suffix}`;
    });
}

export default definePlugin({
    name: "Unindent",
    description: "Trims leading indentation from code blocks you send.",
    dependencies: ["MessageEventsAPI"],
    tags: ["Chat", "Utility"],
    authors: [Devs.Ven],

    onBeforeMessageSend(_, msg) {
        unindentMsg(msg);
    },

    onBeforeMessageEdit(_cid, _mid, msg) {
        unindentMsg(msg);
    },
});
