/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";

const settings = definePluginSettings({
    roundness: {
        type: OptionType.NUMBER,
        description: "Corner rounding in percent (0 is a sharp square, 50 is a circle)",
        default: 15,
        onChange: () => apply(),
    },
});

let style: HTMLStyleElement | undefined;
function apply() {
    if (!style) return;
    const r = `${settings.store.roundness}%`;
    style.textContent = `
[data-flx="ui.base-avatar.image-frame"], [data-flx="ui.base-avatar.skeleton"], [data-flx="ui.base-avatar.hover-overlay"] { mask: none !important; }
[data-flx="ui.base-avatar.image-frame"] img, [data-flx="ui.base-avatar.image-frame"] > *, [data-flx="auth.accounts.account-switcher.tile.avatar-clip"] { border-radius: ${r} !important; mask-image: none !important; }
[class*="Avatar.module__container___"], [class*="AvatarStack.module__avatar___"] { border-radius: ${r} !important; }`;
}

export default definePlugin({
    name: "SquareAvatars",
    description: "Shows profile pictures as rounded squares instead of circles.",
    tags: ["Appearance"],
    authors: [{ name: "Potatoes9411" }],
    settings,
    start() { style = document.createElement("style"); style.id = "equiflux-square-avatars"; document.head.append(style); apply(); },
    stop() { style?.remove(); style = undefined; },
});
