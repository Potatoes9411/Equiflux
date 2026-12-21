/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { isPluginEnabled, plugins, pluginsWithRestartPending, setPluginEnabled } from "../api/PluginManager";
import { hasUnsavedChanges, onSaveStateChange, saveNow, Settings, useSettings } from "../api/Settings";
import { OptionType, Plugin, PluginSettingDef } from "../utils/types";
import { React, ReactDOMClient } from "../webpack/common";
import { allThemes, builtInThemes, optionValues, setThemeEnabled, setThemeOptions, themeOptions } from "../themes";

type Tab = "plugins" | "themes" | "css" | "changelog" | "about";

function Switch({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange(v: boolean): void; label: string; }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            className={"equiflux-switch" + (checked ? " equiflux-switch-on" : "")}
            onClick={() => onChange(!checked)}
        >
            <span className="equiflux-switch-thumb" />
        </button>
    );
}

function SettingInput({ plugin, id, def }: { plugin: Plugin; id: string; def: PluginSettingDef; }) {
    // Redraw when this (or any) setting changes; without it a switch saved but kept showing the old state
    useSettings();
    const store = plugin.settings!.store as Record<string, any>;
    const value = store[id];
    const set = (v: any) => {
        store[id] = v;
        def.onChange?.(v);
    };

    if (def.type === OptionType.CUSTOM) {
        const Custom = def.component;
        return <div className="equiflux-setting equiflux-setting-custom"><Custom /></div>;
    }
    let input: React.ReactNode;
    switch (def.type) {
        case OptionType.BOOLEAN:
            input = <Switch checked={!!value} onChange={set} label={def.description} />;
            break;
        case OptionType.NUMBER:
            input = <input className="equiflux-input" type="number" step="any" value={value ?? ""} onChange={e => set(Number(e.currentTarget.value))} />;
            break;
        case OptionType.SELECT:
            input = (
                <select className="equiflux-input" value={JSON.stringify(value)} onChange={e => set(JSON.parse(e.currentTarget.value))}>
                    {def.options.map(o => <option key={String(o.value)} value={JSON.stringify(o.value)}>{o.label}</option>)}
                </select>
            );
            break;
        default:
            input = def.multiline
                ? <textarea className="equiflux-input" rows={3} value={value ?? ""} placeholder={def.placeholder} onChange={e => set(e.currentTarget.value)} />
                : <input className="equiflux-input" value={value ?? ""} placeholder={def.placeholder} onChange={e => set(e.currentTarget.value)} />;
    }

    return (
        <label className={"equiflux-setting" + (def.type === OptionType.BOOLEAN ? " equiflux-setting-inline" : "")}>
            <span className="equiflux-setting-label">{def.description}</span>
            {input}
        </label>
    );
}

// Redraws every plugin card and the reload notice whenever a plugin is switched
const pluginListeners = new Set<() => void>();
function usePluginChanges() {
    const [, force] = React.useReducer((x: number) => x + 1, 0);
    React.useEffect(() => { pluginListeners.add(force); return () => void pluginListeners.delete(force); }, []);
}
function togglePlugin(name: string, on: boolean) {
    const needsReload = setPluginEnabled(name, on);
    pluginListeners.forEach(f => f());
    Equiflux.Api.Toasts.showToast(needsReload
        ? `${name} turned ${on ? "on" : "off"}. Reload Fluxer to finish.`
        : `${name} turned ${on ? "on" : "off"}.`, "success");
}

