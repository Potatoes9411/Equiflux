/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Menu } from "../api/ContextMenu";
import { subscribe } from "../api/Gateway";
import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import definePlugin, { OptionType } from "../utils/types";
import { React, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    allFriends: { description: "Notify for every friend, not just the ones you've favourited", type: OptionType.BOOLEAN, default: false },
    desktopNotification: { description: "Also show a Windows/Linux notification, not just a message in Fluxer", type: OptionType.BOOLEAN, default: true },
    watched: { description: "Favourited friends (right-click someone to add or remove them)", type: OptionType.STRING, default: "", hidden: true },
});

const watched = () => new Set(settings.store.watched.split(",").filter(Boolean));
const friends = new Set<string>();
const status = new Map<string, string>();
let unsubs: (() => void)[] = [];

function name(id: string, fallback?: any) {
    const u = UserStore.getUser(id) ?? fallback;
    return u?.globalName ?? u?.global_name ?? u?.username ?? "A friend";
}

function onPresence(d: any) {
    const id = d?.user?.id && String(d.user.id);
    if (!id) return;
    const now = String(d.status ?? "offline");
    const before = status.get(id);
    status.set(id, now);
    // Only "offline -> online" counts; the first status we hear about someone is just learning it
    if (before !== "offline" || now === "offline") return;
    if (!(watched().has(id) || (settings.store.allFriends && friends.has(id)))) return;
    const text = `${name(id, d.user)} is now online.`;
    showToast(text, "info", 6000);
    if (settings.store.desktopNotification && "Notification" in window && Notification.permission === "granted") new Notification("Fluxer", { body: text });
}

function onReady(d: any) {
    friends.clear(); status.clear();
    for (const r of d?.relationships ?? []) if (Number(r.type) === 1) friends.add(String(r.id));
    // Everyone we know of starts as offline, so their first presence counts as coming online only if they really were offline
    for (const id of new Set([...friends, ...watched()])) status.set(id, "offline");
    for (const p of d?.presences ?? []) if (p?.user?.id) status.set(String(p.user.id), String(p.status ?? "offline"));
}

function toggle(id: string, userName: string) {
    const w = watched();
    const on = !w.has(id);
    on ? w.add(id) : w.delete(id);
    settings.store.watched = [...w].join(",");
    if (on && !status.has(id)) status.set(id, "offline");
    showToast(on ? `You'll be told when ${userName} comes online.` : `No more online alerts for ${userName}.`, "success");
}

export default definePlugin({
    name: "FriendOnlineNotifier",
    description: "Tells you when a favourited friend comes online. Right-click someone to favourite them.",
    tags: ["Friends", "Notifications"],
    authors: [{ name: "Potatoes9411" }],
    dependencies: ["GatewayAPI", "ContextMenuAPI"],
    settings,

    contextMenus: {
        user: ({ user }) => user?.id && (
            <Menu.MenuItem key="friend-online-notify"
                label={watched().has(String(user.id)) ? "Stop online alerts" : "Alert me when online"}
                onSelect={() => toggle(String(user.id), name(String(user.id), user))} />
        ),
    },

    start() {
        unsubs = [subscribe("PRESENCE_UPDATE", onPresence), subscribe("READY", onReady),
            subscribe("RELATIONSHIP_ADD", d => { if (Number(d?.type) === 1) friends.add(String(d.id)); }),
            subscribe("RELATIONSHIP_REMOVE", d => friends.delete(String(d?.id)))];
        if (settings.store.desktopNotification && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
    },
    stop() { unsubs.forEach(u => u()); unsubs = []; },
});
