/*
 * Equiflux, a port of Equicord to Fluxer
 * Inspired by Equicord's Animalese. The voice is made in code, so no sound files are downloaded.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import { isDnd } from "../utils/dnd";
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
    speed: { type: OptionType.NUMBER, description: "Letters per second (Animal Crossing is around 28)", default: 28 },
    maxLength: { type: OptionType.NUMBER, description: "Longest message to speak, in letters (longer ones are cut off)", default: 120 },
    ignoreSelf: { type: OptionType.BOOLEAN, description: "Don't speak your own messages", default: false },
    onlyCurrentChannel: { type: OptionType.BOOLEAN, description: "Only speak messages in the channel you have open", default: true },
});

let ctx: AudioContext | undefined;
let busyUntil = 0;

// Each letter becomes a tiny sped-up syllable: a consonant click, then a vowel sound, like Animal Crossing's voices.
// Vowel resonances (two formants) for each letter's vowel colour
const VOWEL: Record<string, [number, number]> = { a: [850, 1250], e: [550, 1950], i: [330, 2350], o: [520, 900], u: [380, 850] };
const LETTER_VOWEL: Record<string, string> = {
    a: "a", b: "e", c: "i", d: "e", e: "e", f: "e", g: "i", h: "a", i: "i", j: "a", k: "a", l: "e", m: "e",
    n: "e", o: "o", p: "i", q: "u", r: "a", s: "e", t: "i", u: "u", v: "i", w: "u", x: "e", y: "a", z: "i",
};
// Consonants: [noise centre frequency, how sharp] for the click at the start of the syllable
const CONSONANT: Record<string, [number, number]> = {
    b: [700, 2], c: [4500, 3], d: [2200, 3], f: [5500, 1.5], g: [1600, 2], h: [2500, 0.8], j: [3500, 3], k: [2800, 4],
    l: [1200, 1.5], m: [500, 1.5], n: [900, 1.5], p: [900, 3], q: [2400, 4], r: [1400, 1.5], s: [6500, 2], t: [4000, 4],
    v: [3000, 1.5], w: [700, 1.5], x: [5000, 3], y: [2000, 2], z: [5800, 2],
};

function personPitch(id = "") {
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return 0.8 + (h % 50) / 100;
}

let noise: AudioBuffer | undefined;

function speak(text: string, userId?: string) {
    const vol = Math.max(0, Math.min(100, Number(settings.store.volume) || 0)) / 100;
    if (!vol) return;
    ctx ??= new AudioContext();
    const ac = ctx;
    if (!noise) {
        noise = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const letters = text.toLowerCase().replace(/https?:\/\/\S+|<[^>]+>/g, "").slice(0, Math.max(1, Number(settings.store.maxLength) || 120));
    const step = 1 / Math.max(6, Math.min(45, Number(settings.store.speed) || 28));
    // Animal Crossing voices sit high, around 400-600 Hz
    const base = (Number(settings.store.pitch) || personPitch(userId)) * 420;
    const question = /\?\s*$/.test(letters);
    let t = Math.max(ac.currentTime + 0.02, busyUntil);
    const out = ac.createGain();
    out.gain.value = vol;
    out.connect(ac.destination);

    let i = 0;
    for (const ch of letters) {
        i++;
        if (ch === " ") { t += step * 0.6; continue; }
        if (/[.,!?;:]/.test(ch)) { t += step * 2.5; continue; }
        if (!/[a-z0-9]/.test(ch)) continue;
        const v = VOWEL[LETTER_VOWEL[ch] ?? "aeiou"[ch.charCodeAt(0) % 5]];
        const len = step * 0.92;
        // Each letter has its own pitch, wobbling a little, rising at the end of a question
        const rise = question && i > letters.length - 6 ? 1.25 : 1;
        const f0 = base * rise * (0.88 + ((ch.charCodeAt(0) * 37) % 25) / 100) * (0.97 + Math.random() * 0.06);

        const osc = ac.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(f0 * 1.12, t);
        osc.frequency.exponentialRampToValueAtTime(f0, t + len * 0.5);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.006);
        g.gain.setValueAtTime(0.16, t + len * 0.55);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        const shift = (base / 420) ** 0.5;
        for (const f of v) {
            const bp = ac.createBiquadFilter();
            bp.type = "bandpass"; bp.frequency.value = f * shift * 1.15; bp.Q.value = 5;
            osc.connect(bp).connect(g);
        }
        g.connect(out);
        osc.start(t); osc.stop(t + len + 0.01);

        const c = CONSONANT[ch];
        if (c) {
            const src = ac.createBufferSource(); src.buffer = noise;
            const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = c[0]; f.Q.value = c[1];
            const ng = ac.createGain();
            ng.gain.setValueAtTime(0.35, t);
            ng.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.025, len * 0.4));
            src.connect(f).connect(ng).connect(out);
            src.start(t); src.stop(t + 0.03);
        }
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
            if (!document.hasFocus() || isDnd()) return;
            speak(m.content, m.author?.id);
        },
    },
    stop() { ctx?.close(); ctx = undefined; noise = undefined; busyUntil = 0; },
});
