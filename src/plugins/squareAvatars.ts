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
    },
});

let on = false;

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
            match: /"circle",\{fill:"white",cx:"0\.5",cy:"0\.5",r:"0\.5"\}/g,
            replace: '"rect",{fill:"white",x:"0",y:"0",width:"1",height:"1",rx:$self.radius(1),ry:$self.radius(1)}',
        },
    }],

    radius(size: number) {
        if (!on) return size / 2;
        const pct = Math.max(0, Math.min(50, Number(settings.store.roundness) || 0));
        return size * pct / 100;
    },

    start() { on = true; },
    stop() { on = false; },
});
