/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin, { Devs } from "../utils/types";
import * as Common from "../webpack/common";
import * as Webpack from "../webpack/webpack";

const shortcuts = {
    wp: Webpack,
    wreq: () => Webpack.wreq,
    wpcache: Webpack.cache,
    find: Webpack.find,
    findAll: Webpack.findAll,
    findByProps: Webpack.findByProps,
    findByCode: Webpack.findByCode,
    findStore: Webpack.findStore,
    findComponentByCode: Webpack.findComponentByCode,
    mapMangledModule: Webpack.mapMangledModule,
    wpsearch: Webpack.search,
    wpex: Webpack.extract,
    React: () => Common.React,
    UserStore: () => Common.UserStore,
    ChannelStore: () => Common.ChannelStore,
    MessageStore: () => Common.MessageStore,
    GuildStore: () => Common.GuildStore,
    me: () => Common.UserStore.getCurrentUser(),
    Settings: () => Equiflux.Settings,
    Plugins: () => Equiflux.Plugins.plugins,
};

const lazyKeys = new Set(["wreq", "React", "UserStore", "ChannelStore", "MessageStore", "GuildStore", "me", "Settings", "Plugins"]);

export default definePlugin({
    name: "ConsoleShortcuts",
    description: "Adds shorter aliases for many things on the window. Run `shortcutList` for a list.",
    authors: [Devs.Ven],
    tags: ["Developers"],

    start() {
        const w = window as any;
        w.shortcutList = {};
        for (const [key, val] of Object.entries(shortcuts)) {
            w.shortcutList[key] = val;
            if (lazyKeys.has(key)) Object.defineProperty(w, key, { get: val as () => unknown, configurable: true });
            else w[key] = val;
        }
    },

    stop() {
        const w = window as any;
        delete w.shortcutList;
        for (const key in shortcuts) delete w[key];
    }
});
