/*
 * Equiflux desktop preload. Runs next to Fluxer's preload in every frame of the app.
 * GPL-3.0-or-later
 */
"use strict";

const { ipcRenderer: ipc } = require("electron");
const log = (...args) => { try { ipc.send("equiflux:log", ...args.map(String)); } catch { } };
log("Preload running in", location.href);

if (location.protocol === "fluxer-app:") {
    try {
        const { contextBridge, ipcRenderer, webFrame } = require("electron");
        const fs = require("node:fs");
        const path = require("node:path");

        contextBridge.exposeInMainWorld("EquifluxNative", {
            fetchJson: url => ipcRenderer.invoke("equiflux:fetchJson", url),
            log: (...args) => log(...args),
            getSettings: () => ipcRenderer.sendSync("equiflux:getSettings"),
            setSettings: json => ipcRenderer.invoke("equiflux:setSettings", json),
            checkUpdate: () => ipcRenderer.invoke("equiflux:checkUpdate"),
            updateState: () => ipcRenderer.invoke("equiflux:updateState"),
            takeUpdatedMarker: () => ipcRenderer.invoke("equiflux:takeUpdatedMarker"),
            uploadFile: (host, name, bytes, time) => ipcRenderer.invoke("equiflux:uploadFile", host, name, bytes, time),
            relaunch: () => ipcRenderer.invoke("equiflux:relaunch"),
            fetchSound: url => ipcRenderer.invoke("equiflux:fetchSound", url),
            behindWindow: () => ipcRenderer.invoke("equiflux:behindWindow"),
            windowHole: rects => ipcRenderer.invoke("equiflux:windowHole", rects),
            fetchMedia: url => ipcRenderer.invoke("equiflux:fetchMedia", url),
            releases: () => ipcRenderer.invoke("equiflux:releases"),
            translate: (text, to) => ipcRenderer.invoke("equiflux:translate", text, to),
            // Theme images that ship next to Equiflux.js, as data: URLs (Fluxer's CSP allows data: images)
            readAsset: name => {
                if (typeof name !== "string" || !/^theme-[\w-]+\.(png|jpe?g|webp)$/.test(name)) return null;
                try {
                    const type = name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg";
                    return `data:${type};base64,` + fs.readFileSync(path.join(__dirname, name)).toString("base64");
                } catch { return null; }
            },
        });

        // Runs in the page's world before Fluxer's scripts, like the extension's document_start content script
        webFrame.executeJavaScript(fs.readFileSync(path.join(__dirname, "Equiflux.js"), "utf8"))
            .then(() => log("Injected Equiflux.js"), err => log("Equiflux.js threw:", err?.stack ?? err));
    } catch (err) {
        log("Preload failed:", err?.stack ?? err);
    }
}
