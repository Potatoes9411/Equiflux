/*
 * Equiflux, a port of Equicord to Fluxer
 * Eclipse Crimson: the "obsidian glass" look of DLSS 5 SUITE and CrimsonCapture, by Potatoes9411.
 * Nebula and star artwork from DLSS 5 SUITE; motion re-created from its MainWindow (twinkle and shooting stars).
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Theme } from "./index";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => {
    const h = /^#?([\da-f]{6})$/i.exec(hex.trim())?.[1] ?? "e11d48";
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb;
};
const rgba = (c: Rgb, a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${+a.toFixed(3)})`;
const mix = (c: Rgb, to: Rgb, t: number): Rgb => c.map((v, i) => Math.round(v + (to[i] - v) * t)) as Rgb;
const hex = (c: Rgb) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
function hue([r, g, b]: Rgb) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    if (!d) return 0;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
}
/** HSL saturation, 0..1 */
function sat([r, g, b]: Rgb) {
    const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, l = (max + min) / 2;
    return max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
}
const WHITE: Rgb = [255, 255, 255], BLACK: Rgb = [0, 0, 0];
/** The nebula artwork is crimson; hue-rotating it by this much recolours it to the chosen accent */
const NEBULA_HUE = hue(rgb("#E11D48"));

const options = [
    { id: "accent", label: "Accent colour", type: "color", default: "#E11D48" },
    { id: "base", label: "Background colour", type: "color", default: "#12070A" },
    { id: "panel", label: "Panel colour", type: "color", default: "#101418" },
    { id: "text", label: "Text colour", type: "color", default: "#F5F5F7" },
    { id: "link", label: "Link colour", type: "color", default: "#FDA4AF" },
    { id: "panelOpacity", label: "Panel opacity", type: "range", min: 0, max: 100, default: 30 },
    { id: "blur", label: "Glass blur", type: "range", min: 0, max: 40, default: 18, unit: "px" },
    { id: "textShadow", label: "Text shadow (readability)", type: "range", min: 0, max: 100, default: 75 },
    { id: "nebulaOpacity", label: "Nebula brightness", type: "range", min: 0, max: 100, default: 82 },
    { id: "tintNebula", label: "Tint the nebula to the accent colour", type: "boolean", default: true },
    { id: "stars", label: "Twinkling stars", type: "boolean", default: true },
    { id: "shootingStars", label: "Shooting stars", type: "boolean", default: true },
    { id: "greenRims", label: "Green edge on menus and popups (as in DLSS 5 SUITE)", type: "boolean", default: true },
] as const;

/** Atmospheres from DLSS 5 SUITE, as one-click colour sets */
const presets = [
    { name: "Eclipse Crimson", values: { accent: "#E11D48", base: "#12070A", panel: "#101418", link: "#FDA4AF" } },
    { name: "Neon Emerald", values: { accent: "#35D22B", base: "#080D0A", panel: "#0B110D", link: "#86EFAC" } },
    { name: "Black Onyx", values: { accent: "#E5E7EB", base: "#050506", panel: "#0E0E10", link: "#D4D4D8", tintNebula: true, nebulaOpacity: 45 } },
    { name: "Deep Astral", values: { accent: "#60A5FA", base: "#070B14", panel: "#0B1220", link: "#93C5FD" } },
];

