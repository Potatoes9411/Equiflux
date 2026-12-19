/*
 * Equiflux, a port of Equicord to Fluxer
 * SkeuoCord for Fluxer: a port of Marda33's SkeuoCord (https://github.com/Marda33/SkeuoCord), with his permission.
 * His CSS targets Discord's layout, so the look is rebuilt here against Fluxer's.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Theme } from "./index";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => {
    const h = /^#?([\da-f]{6})$/i.exec(String(hex).trim())?.[1] ?? "3b5bb5";
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb;
};
const rgba = (c: Rgb, a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
const mix = (c: Rgb, to: Rgb, t: number): Rgb => c.map((v, i) => Math.round(v + (to[i] - v) * t)) as Rgb;
const hex = (c: Rgb) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const WHITE: Rgb = [255, 255, 255], BLACK: Rgb = [0, 0, 0];
const M = (name: string) => `[class*="${name}___"]`;
const F = (flx: string) => `[data-flx="${flx}"]`;
const BTN = `${M("Button.module__button")}:not(${M("Button.module__square")}):not(${M("Button.module__compact")}):not(${M("Button.module__superCompact")}):not(${M("Button.module__ghost")})`;

const options = [
    { id: "accent", label: "Accent colour (buttons, selection)", type: "color", default: "#3A63B8" },
        { id: "text", label: "Text colour", type: "color", default: "#E6E6E8" },
    { id: "mention", label: "Mention highlight colour", type: "color", default: "#C9A227" },
    { id: "gloss", label: "Gloss strength", type: "range", min: 0, max: 100, default: 60 },
    { id: "texture", label: "Brushed-metal texture", type: "boolean", default: true },
    { id: "squareAvatars", label: "Rounded-square avatars", type: "boolean", default: true },
];

const presets = [
    { name: "Classic Blue", values: { accent: "#3A63B8", mention: "#C9A227" } },
    { name: "Graphite", values: { accent: "#5B6170", mention: "#B8A060" } },
    { name: "Aqua", values: { accent: "#1F86D0", mention: "#D4A72C" } },
    { name: "Crimson", values: { accent: "#B3243B", mention: "#C9A227" } },
];

function css(o: Record<string, any>) {
    const A = rgb(o.accent), T = rgb(o.text), Mn = rgb(o.mention);
    const g = Math.max(0, Math.min(1, (o.gloss ?? 60) / 100));
    // SkeuoCord's own dark palette (from his SkeuoCordBase.css)
    const headerTop = "rgb(58,58,58)", headerBottom = "rgb(0,0,0)";
    const sidebarTop = "hsl(223, 7.5%, 18.2%)", sidebarBottom = "hsl(210, 4%, 9.8%)";
    const cellTop = "hsl(220, 7.7%, 22.9%)", cellBottom = "hsl(210, 3.4%, 11.4%)";
    const chat = "hsl(220, 6%, 16%)", well = "hsl(220, 6%, 9%)";
    const header = `linear-gradient(to top, transparent 10%, rgba(255,255,255,${0.04 + g * 0.08}) 100%), linear-gradient(180deg, ${headerTop}, ${headerBottom})`;
    const sidebar = `linear-gradient(180deg, ${sidebarTop}, ${sidebarBottom})`;
    const cell = `linear-gradient(to top, transparent 35%, rgba(255,255,255,${0.03 + g * 0.06}) 100%), linear-gradient(180deg, ${cellTop}, ${cellBottom})`;
    const shadow = "0 0 5px rgba(0,0,0,.6)";
    const bevel = `inset 0 1px 0 rgba(255,255,255,${0.12 + g * 0.1}), inset 0 -1px 0 rgba(0,0,0,.6), ${shadow}`;
    const sunken = "inset 0 2px 4px rgba(0,0,0,.75), inset 0 0 0 1px rgba(0,0,0,.6), 0 1px 0 rgba(255,255,255,.07)";
    const gloss = (c: Rgb) => `linear-gradient(180deg, ${hex(mix(c, WHITE, 0.3 * g + 0.08))} 0%, ${hex(mix(c, WHITE, 0.1))} 49%, ${hex(c)} 51%, ${hex(mix(c, BLACK, 0.25))} 100%)`;
    const brushed = o.texture ? "repeating-linear-gradient(90deg, rgba(255,255,255,.015) 0 1px, transparent 1px 3px), " : "";
    return `
:root, .theme-dark, html, body {
    --brand-primary: ${hex(A)} !important;
    --brand-primary-light: ${hex(mix(A, WHITE, 0.2))} !important;
    --text-primary: ${hex(T)} !important; --text-chat: ${hex(T)} !important;
    --text-secondary: ${hex(mix(T, BLACK, 0.2))} !important; --text-tertiary: ${hex(mix(T, BLACK, 0.38))} !important;
    --text-link: #009CEC !important;
    --background-primary: ${chat} !important;
    --background-secondary: ${sidebarBottom} !important;
    --background-secondary-alt: ${cellBottom} !important;
    --background-secondary-lighter: ${cellTop} !important;
    --background-tertiary: #0c0d0e !important;
    --background-modifier-hover: rgba(255,255,255,.05) !important;
    --background-modifier-selected: ${rgba(A, 0.4)} !important;
    --composer-surface-color: ${well} !important;
}
html, body, #root { background: #0c0d0e !important; }
#root { text-shadow: 0 -1px 0 rgba(0,0,0,.7); }
#root input, #root textarea, #root [contenteditable="true"], #root svg { text-shadow: none; }
${F("app.app.app-wrapper")}, ${F("app.app.app-wrapper.app-container")}, ${F("app.app-layout.app-layout")},
${F("app.guilds-layout.guilds-layout")}, ${F("app.guilds-layout.content-container")}, ${F("app.guilds-layout.main-content")} { background: #0c0d0e !important; }

/* Sidebars: SkeuoCord's top-to-bottom gradient */
${F("app.channel-list-content.sidebar")}, ${M("DirectMessageList.module__dmChannelList")}, ${M("MemberListContainer.module__memberListContainer")} {
    background: ${brushed}${sidebar} !important; box-shadow: inset -1px 0 0 rgba(0,0,0,.8), inset 1px 0 0 rgba(255,255,255,.06), ${shadow} !important; }
