/*
 * Equiflux, a port of Equicord to Fluxer
 * Themes: CSS (plus optional animated backdrops for built-in ones) that can be switched on and off.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addSettingsListener, Settings } from "../api/Settings";
import { removeStyle, setStyle } from "../api/Styles";
import { eclipseCrimson } from "./eclipseCrimson";

export interface Theme {
    id: string;
    name: string;
    author: string;
    description: string;
    css: string;
    /** Built-in themes can draw a backdrop; asset() gives a data: URL for one of the theme's image files */
    start?(asset: (name: string) => string | null): void;
    stop?(): void;
}

export interface CustomTheme { id: string; name: string; css: string; }

export const builtInThemes: Theme[] = [eclipseCrimson];

const assetCache = new Map<string, string | null>();
/** Theme images are files next to Equiflux.js, read by the preload (Fluxer allows data: images) */
function asset(name: string) {
    if (!assetCache.has(name)) assetCache.set(name, (window as any).EquifluxNative?.readAsset?.(name) ?? null);
    return assetCache.get(name)!;
}

export function allThemes(): (Theme | CustomTheme & { author?: string; description?: string; })[] {
    return [...builtInThemes, ...(Settings.customThemes ?? [])];
}

const running = new Set<string>();

export function applyThemes() {
    const on = new Set(Settings.enabledThemes ?? []);
    for (const t of allThemes()) {
        const key = `theme-${t.id}`;
        if (on.has(t.id)) {
            setStyle(key, t.css);
            if ("start" in t && t.start && !running.has(t.id)) {
                running.add(t.id);
                const go = () => { try { t.start!(asset); } catch (e) { console.error("[Equiflux] theme", t.id, e); } };
                document.body ? go() : addEventListener("DOMContentLoaded", go, { once: true });
            }
        } else {
            removeStyle(key);
            if (running.has(t.id)) { running.delete(t.id); try { (t as Theme).stop?.(); } catch { } }
        }
    }
}

export function setThemeEnabled(id: string, on: boolean) {
    const list = new Set(Settings.enabledThemes ?? []);
    on ? list.add(id) : list.delete(id);
    Settings.enabledThemes = [...list];
}

export function initThemes() {
    applyThemes();
    addSettingsListener(path => {
        if (path === "enabledThemes" || path === "customThemes" || path.startsWith?.("enabledThemes") || path.startsWith?.("customThemes")) applyThemes();
    });
}
