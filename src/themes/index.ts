/*
 * Equiflux, a port of Equicord to Fluxer
 * Themes: CSS (plus optional animated backdrops for built-in ones) that can be switched on and off.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addSettingsListener, Settings } from "../api/Settings";
import { removeStyle, setStyle } from "../api/Styles";
import { eclipseCrimson } from "./eclipseCrimson";
import { skeuo } from "./skeuo";
import { onyx } from "./onyx";

export interface Theme {
    id: string;
    name: string;
    author: string;
    description: string;
    /** Plain CSS, or built from the theme's options */
    css: string | ((options: Record<string, any>) => string);
    options?: ThemeOption[];
    /** One-click sets of option values */
    presets?: { name: string; values: Record<string, any>; }[];
    /** Built-in themes can draw a backdrop; asset() gives a data: URL for one of the theme's image files */
    start?(asset: (name: string) => string | null): void;
    stop?(): void;
}

export type ThemeOption =
    | { id: string; label: string; type: "color"; default: string; }
    | { id: string; label: string; type: "boolean"; default: boolean; }
    | { id: string; label: string; type: "range"; min: number; max: number; default: number; unit?: string; }
    | { id: string; label: string; type: "select"; choices: { value: string; label: string; }[]; default: string; };

export interface CustomTheme { id: string; name: string; css: string; }

/** Colour variables a pasted theme declares (--name: #hex), offered as colour pickers */
export function cssColorOptions(css: string): ThemeOption[] {
    const seen = new Map<string, string>();
    for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[\da-f]{6}|#[\da-f]{3})\b/gi)) {
        if (seen.has(m[1])) continue;
        let v = m[2];
        if (v.length === 4) v = "#" + [...v.slice(1)].map(c => c + c).join("");
        seen.set(m[1], v.toLowerCase());
    }
    return [...seen].slice(0, 40).map(([name, v]) => ({ id: name, label: name.replace(/^--/, "").replace(/-/g, " "), type: "color", default: v }));
}

export function themeOptions(t: { id: string; css: any; options?: ThemeOption[]; }): ThemeOption[] {
    return t.options ?? (typeof t.css === "string" ? cssColorOptions(t.css) : []);
}

/** The theme's option values: saved ones over the defaults */
export function optionValues(t: { id: string; css: any; options?: ThemeOption[]; }) {
    const saved = Settings.themeOptions?.[t.id] ?? {};
    const out: Record<string, any> = {};
    for (const o of themeOptions(t)) out[o.id] = saved[o.id] ?? o.default;
    return out;
}

export function setThemeOptions(id: string, values: Record<string, any> | null) {
    const all = { ...(Settings.themeOptions ?? {}) };
    if (values) all[id] = { ...(all[id] ?? {}), ...values }; else delete all[id];
    Settings.themeOptions = all;
}

function themeCss(t: Theme | CustomTheme) {
    const values = optionValues(t as any);
    if (typeof t.css === "function") return t.css(values);
    // Pasted themes: changed colours are re-declared after the theme's own CSS
    const saved = Settings.themeOptions?.[t.id] ?? {};
    const vars = Object.keys(saved).filter(k => k.startsWith("--")).map(k => `${k}: ${saved[k]} !important;`).join(" ");
    return vars ? `${t.css}\n:root, .theme-dark, html, body { ${vars} }` : t.css;
}

export const builtInThemes: Theme[] = [eclipseCrimson, onyx, skeuo];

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
            setStyle(key, themeCss(t));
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
        if (/^(enabledThemes|customThemes|themeOptions)/.test(path)) applyThemes();
    });
}
