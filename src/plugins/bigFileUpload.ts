/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Equicord's BigFileUpload. SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Files over Fluxer's upload limit are uploaded to catbox.moe or litterbox instead,
 * and the link is added to your message box.
 */

import { definePluginSettings } from "../api/Settings";
import { showToast } from "../api/Toasts";
import { Logger } from "../utils/Logger";
import definePlugin, { Devs, OptionType } from "../utils/types";

const logger = new Logger("BigFileUpload");

const settings = definePluginSettings({
    host: {
        description: "Where big files go",
        type: OptionType.SELECT,
        options: [
            { label: "catbox.moe (permanent, up to 200 MB)", value: "catbox", default: true },
            { label: "litterbox (temporary, up to 1 GB)", value: "litterbox" },
        ],
    },
    litterboxTime: {
        description: "How long litterbox keeps files",
        type: OptionType.SELECT,
        options: [
            { label: "1 hour", value: "1h" },
            { label: "12 hours", value: "12h" },
            { label: "1 day", value: "24h" },
            { label: "3 days", value: "72h", default: true },
        ],
    },
});

const LIMITS = { catbox: 200 * 1024 * 1024, litterbox: 1024 * 1024 * 1024 };

function insertIntoComposer(text: string) {
    const editor = document.querySelector<HTMLElement>('[data-lexical-editor="true"][contenteditable="true"]');
    if (editor) {
        editor.focus();
        const data = new DataTransfer();
        data.setData("text/plain", text);
        const handled = !editor.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
        if (handled) return true;
    }
    navigator.clipboard.writeText(text).catch(() => { });
    return false;
}

async function upload(file: File) {
    const host = (settings.store.host ?? "catbox") as keyof typeof LIMITS;
    const native = (window as any).EquifluxNative;
    if (!native?.uploadFile) {
        showToast("BigFileUpload needs the Equiflux desktop app.");
        return;
    }
    if (file.size > LIMITS[host]) {
        showToast(`${file.name} is too big for ${host} too (${Math.round(LIMITS[host] / 1048576)} MB max).`);
        return;
    }
    showToast(`Uploading ${file.name} to ${host}...`);
    try {
        const url: string = await native.uploadFile(host, file.name, await file.arrayBuffer(), settings.store.litterboxTime ?? "72h");
        if (insertIntoComposer(url + " ")) showToast(`Uploaded ${file.name}. The link is in your message box.`);
        else showToast(`Uploaded ${file.name}. Link copied to your clipboard.`);
    } catch (err) {
        logger.error("Upload failed", err);
        showToast(`Couldn't upload ${file.name}: ${(err as Error)?.message ?? err}`);
    }
}

export default definePlugin({
    name: "BigFileUpload",
    description: "Files over Fluxer's size limit are uploaded to catbox.moe or litterbox, and the link goes in your message.",
    authors: [Devs.Equiflux],
    tags: ["Chat", "Utility"],
    settings,

    patches: [{
        // countOversizedAttachments(files): take the oversized files out of the upload and handle them here
        find: "Failed to refresh the attachment size limit",
        replacement: {
            match: /async function\((\i)\)\{(?=if\(0===(\i)\(\1\)\)return 0;)/,
            replace: "async function($1){if($self.divert($1,f=>$2([f])>0))return 0;",
        },
    }],

    /** Returns true when no oversized files are left in the upload */
    divert(files: File[], isTooBig: (f: File) => boolean) {
        if (!this.started || !Array.isArray(files)) return false;
        const big = files.filter(isTooBig);
        if (!big.length) return false;
        for (const f of big) files.splice(files.indexOf(f), 1);
        for (const f of big) upload(f);
        return true;
    },
});
