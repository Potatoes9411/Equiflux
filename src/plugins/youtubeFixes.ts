/*
 * Equiflux, a port of Equicord to Fluxer
 * Skip segments come from SponsorBlock (https://sponsor.ajay.app). The work happens in desktop/index.cjs,
 * because the YouTube player is a separate frame Fluxer's page can't reach.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";

const settings = definePluginSettings({
    adSkip: { description: "Block and skip YouTube ads", type: OptionType.BOOLEAN, default: true },
    sponsorBlock: { description: "Skip sponsor segments with SponsorBlock", type: OptionType.BOOLEAN, default: true },
    sb_sponsor: { description: "SponsorBlock: skip sponsors", type: OptionType.BOOLEAN, default: true },
    sb_selfpromo: { description: "SponsorBlock: skip self-promotion", type: OptionType.BOOLEAN, default: true },
    sb_interaction: { description: "SponsorBlock: skip \"like and subscribe\" reminders", type: OptionType.BOOLEAN, default: true },
    sb_intro: { description: "SponsorBlock: skip intros", type: OptionType.BOOLEAN, default: false },
    sb_outro: { description: "SponsorBlock: skip outros and end cards", type: OptionType.BOOLEAN, default: false },
    fixBlocked: { description: "Retry videos that say they're blocked from display on this website (for example by UMG)", type: OptionType.BOOLEAN, default: true },
});

export default definePlugin({
    name: "YouTubeFixes",
    description: "For YouTube videos played in Fluxer: blocks ads, skips sponsor segments, and retries videos blocked from embedding. Applies to videos opened after a change.",
    authors: [Devs.Equiflux],
    tags: ["Media"],
    settings,
});
