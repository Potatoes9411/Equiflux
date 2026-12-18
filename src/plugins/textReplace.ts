/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import type { MessageObject } from "../api/MessageEvents";
import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";

const settings = definePluginSettings({
    rules: {
        type: OptionType.STRING,
        multiline: true,
        description: "One rule per line: find -> replace. Use /regex/flags -> replace for regular expressions ($1 works). Lines starting with # are ignored.",
        default: "# Examples:\n# brb -> be right back\n# /\\bteh\\b/gi -> the",
    },
    ignoreCode: {
        type: OptionType.BOOLEAN,
        description: "Don't replace inside code blocks and inline code.",
        default: true,
    },
});

interface Rule { find: string | RegExp; replace: string; }

function parseRules(text: string): Rule[] {
    const rules: Rule[] = [];
    for (const line of text.split("\n")) {
        if (!line.trim() || line.trimStart().startsWith("#")) continue;
        const idx = line.indexOf(" -> ");
        if (idx < 0) continue;
        const find = line.slice(0, idx);
        const replace = line.slice(idx + 4);
        const regex = find.match(/^\/(.+)\/([gimsuy]*)$/);
        if (regex) {
            try {
                rules.push({ find: new RegExp(regex[1], regex[2]), replace });
            } catch { }
        } else if (find) {
            rules.push({ find, replace });
        }
    }
    return rules;
}

function applyRules(content: string, rules: Rule[]) {
    for (const { find, replace } of rules) {
        content = typeof find === "string" ? content.replaceAll(find, replace) : content.replace(find, replace);
    }
    return content;
}

function onSend(msg: MessageObject) {
    const rules = parseRules(settings.store.rules);
    if (!rules.length || !msg.content) return;
    if (!settings.store.ignoreCode) {
        msg.content = applyRules(msg.content, rules);
        return;
    }
    // Split out code so it's left untouched
    msg.content = msg.content.split(/(```[\s\S]*?```|`[^`\n]*`)/g).map((part, i) => i % 2 ? part : applyRules(part, rules)).join("");
}

export default definePlugin({
    name: "TextReplace",
    description: "Replace text in your messages before they're sent, with plain text or regex rules.",
    authors: [{ name: "AutumnVN" }, { name: "TheKodeToad" }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageEventsAPI"],
    settings,

    onBeforeMessageSend(_, msg) {
        onSend(msg);
    },

    onBeforeMessageEdit(_cid, _mid, msg) {
        onSend(msg);
    },
});
