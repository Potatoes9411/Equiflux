/*
 * Equiflux, a port of Equicord to Fluxer
 * Inspired by Equicord's KeyboardSounds. The sounds are made in code, so no sound files are downloaded.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";

const settings = definePluginSettings({
    style: {
        type: OptionType.SELECT,
        description: "Sound",
        options: [
            { label: "Mechanical click", value: "click", default: true },
            { label: "Soft thock", value: "thock" },
            { label: "Typewriter", value: "typewriter" },
            { label: "Bubble pop", value: "pop" },
        ],
    },
    volume: {
        type: OptionType.NUMBER,
        description: "Volume, from 0 to 100",
        default: 40,
    },
    onlyInTextBoxes: {
        type: OptionType.BOOLEAN,
        description: "Only play while typing in a text box",
        default: true,
    },
});

let ctx: AudioContext | undefined;
let noise: AudioBuffer | undefined;

function noiseBuffer(ac: AudioContext) {
    const b = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
}

function play(kind: "key" | "space" | "enter" | "back") {
    ctx ??= new AudioContext();
    noise ??= noiseBuffer(ctx);
    const ac = ctx, t = ac.currentTime;
    const vol = Math.max(0, Math.min(100, Number(settings.store.volume) || 0)) / 100;
    if (!vol) return;
    const jitter = 0.9 + Math.random() * 0.2;
    const big = kind !== "key";
    const out = ac.createGain();
    out.connect(ac.destination);

    const burst = (freq: number, q: number, len: number, gain: number, delay = 0) => {
        const src = ac.createBufferSource(); src.buffer = noise!;
        const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq * jitter; f.Q.value = q;
        const g = ac.createGain();
        g.gain.setValueAtTime(gain * vol, t + delay);
        g.gain.exponentialRampToValueAtTime(0.0001, t + delay + len);
        src.connect(f).connect(g).connect(out);
        src.start(t + delay); src.stop(t + delay + len + 0.02);
    };
    const tone = (freq: number, len: number, gain: number, endFreq = freq) => {
        const o = ac.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(freq * jitter, t);
        o.frequency.exponentialRampToValueAtTime(endFreq * jitter, t + len);
        const g = ac.createGain();
        g.gain.setValueAtTime(gain * vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
    };

    switch (settings.store.style) {
        case "thock":
            tone(big ? 140 : 190, big ? 0.09 : 0.06, 0.9, 90);
            burst(900, 1.2, 0.03, 0.35);
            break;
        case "typewriter":
            burst(3200, 2, 0.025, 0.9);
            burst(1500, 4, 0.05, 0.5, 0.008);
            if (kind === "enter") tone(2100, 0.35, 0.25);
            break;
        case "pop":
            tone(big ? 500 : 700 + Math.random() * 300, 0.07, 0.6, big ? 250 : 1400);
            break;
        default:
            burst(big ? 2600 : 4200, 3, big ? 0.05 : 0.03, 0.9);
            burst(big ? 900 : 1400, 2, 0.04, 0.45, 0.012);
    }
}

function onKey(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (settings.store.onlyInTextBoxes) {
        const el = e.target as HTMLElement | null;
        if (!el || !(el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && /^(text|search|email|url|)$/i.test((el as HTMLInputElement).type)))) return;
    }
    if (e.key === "Enter") play("enter");
    else if (e.key === " ") play("space");
    else if (e.key === "Backspace" || e.key === "Delete") play("back");
    else if (e.key.length === 1) play("key");
}

export default definePlugin({
    name: "KeyboardSounds",
    description: "Plays a key sound as you type.",
    tags: ["Fun", "Sound"],
    authors: [{ name: "Potatoes9411" }],
    settings,
    start() { window.addEventListener("keydown", onKey, true); },
    stop() {
        window.removeEventListener("keydown", onKey, true);
        ctx?.close(); ctx = undefined; noise = undefined;
    },
});
