/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's Moyai. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import { isDnd } from "../utils/dnd";
import { Rest } from "../utils/rest";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { SelectedChannelStore, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    volume: {
        description: "Volume",
        type: OptionType.SELECT,
        options: [0.1, 0.25, 0.5, 0.75, 1].map(v => ({ label: `${v * 100}%`, value: v, default: v === 0.5 })),
    },
    quality: {
        description: "Sound quality",
        type: OptionType.SELECT,
        options: [{ label: "Normal", value: "Normal", default: true }, { label: "HD", value: "HD" }],
    },
    onlyCurrentChannel: { description: "Only boom for the channel you have open", type: OptionType.BOOLEAN, default: true },
    ignoreSelf: { description: "Don't boom for your own messages", type: OptionType.BOOLEAN, default: false },
    triggerWhenUnfocused: { description: "Boom even when Fluxer isn't focused", type: OptionType.BOOLEAN, default: true },
});

const MOYAI = "🗿";
// The same sound files Equicord's Moyai plays
const MOYAI_URL = "https://github.com/Equicord/Equibored/raw/main/sounds/moyai/moyai.mp3";
const MOYAI_URL_HD = "https://github.com/Equicord/Equibored/raw/main/sounds/moyai/moyai.wav";
const sounds = new Map<string, Promise<string>>();

/** Fetched once by the desktop loader (Fluxer's CSP blocks GitHub audio), then played from a blob: URL */
function soundUrl() {
    const url = settings.store.quality === "HD" ? MOYAI_URL_HD : MOYAI_URL;
    let p: Promise<string> | undefined = sounds.get(url);
    if (!p) {
        const native = (window as any).EquifluxNative;
        p = native?.fetchSound
            ? native.fetchSound(url).then((bytes: Uint8Array) => URL.createObjectURL(new Blob([bytes as BlobPart], { type: url.endsWith(".wav") ? "audio/wav" : "audio/mpeg" })))
            : Promise.resolve(url) as Promise<string>;
        sounds.set(url, p!);
        p!.catch(() => sounds.delete(url));
    }
    return p!;
}

async function boom() {
    try {
        const a = new Audio(await soundUrl());
        a.volume = Math.max(0, Math.min(1, settings.store.volume ?? 0.5));
        await a.play();
    } catch (e) { console.warn("[Equiflux] Moyai couldn't play the sound:", e); }
}

function count(text: string) {
    return Math.min(10, (text.match(/🗿/g)?.length ?? 0) + (text.match(/:moyai:/g)?.length ?? 0));
}

function play(times: number) {
    if (isDnd()) return;
    for (let i = 0; i < times; i++) setTimeout(boom, i * 300);
}

function allowed(channelId: string, userId?: string) {
    if (settings.store.ignoreSelf && userId === UserStore.currentUserId) return false;
    if (!settings.store.triggerWhenUnfocused && !document.hasFocus()) return false;
    return !settings.store.onlyCurrentChannel || channelId === SelectedChannelStore.currentChannelId;
}

// Your own reactions are shown straight away and never come back from the gateway, so catch them as they're sent
let origPut: any;
function patchedPut(this: any, url: string, ...rest: any[]) {
    try {
        const m = /\/channels\/(\d+)\/messages\/\d+\/reactions\/([^/]+)\/@me/.exec(String(url));
        if (m && decodeURIComponent(m[2]).startsWith(MOYAI) && allowed(m[1], UserStore.currentUserId)) play(1);
    } catch { }
    return origPut.call(this, url, ...rest);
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
        // Fluxer batches reactions that arrive close together: { channel_id, message_id, reactions: [{ user_id, emoji }] }
        MESSAGE_REACTION_ADD_MANY(b: any) {
            const n = (b?.reactions ?? []).filter((r: any) => r?.emoji?.name === MOYAI && allowed(b.channel_id, r.user_id)).length;
            if (n) play(Math.min(n, 10));
        },
    },

    start() {
        void soundUrl().catch(() => { });
        try { if (Rest?.put && Rest.put !== patchedPut) { origPut = Rest.put; Rest.put = patchedPut as any; } } catch (e) { console.warn("[Equiflux] Moyai couldn't watch your own reactions:", e); }
    },
    stop() {
        if (origPut && Rest.put === (patchedPut as any)) Rest.put = origPut; for (const p of sounds.values()) p.then(u => u.startsWith("blob:") && URL.revokeObjectURL(u), () => { }); sounds.clear(); },
});
