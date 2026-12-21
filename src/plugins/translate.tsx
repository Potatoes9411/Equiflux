/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's Translate. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Menu } from "../api/ContextMenu";
import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import { openModal } from "../components/Modal";
import definePlugin, { OptionType } from "../utils/types";
import { React } from "../webpack/common";

const settings = definePluginSettings({
    receivedLanguage: { type: OptionType.STRING, description: "Translate messages you read into this language (a code like en, fr, es, pt, de, ru, ja)", default: "en" },
    sentLanguage: { type: OptionType.STRING, description: "Language to translate your own messages into when auto-translate is on", default: "en" },
    autoTranslate: { type: OptionType.BOOLEAN, description: "Translate every message you send before it goes out. Alt+Shift+T switches this on or off.", default: false },
});

const native = () => (window as any).EquifluxNative;

async function translate(text: string, to: string): Promise<{ text: string; from: string; }> {
    if (!native()?.translate) throw new Error("Translate needs the Equiflux desktop loader.");
    return native().translate(text, to || "en");
}

function show(original: string, result: { text: string; from: string; }, to: string) {
    openModal(`Translated from ${result.from || "?"} to ${to}`, () => (
        <div style={{ display: "grid", gap: 12, userSelect: "text" }}>
            <div style={{ fontSize: 16, whiteSpace: "pre-wrap" }}>{result.text}</div>
            <div style={{ opacity: .6, whiteSpace: "pre-wrap" }}>{original}</div>
            <button className="equiflux-button" style={{ justifySelf: "start" }} onClick={() => navigator.clipboard.writeText(result.text).then(() => showToast("Copied translation.", "success"))}>Copy translation</button>
        </div>
    ), { width: 560 });
}

function onKey(e: KeyboardEvent) {
    if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || e.code !== "KeyT") return;
    e.preventDefault();
    settings.store.autoTranslate = !settings.store.autoTranslate;
    showToast(`Auto-translate ${settings.store.autoTranslate ? `on (to ${settings.store.sentLanguage})` : "off"}`, settings.store.autoTranslate ? "success" : "info");
}

export default definePlugin({
    name: "Translate",
    description: "Right-click a message to translate it, or auto-translate what you send. Text is sent to Google Translate.",
    tags: ["Chat", "Utility"],
    authors: [{ name: "Ven" }, { name: "Potatoes9411" }],
    dependencies: ["ContextMenuAPI", "MessageEventsAPI"],
    settings,

    contextMenus: {
        message: ({ message }) => message?.content && (
            <Menu.MenuItem key="equiflux-translate" label="Translate" onSelect={async () => {
                const to = settings.store.receivedLanguage || "en";
                try { show(message.content, await translate(message.content, to), to); }
                catch (e: any) { showToast(`Couldn't translate: ${e?.message ?? e}`, "error"); }
            }} />
        ),
    },

    async onBeforeMessageSend(_, msg) {
        if (!settings.store.autoTranslate || !msg.content.trim()) return;
        try { msg.content = (await translate(msg.content, settings.store.sentLanguage)).text || msg.content; }
        catch (e: any) { showToast(`Couldn't translate, sent as written: ${e?.message ?? e}`, "error"); }
    },

    start() { window.addEventListener("keydown", onKey, true); },
    stop() { window.removeEventListener("keydown", onKey, true); },
});
