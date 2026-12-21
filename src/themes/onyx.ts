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
    { id: "moon", label: "Moon", type: "boolean", default: true },
    { id: "moonSize", label: "Moon size", type: "range", min: 60, max: 400, default: 180, unit: "px" },
    { id: "moonGlow", label: "Moon brightness", type: "range", min: 0, max: 100, default: 35 },
    { id: "stars", label: "Twinkling stars", type: "boolean", default: true },
    { id: "starBrightness", label: "Star brightness", type: "range", min: 0, max: 100, default: 40 },
    { id: "shootingStars", label: "Shooting stars", type: "boolean", default: true },
];
const presets = [
    { name: "Onyx Violet", values: { accent: "#6D5DF6", edge: "#3A1424" } },
    { name: "Onyx Silver", values: { accent: "#C9CDD4", edge: "#26272B" } },
    { name: "Onyx Blood", values: { accent: "#C2183A", edge: "#3A0D16" } },
    { name: "Onyx Ice", values: { accent: "#7DD3FC", edge: "#14263A" } },
];

function css(o: Record<string, any>) {
    const A = rgb(o.accent), E = rgb(o.edge);
    const glow = Math.max(0, Math.min(1, (o.moonGlow ?? 35) / 100));
    const sb = Math.max(0, Math.min(1, (o.starBrightness ?? 40) / 100));
    const size = Math.max(60, Math.min(400, o.moonSize ?? 180));
    return `
:root, .theme-dark, html, body {
    --brand-primary: ${o.accent} !important;
    --text-primary: #EDEDF0 !important; --text-chat: #E4E4E8 !important;
    --text-secondary: #A7A7B0 !important; --text-tertiary: #7A7A84 !important;
    --text-link: ${rgba(A, 1)} !important;
    --background-primary: rgba(0,0,0,.55) !important;
    --background-secondary: rgba(4,4,6,.6) !important;
    --background-secondary-alt: #050507 !important;
    --background-secondary-lighter: transparent !important;
    --background-tertiary: #000 !important;
    --background-modifier-hover: rgba(255,255,255,.04) !important;
    --background-modifier-selected: ${rgba(A, 0.22)} !important;
    --composer-surface-color: #050507 !important;
}
html, body { background: #000 !important; }
#root { position: relative; z-index: 1; background: transparent !important; }
${F("app.app.app-wrapper")}, ${F("app.app.app-wrapper.app-container")}, ${F("app.app-layout.app-layout")},
${F("app.guilds-layout.guilds-layout")}, ${F("app.guilds-layout.content-container")}, ${F("app.guilds-layout.main-content")} { background: transparent !important; }
#root { position: relative; z-index: 1; text-shadow: 0 1px 3px rgba(0,0,0,.8); }
#root input, #root textarea, #root [contenteditable="true"], #root svg { text-shadow: none; }

/* Panels: black with a thin coloured edge */
${M("OutlineFrame.module__frame")} { background: rgba(0,0,0,.5) !important; border: 1px solid ${rgba(E, 0.9)} !important; }
${F("app.channel-list-content.sidebar")}, ${M("DirectMessageList.module__dmChannelList")}, ${M("MemberListContainer.module__memberListContainer")} {
    background: rgba(2,2,4,.62) !important; box-shadow: inset -1px 0 0 ${rgba(E, 0.8)} !important; }
${F("app.guilds-layout.user-area-wrapper")} { background: #040406 !important; border-top: 1px solid ${rgba(E, 0.8)}; }
${M("ChannelChatLayout.module__textareaArea")} > * { background: #050507 !important; border: 1px solid ${rgba(E, 0.95)} !important; border-radius: 12px !important; }
input[type="text"], input[type="search"], input:not([type]), textarea { background: #030305 !important; border: 1px solid ${rgba(E, 0.95)} !important; border-radius: 8px !important; }
${M("TypingUsers.module__typing")}, ${M("TypingUsers.module__composerStatus")} { background: #030305 !important; }

/* Rows and buttons */
${M("ChannelItem.module__channelItemCore")}, ${M("DirectMessageList.module__dmItem")}, ${M("DirectMessageList.module__clickableItem")}, ${M("MemberListItem.module__content")} { border-radius: 8px !important; }
${M("ChannelItem.module__channelItemCoreSelected")}, ${M("DirectMessageList.module__dmItemSelected")}, ${M("DirectMessageList.module__clickableItemSelected")} {
    background: ${rgba(A, 0.18)} !important; box-shadow: inset 2px 0 0 ${o.accent} !important; }
${BTN} { background: #0A0A0D !important; border: 1px solid ${rgba(E, 1)} !important; border-radius: 9px !important; transition: background .15s, box-shadow .15s; }
${BTN}:hover { background: ${rgba(A, 0.22)} !important; box-shadow: 0 0 14px ${rgba(A, 0.35)} !important; }
${M("Button.module__primary")} { background: ${o.accent} !important; color: #fff !important; border-color: transparent !important; }
${M("Button.module__primary")}:hover { box-shadow: 0 0 18px ${rgba(A, 0.6)} !important; filter: brightness(1.1); }

/* Popups, menus and windows: solid black so nothing shows through */
[role="menu"], ${M("Tooltip.module__tooltip")}, ${M("Autocomplete.module__container")}, ${M("AutocompleteGif.module__container")},
${M("ExpressionPickerPopout.module__container")}, ${M("PopoverPopout.module__popout")}, ${M("EmojiPicker.module__container")},
${M("UserProfilePopout.module__profilePopoutCard")}, ${M("SettingsModalLayout.module__container")}, ${M("Modal.module__root")} {
    background: #050507 !important; border: 1px solid ${rgba(E, 1)} !important; border-radius: 12px !important; box-shadow: 0 10px 40px rgba(0,0,0,.9) !important; }
${M("Message.module__messageMentioned")} { background: ${rgba(A, 0.1)} !important; box-shadow: inset 2px 0 0 ${o.accent} !important; }
::-webkit-scrollbar-thumb { background: ${rgba(A, 0.45)} !important; border-radius: 8px !important; }
::-webkit-scrollbar-track { background: transparent !important; }

/* Night sky */
#equiflux-onyx { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; background: #000; }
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
