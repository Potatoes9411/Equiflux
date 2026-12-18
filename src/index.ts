/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


// Must run before Fluxer's runtime chunk: installs the Function.prototype.m hook
import "./webpack/patchWebpack";

import * as ContextMenu from "./api/ContextMenu";
import * as Gateway from "./api/Gateway";
import * as MessageEvents from "./api/MessageEvents";
import * as PluginManager from "./api/PluginManager";
import * as SettingsApi from "./api/Settings";
import * as Styles from "./api/Styles";
import * as Toasts from "./api/Toasts";
import * as Modal from "./components/Modal";
import { closeSettings, openSettings } from "./components/SettingsModal";
import * as Native from "./native";
import { Logger } from "./utils/Logger";
import * as Common from "./webpack/common";
import { patchedSources, patches } from "./webpack/patchWebpack";
import * as Webpack from "./webpack/webpack";

const logger = new Logger("Equiflux");

export const Api = { ContextMenu, Gateway, MessageEvents, Modal, Styles, Toasts };
export const Plugins = PluginManager;
export const Settings = SettingsApi.Settings;
export { closeSettings, Native, openSettings };
export const WebpackApi = { ...Webpack, Common, patches, getPatchedSource: (id: PropertyKey) => patchedSources.get(String(id))?.source };
export { WebpackApi as Webpack };
export const version = VERSION;

PluginManager.initPluginManager();
logger.info(`Equiflux ${VERSION} loaded, ${patches.length} patches queued`);

// Start plugins once Fluxer's user store has loaded, which means the main app bundle is running
Webpack.waitFor(Webpack.filters.byStoreProps("getUserByTag", "getCurrentUser"), () => {
    // Defer so the rest of the bundle finishes evaluating first
    setTimeout(() => {
        PluginManager.startAllPlugins();
        if (patches.length) logger.warn(`${patches.length} patches didn't find their module yet:`, patches.map(p => `${p.plugin}: ${p.find}`));
    }, 0);
});
