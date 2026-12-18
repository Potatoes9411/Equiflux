/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { Menu } from "../api/ContextMenu";
import { CodeBlock, openModal } from "../components/Modal";
import definePlugin, { Devs } from "../utils/types";
import { React } from "../webpack/common";

/** JSON.stringify that survives MobX models: skips functions, cycles and private fields */
function stringify(value: unknown) {
    const seen = new WeakSet();
    return JSON.stringify(value, (key, v) => {
        if (typeof v === "function" || key.startsWith("_")) return undefined;
        if (v instanceof Map) return Object.fromEntries(v);
        if (v instanceof Set) return [...v];
        if (v && typeof v === "object") {
            if (seen.has(v)) return "[Circular]";
            seen.add(v);
        }
        return v;
    }, 2);
}

function show(title: string, object: unknown, content?: string) {
    openModal(title, () => (
        <>
            {content != null && <CodeBlock lang="Content" content={content} />}
            <CodeBlock lang="Data" content={stringify(object)} />
        </>
    ), { width: 720 });
}

const item = (label: string, onSelect: () => void) => <Menu.MenuItem key="view-raw" label={label} onSelect={onSelect} />;

export default definePlugin({
    name: "ViewRaw",
    description: "Copy and view the raw content and data of any message, user, channel or server.",
    authors: [Devs.Ven],
    tags: ["Developers", "Utility"],
    dependencies: ["ContextMenuAPI"],

    contextMenus: {
        message: ({ message }) => item("View raw", () => show("Message", message, message.content)),
        media: ({ message }) => item("View raw message", () => show("Message", message, message.content)),
        user: ({ user }) => item("View raw user", () => show("User", user)),
        channel: ({ channel }) => item("View raw channel", () => show("Channel", channel)),
        guild: ({ guild }) => item("View raw server", () => show("Server", guild)),
    },
});
