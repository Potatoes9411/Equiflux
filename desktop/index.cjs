/*
 * Equiflux desktop loader, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's main patcher. GPL-3.0-or-later
 *
 * Installed as the folder resources/app.asar, with Fluxer's real archive moved to resources/_app.asar
 * (the same layout Equicord uses for Discord). Electron runs this first; it prepares Electron,
 * then starts Fluxer's own archive unchanged.
 */
"use strict";

const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { app, ipcMain, net, protocol } = require("electron");
const crypto = require("node:crypto");

const fs = require("node:fs");
const LOG_FILE = path.join(__dirname, "equiflux.log");
try { fs.writeFileSync(LOG_FILE, ""); } catch { }
function log(...args) {
    const line = `[${new Date().toISOString()}] ${args.map(a => a instanceof Error ? a.stack : typeof a === "string" ? a : JSON.stringify(a)).join(" ")}\n`;
    try { fs.appendFileSync(LOG_FILE, line); } catch { }
    console.log("[Equiflux]", ...args);
}
process.on("uncaughtException", err => log("Uncaught exception", err));

log("Starting up, Electron", process.versions.electron);

// The installer puts a stub in resources/app.asar that sets this, and keeps Equiflux itself in
// %LOCALAPPDATA%\Equiflux so updates (ours and Fluxer's) don't wipe it. Dev installs copy everything into app.asar.
const resources = globalThis.__EQUIFLUX_RESOURCES ?? path.join(__dirname, "..");
const asarPath = path.join(resources, "_app.asar");
const fluxerPkg = require(path.join(asarPath, "package.json"));

// Fluxer resolves its files (preload, renderer, native modules) from the app path
app.setAppPath(asarPath);

// Let the patcher eval patched modules: add 'unsafe-eval' to script-src of Fluxer's own CSP, keep everything else
function allowEval(csp) {
    return csp.split(";").map(d => {
        const t = d.trim();
        return t.startsWith("script-src ") && !t.includes("'unsafe-eval'") ? `${t} 'unsafe-eval'` : t;
    }).join("; ");
}

function patchResponse(res) {
    try {
        const csp = res?.headers?.get("content-security-policy");
        if (!csp || !csp.includes("script-src") || res.status < 200 || res.status > 599) return res;
        const headers = new Headers(res.headers);
        headers.set("content-security-policy", allowEval(csp));
        return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    } catch (err) {
        log("Failed to patch CSP", err);
        return res;
    }
}

const originalHandle = protocol.handle;
protocol.handle = function (scheme, handler) {
    log("Wrapping protocol handler for", scheme);
    return originalHandle.call(this, scheme, async request => {
        const res = patchResponse(await handler(request));
        const csp = res?.headers?.get?.("content-security-policy");
        if (csp?.includes("script-src")) log("Served", request.url, "with", csp.match(/script-src[^;]*/)?.[0]);
        return res;
    });
};

// Our preload runs alongside Fluxer's and injects Equiflux into the page
const preloadPath = path.join(__dirname, "preload.cjs");
const patchedSessions = new WeakSet();
function addPreload(ses) {
    if (patchedSessions.has(ses)) return;
    patchedSessions.add(ses);
    try {
        ses.registerPreloadScript({ type: "frame", id: "equiflux", filePath: preloadPath });
        log("Registered preload on a session");
    } catch (err) {
        log("Failed to register preload", err);
    }
}
app.on("session-created", addPreload);
app.whenReady().then(() => addPreload(require("electron").session.defaultSession));

// Fetch bridge for plugins (Fluxer's CSP blocks most outside hosts). Allowlisted so pages can't use it as a proxy
const FETCH_ALLOWLIST = ["https://raw.githubusercontent.com/ClearURLs/Rules/", "https://sponsor.ajay.app/api/branding?"];
ipcMain.handle("equiflux:fetchJson", async (_e, url) => {
    if (typeof url !== "string" || !FETCH_ALLOWLIST.some(p => url.startsWith(p))) throw new Error("URL not allowed");
    const res = await net.fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
});

// Moyai: the real vine boom from Equicord's sound repo (Fluxer's CSP won't let the page load it). Exact URLs only.
const SOUND_ALLOWLIST = ["https://github.com/Equicord/Equibored/raw/main/sounds/moyai/moyai.mp3", "https://github.com/Equicord/Equibored/raw/main/sounds/moyai/moyai.wav"];
ipcMain.handle("equiflux:fetchSound", async (_e, url) => {
    if (!SOUND_ALLOWLIST.includes(url)) throw new Error("URL not allowed");
    const res = await net.fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
});

