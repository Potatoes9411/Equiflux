/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { addSettingsListener, Settings } from "../../api/Settings";
import { removeStyle, setStyle } from "../../api/Styles";
import { toggleSettings } from "../../components/SettingsModal";
import uiCss from "../../components/settings.css";
import definePlugin, { Devs } from "../../utils/types";

function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === "KeyE") {
        e.preventDefault();
        e.stopPropagation();
        toggleSettings();
    }
}

function applyQuickCss() {
    if (Settings.useQuickCss && Settings.quickCss) setStyle("quickcss", Settings.quickCss);
    else removeStyle("quickcss");
}

let unlisten: (() => void) | undefined;

export default definePlugin({
    name: "Settings",
    description: "Adds the Equiflux settings window (Ctrl+Shift+E) and QuickCSS.",
    authors: [Devs.Equiflux],
    required: true,
    css: uiCss,

    start() {
        window.addEventListener("keydown", onKeyDown, true);
        applyQuickCss();
        Equiflux.Api.Toasts.showToast("Equiflux loaded. Find it in Fluxer's settings, or press Ctrl+Shift+E.");
        (window as any).EquifluxNative?.takeUpdatedMarker?.().then((v: string | null) => {
            if (v) Equiflux.Api.Toasts.showToast(`Equiflux updated to ${v}.`);
        });
        unlisten = addSettingsListener(path => {
            if (path === "quickCss" || path === "useQuickCss") applyQuickCss();
        });
    },

    stop() {
        window.removeEventListener("keydown", onKeyDown, true);
        unlisten?.();
        removeStyle("quickcss");
    }
});
