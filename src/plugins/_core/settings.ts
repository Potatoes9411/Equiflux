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

let updatePoll: ReturnType<typeof setInterval> | undefined;
let announced = false;
/** The loader downloads updates in the background; tell the user once one is waiting and let them restart */
function checkUpdateReady() {
    const native = (window as any).EquifluxNative;
    native?.updateState?.().then((s: any) => {
        if (announced || s?.status !== "ready") return;
        announced = true;
        const bar = document.createElement("div");
        bar.id = "equiflux-update-banner";
        bar.innerHTML = `<span></span><button data-act="restart">Restart now</button><button data-act="later">Later</button>`;
        bar.querySelector("span")!.textContent = `Equiflux ${s.latest} is ready. Restart Fluxer to use it.`;
        bar.addEventListener("click", e => {
            const act = (e.target as HTMLElement).dataset.act;
            if (act === "restart") native.relaunch();
            if (act) bar.remove();
        });
        document.body.append(bar);
    });
}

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
        updatePoll = setInterval(checkUpdateReady, 60_000);
        setTimeout(checkUpdateReady, 20_000);
        unlisten = addSettingsListener(path => {
            if (path === "quickCss" || path === "useQuickCss") applyQuickCss();
        });
    },

    stop() {
        window.removeEventListener("keydown", onKeyDown, true);
        unlisten?.();
        clearInterval(updatePoll);
        document.getElementById("equiflux-update-banner")?.remove();
        removeStyle("quickcss");
    }
});
