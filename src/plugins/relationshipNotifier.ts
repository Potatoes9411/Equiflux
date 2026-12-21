/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's RelationshipNotifier. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addInterceptor } from "../api/Gateway";
import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { ChannelStore, GuildStore, UserStore } from "../webpack/common";
import { findStoreLazy } from "../webpack/webpack";

// A MobX class store: its methods live on the prototype, which findByProps doesn't see
const Relationships: { getRelationship(id: string): any; } = findStoreLazy("getRelationship", "getRelationships");

const settings = definePluginSettings({
    friends: { description: "Notify when a friend removes you", type: OptionType.BOOLEAN, default: true },
    friendRequests: { description: "Notify when someone cancels their friend request to you", type: OptionType.BOOLEAN, default: false },
    newRequests: { description: "Notify when someone sends you a friend request", type: OptionType.BOOLEAN, default: true },
    accepted: { description: "Notify when someone accepts your friend request", type: OptionType.BOOLEAN, default: true },
    servers: { description: "Notify when you're removed from a community (kicked, banned, or it was deleted)", type: OptionType.BOOLEAN, default: true },
    groups: { description: "Notify when you're removed from a group DM", type: OptionType.BOOLEAN, default: true },
    desktopNotification: { description: "Also show a Windows/Linux notification, not just a message in Fluxer", type: OptionType.BOOLEAN, default: true },
});

// Your own removals (unfriending, leaving) go out as DELETE requests; remember them so they don't notify
const ownDeletes: { url: string; time: number; }[] = [];
let origOpen: XMLHttpRequest["open"];
function patchedOpen(this: XMLHttpRequest, method: string, url: string | URL, ...rest: any[]) {
    if (String(method).toUpperCase() === "DELETE") {
        ownDeletes.push({ url: String(url), time: Date.now() });
        if (ownDeletes.length > 50) ownDeletes.shift();
    }
    return (origOpen as any).call(this, method, url, ...rest);
}
const byMe = (id: string) => ownDeletes.some(d => Date.now() - d.time < 15_000 && d.url.includes(id));

function notify(text: string) {
    showToast(text, "info", 8000);
    if (settings.store.desktopNotification && "Notification" in window && Notification.permission === "granted") new Notification("Fluxer", { body: text });
}

function userName(id: string, fallback?: any) {
    const u = UserStore.getUser(id) ?? fallback;
    return u?.globalName ?? u?.global_name ?? u?.username ?? "Someone";
}

let unintercept: (() => void) | undefined;

// Our own record of relationship types, from READY and later events, in case Fluxer's store has already dropped the entry
const known = new Map<string, { type: number; user?: any; }>();
function track(r: any) { if (r?.id != null) known.set(String(r.id), { type: Number(r.type), user: r.user }); }

function intercept(type: string, data: any) {
    switch (type) {
        case "READY":
            known.clear();
            for (const r of data?.relationships ?? []) track(r);
            return;
        case "RELATIONSHIP_ADD":
        case "RELATIONSHIP_UPDATE": {
            const id = String(data?.id ?? "");
            const before = known.get(id)?.type;
            track(data);
            const t = Number(data?.type);
            if (t === 3 && before !== 3 && settings.store.newRequests) notify(`${userName(id, data.user)} sent you a friend request.`);
            else if (t === 1 && before === 4 && settings.store.accepted) notify(`${userName(id, data.user)} accepted your friend request.`);
            return;
        }
        case "RELATIONSHIP_REMOVE": {
            const id: string = String(data?.id ?? "");
            let rel: any;
            try { rel = id && Relationships.getRelationship(id); } catch (e) { console.warn("[Equiflux] RelationshipNotifier:", e); }
            const mine = known.get(id);
            known.delete(id);
            if (!rel && mine) rel = { type: mine.type, userId: id, user: mine.user };
            if (!rel || byMe(id)) return;
            if (rel.type === 1 && settings.store.friends) notify(`${userName(rel.userId ?? id, rel.user)} removed you as a friend.`);
            else if (rel.type === 3 && settings.store.friendRequests) notify(`${userName(rel.userId ?? id, rel.user)} cancelled their friend request.`);
            return;
        }
        case "GUILD_DELETE": {
            if (!settings.store.servers || data?.unavailable || byMe(data?.id)) return;
            const g = GuildStore.getGuild(data.id);
            if (g) notify(`You're no longer in ${g.name}. You were kicked or banned, or it was deleted.`);
            return;
        }
        case "CHANNEL_DELETE": {
            if (!settings.store.groups || data?.type !== 3 || byMe(data?.id)) return;
            const c = ChannelStore.getChannel(data.id);
            const name = c?.name || data.name || "a group DM";
            notify(`You were removed from ${name}.`);
            return;
        }
    }
}

export default definePlugin({
    name: "RelationshipNotifier",
    description: "Tells you about friend requests, when a friend removes you, or you're removed from a community or group DM.",
    authors: [Devs.Equiflux],
    tags: ["Friends", "Notifications"],
    dependencies: ["GatewayAPI"],
    settings,

    start() {
        origOpen ??= XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = patchedOpen as any;
        unintercept = addInterceptor(intercept);
        if (settings.store.desktopNotification && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
    },
    stop() {
        if (XMLHttpRequest.prototype.open === (patchedOpen as any)) XMLHttpRequest.prototype.open = origOpen;
        unintercept?.();
    },
});
