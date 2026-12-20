/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Logger } from "../utils/Logger";
import type { DefinedSettings, SettingsDefinition, SettingsStore } from "../utils/types";
import { React } from "../webpack/common";

const logger = new Logger("Settings");
const STORAGE_KEY = "Equiflux_settings";

export interface PluginSettings {
    enabled: boolean;
    [setting: string]: any;
}

export interface SettingsData {
    /** Whether the QuickCSS below is applied */
    useQuickCss: boolean;
    quickCss: string;
    /** Desktop only: download new Equiflux releases in the background */
    autoUpdate: boolean;
    favoritePlugins: string[];
    plugins: Record<string, PluginSettings>;
    /** Ids of the themes that are switched on */
    enabledThemes: string[];
    /** Themes the user added: pasted CSS or a .css file */
    customThemes: { id: string; name: string; css: string; }[];
    /** Per theme: the colours and options the user changed */
    themeOptions: Record<string, Record<string, any>>;
}

const defaults: SettingsData = {
    useQuickCss: true,
    quickCss: "",
    autoUpdate: true,
    favoritePlugins: [],
    plugins: {},
    enabledThemes: [],
    customThemes: [],
    themeOptions: {},
};

// Capture storage now: we run before Fluxer's code, which might not leave localStorage reachable later.
const storage = window.localStorage;

// On desktop the preload exposes file-backed storage, which survives Fluxer being force closed
const native = (window as any).EquifluxNative as { getSettings?(): string | null; setSettings?(json: string): Promise<void>; } | undefined;

function load(): SettingsData {
    try {
        const raw = native?.getSettings?.() ?? storage.getItem(STORAGE_KEY);
        return raw ? { ...defaults, ...JSON.parse(raw) } : structuredClone(defaults);
    } catch (err) {
        logger.error("Failed to load settings, using defaults", err);
        return structuredClone(defaults);
    }
}

const data = load();
type Listener = (path: string, value: any) => void;
const listeners = new Set<Listener>();

let saveTimeout: number | undefined;
let unsaved = false;
const saveListeners = new Set<(unsaved: boolean) => void>();
function setUnsaved(v: boolean) {
    if (unsaved === v) return;
    unsaved = v;
    saveListeners.forEach(l => l(v));
}
function save() {
    setUnsaved(true);
    clearTimeout(saveTimeout);
    saveTimeout = window.setTimeout(() => void saveNow(), 100);
}

/** Write settings to disk right away (the "Save changes" button) */
export async function saveNow() {
    clearTimeout(saveTimeout);
    const json = JSON.stringify(data);
    try {
        storage.setItem(STORAGE_KEY, json);
        await native?.setSettings?.(json);
        setUnsaved(false);
    } catch (err) {
        logger.error("Failed to save settings", err);
        throw err;
    }
}
export const hasUnsavedChanges = () => unsaved;
export function onSaveStateChange(listener: (unsaved: boolean) => void) {
    saveListeners.add(listener);
    return () => void saveListeners.delete(listener);
}

function makeProxy(target: any, path: string): any {
    return new Proxy(target, {
        get(t, p) {
            const v = t[p];
            if (typeof p === "string" && v !== null && typeof v === "object" && !Array.isArray(v)) return makeProxy(v, path ? `${path}.${p}` : p);
            return v;
        },
        set(t, p, v) {
            if (t[p] === v) return true;
            t[p] = v;
            save();
            const full = path ? `${path}.${String(p)}` : String(p);
            for (const l of listeners) {
                try { l(full, v); } catch (err) { logger.error("Settings listener errored", err); }
            }
            return true;
        },
        deleteProperty(t, p) {
            delete t[p];
            save();
            return true;
        }
    });
}

/** The live settings object. Writing to it persists automatically */
export const Settings: SettingsData = makeProxy(data, "");
export const PlainSettings = data;

export function addSettingsListener(listener: Listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}

/** React hook that re-renders when settings change */
export function useSettings(): SettingsData {
    const [, force] = React.useReducer((x: number) => x + 1, 0);
    React.useEffect(() => addSettingsListener(() => force()), []);
    return Settings;
}

export function getPluginSettings(name: string): PluginSettings {
    return (Settings.plugins[name] ??= { enabled: false }) as PluginSettings;
}

export function definePluginSettings<D extends SettingsDefinition>(def: D): DefinedSettings<D> {
    const definedSettings: DefinedSettings<D> = {
        def,
        pluginName: "",
        get store() {
            if (!definedSettings.pluginName) throw new Error("Cannot access settings before the plugin is registered");
            const s = getPluginSettings(definedSettings.pluginName);
            for (const [key, setting] of Object.entries(def)) {
                if (!(key in s)) {
                    const d = "default" in setting ? setting.default : "options" in setting ? setting.options.find(o => o.default)?.value : undefined;
                    if (d !== undefined) PlainSettings.plugins[definedSettings.pluginName][key] = d;
                }
            }
            return s as unknown as SettingsStore<D>;
        },
        use() {
            useSettings();
            return definedSettings.store;
        }
    };
    return definedSettings;
}
