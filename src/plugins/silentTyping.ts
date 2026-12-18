/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";

const settings = definePluginSettings({
    isEnabled: {
        description: "Hide that you are typing.",
        type: OptionType.BOOLEAN,
        default: true,
    },
    hotkey: {
        description: "Press Alt+Shift+S to toggle silent typing.",
        type: OptionType.BOOLEAN,
        default: true,
    },
});

function onKeyDown(e: KeyboardEvent) {
    if (!settings.store.hotkey || !e.altKey || !e.shiftKey || e.ctrlKey || e.code !== "KeyS") return;
    e.preventDefault();
    settings.store.isEnabled = !settings.store.isEnabled;
    Equiflux.Api.Toasts.showToast(`Silent typing ${settings.store.isEnabled ? "enabled" : "disabled"}.`);
}

export default definePlugin({
    name: "SilentTyping",
    description: "Hide that you are typing.",
    authors: [Devs.Ven],
    tags: ["Privacy", "Chat"],
    settings,

    start() {
        document.addEventListener("keydown", onKeyDown, true);
    },

    stop() {
        document.removeEventListener("keydown", onKeyDown, true);
    },

    shouldSuppress() {
        return this.started && settings.store.isEnabled;
    },

    patches: [
        {
            // TypingSender.postTyping(channelId), which POSTs /channels/:id/typing
            find: "Failed to send typing indicator to channel",
            replacement: {
                match: /async postTyping\(\i\)\{/,
                replace: "$&if($self.shouldSuppress())return;"
            }
        }
    ],
});
