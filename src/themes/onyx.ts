/*
 * Equiflux, a port of Equicord to Fluxer
 * Onyx Night: pitch black with a dimmed moon and faint twinkling stars. Asked for by mysery.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Theme } from "./index";

type Rgb = [number, number, number];
const rgb = (h: string): Rgb => {
    const m = /^#?([\da-f]{6})$/i.exec(String(h).trim())?.[1] ?? "6d5df6";
    return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16)) as Rgb;
};
const rgba = (c: Rgb, a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${+a.toFixed(3)})`;
const M = (n: string) => `[class*="${n}___"]`;
const F = (f: string) => `[data-flx="${f}"]`;
const BTN = `${M("Button.module__button")}:not(${M("Button.module__square")}):not(${M("Button.module__compact")}):not(${M("Button.module__superCompact")}):not(${M("Button.module__ghost")})`;

const options = [
    { id: "accent", label: "Accent colour", type: "color", default: "#6D5DF6" },
    { id: "edge", label: "Edge colour (borders)", type: "color", default: "#3A1424" },
    { id: "glass", label: "Glass style", type: "select", default: "liquid", choices: [
        { value: "liquid", label: "Liquid glass (bright rims and sheen)" },
        { value: "frosted", label: "Frosted glass (milky, blurred sky)" },
        { value: "clear", label: "Clear glass (barely there)" },
        { value: "smoked", label: "Smoked glass (dark tint)" },
        { value: "tinted", label: "Tinted glass (accent colour)" },
        { value: "solid", label: "Solid black (old Onyx)" },
    ] },
    { id: "panelOpacity", label: "Panel opacity", type: "range", min: 0, max: 100, default: 25 },
    { id: "blur", label: "Sky blur behind panels", type: "range", min: 0, max: 30, default: 0, unit: "px" },
    { id: "roundness", label: "Corner roundness", type: "range", min: 0, max: 24, default: 14, unit: "px" },
    { id: "textShadow", label: "Text shadow (readability)", type: "range", min: 0, max: 100, default: 60 },
    { id: "edgeGlow", label: "Accent glow on hover", type: "boolean", default: true },
    { id: "moon", label: "Moon", type: "boolean", default: true },
    { id: "moonSize", label: "Moon size", type: "range", min: 60, max: 400, default: 180, unit: "px" },
    { id: "moonGlow", label: "Moon brightness", type: "range", min: 0, max: 100, default: 60 },
    { id: "stars", label: "Twinkling stars", type: "boolean", default: true },
    { id: "starBrightness", label: "Star brightness", type: "range", min: 0, max: 100, default: 70 },
    { id: "shootingStars", label: "Shooting stars", type: "boolean", default: true },
];
const presets = [
    { name: "Onyx Violet", values: { accent: "#6D5DF6", edge: "#3A1424" } },
    { name: "Onyx Silver", values: { accent: "#C9CDD4", edge: "#26272B" } },
    { name: "Onyx Blood", values: { accent: "#C2183A", edge: "#3A0D16" } },
    { name: "Onyx Ice", values: { accent: "#7DD3FC", edge: "#14263A" } },
];

const W = (a: number) => `rgba(255, 255, 255, ${a})`;
const accentGlass = (c: Rgb, k: number) => `linear-gradient(135deg, ${rgba(c, Math.min(1, 0.62 * k))}, ${rgba(c, Math.min(1, 0.3 * k))} 50%, ${rgba(c, Math.min(1, 0.48 * k))})`;
const LIQUID = "inset 0 1px 0 rgba(255,255,255,.38), inset 0 -1px 0 rgba(255,255,255,.07), inset 1px 0 0 rgba(255,255,255,.12), inset -1px 0 0 rgba(255,255,255,.06), inset 0 14px 24px -14px rgba(255,255,255,.18)";

/** How panes, chips and rims look for each glass style */
function glassStyle(kind: string, A: Rgb, E: Rgb) {
    const white = (a: number, b: number, c: number, k = 1) => `linear-gradient(135deg, ${W(a * k)}, ${W(b * k)} 50%, ${W(c * k)})`;
    switch (kind) {
        case "frosted": return { name: "frosted", pane: (a: number) => `rgba(200,205,220,${Math.min(1, a * 0.35 + 0.04)})`, sheen: "", rim: W(0.2),
            edge: "inset 0 1px 0 rgba(255,255,255,.25)", chip: (a: number, b: number, c: number) => white(a, b, c, 1.2) };
        case "clear": return { name: "clear", pane: (a: number) => `rgba(0,0,0,${a * 0.4})`, sheen: "", rim: W(0.1),
            edge: "inset 0 1px 0 rgba(255,255,255,.12)", chip: (a: number, b: number, c: number) => white(a, b, c, 0.7) };
        case "smoked": return { name: "smoked", pane: (a: number) => `rgba(0,0,0,${Math.min(1, a * 1.3 + 0.15)})`, sheen: `linear-gradient(160deg, ${W(0.03)}, transparent 40%), `, rim: rgba(E, 0.8),
            edge: "inset 0 1px 0 rgba(255,255,255,.1)", chip: (a: number, b: number, c: number) => white(a, b, c, 0.8) };
        case "tinted": return { name: "tinted", pane: (a: number) => rgba(A, Math.min(1, a * 0.45 + 0.03)), sheen: `linear-gradient(160deg, ${W(0.05)}, transparent 40%), `, rim: rgba(A, 0.35),
            edge: LIQUID, chip: (a: number, b: number, c: number) => accentGlass(A, a * 2.5) };
        case "solid": return { name: "solid", pane: () => "#030305", sheen: "", rim: rgba(E, 0.9),
            edge: "none", chip: (a: number) => rgba(A, a) };
        default: return { name: "liquid", pane: (a: number) => `rgba(4,4,8,${a})`,
            sheen: `radial-gradient(120% 60% at 15% 0%, ${W(0.07)}, transparent 55%), linear-gradient(135deg, ${W(0.035)}, transparent 45%, ${W(0.025)}), `,
            rim: W(0.16), edge: LIQUID, chip: white };
    }
}

