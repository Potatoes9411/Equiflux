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
        onChange: () => applyCss(),
    },
    profilePictures: { type: OptionType.BOOLEAN, description: "Square profile pictures (chat, member list, popouts, DMs). Restart Fluxer after changing.", default: true, onChange: () => applyCss() },
    statusDots: { type: OptionType.BOOLEAN, description: "Square the online/idle/busy status dots too", default: false, onChange: () => applyCss() },
    serverIcons: { type: OptionType.BOOLEAN, description: "Square server icons in the server list", default: false, onChange: () => applyCss() },
});

let on = false;
let style: HTMLStyleElement | undefined;

// Fluxer also rounds the avatar's <svg> and some wrappers with CSS, which clips on top of the mask
function applyCss() {
    if (!style) return;
    const r = `${Math.max(0, Math.min(50, Number(settings.store.roundness) || 0))}%`;
    const st = settings.store;
    let css = "";
    if (st.profilePictures) css += `
[class*="BaseAvatar.module__overlay___"], [class*="BaseAvatar.module__container___"], [class*="BaseAvatar.module__hoverOverlay___"],
[class*="BaseAvatar.module__placeholder___"], [class*="GuildsLayout.module__dmIcon___"],
[class*="UserProfileModal.module__avatarContainer___"], [class*="UserProfileModal.module__avatarFocusRing___"], [class*="ProfileCardBanner.module__avatarButton___"],
[class*="UserProfileLoadingSkeleton.module__avatar___"], [class*="UserProfileLoadingSkeleton.module__popoutAvatarSlot___"], [class*="UserProfileLoadingSkeleton.module__smallAvatar___"],
[data-flx="ui.base-avatar.image"], [data-flx="ui.base-avatar.image-frame"], [data-flx="ui.base-avatar.div"] { border-radius: ${r} !important; }`;
    // Status dots stay round unless asked for
    css += st.statusDots
        ? `\n[data-flx^="ui.base-avatar.status"], [class*="BaseAvatar.module__statusContainer___"] { border-radius: ${r} !important; }
[data-flx="ui.base-avatar.status-indicator-svg.rect"] { rx: ${r}; ry: ${r}; }`
        : `\n[data-flx^="ui.base-avatar.status"], [class*="BaseAvatar.module__statusContainer___"] { border-radius: 50% !important; }`;
    if (st.serverIcons) css += `
[class*="GuildsLayout.module__guildIcon___"]:not([class*="GuildsLayout.module__dmIcon___"]), [class*="GuildsLayout.module__guildIcon___"] img { border-radius: ${r} !important; }`;
    style.textContent = css;
}

export default definePlugin({
    name: "SquareAvatars",
    description: "Shows profile pictures as rounded squares instead of circles.",
    tags: ["Appearance"],
    authors: [{ name: "Potatoes9411" }],
    settings,

    // Fluxer cuts avatars with an SVG mask whose base shape is a white circle; swap it for a rounded rectangle
    patches: [{
        find: '"ui.base-avatar.dynamic-avatar-mask.base"',
        replacement: {
            match: /"circle",\{fill:"white",cx:(\i)\/2,cy:\1\/2,r:\1\/2,/,
            replace: '"rect",{fill:"white",x:0,y:0,width:$1,height:$1,rx:$self.radius($1),ry:$self.radius($1),',
        },
    }, {
        // Shared avatar masks (chat, member list, popouts): 0..1 units, all starting with the same white circle
        find: '"flx-mask-avatar-plain-16"',
        replacement: {
            // Only masks named flx-mask-avatar-…, not the flx-mask-presence-… status dots
            match: /(id:"flx-mask-avatar-[^"]*",maskContentUnits:"objectBoundingBox",viewBox:"0 0 1 1",children:\[?\(0,\i\.jsxs?\)\()"circle",\{fill:"white",cx:"0\.5",cy:"0\.5",r:"0\.5"\}/g,
            replace: '$1"rect",{fill:"white",x:"0",y:"0",width:"1",height:"1",rx:$self.radius(1),ry:$self.radius(1)}',
        },
    }],

    radius(size: number) {
        if (!on || !settings.store.profilePictures) return size / 2;
        const pct = Math.max(0, Math.min(50, Number(settings.store.roundness) || 0));
        return size * pct / 100;
    },

    start() {
        on = true;
        style = document.createElement("style");
        style.id = "equiflux-square-avatars";
        document.head.append(style);
        applyCss();
    },
    stop() { on = false; style?.remove(); style = undefined; },
});