function PluginCard({ plugin }: { plugin: Plugin; }) {
    usePluginChanges();
    const [open, setOpen] = React.useState(false);
    const enabled = isPluginEnabled(plugin.name);
    const locked = !!plugin.required || !!plugin.isDependency;
    const settingEntries = Object.entries(plugin.settings?.def ?? {}).filter(([, d]) => !d.hidden);
    const restartPending = pluginsWithRestartPending.has(plugin.name);
    const [, setFavTick] = React.useState(0);
    const fav = (Settings.favoritePlugins ?? []).includes(plugin.name);

    return (
        <div className={"equiflux-card" + (enabled ? " equiflux-card-enabled" : "")}>
            <div className="equiflux-card-header">
                <div className="equiflux-card-title">
                    <button type="button" className={"equiflux-fav" + (fav ? " equiflux-fav-on" : "")} title={fav ? "Unfavourite" : "Favourite: keep at the top"} aria-pressed={fav}
                        onClick={() => { const f = Settings.favoritePlugins ?? []; Settings.favoritePlugins = fav ? f.filter(n => n !== plugin.name) : [...f, plugin.name]; setFavTick(t => t + 1); }}>{fav ? "\u2605" : "\u2606"}</button>
                    <strong>{plugin.name}</strong>
                    {restartPending && <span className="equiflux-badge">Reload needed</span>}
                    {restartPending && <button type="button" className="equiflux-button equiflux-button-small" onClick={() => location.reload()}>Reload</button>}
                    {plugin.required && <span className="equiflux-badge equiflux-badge-muted">Required</span>}
                    {!plugin.required && plugin.isDependency && <span className="equiflux-badge equiflux-badge-muted">Needed by another plugin</span>}
                </div>
                <div className="equiflux-card-actions">
                    {settingEntries.length > 0 && (
                        <button type="button" className="equiflux-link" onClick={() => setOpen(!open)} aria-expanded={open}>
                            {open ? "Hide settings" : "Settings"}
                        </button>
                    )}
                    <Switch
                        checked={enabled}
                        disabled={locked}
                        label={`Enable ${plugin.name}`}
                        onChange={v => togglePlugin(plugin.name, v)}
                    />
                </div>
            </div>
            <p className="equiflux-card-desc">{plugin.description}</p>
            <p className="equiflux-card-authors">By {plugin.authors.map(a => a.name).join(", ")}</p>
            {open && (
                <div className="equiflux-card-settings">
                    {settingEntries.map(([id, def]) => <SettingInput key={id} plugin={plugin} id={id} def={def} />)}
                </div>
            )}
        </div>
    );
}

/** "Save changes": changes save on their own a moment after you make them; this saves straight away and shows the state */
export function SaveBar() {
    const [unsaved, setUnsavedState] = React.useState(hasUnsavedChanges());
    const [status, setStatus] = React.useState<"idle" | "saving" | "saved" | "error">("idle");
    React.useEffect(() => onSaveStateChange(setUnsavedState), []);
    const click = () => {
        setStatus("saving");
        saveNow().then(() => { setStatus("saved"); setTimeout(() => setStatus("idle"), 2000); }, () => setStatus("error"));
    };
    const text = status === "error" ? "Couldn't save. Try again." : status === "saving" ? "Saving..." : status === "saved" || !unsaved ? "All changes saved" : "Unsaved changes";
    return (
        <div className={"equiflux-savebar" + (unsaved ? " equiflux-savebar-dirty" : "")}>
            <span>{text}</span>
            <button className="equiflux-button equiflux-primary" onClick={click} disabled={status === "saving"}>Save changes</button>
        </div>
    );
}

export function PluginsTab() {
    usePluginChanges();
    const [query, setQuery] = React.useState("");
    const q = query.toLowerCase();
    const favs = useSettings().favoritePlugins ?? [];
    const list = Object.values(plugins)
        .filter(p => !p.tags?.includes("API") || p.name.toLowerCase().includes(q))
        .filter(p => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.tags?.some(t => t.toLowerCase().includes(q)))
        .sort((a, b) => Number(favs.includes(b.name)) - Number(favs.includes(a.name)) || a.name.localeCompare(b.name));

    return (
        <>
            <SaveBar />
            <div className="equiflux-plugins-top">
                <input className="equiflux-input equiflux-search" placeholder="Search plugins" value={query} onChange={e => setQuery(e.currentTarget.value)} autoFocus />
                <button type="button" className="equiflux-button" title="Reload Fluxer so plugin changes apply" onClick={() => location.reload()}>Reload</button>
            </div>
            {pluginsWithRestartPending.size > 0 && (
                <div className="equiflux-notice">
                    Some changes need a reload to apply.
                    <button type="button" className="equiflux-button" onClick={() => location.reload()}>Reload now</button>
                </div>
            )}
            <div className="equiflux-grid">
                {list.map(p => <PluginCard key={p.name} plugin={p} />)}
            </div>
        </>
    );
}