${M("OutlineFrame.module__frame")} { background: ${chat} !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,.7), ${shadow} !important; }

/* Headers: glossy grey to black */
${M("ChannelHeader.module__headerWrapper")}, ${M("ChannelHeader.module__headerContainer")} {
    background: ${header} !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 1px 0 #000, 0 2px 5px rgba(0,0,0,.6) !important; }
${F("app.guilds-layout.user-area-wrapper")} { background: ${header} !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.15), 0 -1px 0 #000 !important; }

/* Sunken wells: message bar, search, inputs */
${M("ChannelChatLayout.module__textareaArea")} > * { background: ${well} !important; border-radius: 4px !important; box-shadow: ${sunken} !important; }
input[type="text"], input[type="search"], input:not([type]), textarea { background: ${well} !important; box-shadow: ${sunken} !important; border-radius: 3px !important; border: none !important; }
${M("TypingUsers.module__typing")}, ${M("TypingUsers.module__composerStatus")} { background: ${chat} !important; }

/* Rows: a bevelled cell on hover, a glossy accent cell when selected */
${M("ChannelItem.module__channelItemCore")}, ${M("DirectMessageList.module__dmItem")}, ${M("DirectMessageList.module__clickableItem")}, ${M("MemberListItem.module__content")} { border-radius: 3px !important; }
${M("ChannelItem.module__channelItemCore")}:hover, ${M("DirectMessageList.module__dmItem")}:hover, ${M("DirectMessageList.module__clickableItem")}:hover, ${M("MemberListItem.module__content")}:hover {
    background: ${cell} !important; box-shadow: ${bevel} !important; }
${M("ChannelItem.module__channelItemCoreSelected")}, ${M("DirectMessageList.module__dmItemSelected")}, ${M("DirectMessageList.module__clickableItemSelected")} {
    background: ${cell} !important; box-shadow: ${bevel}, inset 0 0 0 1px rgba(0,0,0,.8) !important; color: #fff !important; }

/* Buttons: bevelled cells; the main action is glossy blue */
${BTN} { background: ${cell} !important; box-shadow: ${bevel} !important; border-radius: 4px !important; border: 1px solid #000 !important; }
${BTN}:hover { filter: brightness(1.15); }
${BTN}:active { box-shadow: ${sunken} !important; }
${M("Button.module__primary")} { background: ${gloss(A)} !important; color: #fff !important; }
${M("Button.module__danger")} { background: ${gloss([200, 40, 40])} !important; color: #fff !important; }
${M("ChannelHeader.module__iconButtonDefault")}:hover, ${M("TextareaButton.module__button")}:hover, ${M("ChannelHeader.module__iconButtonSelected")} {
    background: ${cell} !important; box-shadow: ${bevel} !important; border-radius: 4px !important; }

/* @mentions: a gold plate */
${M("Message.module__messageMentioned")} {
    background: linear-gradient(180deg, ${rgba(mix(Mn, WHITE, 0.1), 0.55)}, ${rgba(mix(Mn, BLACK, 0.35), 0.5)}) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.2), inset 0 0 0 1px ${rgba(mix(Mn, BLACK, 0.4), 0.9)}, ${shadow} !important; border-radius: 3px; }
${M("Message.module__messageHighlight")} { background: ${rgba(A, 0.2)} !important; }

/* Popups, menus, profile cards and windows: solid sidebar-gradient panes */
[role="menu"], ${M("Tooltip.module__tooltip")}, ${M("Autocomplete.module__container")}, ${M("AutocompleteGif.module__container")},
${M("ExpressionPickerPopout.module__container")}, ${M("PopoverPopout.module__popout")}, ${M("EmojiPicker.module__container")},
${M("UserProfilePopout.module__profilePopoutCard")}, ${M("SettingsModalLayout.module__container")}, ${M("Modal.module__root")} {
    background: ${brushed}${sidebar} !important; border: 1px solid #000 !important; border-radius: 4px !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 6px 20px rgba(0,0,0,.75) !important; }
${M("ContextMenu.module__item")}:hover { background: ${gloss(A)} !important; color: #fff !important; border-radius: 2px !important; }

${M("Slider.module__track")} { box-shadow: ${sunken} !important; }
${M("Checkbox.module__checked")} { background: ${gloss(A)} !important; }
::-webkit-scrollbar-track { background: ${well} !important; box-shadow: inset 0 0 3px rgba(0,0,0,.8); }
::-webkit-scrollbar-thumb { background: ${cell} !important; border: 1px solid #000 !important; border-radius: 3px !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.15); }

${o.squareAvatars ? `/* Rounded-square avatars with SkeuoCord's frame */
img[src*="/avatars/"], img[src*="/embed/avatars/"] { border-radius: 3px !important; box-shadow: 0 0 0 2px rgba(230,230,230,.6), 0 0 4px 4px rgba(0,0,0,.5); }
` : ""}
`;
}

export const skeuo: Theme = {
    id: "skeuo",
    name: "SkeuoCord",
    author: "Marda33 (ported by Potatoes9411)",
    description: "Marda33's SkeuoCord, ported to Fluxer with his permission: bevelled panels, glossy buttons, sunken wells and gold mentions.",
    css,
    options: options as any,
    presets,
};
