/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin, { Devs } from "../utils/types";

export default definePlugin({
    name: "NoDevtoolsWarning",
    description: "Stops Fluxer from printing the big \"Stop.\" warning in the developer console.",
    authors: [Devs.Ven],
    tags: ["Developers"],

    patches: [
        {
            find: 'id:"ghqOVn"',
            replacement: {
                // function printConsoleWarning(console = console) { ... }
                match: /function \i\(\i=console\)\{/,
                replace: "$&if($self.started)return;"
            }
        }
    ],
});
