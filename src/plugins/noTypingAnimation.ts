/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord's NoTypingAnimation. Copyright (c) Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin from "../utils/types";

export default definePlugin({
    name: "NoTypingAnimation",
    description: "Disables the CPU-intensive typing dots animation",
    tags: ["Appearance", "Performance"],
    authors: [{ name: "AutumnVN" }],
    css: `[class*="Typing.module__dot___"] { animation: none !important; }`,
});