// MessageLogger: keep a copy of images from Fluxer's own servers so they still show after the message is deleted
const MEDIA_HOST = /(^|\.)(fluxer\.(app|com|media|gg)|fluxerusercontent\.com|fluxercdn\.com)$|^(i\.imgur\.com|files\.catbox\.moe)$/i;
ipcMain.handle("equiflux:fetchMedia", async (_e, url) => {
    const u = new URL(String(url));
    if (u.protocol !== "https:" || !MEDIA_HOST.test(u.hostname)) throw new Error("Host not allowed");
    const res = await net.fetch(u.href);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    let type = res.headers.get("content-type") || "";
    if (/^(text|application\/(json|javascript|xml))/i.test(type)) throw new Error("Not an image");
    if (!/^(image|video)\//.test(type)) type = "application/octet-stream";
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 10 * 1024 * 1024) throw new Error("Too big");
    return { bytes: new Uint8Array(buf), type };
});

// Holo: cut a hole in the window (Windows/Linux). Rects are 0..1 fractions of the window; empty list = whole window back.
ipcMain.handle("equiflux:windowHole", (e, rects) => {
    const { BrowserWindow } = require("electron");
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win || typeof win.setShape !== "function" || process.platform === "darwin") return false;
    const [w, h] = win.getContentSize();
    const full = [{ x: 0, y: 0, width: w, height: h }];
    if (!Array.isArray(rects) || !rects.length) { win.setShape(full); return true; }
    win.setShape(rects.slice(0, 4000).map(r => ({
        x: Math.max(0, Math.round(r.x * w)), y: Math.max(0, Math.round(r.y * h)),
        width: Math.max(0, Math.round(r.w * w)), height: Math.max(1, Math.round(r.h * h)),
    })).filter(r => r.width > 0));
    return true;
});

// Holo: a screenshot of what's behind the Fluxer window (hides Fluxer for a moment to take it). Returns a PNG data URL.
ipcMain.handle("equiflux:behindWindow", async e => {
    const { BrowserWindow, desktopCapturer, screen } = require("electron");
    const win = BrowserWindow.fromWebContents(e.sender);
    if (!win) return null;
    const b = win.getContentBounds();
    const disp = screen.getDisplayMatching(b);
    // Capture at about half resolution: plenty for the hole, and much faster to grab and encode
    const sf = (disp.scaleFactor || 1) * 0.5;
    // On Windows, exclude Fluxer from capture instead of hiding it, so nothing on screen changes
    const exclude = process.platform === "win32";
    const prev = win.getOpacity();
    if (exclude) win.setContentProtection(true); else win.setOpacity(0);
    try {
        await new Promise(r => setTimeout(r, exclude ? 40 : 90));
        const sources = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: Math.round(disp.size.width * sf), height: Math.round(disp.size.height * sf) } });
        const src = sources.find(s => s.display_id === String(disp.id)) ?? sources[0];
        if (!src) return null;
        const img = src.thumbnail.crop({
            x: Math.max(0, Math.round((b.x - disp.bounds.x) * sf)), y: Math.max(0, Math.round((b.y - disp.bounds.y) * sf)),
            width: Math.round(b.width * sf), height: Math.round(b.height * sf),
        });
        return "data:image/jpeg;base64," + img.toJPEG(80).toString("base64");
    } finally {
        if (exclude) win.setContentProtection(false); else win.setOpacity(prev || 1);
    }
});

// Translate: Google's free translate endpoint (Fluxer's CSP blocks it in the page). Only this host, only text.
// Changelog: the release list (version, date, notes) from GitHub
ipcMain.handle("equiflux:releases", async () => {
    if (!REPO.includes("/")) return [];
    const res = await net.fetch(`https://api.github.com/repos/${REPO}/releases?per_page=60`, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()).map(r => ({ tag: String(r.tag_name), name: String(r.name || r.tag_name), date: String(r.published_at || ""), body: String(r.body || ""), url: String(r.html_url) }));
});

ipcMain.handle("equiflux:translate", async (_e, text, to) => {
    text = String(text ?? "").slice(0, 5000);
    to = /^[a-zA-Z-]{2,10}$/.test(to) ? to : "en";
    if (!text.trim()) return { text: "", from: "" };
    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=auto&tl=" + encodeURIComponent(to) + "&q=" + encodeURIComponent(text);
    const res = await net.fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { text: (data?.[0] ?? []).map(p => p?.[0] ?? "").join(""), from: String(data?.[2] ?? "") };
});

