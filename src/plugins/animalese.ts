/*
 * Equiflux, a port of Equicord to Fluxer
 * Inspired by Equicord's Animalese. The voice is made in code, so no sound files are downloaded.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";
import { SelectedChannelStore, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    volume: { type: OptionType.NUMBER, description: "Volume, from 0 to 100", default: 35 },
    pitch: {
        type: OptionType.SELECT, description: "Voice",
        options: [
            { label: "Low", value: 0.75 },
            { label: "Normal", value: 1, default: true },
            { label: "High", value: 1.35 },
            { label: "Different for each person", value: 0 },
        ],
    },
    speed: { type: OptionType.NUMBER, description: "Letters per second", default: 18 },
    maxLength: { type: OptionType.NUMBER, description: "Longest message to speak, in letters (longer ones are cut off)", default: 120 },
    ignoreSelf: { type: OptionType.BOOLEAN, description: "Don't speak your own messages", default: false },
    onlyCurrentChannel: { type: OptionType.BOOLEAN, description: "Only speak messages in the channel you have open", default: true },
});

let ctx: AudioContext | undefined;
let busyUntil = 0;

// Rough vowel-like resonances so letters sound a bit like speech
const FORMANTS: Record<string, [number, number]> = { a: [800, 1200], e: [500, 1900], i: [320, 2300], o: [500, 900], u: [350, 800] };

function personPitch(id = "") {
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return 0.75 + (h % 60) / 100;
}

function speak(text: string, userId?: string) {
    const vol = Math.max(0, Math.min(100, Number(settings.store.volume) || 0)) / 100;
    if (!vol) return;
    ctx ??= new AudioContext();
    const ac = ctx;
    const letters = text.toLowerCase().replace(/https?:\/\/\S+|<[^>]+>/g, "").slice(0, Math.max(1, Number(settings.store.maxLength) || 120));
    const step = 1 / Math.max(4, Math.min(40, Number(settings.store.speed) || 18));
    const base = (Number(settings.store.pitch) || personPitch(userId)) * 220;
    let t = Math.max(ac.currentTime + 0.02, busyUntil);

    for (const ch of letters) {
        if (!/[a-z0-9]/.test(ch)) { t += /[.,!?]/.test(ch) ? step * 3 : step; continue; }
        const vowel = FORMANTS[ch] ?? FORMANTS["aeiou"[ch.charCodeAt(0) % 5]];
        const f0 = base * (0.9 + ((ch.charCodeAt(0) * 7) % 13) / 40);
        const osc = ac.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f0 * 1.06, t);
        osc.frequency.exponentialRampToValueAtTime(f0, t + step * 0.8);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25 * vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.9);
        for (const f of vowel) {
            const bp = ac.createBiquadFilter();
            bp.type = "bandpass"; bp.frequency.value = f * (base / 220) ** 0.3; bp.Q.value = 6;
            osc.connect(bp).connect(g);
        }
        g.connect(ac.destination);
        osc.start(t); osc.stop(t + step);
        t += step;
    }
    busyUntil = t;
}

export default definePlugin({
    name: "Animalese",
    description: "Reads new messages out in a cute made-up animal voice, one blip per letter.",
    tags: ["Fun", "Sound"],
    authors: [{ name: "Potatoes9411" }],
    dependencies: ["GatewayAPI"],
    settings,
    gateway: {
        MESSAGE_CREATE(m: any) {
            if (!m?.content) return;
            if (settings.store.ignoreSelf && m.author?.id === UserStore.currentUserId) return;
            if (settings.store.onlyCurrentChannel && m.channel_id !== SelectedChannelStore.currentChannelId) return;
            if (!document.hasFocus()) return;
            speak(m.content, m.author?.id);
        },
    },
    stop() { ctx?.close(); ctx = undefined; busyUntil = 0; },
});