export function CssTab() {
    return (
        <>
            <SaveBar />
            <label className="equiflux-setting equiflux-setting-inline">
                <span className="equiflux-setting-label">Apply the CSS below</span>
                <Switch checked={Settings.useQuickCss} onChange={v => Settings.useQuickCss = v} label="Apply QuickCSS" />
            </label>
            <textarea
                className="equiflux-input equiflux-css-editor"
                spellCheck={false}
                value={Settings.quickCss}
                placeholder={"/* Your CSS here. Fluxer's theme variables like --background-primary and --text-primary work too. */"}
                onChange={e => Settings.quickCss = e.currentTarget.value}
            />
        </>
    );
}

function UpdateSection() {
    const native = (window as any).EquifluxNative;
    const [state, setState] = React.useState<any>(null);
    React.useEffect(() => { native?.updateState?.().then(setState); }, []);
    if (!native?.updateState || !state) return null;
    if (!state.repo) return <p>Auto-updates are off in this build (no release repository set).</p>;

    const text: Record<string, string> = {
        idle: "Not checked yet.",
        checking: "Checking...",
        uptodate: `Up to date (${state.current}).`,
        ready: `Updated to ${state.latest}. Restart Fluxer to use it.`,
        error: `Update failed: ${state.error}`,
    };
    return (
        <div className="equiflux-update">
            <h3>Updates</h3>
            <label>
                <input type="checkbox" checked={Settings.autoUpdate !== false} onChange={e => Settings.autoUpdate = e.currentTarget.checked} />
                {" "}Update automatically
            </label>
            <p>{text[state.status] ?? state.status}</p>
            <div className="equiflux-update-buttons">
            <button onClick={() => { setState({ ...state, status: "checking" }); native.checkUpdate().then((st: any) => { setState(st); window.dispatchEvent(new Event("equiflux-update-checked")); }); }} disabled={state.status === "checking"}>Check now</button>
            {state.status === "ready" && <button className="equiflux-primary" onClick={() => native.relaunch()}>Restart now</button>}
            </div>
        </div>
    );
}

