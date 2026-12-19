/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { addSettingsListener, Settings } from "../../api/Settings";
import { removeStyle, setStyle } from "../../api/Styles";
import { toggleSettings } from "../../components/SettingsModal";
import uiCss from "../../components/settings.css";
import { initThemes } from "../../themes";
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

let bannerTimer: ReturnType<typeof setInterval> | undefined;
/** Sit just above the message box, centred on it; bottom of the window when there isn't one */
function placeBanner(bar: HTMLElement) {
    const box = document.querySelector('[role="textbox"][contenteditable="true"]')?.closest("form, [class*='channelTextArea'], [data-flx*='textarea']") as HTMLElement | null
        ?? (document.querySelector('[role="textbox"][contenteditable="true"]')?.parentElement as HTMLElement | null);
    const r = box?.getBoundingClientRect();
    if (r && r.width > 0) {
        bar.style.left = `${r.left + r.width / 2}px`;
        bar.style.bottom = `${window.innerHeight - r.top + 12}px`;
    } else {
        bar.style.left = "50%";
        bar.style.bottom = "24px";
    }
}

let updatePoll: ReturnType<typeof setInterval> | undefined;
let announced: string | false = false;
/** The loader downloads updates in the background; tell the user once one is waiting and let them restart */
function checkUpdateReady() {
    const native = (window as any).EquifluxNative;
    native?.updateState?.().then((s: any) => {
        if (s?.status !== "ready") return;
        if (announced) {
            // A newer version replaced the waiting one: update the text
            if (announced !== s.latest) {
                announced = s.latest;
                const span = document.querySelector("#equiflux-update-banner span");
                if (span) span.textContent = `Equiflux ${s.latest} is ready. Restart Fluxer to use it.`;
                document.querySelectorAll<HTMLElement>(".equiflux-update-icon").forEach(i => i.title = `Restart to update Equiflux to ${s.latest}`);
            }
            return;
        }
        announced = s.latest;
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
        placeBanner(bar);
        bannerTimer = setInterval(() => bar.isConnected ? placeBanner(bar) : clearInterval(bannerTimer), 500);
        showHeaderIcon(s.latest);
    });
}

// A purple icon in the top bar, next to search, like Fluxer's own "Reload to update"
let headerObserver: MutationObserver | null = null;
function showHeaderIcon(version: string) {
    const inject = () => {
        const anchor = document.querySelector('[data-flx="channel.channel-header.message-search-focus-wrapper"], [data-flx="channel.channel-header.search-compact-button"]');
        if (!anchor || anchor.parentElement?.querySelector(".equiflux-update-icon")) return;
        const b = document.createElement("button");
        b.className = "equiflux-update-icon";
        b.title = `Restart to update Equiflux to ${version}`;
        b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/></svg>`;
        b.onclick = () => (window as any).EquifluxNative.relaunch();
        anchor.after(b);
    };
    inject();
    headerObserver ??= new MutationObserver(inject);
    headerObserver.observe(document.body, { childList: true, subtree: true });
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
        initThemes();
        Equiflux.Api.Toasts.showToast("Equiflux loaded. Find it in Fluxer's settings, or press Ctrl+Shift+E.");
        (window as any).EquifluxNative?.takeUpdatedMarker?.().then((v: string | null) => {
            if (v) Equiflux.Api.Toasts.showToast(`Equiflux updated to ${v}.`);
        });
        updatePoll = setInterval(checkUpdateReady, 60_000);
        setTimeout(checkUpdateReady, 20_000);
        // "Check now" in settings: show the restart popup straight away
        window.addEventListener("equiflux-update-checked", checkUpdateReady);
        unlisten = addSettingsListener(path => {
            if (path === "quickCss" || path === "useQuickCss") applyQuickCss();
        });
    },

    stop() {
        window.removeEventListener("keydown", onKeyDown, true);
        unlisten?.();
        clearInterval(updatePoll);
        window.removeEventListener("equiflux-update-checked", checkUpdateReady);
        document.getElementById("equiflux-update-banner")?.remove();
        headerObserver?.disconnect();
        clearInterval(bannerTimer);
        document.querySelectorAll(".equiflux-update-icon").forEach(e => e.remove());
        removeStyle("quickcss");
    }
});
