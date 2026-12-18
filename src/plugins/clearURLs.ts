/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import type { MessageObject } from "../api/MessageEvents";
import definePlugin, { Devs } from "../utils/types";

const CLEAR_URLS_JSON_URL = "https://raw.githubusercontent.com/ClearURLs/Rules/master/data.min.json";

interface Provider {
    urlPattern: string;
    completeProvider: boolean;
    rules?: string[];
    rawRules?: string[];
    exceptions?: string[];
}

interface RuleSet {
    name: string;
    urlPattern: RegExp;
    rules?: RegExp[];
    rawRules?: RegExp[];
    exceptions?: RegExp[];
}

export default definePlugin({
    name: "ClearURLs",
    description: "Automatically removes tracking elements from URLs you send.",
    dependencies: ["MessageEventsAPI"],
    tags: ["Privacy", "Utility"],
    authors: [Devs.adryd, Devs.thororen],

    rules: [] as RuleSet[],

    async start() {
        await this.createRules();
    },

    stop() {
        this.rules = [];
    },

    onBeforeMessageSend(_: string, msg: MessageObject) {
        this.cleanMessage(msg);
    },

    onBeforeMessageEdit(_cid: string, _mid: string, msg: MessageObject) {
        this.cleanMessage(msg);
    },

    async createRules() {
        // Fetched by the extension's background worker when the page CSP doesn't allow raw.githubusercontent.com
        const res = await Equiflux.Native.fetchJson(CLEAR_URLS_JSON_URL) as { providers: Record<string, Provider>; };

        this.rules = Object.entries(res.providers).map(([name, provider]) => ({
            name,
            urlPattern: new RegExp(provider.urlPattern, "i"),
            rules: provider.rules?.map(rule => new RegExp(rule, "i")),
            rawRules: provider.rawRules?.map(rule => new RegExp(rule, "i")),
            exceptions: provider.exceptions?.map(ex => new RegExp(ex, "i")),
        }));
    },

    replacer(match: string) {
        let url: URL;
        try {
            url = new URL(match);
        } catch {
            return match;
        }

        if (url.searchParams.entries().next().done) return match;

        for (const { urlPattern, exceptions, rawRules, rules } of this.rules) {
            if (!urlPattern.test(url.href) || exceptions?.some(ex => ex.test(url.href))) continue;

            if (rules) {
                const toDelete: string[] = [];
                url.searchParams.forEach((_, param) => {
                    if (rules.some(rule => rule.test(param))) toDelete.push(param);
                });
                toDelete.forEach(param => url.searchParams.delete(param));
            }

            let cleanedUrl = url.href;
            rawRules?.forEach(rawRule => cleanedUrl = cleanedUrl.replace(rawRule, ""));
            url = new URL(cleanedUrl);
        }

        return url.toString();
    },

    cleanMessage(msg: MessageObject) {
        if (/https?:\/\//.test(msg.content)) {
            msg.content = msg.content.replace(
                /(https?:\/\/[^\s<]+[^<.,:;"'>)|\]\s])/g,
                match => this.replacer(match)
            );
        }
    },
});