function ThemeOptions({ theme }: { theme: any; }) {
    const opts = themeOptions(theme);
    const values = optionValues(theme);
    if (!opts.length) return null;
    const set = (id: string, v: any) => setThemeOptions(theme.id, { [id]: v });
    return (
        <div className="equiflux-theme-options">
            {theme.presets?.length > 0 && (
                <div className="equiflux-theme-presets">
                    {theme.presets.map((p: any) => (
                        <button key={p.name} type="button" className="equiflux-button-small" onClick={() => setThemeOptions(theme.id, p.values)}>
                            <span className="equiflux-theme-swatch" style={{ background: p.values.accent }} />{p.name}
                        </button>
                    ))}
                </div>
            )}
            {opts.map(o => (
                <label key={o.id} className="equiflux-setting equiflux-setting-inline">
                    <span className="equiflux-setting-label">{o.label}</span>
                    {o.type === "color" && <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                        <input key={values[o.id]} className="equiflux-input" style={{ width: 90, fontFamily: "monospace" }} defaultValue={values[o.id]} spellCheck={false}
                            onBlur={e => { const v = e.currentTarget.value.trim().replace(/^#?/, "#"); if (/^#[\da-f]{6}$/i.test(v)) set(o.id, v.toUpperCase()); else e.currentTarget.value = values[o.id]; }}
                            onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />
                        <input type="color" className="equiflux-color" value={values[o.id]} onChange={e => set(o.id, e.currentTarget.value)} />
                    </span>}
                    {o.type === "boolean" && <Switch checked={!!values[o.id]} label={o.label} onChange={v => set(o.id, v)} />}
                    {o.type === "select" && (
                        <select className="equiflux-input" value={values[o.id]} onChange={e => set(o.id, e.currentTarget.value)}>
                            {o.choices.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                    )}
                    {o.type === "range" && (
                        <span className="equiflux-range">
                            <input type="range" min={o.min} max={o.max} value={values[o.id]} onChange={e => set(o.id, Number(e.currentTarget.value))} />
                            <span>{values[o.id]}{o.unit ?? "%"}</span>
                        </span>
                    )}
                </label>
            ))}
            <div className="equiflux-update-buttons">
                <button type="button" onClick={() => setThemeOptions(theme.id, null)}>Reset to defaults</button>
            </div>
        </div>
    );
}

export function ThemesTab() {
    useSettings();
    const [name, setName] = React.useState("");
    const [css, setCss] = React.useState("");
    const enabled = new Set(Settings.enabledThemes ?? []);
    const builtIn = new Set(builtInThemes.map(t => t.id));

    const add = (themeName: string, themeCss: string) => {
        if (!themeCss.trim()) return;
        const id = "custom-" + Date.now().toString(36);
        Settings.customThemes = [...(Settings.customThemes ?? []), { id, name: themeName.trim() || "My theme", css: themeCss }];
        setThemeEnabled(id, true);
        setName(""); setCss("");
    };
    const loadFile = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".css,text/css";
        input.onchange = async () => {
            const f = input.files?.[0];
            if (f) add(f.name.replace(/\.css$/i, "").replace(/\.theme$/i, ""), await f.text());
        };
        input.click();
    };

    return (
        <>
            <SaveBar />
            <p className="equiflux-card-desc">Themes change how all of Fluxer looks. You can switch on more than one; later ones win where they overlap.</p>
            {allThemes().map(t => (
                <div key={t.id} className={"equiflux-card" + (enabled.has(t.id) ? " equiflux-card-enabled" : "")}>
                    <div className="equiflux-card-header">
                        <div className="equiflux-card-title">
                            <strong>{t.name}</strong>
                            {builtIn.has(t.id) && <span className="equiflux-badge equiflux-badge-muted">Built in</span>}
                        </div>
                        <div className="equiflux-card-actions">
                            {!builtIn.has(t.id) && (
                                <button type="button" className="equiflux-link" onClick={() => {
                                    setThemeEnabled(t.id, false);
                                    Settings.customThemes = (Settings.customThemes ?? []).filter(c => c.id !== t.id);
                                }}>Remove</button>
                            )}
                            <Switch checked={enabled.has(t.id)} label={`Enable ${t.name}`} onChange={v => setThemeEnabled(t.id, v)} />
                        </div>
                    </div>
                    {t.description && <p className="equiflux-card-desc">{t.description}</p>}
                    {t.author && <p className="equiflux-card-authors">By {t.author}</p>}
                    {enabled.has(t.id) && <ThemeOptions theme={t} />}
                </div>
            ))}
            <div className="equiflux-card">
                <strong>Add a theme</strong>
                <p className="equiflux-card-desc">Paste the theme's CSS, or load a .css file. Discord/Vencord themes only partly work: Fluxer uses different class names.</p>
                <input className="equiflux-input" placeholder="Theme name" value={name} onChange={e => setName(e.currentTarget.value)} />
                <textarea className="equiflux-input equiflux-theme-css" placeholder="Theme CSS" value={css} onChange={e => setCss(e.currentTarget.value)} />
                <div className="equiflux-update-buttons">
                    <button type="button" className="equiflux-primary" disabled={!css.trim()} onClick={() => add(name, css)}>Add theme</button>
                    <button type="button" onClick={loadFile}>Load .css file</button>
                </div>
            </div>
        </>
    );
}

export type Release = { tag: string; name: string; date: string; body: string; url: string; };
/** Release notes markdown -> simple React: bullets, nesting, **bold** and `code` */
function Notes({ text }: { text: string; }) {
    const inline = (t: string) => t.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((p, i) =>
        p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith("`") ? <code key={i}>{p.slice(1, -1)}</code> : p);
    return <div className="equiflux-notes">{text.split(/\r?\n/).filter(l => l.trim()).map((l, i) => {
        const m = /^(\s*)(?:[-*]|\d+\.)\s+(.*)$/.exec(l);
        const depth = m ? Math.floor(m[1].replace(/\t/g, "    ").length / 2) : 0;
        return <div key={i} style={{ paddingLeft: m ? 14 + depth * 16 : 0, position: "relative" }}>
            {m && <span style={{ position: "absolute", left: depth * 16, opacity: .6 }}>•</span>}{inline(m ? m[2] : l.replace(/^#+\s*/, ""))}</div>;
    })}</div>;
}

export function ChangelogTab() {
    const [list, setList] = React.useState<Release[] | null>(null);
    const [err, setErr] = React.useState("");
    React.useEffect(() => {
        const n = (window as any).EquifluxNative;
        if (!n?.releases) { setErr("Update Equiflux's loader (reinstall) to see the changelog here."); return; }
        n.releases().then(setList, (e: any) => setErr(String(e?.message ?? e)));
    }, []);
    const current = (window as any).Equiflux?.version;
    if (err) return <div className="equiflux-card">Couldn't load the changelog: {err}</div>;
    if (!list) return <div className="equiflux-card">Loading changelog…</div>;
    return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {list.map(r => <div key={r.tag} className="equiflux-card">
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
                <b style={{ fontSize: 16 }}>{r.tag}</b>
                {current && r.tag.replace(/^v/, "") === current && <span className="equiflux-primary" style={{ fontSize: 11, padding: "1px 6px", borderRadius: 6 }}>installed</span>}
                <span style={{ opacity: .6, fontSize: 12, marginLeft: "auto" }}>{r.date ? new Date(r.date).toLocaleString() : ""}</span>
            </div>
            <Notes text={r.body || "No notes."} />
        </div>)}
    </div>;
}

export function AboutTab() {
    return (
        <div className="equiflux-about">
            <p><strong>Equiflux</strong> {VERSION} is a port of <a href="https://github.com/Equicord/Equicord" target="_blank" rel="noreferrer">Equicord</a> to Fluxer.</p>
            <p>Equicord is a fork of <a href="https://github.com/Vendicated/Vencord" target="_blank" rel="noreferrer">Vencord</a>. The patching core and the plugins here are based on their code, licensed under the GPL 3.0.</p>
            <p>Client mods aren't made or supported by Fluxer. If something breaks after a Fluxer update, turn plugins off and reload.</p>
            <p>Open this window any time with <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>.</p>
            <UpdateSection />
        </div>
    );
}

function SettingsModal({ onClose }: { onClose(): void; }) {
    useSettings();
    const [tab, setTab] = React.useState<Tab>("plugins");

    React.useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                onClose();
            }
        };
        document.addEventListener("keydown", onKey, true);
        return () => document.removeEventListener("keydown", onKey, true);
    }, []);

    const tabs: [Tab, string][] = [["plugins", "Plugins"], ["themes", "Themes"], ["css", "QuickCSS"], ["changelog", "Changelog"], ["about", "About"]];

    return (
        <div className="equiflux-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
            <div className="equiflux-modal" role="dialog" aria-modal="true" aria-label="Equiflux settings">
                <header className="equiflux-header">
                    <h2>Equiflux</h2>
                    <nav className="equiflux-tabs" role="tablist">
                        {tabs.map(([id, label]) => (
                            <button key={id} type="button" role="tab" aria-selected={tab === id} className={"equiflux-tab" + (tab === id ? " equiflux-tab-selected" : "")} onClick={() => setTab(id)}>
                                {label}
                            </button>
                        ))}
                    </nav>
                    <button type="button" className="equiflux-close" aria-label="Close" onClick={onClose}>×</button>
                </header>
                <div className="equiflux-body">
                    {tab === "plugins" && <PluginsTab />}
                    {tab === "themes" && <ThemesTab />}
                    {tab === "css" && <CssTab />}
                    {tab === "changelog" && <ChangelogTab />}
                    {tab === "about" && <AboutTab />}
                </div>
            </div>
        </div>
    );
}

let root: ReturnType<typeof ReactDOMClient.createRoot> | null = null;
let container: HTMLDivElement | null = null;

export function openSettings() {
    if (root) return;
    container = document.createElement("div");
    container.id = "equiflux-settings-root";
    document.body.append(container);
    root = ReactDOMClient.createRoot(container);
    root.render(<SettingsModal onClose={closeSettings} />);
}

export function closeSettings() {
    root?.unmount();
    container?.remove();
    root = container = null;
}

export const toggleSettings = () => root ? closeSettings() : openSettings();