const W = (a: number) => `rgba(255, 255, 255, ${a})`;
/** DLSS 5 SUITE's glass: a 135deg white gradient bright -> darker -> brighter */
const glass = (a: number, b: number, c: number) => `linear-gradient(135deg, ${W(a)}, ${W(b)} 50%, ${W(c)})`;
/** Liquid glass edge: bright top rim, faint side and bottom rims, inner glow along the top */
const LIQUID = "inset 0 1px 0 rgba(255,255,255,.38), inset 0 -1px 0 rgba(255,255,255,.07), inset 1px 0 0 rgba(255,255,255,.12), inset -1px 0 0 rgba(255,255,255,.06), inset 0 14px 24px -14px rgba(255,255,255,.18)";
/** The same glass recipe, tinted with a colour */
const accentGlass = (c: Rgb, k: number) => `linear-gradient(135deg, ${rgba(c, Math.min(1, 0.62 * k))}, ${rgba(c, Math.min(1, 0.3 * k))} 50%, ${rgba(c, Math.min(1, 0.48 * k))})`;
const M = (name: string) => `[class*="${name}___"]`;
/** Only full-size text buttons: icon, square and compact ones keep Fluxer's own shape */
const BTN = `${M("Button.module__button")}:not(${M("Button.module__square")}):not(${M("Button.module__compact")}):not(${M("Button.module__superCompact")}):not(${M("Button.module__ghost")})`;

