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
        });

        // Runs in the page's world before Fluxer's scripts, like the extension's document_start content script
        webFrame.executeJavaScript(fs.readFileSync(path.join(__dirname, "Equiflux.js"), "utf8"))
            .then(() => log("Injected Equiflux.js"), err => log("Equiflux.js threw:", err?.stack ?? err));
    } catch (err) {
        log("Preload failed:", err?.stack ?? err);
    }
}
