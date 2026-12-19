/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's Moyai. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { SelectedChannelStore, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    volume: {
        description: "Volume",
        type: OptionType.SELECT,
        options: [0.1, 0.25, 0.5, 0.75, 1].map(v => ({ label: `${v * 100}%`, value: v, default: v === 0.5 })),
    },
    onlyCurrentChannel: { description: "Only boom for the channel you have open", type: OptionType.BOOLEAN, default: true },
    ignoreSelf: { description: "Don't boom for your own messages", type: OptionType.BOOLEAN, default: false },
    triggerWhenUnfocused: { description: "Boom even when Fluxer isn't focused", type: OptionType.BOOLEAN, default: true },
});

const MOYAI = "🗿";
let ctx: AudioContext | null = null;

/** A deep "vine boom", made on the spot so no sound file is downloaded */
function boom() {
    ctx ??= new AudioContext();
    // Chromium can start audio "suspended" until the page has been interacted with
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime, vol = Math.max(0, Math.min(1, settings.store.volume ?? 0.5));
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.6);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    const noise = ctx.createBufferSource(), nb = ctx.createBuffer(1, ctx.sampleRate * 0.15, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const ng = ctx.createGain(); ng.gain.value = vol * 0.4;
    noise.buffer = nb;
    osc.connect(gain).connect(ctx.destination);
    noise.connect(ng).connect(ctx.destination);
    osc.start(t); osc.stop(t + 1.2); noise.start(t);
}

function count(text: string) {
    return Math.min(10, (text.match(/🗿/g)?.length ?? 0) + (text.match(/:moyai:/g)?.length ?? 0));
}

function play(times: number) {
    for (let i = 0; i < times; i++) setTimeout(boom, i * 300);
}

function allowed(channelId: string, userId?: string) {
    if (settings.store.ignoreSelf && userId === UserStore.currentUserId) return false;
    if (!settings.store.triggerWhenUnfocused && !document.hasFocus()) return false;
    return !settings.store.onlyCurrentChannel || channelId === SelectedChannelStore.currentChannelId;
}

export default definePlugin({
    name: "Moyai",
    description: "🗿 Plays a vine boom when someone sends or reacts with the moyai.",
    authors: [Devs.Equiflux],
    tags: ["Fun"],
    dependencies: ["GatewayAPI"],
    settings,

    gateway: {
        MESSAGE_CREATE(m: any) {
            if (!m?.content || !allowed(m.channel_id, m.author?.id)) return;
            play(count(m.content));
        },
        MESSAGE_REACTION_ADD(r: any) {
            if (r?.emoji?.name === MOYAI && allowed(r.channel_id, r.user_id)) play(1);
        },
    },

    stop() { ctx?.close(); ctx = null; },
});