// DLSS 5 SUITE is neutral white glass: the accent shows only on toggles, sliders, scrollbars and progress.
// Values are from its App.axaml / MainWindow.axaml, described by the session that built it.
function css(o: Record<string, any>) {
    const A = rgb(o.accent), B = rgb(o.base), P = rgb(o.panel), T = rgb(o.text);
    const op = Math.max(0, Math.min(1, (o.panelOpacity ?? 30) / 100));
    const blur = Math.max(0, o.blur ?? 18), ts = Math.max(0, Math.min(1, (o.textShadow ?? 50) / 100));
    const F = (flx: string) => `[data-flx="${flx}"]`;
    // Panels that float over other content (user area, popouts, menus) are solid, so nothing shows through
    const solid = hex(mix(P, B, 0.3));
    const shift = o.tintNebula ? hue(A) - NEBULA_HUE : 0;
    const rim = o.greenRims ? "rgba(0, 255, 136, .27)" : W(0.16);
    return `
:root, .theme-dark, html, body {
    --brand-primary: ${hex(A)} !important;
    --brand-primary-light: ${hex(mix(A, WHITE, 0.18))} !important;
    --brand-primary-foreground: #FFFFFF !important;
    --text-on-brand-primary: #FFFFFF !important;
    --text-link: ${o.link} !important;
    --text-primary: ${hex(T)} !important;
    --text-chat: ${hex(mix(T, WHITE, 0))} !important;
    --text-secondary: #DDE3EB !important;
    --text-primary-muted: #C3CAD6 !important;
    --text-tertiary: #B4BECC !important;
    --background-primary: ${rgba(P, op * 0.6)} !important;
    --background-secondary: ${rgba(P, op)} !important;
    --background-secondary-alt: ${solid} !important;
    --background-secondary-lighter: transparent !important;
    --background-tertiary: ${rgba(mix(P, BLACK, 0.25), Math.min(1, op + 0.15))} !important;
    --background-header-secondary: ${W(0.06)} !important;
    --background-modifier-hover: ${W(0.07)} !important;
    --background-modifier-selected: ${W(0.17)} !important;
    --background-modifier-accent: ${W(0.12)} !important;
    --surface-interactive-hover-bg: ${W(0.07)} !important;
    --form-surface-background: ${W(0.063)} !important;
    --settings-surface-background: ${solid} !important;
    --border-color: ${W(0.15)} !important;
    --settings-border-color: ${W(0.15)} !important;
    --user-area-divider-color: ${W(0.08)} !important;
    --font-primary: "Segoe UI", Inter, "SF Pro Display", system-ui, sans-serif;
}
html, body { background: ${hex(B)} !important; font-family: "Segoe UI", Inter, "SF Pro Display", system-ui, sans-serif; }
#root { position: relative; z-index: 1; background: transparent !important; }
::selection { background: ${rgba(A, 0.45)}; }

/* One glass layer per area: Fluxer's outer layout layers stacked up to solid grey, so they are cleared */
${F("app.app.app-wrapper")}, ${F("app.app.app-wrapper.app-container")}, ${F("app.app-layout.app-layout")},
${F("app.guilds-layout.guilds-layout")}, ${F("app.guilds-layout.content-container")}, ${F("app.guilds-layout.main-content")} { background: transparent !important; }

/* Frosted glass. Fluxer's layout stops backdrop-filter from reaching the backdrop behind the chat and sidebar,
   so the backdrop itself is blurred; floating surfaces still blur what is under them */
${F("app.guilds-layout.user-area-wrapper")} { background: ${rgba(mix(P, BLACK, 0.2), Math.min(1, op + 0.3))} !important; }
${ts ? `#root { text-shadow: 0 1px ${(2 + ts * 3).toFixed(1)}px rgba(0, 0, 0, ${(ts * 0.95).toFixed(2)}), 0 0 ${(4 + ts * 8).toFixed(1)}px rgba(0, 0, 0, ${(ts * 0.75).toFixed(2)}), 0 0 1px rgba(0, 0, 0, ${(ts * 0.9).toFixed(2)}); }
#root input, #root textarea, #root [contenteditable="true"], #root svg { text-shadow: none; }` : ""}

/* Liquid glass (look only; Fluxer's frame sizing is left alone, changing it hid the sidebar and chat): a bright curved rim,
   an inner glow along the top, a soft diagonal sheen and a deep shadow */
${M("OutlineFrame.module__frame")} {
    background:
        radial-gradient(120% 60% at 15% 0%, ${W(0.07)}, transparent 55%),
        linear-gradient(135deg, ${W(0.035)}, transparent 45%, ${W(0.025)}),
        ${rgba(P, op * 0.55)} !important;
    border: 1px solid ${W(0.16)} !important;
    box-shadow: ${LIQUID}, 0 18px 50px rgba(0,0,0,.45) !important; }
:root { --composer-surface-color: transparent; }
${M("ChannelChatLayout.module__textareaArea")} > * {
    border-radius: 18px !important;
    background: linear-gradient(135deg, ${W(0.13)}, ${W(0.04)} 50%, ${W(0.09)}), ${rgba(mix(P, BLACK, 0.3), 0.86)} !important;
    box-shadow: ${LIQUID} !important; }
/* Reply bar, attachment tray and "is typing" line sit over the chat: give them a backing so text under them can't show through */
${M("ChannelAttachmentArea.module__channelAttachmentArea")} { background: transparent !important; }
${M("TypingUsers.module__typing")}, ${M("TypingUsers.module__composerStatus")} {
    background: ${rgba(mix(P, BLACK, 0.3), 0.8)} !important; border-radius: 10px 10px 0 0; padding-inline: 8px; }

/* Side panels (channels, DMs, members): liquid glass panes */
${F("app.channel-list-content.sidebar")}, ${M("DirectMessageList.module__dmChannelList")}, ${M("MemberListContainer.module__memberListContainer")} {
    background: linear-gradient(160deg, ${W(0.06)}, transparent 40%, ${W(0.03)}), ${rgba(P, op * 0.5)} !important;
    box-shadow: inset 1px 0 0 ${W(0.1)}, inset -1px 0 0 ${W(0.06)} !important; }

/* Channel, DM and member rows: glass chips on hover, a brighter liquid chip when selected */
${M("ChannelItem.module__channelItemCore")}, ${M("DirectMessageList.module__dmItem")}, ${M("DirectMessageList.module__clickableItem")}, ${M("MemberListItem.module__content")} {
    border-radius: 10px !important; transition: background .15s, box-shadow .15s; }
${M("ChannelItem.module__channelItemCoreHovered")}, ${M("ChannelItem.module__channelItemCore")}:hover, ${M("DirectMessageList.module__dmItem")}:hover,
${M("DirectMessageList.module__clickableItem")}:hover, ${M("MemberListItem.module__content")}:hover {
    background: linear-gradient(135deg, ${W(0.12)}, ${W(0.04)} 50%, ${W(0.08)}) !important; box-shadow: 0 0 0 1px ${W(0.1)} !important; }
${M("ChannelItem.module__channelItemCoreSelected")}, ${M("DirectMessageList.module__dmItemSelected")}, ${M("DirectMessageList.module__clickableItemSelected")} {
    background: linear-gradient(135deg, ${W(0.22)}, ${W(0.07)} 50%, ${W(0.15)}) !important; box-shadow: ${LIQUID}, 0 0 0 1px ${W(0.16)} !important; }
${M("ChannelHeader.module__headerWrapper")}, ${M("ChannelHeader.module__headerContainer")} { background: linear-gradient(180deg, ${W(0.07)}, transparent) !important; }

/* Icon buttons (header, message bar): small glass chips */
${M("ChannelHeader.module__iconButtonDefault")}, ${M("ChannelHeader.module__iconButtonSelected")}, ${M("TextareaButton.module__button")} {
    border-radius: 10px !important; transition: background .15s, box-shadow .15s; }
${M("ChannelHeader.module__iconButtonDefault")}:hover, ${M("TextareaButton.module__button")}:hover, ${M("ChannelHeader.module__iconButtonSelected")} {
    background: linear-gradient(135deg, ${W(0.2)}, ${W(0.07)} 50%, ${W(0.14)}) !important;
    box-shadow: ${LIQUID}, 0 0 0 1px ${W(0.14)}; }

/* Menus and tooltips: a light blur (the settings window stays solid) */
[role="menu"], ${M("Tooltip.module__tooltip")} {
    ${blur ? `backdrop-filter: blur(8px) saturate(1.2); background-color: ${rgba(mix(P, BLACK, 0.15), 0.86)} !important;` : ""} }

/* Popups over the chat (mention/emoji/GIF lists, pickers, popouts): near-solid frosted glass so text under them can't show through */
${M("Autocomplete.module__container")}, ${M("AutocompleteGif.module__container")}, ${M("ExpressionPickerPopout.module__container")},
${M("ExpressionPickerSheet.module__container")}, ${M("PopoverPopout.module__popout")}, ${M("EmojiPicker.module__container")},
${M("UserProfilePopout.module__profilePopoutCard")}, ${M("UserProfileLoadingSkeleton.module__popout")} {
    background: ${rgba(mix(P, BLACK, 0.25), 0.94)} !important; border: 1px solid ${W(0.14)} !important; border-radius: 16px !important;
    box-shadow: 0 12px 40px rgba(0,0,0,.55), inset 0 1px 0 ${W(0.12)} !important; ${blur ? "backdrop-filter: blur(10px);" : ""} }
${M("AutocompleteItem.module__container")} { border-radius: 10px !important; }

/* Windows that fade in and out (settings, dialogs) are solid: see-through ones left a lagging box when closing */
${M("SettingsModalLayout.module__container")}, ${M("Modal.module__root")} { background-color: ${solid} !important; }

/* Buttons, all with the same glass recipe (135deg gradient, gradient-ish rim, 1px top highlight):
   plain buttons are white glass and turn accent glass on hover; coloured buttons are accent glass and turn their own colour on hover */
${BTN} { border-radius: 14px !important; color: #F5F5F7 !important; transition: background .15s, border-color .15s, box-shadow .15s !important;
    box-shadow: ${LIQUID}, 0 4px 14px rgba(0,0,0,.25) !important; }
${BTN}${M("Button.module__secondary")}, ${BTN}${M("Button.module__inverted")}, ${BTN}${M("Button.module__invertedOutline")} {
    background: ${glass(0.2, 0.07, 0.14)} !important; border-color: ${W(0.22)} !important; }
${BTN}${M("Button.module__primary")}, ${BTN}${M("Button.module__danger")} {
    background: ${accentGlass(A, 1)} !important; border-color: ${rgba(mix(A, WHITE, 0.4), 0.55)} !important; }
${BTN}:hover:not(:disabled) { background: ${accentGlass(A, 1)} !important; border-color: ${rgba(mix(A, WHITE, 0.4), 0.6)} !important;
    box-shadow: ${LIQUID}, 0 4px 18px ${rgba(A, 0.35)} !important; }
${BTN}${M("Button.module__primary")}:hover:not(:disabled) { background: ${accentGlass(mix(A, WHITE, 0.15), 1.25)} !important; }
${BTN}${M("Button.module__danger")}:hover:not(:disabled) { background: ${accentGlass(rgb("#FF453A"), 1.25)} !important; border-color: rgba(255,120,110,.6) !important;
    box-shadow: inset 0 1px 0 ${W(0.22)}, 0 4px 18px rgba(255,69,58,.35) !important; }

/* Equiflux's own settings: cards are glass panes, every button is glass (accent glass on hover), switches and sliders use the accent */
.equiflux-card { background: ${glass(0.07, 0.025, 0.05)} !important; border: 1px solid ${W(0.12)} !important; border-radius: 16px !important; box-shadow: ${LIQUID} !important; }
.equiflux-button, .equiflux-theme-presets button, .equiflux-update-buttons button, .equiflux-tab, .equiflux-card-actions button {
    background: ${glass(0.2, 0.07, 0.14)} !important; border: 1px solid ${W(0.22)} !important; border-radius: 12px !important; color: #F5F5F7 !important;
    box-shadow: ${LIQUID}, 0 3px 10px rgba(0,0,0,.25) !important; transition: background .15s, box-shadow .15s !important; }
.equiflux-button:hover:not(:disabled), .equiflux-theme-presets button:hover, .equiflux-update-buttons button:hover:not(:disabled), .equiflux-tab:hover, .equiflux-card-actions button:hover {
    background: ${accentGlass(A, 1)} !important; border-color: ${rgba(mix(A, WHITE, 0.4), 0.6)} !important; box-shadow: ${LIQUID}, 0 4px 16px ${rgba(A, 0.35)} !important; }
.equiflux-primary, .equiflux-tab-selected { background: ${accentGlass(A, 1)} !important; border-color: ${rgba(mix(A, WHITE, 0.4), 0.55)} !important; }
.equiflux-switch { box-shadow: ${LIQUID} !important; }
.equiflux-switch-on { background: ${accentGlass(A, 1.3)} !important; }
.equiflux-range input, input[type="range"] { accent-color: ${hex(A)}; }
.equiflux-color, .equiflux-theme-swatch { border-radius: 8px !important; box-shadow: ${LIQUID}, 0 0 0 1px ${W(0.2)} !important; }
.equiflux-input, .equiflux-search { background: ${glass(0.08, 0.03, 0.06)} !important; border: 1px solid ${W(0.16)} !important; border-radius: 12px !important; }
${M("Slider.module__barFill")}, ${M("Slider.module__grabber")} { background: ${hex(A)} !important; }

/* Fluxer's settings sidebar: glass pill on hover, accent glass when selected */
${M("SettingsModalLayout.module__sidebarItem")} { border-radius: 12px !important; transition: background .15s, box-shadow .15s; }
${M("SettingsModalLayout.module__sidebarItem")}:hover { background: ${glass(0.14, 0.05, 0.1)} !important; box-shadow: 0 0 0 1px ${W(0.12)} !important; }
${M("SettingsModalLayout.module__sidebarItemSelected")} { background: ${glass(0.22, 0.08, 0.16)} !important; box-shadow: ${LIQUID}, 0 0 0 1px ${W(0.18)} !important; }

/* Tabs: the active one is a white glass pill */
${M("Tabs.module__tab")} { border-radius: 16px !important; color: #8E8E93; font-weight: 700; }
${M("Tabs.module__tab")}:hover { color: #F5F5F7; }
${M("Tabs.module__selected")} { background: linear-gradient(135deg, ${W(0.27)}, ${W(0.125)}) !important; color: #fff !important; }

/* Inputs */
${M("FormInput.module__input")} { background: rgba(0,0,0,.18) !important; border: 1px solid ${W(0.125)} !important; border-radius: 12px !important; }
${M("FormInput.module__input")}:focus { border-color: ${W(0.27)} !important; }

/* Floating surfaces: dark glass, gradient rim, deep shadow (solid so nothing bleeds through) */
${M("Modal.module__surface")} {
    background: linear-gradient(135deg, ${hex(mix(P, WHITE, 0.03))}, ${hex(mix(P, BLACK, 0.3))}) !important;
    border: 1.5px solid ${W(0.14)}; border-image: linear-gradient(135deg, ${W(0.33)}, ${W(0.09)} 50%, ${rim}) 1;
    box-shadow: 0 26px 70px rgba(0,0,0,.72), inset 0 1px 0 ${W(0.16)} !important; }
${M("Modal.module__surface")} { border-image: none; border-radius: 24px !important; }
${M("ContextMenu.module__item")} { border-radius: 10px !important; transition: background .15s, transform .15s; }
${M("ContextMenu.module__item")}:hover { background: ${o.greenRims ? "rgba(0,255,136,.15)" : W(0.145)} !important; }
${M("Tooltip.module__tooltip")} { background: rgba(26,31,38,.95) !important; border: 1px solid ${W(0.15)}; border-radius: 10px !important; font-weight: 600; }

/* Scrollbars: thin accent thumb, brighter on hover */
::-webkit-scrollbar { width: 8px; height: 8px; background: transparent; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: ${rgba(A, 0.471)} !important; border-radius: 4px; border: 1px solid transparent; background-clip: padding-box; }
::-webkit-scrollbar-thumb:hover { background: ${rgba(A, 0.863)} !important; }
::-webkit-scrollbar-track:hover { background: ${rgba(A, 0.11)}; }

#equiflux-eclipse { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; background: ${hex(B)}; }
#equiflux-eclipse > * { position: absolute; inset: -3%; background-size: cover; background-position: center; will-change: opacity; }
#equiflux-eclipse .nebula { opacity: ${(o.nebulaOpacity ?? 82) / 100}; filter: hue-rotate(${shift.toFixed(1)}deg)${o.tintNebula ? ` saturate(${Math.min(1, sat(A) / sat(rgb("#E11D48"))).toFixed(2)})` : ""}${blur ? ` blur(${(blur / 2).toFixed(1)}px)` : ""}; }
#equiflux-eclipse .stars { opacity: .6; background-size: 960px 540px !important; background-repeat: repeat !important; background-position-x: 0; ${o.stars ? "" : "display: none;"} }
#equiflux-eclipse .vignette { inset: 0; background: radial-gradient(ellipse 80% 80% at 50% 50%, transparent 40%, ${rgba(mix(B, BLACK, 0.2), 0.333)} 100%); }
#equiflux-eclipse .diffusion { inset: 0; background: rgba(0, 0, 0, .094); }
#equiflux-eclipse .rim { inset: 0; border: 1px solid transparent; border-radius: 0;
    background: linear-gradient(135deg, ${W(0.11)}, ${W(0.03)} 50%, ${W(0.08)}) border-box;
    -webkit-mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
#equiflux-eclipse .shooter { inset: auto; top: 0; left: 0; width: 150px; height: 2px; border-radius: 1px; opacity: 0;
    ${o.shootingStars ? "" : "display: none;"}
    transform-origin: 100% 50%;
    background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(223,255,232,.2) 55%, rgba(255,255,255,.8) 93%, #fff 100%); }
`;
}

let root: HTMLElement | null = null;
let frame = 0;

export const eclipseCrimson: Theme = {
    id: "eclipse-crimson",
    name: "Eclipse Crimson",
    author: "Potatoes9411",
    description: "Dark nebula with twinkling stars and shooting stars, from DLSS 5 SUITE and CrimsonCapture. Every colour can be changed.",
    css,
    options: options as any,
    presets,

    start(asset) {
        root = document.createElement("div");
        root.id = "equiflux-eclipse";
        const layer = (cls: string, img?: string | null) => {
            const d = document.createElement("div");
            d.className = cls;
            if (img) d.style.backgroundImage = `url("${img}")`;
            root!.append(d);
            return d;
        };
        layer("nebula", asset("theme-eclipse-nebula.jpg"));
        const stars = [1, 2, 3].map(i => layer("stars", asset(`theme-stars-${i}.png`)));
        const shooters = [0, 1, 2].map(() => layer("shooter"));
        layer("vignette");
        layer("diffusion");
        layer("rim");
        document.body.prepend(root);

        // Twinkle: three plates on periods that share no factor, so their peaks never line up
        const plan = [[3.1, 0], [4.3, 2.1], [5.9, 4.2]];
        // Shooting stars: rare on purpose, one every 12 to 40 seconds per slot, staggered start
        const st = shooters.map((_, i) => ({ e: 0, dur: 0, x: 0, y: 0, dx: 0, dy: 0, next: 4 + i * 9 + Math.random() * 10 }));
        const t0 = performance.now();
        let last = 0, lastTwinkle = 0;
        const tick = () => {
            frame = requestAnimationFrame(tick);
            // Like DLSS 5 SUITE: nothing moves while the window isn't the one being looked at
            if (document.hidden || !document.hasFocus()) return;
            const t = (performance.now() - t0) / 1000;
            const step = Math.min(Math.max(t - last, 0), 0.25);
            last = t;
            if (t - lastTwinkle > 0.05) {
                lastTwinkle = t;
                // Parallax: each plate drifts against the chat as it scrolls, the nearest fastest
                const scroller = document.querySelector('[data-flx="channel.messages.scroller"]') as HTMLElement | null;
                const top = scroller ? scroller.scrollTop - scroller.scrollHeight : 0;
                stars.forEach((s, i) => {
                    s.style.opacity = String(0.58 + 0.42 * Math.sin(2 * Math.PI * t / plan[i][0] + plan[i][1]));
                    s.style.backgroundPositionY = `${((top * [0.03, 0.05, 0.07][i]) % 540).toFixed(1)}px`;
                });
            }
            const w = Math.max(400, innerWidth), h = Math.max(300, innerHeight);
            shooters.forEach((s, i) => {
                const q = st[i];
                if (q.dur <= 0) {
                    if (t < q.next) return;
                    const angle = Math.random() < .5 ? .35 + Math.random() * .5 : Math.PI - (.35 + Math.random() * .5);
                    const travel = 260 + Math.random() * 420;
                    Object.assign(q, { e: 0, dur: .55 + Math.random() * .5, x: Math.random() * w, y: Math.random() * h * .6,
                        dx: Math.cos(angle) * travel, dy: Math.sin(angle) * travel });
                    s.style.width = `${110 + Math.random() * 90}px`;
                    return;
                }
                q.e += step;
                const p = q.e / q.dur;
                if (p >= 1) { s.style.opacity = "0"; q.dur = 0; q.next = t + 12 + Math.random() * 28; return; }
                // In fast, out slow: the head leads and the streak dies away
                s.style.transform = `translate(${q.x + q.dx * p}px, ${q.y + q.dy * p}px) rotate(${Math.atan2(q.dy, q.dx)}rad)`;
                s.style.opacity = String(Math.sin(Math.PI * p ** .75));
            });
        };
        frame = requestAnimationFrame(tick);
    },

    stop() {
        cancelAnimationFrame(frame);
        root?.remove();
        root = null;
    },
};
