/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's WriteUpperCase. Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";

const settings = definePluginSettings({
    blockedWords: {
        type: OptionType.STRING,
        description: "Strings not to capitilise (seperate with a comma)",
        default: "http, https, ok",
    },
});

function upper(content: string) {
    const blockedWordsArray: string[] = settings.store.blockedWords.split(", ");
    const sentences = content.split(/(?<=[.!?]+['")\]]*)(\s+)/);
    return sentences.map((element, i) => {
        if (i % 2 === 1) return element;
        if (!blockedWordsArray.some(word => element.toLowerCase().startsWith(word.toLocaleLowerCase())))
            return element.charAt(0).toUpperCase() + element.slice(1);
        return element;
    }).join("");
}

export default definePlugin({
    name: "WriteUpperCase",
    description: "Changes the first Letter of each Sentence in Message Inputs to Uppercase",
    tags: ["Appearance", "Customisation", "Chat"],
    authors: [{ name: "Samwich" }, { name: "KrystalSkull" }],
    settings,
    onBeforeMessageSend(_, msg) { msg.content = upper(msg.content); },
});
