/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import definePlugin, { Devs } from "../utils/types";

export default definePlugin({
    name: "NoIdleKick",
    description: "Stops Fluxer from moving you to the AFK voice channel when you've been inactive.",
    authors: [Devs.Equiflux],
    tags: ["Voice"],

    patches: [{
        find: "hasRecentVoiceActivity:this.noteCurrentLocalVoiceActivity()",
        replacement: {
            match: /inactiveDurationMs:(\i\.\i\.getInactiveDurationMs\(\))/,
            replace: "inactiveDurationMs:$self.started?0:$1",
        },
    }],
});
