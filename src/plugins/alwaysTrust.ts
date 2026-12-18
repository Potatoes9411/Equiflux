/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin, { Devs } from "../utils/types";

export default definePlugin({
    name: "AlwaysTrust",
    description: "Removes the warning shown before opening links to other sites.",
    authors: [{ name: "zt" }, { name: "Kodarru" }],
    tags: ["Utility"],

    patches: [
        {
            // features/trusted_domain/state/TrustedDomain.ts
            find: /isTrustedDomain\(\i\)\{/,
            replacement: {
                match: /isTrustedDomain\(\i\)\{/,
                replace: "$&if($self.started)return!0;"
            }
        }
    ],
});
