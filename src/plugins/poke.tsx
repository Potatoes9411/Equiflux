/*
 * Equiflux, a port of Equicord to Fluxer
 * Poke: the old Facebook poke. Sent as a small DM message; Equiflux users get a popup and a pop sound.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Menu } from "../api/ContextMenu";
import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import { openModal } from "../components/Modal";
import { isDnd } from "../utils/dnd";
import definePlugin, { OptionType } from "../utils/types";
import { React, UserStore } from "../webpack/common";
import { findLazy } from "../webpack/webpack";

// Fluxer's own REST client (the one it uses to open DMs), so requests carry the normal login
const Rest: { post(url: string, opts?: { body?: any; }): Promise<{ body: any; }>; } = findLazy(m => m && typeof m === "object" && !(m instanceof Map)
    && ["post", "get", "put", "patch", "delete", "dispatch"].every(k => typeof m[k] === "function")
    && /dispatch\(/.test(String(m.post)));

// An invisible marker at the end of the message tells Equiflux it's a poke
const MARK = "\u2063\u2064\u2063";
const TEXT = "👉 poked you!";

const settings = definePluginSettings({
    sound: { type: OptionType.BOOLEAN, description: "Play a pop sound when someone pokes you", default: true },
    volume: { type: OptionType.NUMBER, description: "Pop volume, from 0 to 100", default: 60 },
    popup: { type: OptionType.BOOLEAN, description: "Show a popup with a Poke back button (otherwise just a small notice)", default: true },
});

const lastSent = new Map<string, number>();
const dmChannels = new Map<string, string>();

const nameOf = (u: any) => u?.globalName ?? u?.global_name ?? u?.username ?? "Someone";

function item(user: any) {
    if (!user?.id || String(user.id) === UserStore.currentUserId) return null;
    return <Menu.MenuItem key="equiflux-poke" label="Poke 👉" onSelect={() => poke(String(user.id), nameOf(user))} />;
}

async function poke(userId: string, name: string) {
    if (userId === UserStore.currentUserId) return showToast("You can't poke yourself.", "info");
    const last = lastSent.get(userId) ?? 0;
    if (Date.now() - last < 10_000) return showToast(`Wait a few seconds before poking ${name} again.`, "info");
    lastSent.set(userId, Date.now());
    try {
        let channelId = dmChannels.get(userId);
        if (!channelId) {
            channelId = String((await Rest.post("/users/@me/channels", { body: { recipient_id: userId } })).body.id);
            dmChannels.set(userId, channelId);
        }
        await Rest.post(`/channels/${channelId}/messages`, { body: { content: TEXT + MARK } });
        showToast(`You poked ${name}!`, "success");
    } catch (e: any) {
        lastSent.delete(userId);
        showToast(`Couldn't poke ${name}: ${e?.body?.message ?? e?.message ?? e}`, "error");
    }
}

let ctx: AudioContext | undefined;
function pop() {
    const vol = Math.max(0, Math.min(100, Number(settings.store.volume) || 0)) / 100;
    if (!vol) return;
    ctx ??= new AudioContext();
    const t = ctx.currentTime;
    // A bubbly pop: a sine sweeping quickly up, with a tiny click on top
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(380, t);
    o.frequency.exponentialRampToValueAtTime(1400, t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9 * vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + 0.14);
    const c = ctx.createOscillator(), cg = ctx.createGain();
    c.type = "triangle"; c.frequency.value = 2600;
    cg.gain.setValueAtTime(0.4 * vol, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
    c.connect(cg).connect(ctx.destination);
    c.start(t); c.stop(t + 0.03);
}

function onPoked(m: any) {
    const author = m.author;
    const name = nameOf(UserStore.getUser(author.id) ?? author);
    dmChannels.set(author.id, m.channel_id);
    if (settings.store.sound && !isDnd()) pop();
    if (!settings.store.popup) return showToast(`${name} poked you!`, "info", 6000);
    openModal("👉 Poke!", close => (
        <div style={{ display: "grid", gap: 14, justifyItems: "center", padding: "8px 0" }}>
            <div style={{ fontSize: 18 }}><strong>{name}</strong> poked you!</div>
            <div style={{ display: "flex", gap: 8 }}>
                <button className="equiflux-button equiflux-primary" onClick={() => { close(); poke(author.id, name); }}>Poke back</button>
                <button className="equiflux-button" onClick={close}>Close</button>
            </div>
        </div>
    ), { width: 360 });
}

export default definePlugin({
    name: "Poke",
    description: "Poke people like old Facebook. Right-click someone and choose Poke. Equiflux users get a popup and a pop sound; others see a \"👉 poked you!\" message.",
    tags: ["Fun", "Friends"],
    authors: [{ name: "Potatoes9411" }],
    dependencies: ["GatewayAPI", "ContextMenuAPI"],
    settings,

    contextMenus: {
        user: ({ user }) => item(user),
        // Right-clicking a DM in the list
        channel: ({ channel }) => {
            const ids = channel?.recipientIds ?? channel?.recipient_ids ?? channel?.recipients?.map((r: any) => r?.id ?? r);
            return ids?.length === 1 ? item(UserStore.getUser(String(ids[0])) ?? { id: String(ids[0]) }) : null;
        },
        // Menus that only pass an ID
        other: (props: any) => {
            const id = props?.userId ?? props?.user_id ?? props?.member?.user?.id ?? props?.member?.userId;
            return id ? item(UserStore.getUser(String(id)) ?? { id: String(id) }) : null;
        },
    },

    gateway: {
        MESSAGE_CREATE(m: any) {
            if (!m?.content?.endsWith(MARK) || !m.author || m.author.id === UserStore.currentUserId || m.guild_id) return;
            onPoked(m);
        },
    },

    stop() { ctx?.close(); ctx = undefined; },
});
