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
    { id: "accent", label: "Accent colour (buttons, selection)", type: "color", default: "#3B5BB5" },
    { id: "surface", label: "Panel colour", type: "color", default: "#2B2C30" },
    { id: "text", label: "Text colour", type: "color", default: "#E6E6E8" },
    { id: "mention", label: "Mention highlight colour", type: "color", default: "#C9A227" },
    { id: "gloss", label: "Gloss strength", type: "range", min: 0, max: 100, default: 60 },
    { id: "texture", label: "Brushed-metal texture", type: "boolean", default: true },
    { id: "squareAvatars", label: "Rounded-square avatars", type: "boolean", default: true },
];

const presets = [
    { name: "Classic Blue", values: { accent: "#3B5BB5", surface: "#2B2C30", mention: "#C9A227" } },
    { name: "Graphite", values: { accent: "#6B7280", surface: "#26272B", mention: "#B8A060" } },
    { name: "Aqua", values: { accent: "#2B8FD6", surface: "#2A2E33", mention: "#D4A72C" } },
    { name: "Crimson", values: { accent: "#B3243B", surface: "#2C2A2B", mention: "#C9A227" } },
];

function css(o: Record<string, any>) {
    const A = rgb(o.accent), S = rgb(o.surface), T = rgb(o.text), Mn = rgb(o.mention);
    const g = Math.max(0, Math.min(1, (o.gloss ?? 60) / 100));
    const hi = mix(S, WHITE, 0.08), lo = mix(S, BLACK, 0.25), well = mix(S, BLACK, 0.45), deep = mix(S, BLACK, 0.55);
    // A raised panel: lit from above, a bright top bevel and a dark bottom edge
    const raised = `linear-gradient(180deg, ${hex(hi)}, ${hex(lo)})`;
    const bevel = `inset 0 1px 0 rgba(255,255,255,${0.1 + g * 0.1}), inset 0 -1px 0 rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.5)`;
    // A sunken well: dark, with an inner shadow at the top and a faint highlight under it
    const sunken = `inset 0 2px 4px rgba(0,0,0,.6), inset 0 0 0 1px rgba(0,0,0,.5), 0 1px 0 rgba(255,255,255,.06)`;
    // Glossy button: a bright upper half over a deeper lower half
    const gloss = (c: Rgb) => `linear-gradient(180deg, ${hex(mix(c, WHITE, 0.25 * g + 0.05))} 0%, ${hex(mix(c, WHITE, 0.08))} 49%, ${hex(c)} 51%, ${hex(mix(c, BLACK, 0.2))} 100%)`;
    const brushed = o.texture ? `repeating-linear-gradient(90deg, rgba(255,255,255,.012) 0 1px, transparent 1px 3px), ` : "";
    return `
:root, .theme-dark, html, body {
    --brand-primary: ${hex(A)} !important;
    --brand-primary-light: ${hex(mix(A, WHITE, 0.2))} !important;
    --text-primary: ${hex(T)} !important;
    --text-chat: ${hex(T)} !important;
    --text-secondary: ${hex(mix(T, S, 0.3))} !important;
    --text-tertiary: ${hex(mix(T, S, 0.5))} !important;
    --text-link: ${hex(mix(A, WHITE, 0.45))} !important;
    --background-primary: ${hex(mix(S, BLACK, 0.12))} !important;
    --background-secondary: ${hex(S)} !important;
    --background-secondary-alt: ${hex(lo)} !important;
    --background-secondary-lighter: ${hex(hi)} !important;
    --background-tertiary: ${hex(deep)} !important;
    --background-modifier-hover: rgba(255,255,255,.05) !important;
    --background-modifier-selected: ${rgba(A, 0.35)} !important;
    --composer-surface-color: ${hex(well)} !important;
}
#root { text-shadow: 0 -1px 0 rgba(0,0,0,.55); font-family: "Segoe UI", "Lucida Grande", Tahoma, sans-serif; }
#root input, #root textarea, #root [contenteditable="true"], #root svg { text-shadow: none; }

/* Panels: brushed, lit from the top, bevelled edges */
${F("app.channel-list-content.sidebar")}, ${M("DirectMessageList.module__dmChannelList")}, ${M("MemberListContainer.module__memberListContainer")} {
    background: ${brushed}${raised} !important; box-shadow: inset -1px 0 0 rgba(0,0,0,.5), inset 1px 0 0 rgba(255,255,255,.05) !important; }
${M("OutlineFrame.module__frame")} { background: ${brushed}${hex(mix(S, BLACK, 0.12))} !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.06) !important; }
${M("ChannelHeader.module__headerWrapper")}, ${M("ChannelHeader.module__headerContainer")} {
    background: ${raised} !important; box-shadow: ${bevel} !important; }
${F("app.guilds-layout.user-area-wrapper")} { background: ${raised} !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.1), 0 -1px 0 rgba(0,0,0,.5) !important; }

/* Sunken wells: message bar, search, inputs */
${M("ChannelChatLayout.module__textareaArea")} > * { background: ${hex(well)} !important; border-radius: 6px !important; box-shadow: ${sunken} !important; }
input[type="text"], input[type="search"], input:not([type]), textarea { background: ${hex(well)} !important; box-shadow: ${sunken} !important; border-radius: 4px !important; }
${M("TypingUsers.module__typing")}, ${M("TypingUsers.module__composerStatus")} { background: ${hex(mix(S, BLACK, 0.12))} !important; }

/* Rows: a raised plate on hover, a glossy accent plate when selected */
${M("ChannelItem.module__channelItemCore")}, ${M("DirectMessageList.module__dmItem")}, ${M("DirectMessageList.module__clickableItem")}, ${M("MemberListItem.module__content")} {
    border-radius: 4px !important; }
${M("ChannelItem.module__channelItemCore")}:hover, ${M("DirectMessageList.module__dmItem")}:hover, ${M("DirectMessageList.module__clickableItem")}:hover, ${M("MemberListItem.module__content")}:hover {
    background: ${raised} !important; box-shadow: ${bevel} !important; }
${M("ChannelItem.module__channelItemCoreSelected")}, ${M("DirectMessageList.module__dmItemSelected")}, ${M("DirectMessageList.module__clickableItemSelected")} {
    background: ${gloss(A)} !important; box-shadow: ${bevel} !important; color: #fff !important; }

/* Buttons: glossy and bevelled */
${BTN} { background: ${gloss(mix(S, WHITE, 0.12))} !important; box-shadow: ${bevel} !important; border-radius: 5px !important; border: 1px solid rgba(0,0,0,.55) !important; }
${BTN}:hover { filter: brightness(1.12); }
${BTN}:active { box-shadow: ${sunken} !important; filter: brightness(.95); }
${M("Button.module__primary")} { background: ${gloss(A)} !important; color: #fff !important; }
${M("Button.module__danger")} { background: ${gloss([200, 40, 40])} !important; color: #fff !important; }
${M("ChannelHeader.module__iconButtonDefault")}:hover, ${M("TextareaButton.module__button")}:hover, ${M("ChannelHeader.module__iconButtonSelected")} {
    background: ${raised} !important; box-shadow: ${bevel} !important; border-radius: 5px !important; }

/* @mentions: a gold plate, as in the original */
${M("Message.module__messageMentioned")} {
    background: linear-gradient(180deg, ${rgba(Mn, 0.38)}, ${rgba(mix(Mn, BLACK, 0.3), 0.32)}) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 1px ${rgba(Mn, 0.45)} !important; }
${M("Message.module__messageHighlight")} { background: ${rgba(A, 0.18)} !important; }

/* Popups, menus, profile cards: solid raised windows */
[role="menu"], ${M("Tooltip.module__tooltip")}, ${M("Autocomplete.module__container")}, ${M("AutocompleteGif.module__container")},
${M("ExpressionPickerPopout.module__container")}, ${M("PopoverPopout.module__popout")}, ${M("EmojiPicker.module__container")},
${M("UserProfilePopout.module__profilePopoutCard")}, ${M("SettingsModalLayout.module__container")}, ${M("Modal.module__root")} {
    background: ${brushed}${raised} !important; border: 1px solid rgba(0,0,0,.6) !important; border-radius: 6px !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.1), 0 8px 24px rgba(0,0,0,.6) !important; }
${M("ContextMenu.module__item")}:hover { background: ${gloss(A)} !important; color: #fff !important; border-radius: 3px !important; }

/* Sliders and checkboxes */
${M("Slider.module__track")} { box-shadow: ${sunken} !important; }
${M("Checkbox.module__checked")} { background: ${gloss(A)} !important; }

/* Scrollbars: a glossy thumb in a sunken track */
::-webkit-scrollbar-track { background: ${hex(deep)} !important; box-shadow: inset 0 0 3px rgba(0,0,0,.7); }
::-webkit-scrollbar-thumb { background: ${raised} !important; border: 1px solid rgba(0,0,0,.6) !important; border-radius: 4px !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.12); }

${o.squareAvatars ? `/* Rounded-square avatars with a frame */
img[src*="/avatars/"], img[src*="/embed/avatars/"] { border-radius: 5px !important; box-shadow: 0 0 0 1px rgba(0,0,0,.6), 0 1px 3px rgba(0,0,0,.5); }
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
