/*
 * Equiflux, a port of Equicord to Fluxer
 * HideTimestamps: hide the "Today at 4:00 PM" times on messages.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";

const settings = definePluginSettings({
    showOnHover: { type: OptionType.BOOLEAN, description: "Show the time when you hover a message", default: false, onChange: () => apply() },
    edited: { type: OptionType.BOOLEAN, description: "Also hide the \"(edited)\" mark", default: false, onChange: () => apply() },
    dmList: { type: OptionType.BOOLEAN, description: "Also hide times in the DM list", default: false, onChange: () => apply() },
});

const M = (n: string) => `[class*="${n}___"]`;
const F = (f: string) => `[data-flx="${f}"]`;
let style: HTMLStyleElement | undefined;

function apply() {
    if (!style) return;
    const times = [
        M("Message.module__messageTimestamp"), M("Message.module__messageTimestampCompact"), M("Message.module__systemMessageTimestamp"),
        F("channel.user-message.message-timestamp"), F("channel.system-message.message-timestamp"), F("channel.system-message.message-timestamp-compact"),
        F("channel.unknown-message.message-timestamp"),
    ];
    if (settings.store.edited) times.push(M("Message.module__editedTimestamp"), F("channel.user-message.edited-timestamp"), F("channel.user-message.render-message-content.edited-timestamp"));
    const hidden = times.join(", ");
    style.textContent = (settings.store.showOnHover
        ? `${hidden} { visibility: hidden !important; } ${M("Message.module__message")}:hover :is(${hidden}), ${F("channel.user-message.container")}:hover :is(${hidden}) { visibility: visible !important; }`
        : `${hidden} { display: none !important; }`)
        + (settings.store.dmList ? ` ${F("channel.direct-message.dm-list-item.dm-item-timestamp")} { display: none !important; }` : "");
}

export default definePlugin({
    name: "HideTimestamps",
    description: "Hide the times next to messages (\"Today at 4:00 PM\"), or only show them when you hover a message.",
    tags: ["Appearance"],
    authors: [{ name: "Potatoes9411" }],
    settings,
    start() {
        style = document.createElement("style");
        style.id = "equiflux-hide-timestamps";
        document.head.append(style);
        apply();
    },
    stop() { style?.remove(); style = undefined; },
});