function css(o: Record<string, any>) {
    const A = rgb(o.accent), E = rgb(o.edge);
    const glow = Math.max(0, Math.min(1, (o.moonGlow ?? 60) / 100));
    const sb = Math.max(0, Math.min(1, (o.starBrightness ?? 70) / 100));
    const size = Math.max(60, Math.min(400, o.moonSize ?? 180));
    const op = Math.max(0, Math.min(1, (o.panelOpacity ?? 25) / 100));
    const rad = Math.max(0, Math.min(24, o.roundness ?? 14));
    const ts = Math.max(0, Math.min(1, (o.textShadow ?? 60) / 100));
    const g = glassStyle(o.glass ?? "liquid", A, E);
    const skyBlur = Math.max(0, o.blur ?? 0) + (o.glass === "frosted" ? 6 : 0);
    return `
:root, .theme-dark, html, body {
    --brand-primary: ${o.accent} !important;
    --text-primary: #EDEDF0 !important; --text-chat: #E4E4E8 !important;
    --text-secondary: #A7A7B0 !important; --text-tertiary: #7A7A84 !important;
    --text-link: ${rgba(A, 1)} !important;
    --background-primary: ${g.pane(op * 0.3)} !important;
    --background-secondary: ${g.pane(op * 0.5)} !important;
    --background-secondary-alt: #050507 !important;
    --background-secondary-lighter: transparent !important;
    --background-tertiary: ${g.pane(op * 0.5)} !important;
    --background-modifier-hover: rgba(255,255,255,.04) !important;
    --background-modifier-selected: ${rgba(A, 0.22)} !important;
    --composer-surface-color: #050507 !important;
}
html, body { background: #000 !important; }
#root { position: relative; z-index: 1; background: transparent !important; }
${F("app.app.app-wrapper")}, ${F("app.app.app-wrapper.app-container")}, ${F("app.app-layout.app-layout")},
${F("app.guilds-layout.guilds-layout")}, ${F("app.guilds-layout.content-container")}, ${F("app.guilds-layout.main-content")} { background: transparent !important; }
/* Chat and DM layers stacked into solid black over the sky */
${F("channel.channel-chat-layout.container")}, [data-flx^="channel.direct-message.dm-layout"], [data-flx^="channel.channel-layout"], [data-flx^="guild."][data-flx*="layout"] { background: transparent !important; }
${ts ? `#root { text-shadow: 0 1px 1px rgba(0,0,0,${(ts * 0.9).toFixed(2)}), 0 0 ${(3 + ts * 3).toFixed(1)}px rgba(0,0,0,${(ts * 0.45).toFixed(2)}); }
#root input, #root textarea, #root [contenteditable="true"], #root svg { text-shadow: none; }` : ""}

/* Panes: ${g.name} */
${M("OutlineFrame.module__frame")} { background: ${g.sheen}${g.pane(op * 0.55)} !important; border: 1px solid ${g.rim} !important; box-shadow: ${g.edge}, 0 18px 50px rgba(0,0,0,.5) !important; }
${F("app.channel-list-content.sidebar")}, ${M("DirectMessageList.module__dmChannelList")}, ${M("MemberListContainer.module__memberListContainer")} {
    background: ${g.sheen}${g.pane(op * 0.5)} !important; box-shadow: inset 1px 0 0 ${g.rim}, inset -1px 0 0 ${rgba(E, 0.6)} !important; }
${F("app.guilds-layout.user-area-wrapper")} { background: ${g.pane(Math.min(1, op + 0.35))} !important; border-top: 1px solid ${g.rim}; }
:root { --composer-surface-color: transparent; }
${M("ChannelChatLayout.module__textareaArea")} > * { background: ${g.chip(0.13, 0.04, 0.09)}, rgba(3,3,6,.86) !important; border: 1px solid ${g.rim} !important; border-radius: ${rad + 4}px !important; box-shadow: ${g.edge} !important; }
${M("ChannelAttachmentArea.module__channelAttachmentArea")} { background: transparent !important; }
${M("TypingUsers.module__typing")}, ${M("TypingUsers.module__composerStatus")} { background: rgba(3,3,6,.8) !important; border-radius: 10px 10px 0 0; padding-inline: 8px; }
${M("FormInput.module__input")} { background: rgba(0,0,0,.3) !important; border: 1px solid ${g.rim} !important; border-radius: ${rad}px !important; }
${M("ChannelHeader.module__headerWrapper")}, ${M("ChannelHeader.module__headerContainer")} { background: linear-gradient(180deg, ${W(0.06)}, transparent) !important; }

/* Rows: glass chips on hover, a brighter chip when selected */
${M("ChannelItem.module__channelItemCore")}, ${M("DirectMessageList.module__dmItem")}, ${M("DirectMessageList.module__clickableItem")}, ${M("MemberListItem.module__content")} {
    border-radius: ${Math.max(4, rad - 4)}px !important; transition: background .15s, box-shadow .15s; }
${M("ChannelItem.module__channelItemCoreHovered")}, ${M("ChannelItem.module__channelItemCore")}:hover, ${M("DirectMessageList.module__dmItem")}:hover,
${M("DirectMessageList.module__clickableItem")}:hover, ${M("MemberListItem.module__content")}:hover { background: ${g.chip(0.12, 0.04, 0.08)} !important; box-shadow: 0 0 0 1px ${W(0.1)} !important; }
${M("ChannelItem.module__channelItemCoreSelected")}, ${M("DirectMessageList.module__dmItemSelected")}, ${M("DirectMessageList.module__clickableItemSelected")} {
    background: ${g.chip(0.22, 0.07, 0.15)} !important; box-shadow: ${g.edge}, 0 0 0 1px ${W(0.16)} !important; }

/* Icon buttons: small glass chips */
${M("ChannelHeader.module__iconButtonDefault")}, ${M("ChannelHeader.module__iconButtonSelected")}, ${M("TextareaButton.module__button")} { border-radius: ${Math.max(4, rad - 4)}px !important; transition: background .15s, box-shadow .15s; }
${M("ChannelHeader.module__iconButtonDefault")}:hover, ${M("TextareaButton.module__button")}:hover, ${M("ChannelHeader.module__iconButtonSelected")} { background: ${g.chip(0.2, 0.07, 0.14)} !important; box-shadow: ${g.edge}, 0 0 0 1px ${W(0.14)}; }

/* Buttons: plain ones are glass and turn accent glass on hover, coloured ones are accent glass */
${BTN} { border-radius: ${rad}px !important; color: #F5F5F7 !important; transition: background .15s, border-color .15s, box-shadow .15s !important; box-shadow: ${g.edge}, 0 4px 14px rgba(0,0,0,.35) !important; }
${BTN}${M("Button.module__secondary")}, ${BTN}${M("Button.module__inverted")}, ${BTN}${M("Button.module__invertedOutline")} { background: ${g.chip(0.2, 0.07, 0.14)} !important; border-color: ${W(0.22)} !important; }
${BTN}${M("Button.module__primary")}, ${BTN}${M("Button.module__danger")} { background: ${accentGlass(A, 1)} !important; border-color: ${rgba(A, 0.6)} !important; }
${BTN}:hover:not(:disabled) { background: ${accentGlass(A, 1)} !important; ${o.edgeGlow ? `box-shadow: ${g.edge}, 0 4px 18px ${rgba(A, 0.4)} !important;` : ""} }
${BTN}${M("Button.module__danger")}:hover:not(:disabled) { background: ${accentGlass([255, 69, 58], 1.25)} !important; }

/* Equiflux's own settings */
.equiflux-card { background: ${g.chip(0.07, 0.025, 0.05)}, rgba(4,4,7,.7) !important; border: 1px solid ${W(0.12)} !important; border-radius: ${rad + 2}px !important; box-shadow: ${g.edge} !important; }
.equiflux-button, .equiflux-theme-presets button, .equiflux-update-buttons button, .equiflux-tab, .equiflux-card-actions button {
    background: ${g.chip(0.2, 0.07, 0.14)} !important; border: 1px solid ${W(0.22)} !important; border-radius: ${rad}px !important; color: #F5F5F7 !important; box-shadow: ${g.edge} !important; }
.equiflux-button:hover:not(:disabled), .equiflux-theme-presets button:hover, .equiflux-update-buttons button:hover:not(:disabled), .equiflux-tab:hover, .equiflux-card-actions button:hover,
.equiflux-primary, .equiflux-tab-selected { background: ${accentGlass(A, 1)} !important; border-color: ${rgba(A, 0.6)} !important; }
.equiflux-input, .equiflux-search { background: ${g.chip(0.08, 0.03, 0.06)}, rgba(0,0,0,.4) !important; border: 1px solid ${W(0.16)} !important; border-radius: ${rad}px !important; }
${M("SettingsModalLayout.module__sidebarItem")} { border-radius: ${rad}px !important; }
${M("SettingsModalLayout.module__sidebarItem")}:hover { background: ${g.chip(0.14, 0.05, 0.1)} !important; }
${M("SettingsModalLayout.module__sidebarItemSelected")} { background: ${g.chip(0.22, 0.08, 0.16)} !important; box-shadow: ${g.edge} !important; }
${M("Tabs.module__selected")} { background: ${g.chip(0.27, 0.125, 0.2)} !important; color: #fff !important; }
${M("Slider.module__barFill")}, ${M("Slider.module__grabber")} { background: ${o.accent} !important; }

/* Popups and menus: near-solid frosted glass so nothing under them shows through; windows stay solid */
[role="menu"], ${M("Tooltip.module__tooltip")}, ${M("Autocomplete.module__container")}, ${M("AutocompleteGif.module__container")},
${M("ExpressionPickerPopout.module__container")}, ${M("PopoverPopout.module__popout")}, ${M("EmojiPicker.module__container")},
${M("UserProfilePopout.module__profilePopoutCard")}, ${M("UserProfileLoadingSkeleton.module__popout")} {
    background: rgba(5,5,8,.93) !important; border: 1px solid ${W(0.14)} !important; border-radius: ${rad + 2}px !important;
    box-shadow: 0 12px 40px rgba(0,0,0,.7), inset 0 1px 0 ${W(0.12)} !important; backdrop-filter: blur(10px) saturate(1.2); }
${M("SettingsModalLayout.module__container")}, ${M("Modal.module__root")} { background-color: #050507 !important; }
${M("Modal.module__surface")} { background: linear-gradient(135deg, #0C0C10, #030305) !important; border-radius: ${rad + 8}px !important; box-shadow: 0 26px 70px rgba(0,0,0,.8), inset 0 1px 0 ${W(0.16)} !important; }
${M("ContextMenu.module__item")} { border-radius: ${Math.max(4, rad - 4)}px !important; }
${M("ContextMenu.module__item")}:hover { background: ${rgba(A, 0.2)} !important; }
${M("Message.module__messageMentioned")} { background: ${rgba(A, 0.1)} !important; box-shadow: inset 2px 0 0 ${o.accent} !important; }
::-webkit-scrollbar { width: 8px; height: 8px; background: transparent; }
::-webkit-scrollbar-thumb { background: ${rgba(A, 0.45)} !important; border-radius: 8px !important; }
::-webkit-scrollbar-thumb:hover { background: ${rgba(A, 0.85)} !important; }
::-webkit-scrollbar-track { background: transparent !important; }

/* Night sky */
#equiflux-onyx { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; background: #000; }
${skyBlur ? `#equiflux-onyx .moon, #equiflux-onyx .star { filter: blur(${(skyBlur / 3).toFixed(1)}px); }` : ""}
#equiflux-onyx .moon { display: ${o.moon ? "block" : "none"}; position: absolute; top: 7%; right: 9%; width: ${size}px; height: ${size}px; border-radius: 50%;
    background: radial-gradient(circle at 38% 36%, rgba(235,235,245,${0.55 * glow + 0.2}) 0%, rgba(180,182,195,${0.45 * glow + 0.15}) 45%, rgba(110,112,125,${0.4 * glow + 0.12}) 70%, rgba(60,60,70,${0.3 * glow + 0.1}) 100%);
    box-shadow: 0 0 ${size * 0.4}px ${size * 0.08}px rgba(200,205,225,${0.18 * glow}), 0 0 ${size}px ${size * 0.3}px rgba(150,160,200,${0.08 * glow}); }
#equiflux-onyx .moon::before, #equiflux-onyx .moon::after { content: ""; position: absolute; border-radius: 50%; background: rgba(40,40,50,.28); }
#equiflux-onyx .moon::before { width: 22%; height: 22%; top: 30%; left: 52%; box-shadow: -${size * 0.3}px ${size * 0.25}px 0 -${size * 0.03}px rgba(40,40,50,.22); }
#equiflux-onyx .moon::after { width: 12%; height: 12%; top: 62%; left: 62%; }
#equiflux-onyx .star { display: ${o.stars ? "block" : "none"}; position: absolute; border-radius: 50%; background: #fff; animation: onyx-twinkle var(--d) ease-in-out infinite; animation-delay: var(--delay); opacity: ${sb * 0.6}; }
@keyframes onyx-twinkle { 0%, 100% { opacity: ${sb * 0.25}; } 50% { opacity: ${sb}; } }
#equiflux-onyx .shooter { display: ${o.shootingStars ? "block" : "none"}; position: absolute; height: 1px; width: 140px; opacity: 0;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,${0.3 + sb * 0.5})); animation: onyx-shoot var(--d) linear infinite; animation-delay: var(--delay); }
@keyframes onyx-shoot { 0%, 96% { opacity: 0; transform: translate(0,0) rotate(25deg); } 97% { opacity: 1; } 100% { opacity: 0; transform: translate(420px, 200px) rotate(25deg); } }
#equiflux-onyx.paused * { animation-play-state: paused !important; }
`;
}

let root: HTMLDivElement | null = null;
const pause = () => root?.classList.toggle("paused", document.hidden || !document.hasFocus());

export const onyx: Theme = {
    id: "onyx-night",
    name: "Onyx Night",
    author: "Potatoes9411",
    description: "Pitch black with a dimmed moon, faint twinkling stars and the odd shooting star. Every colour can be changed.",
    css,
    options: options as any,
    presets,

    start() {
        root = document.createElement("div");
        root.id = "equiflux-onyx";
        const moon = document.createElement("div");
        moon.className = "moon";
        root.append(moon);
        for (let i = 0; i < 140; i++) {
            const s = document.createElement("div");
            s.className = "star";
            const sz = Math.random() < 0.85 ? 1 : 2;
            Object.assign(s.style, { left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, width: `${sz}px`, height: `${sz}px` });
            s.style.setProperty("--d", `${3 + Math.random() * 5}s`);
            s.style.setProperty("--delay", `-${Math.random() * 8}s`);
            root.append(s);
        }
        for (let i = 0; i < 2; i++) {
            const s = document.createElement("div");
            s.className = "shooter";
            Object.assign(s.style, { left: `${Math.random() * 60}%`, top: `${Math.random() * 40}%` });
            s.style.setProperty("--d", `${18 + Math.random() * 20}s`);
            s.style.setProperty("--delay", `-${Math.random() * 20}s`);
            root.append(s);
        }
        document.body.prepend(root);
        addEventListener("blur", pause); addEventListener("focus", pause);
        document.addEventListener("visibilitychange", pause);
        pause();
    },

    stop() {
        removeEventListener("blur", pause); removeEventListener("focus", pause);
        document.removeEventListener("visibilitychange", pause);
        root?.remove(); root = null;
    },
};