// BigFileUpload: send a file to catbox.moe or litterbox (Fluxer's CSP blocks them in the page). Only those two hosts.
const UPLOAD_HOSTS = {
    catbox: { url: "https://catbox.moe/user/api.php", max: 200 * 1024 * 1024 },
    litterbox: { url: "https://litterbox.catbox.moe/resources/internals/api.php", max: 1024 * 1024 * 1024 },
};
ipcMain.handle("equiflux:uploadFile", async (_e, host, name, bytes, time) => {
    const target = UPLOAD_HOSTS[host];
    if (!target) throw new Error("Unknown host");
    if (!(bytes instanceof ArrayBuffer) && !ArrayBuffer.isView(bytes)) throw new Error("No file data");
    if (bytes.byteLength > target.max) throw new Error("File too big");
    const form = new FormData();
    form.append("reqtype", "fileupload");
    if (host === "litterbox") form.append("time", ["1h", "12h", "24h", "72h"].includes(time) ? time : "72h");
    form.append("fileToUpload", new Blob([bytes]), String(name).replace(/[\\/\r\n]/g, "_").slice(0, 200) || "file");
    const res = await net.fetch(target.url, { method: "POST", body: form });
    const text = (await res.text()).trim();
    if (!res.ok || !/^https:\/\/(files\.catbox\.moe|litter\.catbox\.moe)\//.test(text)) throw new Error(text.slice(0, 200) || `HTTP ${res.status}`);
    log(`Uploaded ${name} (${bytes.byteLength} bytes) to ${host}`);
    return text;
});

ipcMain.on("equiflux:log", (_e, ...args) => log("[renderer]", ...args));

// Settings live in a file next to Fluxer's own data, so they survive Fluxer being force closed
const SETTINGS_FILE = path.join(app.getPath("userData"), "equiflux-settings.json");
ipcMain.on("equiflux:getSettings", e => {
    try { e.returnValue = fs.readFileSync(SETTINGS_FILE, "utf8"); } catch { e.returnValue = null; }
});
ipcMain.handle("equiflux:setSettings", (_e, json) => {
    if (typeof json !== "string") return;
    const tmp = SETTINGS_FILE + ".tmp";
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, SETTINGS_FILE);
});

// ---- YouTube player fixes (plugin YouTubeFixes) ----
// The YouTube embed is a cross-origin frame the page can't touch, so the main process injects into it.
function ytSettings() {
    try {
        const p = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")).plugins?.YouTubeFixes;
        return p?.enabled ? p : null;
    } catch { return null; }
}
const YT_SCRIPT = opts => `(() => {
    if (window.__equifluxYt) return; window.__equifluxYt = 1;
    const o = ${JSON.stringify(opts)};
    const video = () => document.querySelector("video");
    let segments = null;
    const id = (location.pathname.match(/\\/embed\\/([\\w-]{11})/) || [])[1];
    if (o.sponsorBlock && id) fetch("https://sponsor.ajay.app/api/skipSegments?videoID=" + id + "&categories=" + encodeURIComponent(JSON.stringify(o.categories)))
        .then(r => r.ok ? r.json() : []).then(s => { segments = s.map(x => x.segment); }).catch(() => { segments = []; });
    setInterval(() => {
        const v = video();
        if (o.adSkip) {
            document.querySelectorAll(".ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button").forEach(b => b.click());
            if (v && document.querySelector(".ad-showing") && isFinite(v.duration)) { v.muted = true; v.currentTime = v.duration; }
        }
        if (v && segments) for (const [a, b] of segments) if (v.currentTime >= a && v.currentTime < b - 0.5) { v.currentTime = b; break; }
        if (o.fixBlocked && !window.__equifluxReloaded && document.querySelector(".ytp-error-content-wrap-subreason a[href*='watch?v=']")) {
            window.__equifluxReloaded = 1; location.reload();
        }
    }, 300);
})();`;
function hookYouTube(contents) {
    contents.on("frame-created", (_e, { frame }) => {
        frame?.on("dom-ready", () => {
            try {
                if (!/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(frame.url)) return;
                const s = ytSettings();
                if (!s) return;
                frame.executeJavaScript(YT_SCRIPT({
                    adSkip: s.adSkip !== false, sponsorBlock: s.sponsorBlock !== false, fixBlocked: s.fixBlocked !== false,
                    categories: ["sponsor", "selfpromo", "interaction", "intro", "outro"].filter(c => s["sb_" + c] !== false),
                })).catch(() => { });
            } catch { }
        });
    });
}
app.on("web-contents-created", (_e, contents) => hookYouTube(contents));
app.whenReady().then(() => {
    const { session } = require("electron");
    const ADS = ["*://*.doubleclick.net/*", "*://*.googlesyndication.com/*", "*://www.youtube.com/pagead/*", "*://www.youtube.com/api/stats/ads*", "*://www.youtube.com/ptracking*"];
    session.defaultSession.webRequest.onBeforeRequest({ urls: ADS }, (_d, cb) => cb({ cancel: ytSettings()?.adSkip !== false && !!ytSettings() }));
});

