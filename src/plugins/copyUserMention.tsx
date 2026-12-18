/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { Menu } from "../api/ContextMenu";
import { showToast } from "../api/Toasts";
import definePlugin, { Devs } from "../utils/types";
import { React } from "../webpack/common";

export default definePlugin({
    name: "CopyUserMention",
    description: "Adds an option to copy a user's mention to the user right-click menu.",
    authors: [Devs.Equiflux],
    tags: ["Utility"],
    dependencies: ["ContextMenuAPI"],

    contextMenus: {
        user: ({ user }) => (
            <Menu.MenuItem key="copy-mention" label="Copy user mention" onSelect={async () => {
                await navigator.clipboard.writeText(`<@${user.id}>`);
                showToast("Copied mention.", "success");
            }} />
        ),
    },
});
