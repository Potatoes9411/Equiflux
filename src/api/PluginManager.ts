/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import Plugins from "../plugins";
import { Logger } from "../utils/Logger";
import { canonicalizeReplacement, canonicalizeMatch } from "../utils/patches";
import type { Patch, Plugin } from "../utils/types";
import { patches } from "../webpack/patchWebpack";
import { addContextMenuPatch, removeContextMenuPatch, type NavId } from "./ContextMenu";
import { subscribe } from "./Gateway";
import { addMessagePreEditListener, addMessagePreSendListener, removeMessagePreEditListener, removeMessagePreSendListener } from "./MessageEvents";
import { Settings } from "./Settings";
import { removeStyle, setStyle } from "./Styles";

const logger = new Logger("PluginManager", "#a6d189");
const gatewayUnsubscribers = new Map<string, (() => void)[]>();

export const plugins = Plugins;
export const pluginsWithRestartPending = new Set<string>();

export function isPluginEnabled(name: string) {
    const p = plugins[name];
    if (!p) return false;
    return Boolean(p.required || p.isDependency || (Settings.plugins[name]?.enabled ?? p.enabledByDefault ?? false));
}

/** Runs before Fluxer's code: registers settings, resolves dependencies, and queues patches of enabled plugins */
export function initPluginManager() {
    for (const name in plugins) {
        const p = plugins[name];
        if (p.settings) p.settings.pluginName = name;
        // Plugins that change messages before sending or editing need the hook that patches Fluxer's send
        if ((p.onBeforeMessageSend || p.onBeforeMessageEdit) && plugins.MessageEventsAPI && !p.dependencies?.includes("MessageEventsAPI"))
            p.dependencies = [...(p.dependencies ?? []), "MessageEventsAPI"];
        Settings.plugins[name] ??= { enabled: Boolean(p.required || p.enabledByDefault) };
    }

    for (const name in plugins) {
        if (!isPluginEnabled(name)) continue;
        for (const dep of plugins[name].dependencies ?? []) {
            if (!plugins[dep]) {
                logger.warn(`Plugin ${name} depends on unknown plugin ${dep}`);
                continue;
            }
            plugins[dep].isDependency = true;
        }
    }

    for (const name in plugins) {
        const p = plugins[name];
        if (!isPluginEnabled(name) || !p.patches) continue;
        for (const patch of p.patches) {
            if (patch.predicate && !patch.predicate()) continue;
            const full = { ...patch, plugin: name } as Patch;
            full.find = canonicalizeMatch(full.find);
            full.replacement = (Array.isArray(full.replacement) ? full.replacement : [full.replacement]).map(r => {
                const copy = { ...r };
                canonicalizeReplacement(copy, name);
                return copy;
            });
            patches.push(full);
        }
    }
}

export function startAllPlugins() {
    for (const name in plugins) {
        if (isPluginEnabled(name)) startPlugin(plugins[name]);
    }
}

export function startPlugin(p: Plugin) {
    if (p.started) return true;
    try {
        if (p.css) setStyle(`plugin-${p.name}`, p.css);
        if (p.onBeforeMessageSend) addMessagePreSendListener(p.onBeforeMessageSend = p.onBeforeMessageSend.bind(p));
        if (p.onBeforeMessageEdit) addMessagePreEditListener(p.onBeforeMessageEdit = p.onBeforeMessageEdit.bind(p));
        if (p.gateway) {
            gatewayUnsubscribers.set(p.name, Object.entries(p.gateway).map(([type, fn]) => subscribe(type, fn.bind(p))));
        }
        if (p.contextMenus) {
            for (const [navId, patch] of Object.entries(p.contextMenus)) addContextMenuPatch(navId as NavId, patch!);
        }
        const r = p.start?.();
        if (r instanceof Promise) r.catch(err => logger.error(`Failed to start ${p.name}\n`, err));
        p.started = true;
        logger.info(`Started ${p.name}`);
        return true;
    } catch (err) {
        logger.error(`Failed to start ${p.name}\n`, err);
        return false;
    }
}

export function stopPlugin(p: Plugin) {
    if (!p.started) return true;
    try {
        if (p.css) removeStyle(`plugin-${p.name}`);
        if (p.onBeforeMessageSend) removeMessagePreSendListener(p.onBeforeMessageSend);
        if (p.onBeforeMessageEdit) removeMessagePreEditListener(p.onBeforeMessageEdit);
        gatewayUnsubscribers.get(p.name)?.forEach(u => u());
        gatewayUnsubscribers.delete(p.name);
        if (p.contextMenus) {
            for (const [navId, patch] of Object.entries(p.contextMenus)) removeContextMenuPatch(navId as NavId, patch!);
        }
        p.stop?.();
        p.started = false;
        logger.info(`Stopped ${p.name}`);
        return true;
    } catch (err) {
        logger.error(`Failed to stop ${p.name}\n`, err);
        return false;
    }
}

/** Turn a plugin on or off from the settings UI. Returns whether a reload is needed for the change to apply */
export function setPluginEnabled(name: string, enabled: boolean): boolean {
    const p = plugins[name];
    Settings.plugins[name].enabled = enabled;
    if (enabled) for (const dep of p.dependencies ?? []) if (!isPluginEnabled(dep)) setPluginEnabled(dep, true);

    // Patches are applied when Fluxer's modules load, so turning a patching plugin on or off needs a reload
    if (p.patches?.length) {
        if (pluginsWithRestartPending.has(name)) pluginsWithRestartPending.delete(name);
        else pluginsWithRestartPending.add(name);
        if (!enabled) stopPlugin(p);
        return true;
    }

    enabled ? startPlugin(p) : stopPlugin(p);
    return false;
}