// ---- Auto-update ----
// A release has update.json ({ version, files: { name: sha256 } }) plus those files. New files are
// downloaded next to the old ones, checked against their hashes, then swapped in; they load on the next start.
const REPO = "__EQUIFLUX_REPO__";
const VERSION = "__EQUIFLUX_VERSION__";
const updateState = { status: "idle", current: VERSION, latest: null, error: null };

const newer = (a, b) => {
    const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
    for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
    return false;
};

async function getBytes(url) {
    const res = await net.fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return Buffer.from(await res.arrayBuffer());
}

async function checkForUpdate() {
    if (!REPO.includes("/")) return { ...updateState, status: "disabled" };
    if (updateState.status === "checking") return updateState;
    // Once an update is waiting, keep checking: a newer release replaces the one waiting for a restart
    const wasReady = updateState.status === "ready";
    const have = wasReady ? updateState.latest : VERSION;
    updateState.status = "checking";
    try {
        const manifest = JSON.parse((await getBytes(`https://github.com/${REPO}/releases/latest/download/update.json`)).toString());
        if (!newer(manifest.version, have)) {
            updateState.status = wasReady ? "ready" : "uptodate";
            if (!wasReady) updateState.latest = manifest.version;
            return updateState;
        }
        const files = Object.entries(manifest.files ?? {});
        if (!files.length || files.some(([name, hash]) => !/^[\w.-]+$/.test(name) || !/^[0-9a-f]{64}$/.test(hash)))
            throw new Error("update.json is malformed");

        const downloaded = [];
        for (const [name, hash] of files) {
            const data = await getBytes(`https://github.com/${REPO}/releases/download/v${manifest.version}/${name}`);
            if (crypto.createHash("sha256").update(data).digest("hex") !== hash) throw new Error(`${name} failed its checksum`);
            downloaded.push([name, data]);
        }
        // Everything downloaded and verified: now swap in
        for (const [name, data] of downloaded) fs.writeFileSync(path.join(__dirname, name + ".new"), data);
        for (const [name] of downloaded) fs.renameSync(path.join(__dirname, name + ".new"), path.join(__dirname, name));
        fs.writeFileSync(path.join(__dirname, "update_completed.txt"), manifest.version);
        updateState.status = "ready";
        updateState.latest = manifest.version;
        log(`Updated Equiflux ${VERSION} -> ${manifest.version}, applies on restart`);
    } catch (err) {
        if (wasReady) { updateState.status = "ready"; log("Update check failed", err); return updateState; }
        updateState.status = "error";
        updateState.error = String(err?.message ?? err);
        log("Update check failed", err);
    }
    return updateState;
}

function autoUpdateEnabled() {
    try { return JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")).autoUpdate !== false; } catch { return true; }
}
app.whenReady().then(() => setTimeout(() => { if (autoUpdateEnabled()) checkForUpdate(); }, 15_000));
// Every 5 minutes: one small request for update.json; files are only downloaded when there's a new version
setInterval(() => { if (autoUpdateEnabled()) checkForUpdate(); }, 5 * 60 * 1000).unref();
// Same shape as updateState (with repo), or the settings page thinks updates are off after a manual check
ipcMain.handle("equiflux:checkUpdate", async () => ({ ...(await checkForUpdate()), ...updateState, repo: REPO.includes("/") ? REPO : null }));
// One-time "just updated" notice: a marker file, read once then deleted
ipcMain.handle("equiflux:takeUpdatedMarker", () => {
    const f = path.join(__dirname, "update_completed.txt");
    try {
        const v = fs.readFileSync(f, "utf8").trim();
        fs.rmSync(f);
        return v === VERSION ? v : null;
    } catch { return null; }
});
ipcMain.handle("equiflux:updateState", () => ({ ...updateState, repo: REPO.includes("/") ? REPO : null }));
ipcMain.handle("equiflux:relaunch", () => { app.relaunch(); app.exit(0); });

// FakePlutonium "hardwareEncoding": ask Chromium to encode screen shares on the graphics card where it can.
// Runs before Fluxer's own startup, which merges its features into this list rather than replacing it.
try {
    const p = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8")).plugins?.FakePlutonium;
    if (p?.enabled && p.hardwareEncoding === true && process.platform === "win32") {
        const have = new Set(app.commandLine.getSwitchValue("enable-features").split(",").filter(Boolean));
        for (const f of ["MediaFoundationH264Encoding", "PlatformHEVCEncoderSupport", "WebRtcAV1HWEncode"]) have.add(f);
        app.commandLine.appendSwitch("enable-features", [...have].join(","));
        log("Hardware video encoding features on:", [...have].join(","));
    }
} catch { }

log("Loading Fluxer's app.asar");
import(pathToFileURL(path.join(asarPath, fluxerPkg.main)).href).catch(err => {
    log("Failed to load Fluxer", err);
    app.exit(1);
});
