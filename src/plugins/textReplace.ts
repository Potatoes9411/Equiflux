/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import type { MessageObject } from "../api/MessageEvents";
import { definePluginSettings } from "../api/Settings";
import { quickToggle } from "../utils/quickToggle";
import definePlugin, { Devs, OptionType } from "../utils/types";
import { React } from "../webpack/common";

interface Rule { find: string; replace: string; onlyIfIncludes: string; }
const empty = (): Rule => ({ find: "", replace: "", onlyIfIncludes: "" });

/** Rules from the old one-line-per-rule text box: "find -> replace", "/regex/flags -> replace" */
function migrate(text: string) {
    const str: Rule[] = [], rx: Rule[] = [];
    for (const line of (text ?? "").split("\n")) {
        if (!line.trim() || line.trimStart().startsWith("#")) continue;
        const i = line.indexOf(" -> ");
        if (i < 0) continue;
        const find = line.slice(0, i), replace = line.slice(i + 4);
        (/^\/.+\/[gimsuy]*$/.test(find) ? rx : str).push({ find, replace, onlyIfIncludes: "" });
    }
    return { str, rx };
}

function getRules(kind: "stringRules" | "regexRules"): Rule[] {
    const store = settings.store as any;
    if (!Array.isArray(store.stringRules) || !Array.isArray(store.regexRules)) {
        const { str, rx } = migrate(store.rules);
        store.stringRules = str;
        store.regexRules = rx;
    }
    return store[kind];
}

function toRegex(find: string) {
    const m = find.match(/^\/(.+)\/([gimsuy]*)$/);
    try { return m ? new RegExp(m[1], m[2]) : new RegExp(find, "g"); } catch { return null; }
}

function RuleList({ kind, title }: { kind: "stringRules" | "regexRules"; title: string; }) {
    settings.use();
    const rules = getRules(kind);
    const rows = [...rules, empty()];
    const save = (list: Rule[]) => { (settings.store as any)[kind] = list.filter(r => r.find || r.replace || r.onlyIfIncludes); };
    const update = (i: number, key: keyof Rule, value: string) => {
        const list = rows.map(r => ({ ...r }));
        list[i][key] = value;
        save(list);
    };
    const isRegex = kind === "regexRules";
    return React.createElement("div", { className: "equiflux-tr-section" },
        React.createElement("div", { className: "equiflux-tr-title" }, title),
        rows.map((r, i) => {
            const bad = isRegex && r.find && !toRegex(r.find);
            return React.createElement("div", { key: i, className: "equiflux-tr-row" },
                React.createElement("input", { className: "equiflux-input" + (bad ? " equiflux-tr-bad" : ""), placeholder: isRegex ? "Find (regex, e.g. /\\bteh\\b/gi)" : "Find", value: r.find, onChange: (e: any) => update(i, "find", e.currentTarget.value) }),
                React.createElement("input", { className: "equiflux-input", placeholder: isRegex ? "Replace ($1 works)" : "Replace", value: r.replace, onChange: (e: any) => update(i, "replace", e.currentTarget.value) }),
                React.createElement("input", { className: "equiflux-input", placeholder: "Only if includes", value: r.onlyIfIncludes, onChange: (e: any) => update(i, "onlyIfIncludes", e.currentTarget.value) }),
                i < rules.length
                    ? React.createElement("button", { type: "button", className: "equiflux-tr-delete", title: "Delete rule", onClick: () => save(rules.filter((_, j) => j !== i)) }, "✕")
                    : React.createElement("span", { className: "equiflux-tr-delete-spacer" })
            );
        })
    );
}

function Tester() {
    settings.use();
    const [text, setText] = React.useState("");
    return React.createElement("div", { className: "equiflux-tr-section" },
        React.createElement("div", { className: "equiflux-tr-title" }, "Test your rules"),
        React.createElement("input", { className: "equiflux-input", placeholder: "Type a message to see what would be sent", value: text, onChange: (e: any) => setText(e.currentTarget.value) }),
        text && React.createElement("div", { className: "equiflux-tr-result" }, applyAll(text) || "(empty)")
    );
}

const settings = definePluginSettings({
    active: {
        type: OptionType.BOOLEAN,
        description: "Change your messages. Alt+Shift+R switches this on or off from anywhere." ,
        default: true,
    },
    editor: {
        type: OptionType.CUSTOM,
        description: "Replacement rules",
        component: () => React.createElement(React.Fragment, null,
            React.createElement(RuleList, { kind: "stringRules", title: "String replacements" }),
            React.createElement(RuleList, { kind: "regexRules", title: "Regex replacements" }),
            React.createElement(Tester, null)),
    },
    ignoreCode: {
        type: OptionType.BOOLEAN,
        description: "Don't replace inside code blocks and inline code.",
        default: true,
    },
});

function applyRules(content: string) {
    for (const r of getRules("stringRules")) {
        if (!r.find || (r.onlyIfIncludes && !content.includes(r.onlyIfIncludes))) continue;
        content = content.replaceAll(r.find, r.replace);
    }
    for (const r of getRules("regexRules")) {
        if (!r.find || (r.onlyIfIncludes && !content.includes(r.onlyIfIncludes))) continue;
        const re = toRegex(r.find);
        if (re) content = content.replace(re, r.replace);
    }
    return content;
}

function applyAll(content: string) {
    if (!settings.store.ignoreCode) return applyRules(content);
    // Split out code so it's left untouched
    return content.split(/(```[\s\S]*?```|`[^`\n]*`)/g).map((part, i) => i % 2 ? part : applyRules(part)).join("");
}

function onSend(msg: MessageObject) {
    if (msg.content) msg.content = applyAll(msg.content);
}

export default definePlugin({
    name: "TextReplace",
    description: "Replace text in your messages before they're sent, with plain text or regex rules.",
    authors: [{ name: "AutumnVN" }, { name: "TheKodeToad" }],
    tags: ["Chat", "Utility"],
    dependencies: ["MessageEventsAPI"],
    settings,
    css: `
.equiflux-tr-section { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.equiflux-tr-title { font-weight: 700; font-size: 13px; color: var(--text-primary); margin-bottom: 2px; }
.equiflux-tr-row { display: grid; grid-template-columns: 1fr 1fr 1fr 28px; gap: 6px; align-items: center; }
.equiflux-tr-row .equiflux-input { min-width: 0; }
.equiflux-tr-bad { border-color: var(--status-danger, #f23f43) !important; }
.equiflux-tr-delete { width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.05); color: var(--text-primary-muted); cursor: pointer; }
.equiflux-tr-delete:hover { background: rgba(242,63,67,.2); color: #ff6b6b; border-color: rgba(242,63,67,.4); }
.equiflux-tr-result { padding: 8px 10px; border-radius: 8px; background: rgba(0,0,0,.2); white-space: pre-wrap; word-break: break-word; }
`,

    start() { this.stopToggle = quickToggle("TextReplace", "R", settings.store); },
    stop() { this.stopToggle?.(); },
    stopToggle: undefined as undefined | (() => void),

    onBeforeMessageSend(_, msg) {
        if (settings.store.active) onSend(msg);
    },

    onBeforeMessageEdit(_cid, _mid, msg) {
        if (settings.store.active) onSend(msg);
    },
});
