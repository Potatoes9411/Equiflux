// Installs or removes Equiflux in the Fluxer desktop app.
// usage: node scripts/desktop.mjs install|uninstall [path to Fluxer's resources folder]
//
// Same layout Equicord uses for Discord: Fluxer's archive is moved to resources/_app.asar
// (and app.asar.unpacked to _app.asar.unpacked), and a folder named app.asar holds our loader.
// Fluxer's files are moved, never edited. Uninstalling moves them back.
// Fluxer must be fully closed, because Windows locks app.asar while it runs.
import * as asar from "@electron/asar";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [action, custom] = process.argv.slice(2);

function findResources() {
    if (custom) return custom;
    const candidates = {
        win32: [path.join(process.env.LOCALAPPDATA ?? "", "fluxer_desktop", "current", "resources")],
        darwin: ["/Applications/Fluxer.app/Contents/Resources", path.join(os.homedir(), "Applications/Fluxer.app/Contents/Resources")],
        linux: ["/opt/Fluxer/resources", "/usr/lib/fluxer/resources", "/usr/share/fluxer/resources"],
    }[process.platform] ?? [];
    return candidates.find(p => fs.existsSync(path.join(p, "app.asar")));
}

function fluxerIsRunning() {
    try {
        if (process.platform === "win32") return execSync('tasklist /FI "IMAGENAME eq Fluxer.exe" /NH').toString().includes("Fluxer.exe");
        execSync("pgrep -x Fluxer", { stdio: "ignore" });
        return true;
    } catch {
        return false;
    }
}

const resources = findResources();
if (!resources) {
    console.error("Couldn't find Fluxer's resources folder (the one with app.asar). Pass it as the second argument.");
    process.exit(1);
}

const appAsar = path.join(resources, "app.asar");
const realAsar = path.join(resources, "_app.asar");
const unpacked = path.join(resources, "app.asar.unpacked");
const realUnpacked = path.join(resources, "_app.asar.unpacked");
const marker = path.join(appAsar, ".equiflux");
const oldLoader = path.join(resources, "app"); // left by an earlier Equiflux version
const isInstalled = () => fs.existsSync(marker);

if (fluxerIsRunning()) {
    console.error("Fluxer is running. Quit it completely (right-click the tray icon, Quit) and run this again.");
    process.exit(1);
}

if (fs.existsSync(path.join(oldLoader, ".equiflux"))) fs.rmSync(oldLoader, { recursive: true, force: true });

if (action === "uninstall") {
    if (!isInstalled()) {
        console.log("Equiflux isn't installed.");
        process.exit(0);
    }
    fs.rmSync(appAsar, { recursive: true, force: true });
    fs.renameSync(realAsar, appAsar);
    if (fs.existsSync(realUnpacked)) fs.renameSync(realUnpacked, unpacked);
    console.log("Removed Equiflux and restored Fluxer's files.");
} else if (action === "install") {
    const src = "dist/desktop";
    if (!fs.existsSync(path.join(src, "Equiflux.js"))) {
        console.error("Build first: npm run build");
        process.exit(1);
    }

    if (!isInstalled()) {
        if (!fs.statSync(appAsar).isFile()) {
            console.error(`${appAsar} isn't Fluxer's archive and wasn't made by Equiflux, not touching it.`);
            process.exit(1);
        }
        if (fs.existsSync(realAsar)) {
            console.error(`${realAsar} already exists. Another mod may be installed; remove it first.`);
            process.exit(1);
        }
        fs.renameSync(appAsar, realAsar);
        if (fs.existsSync(unpacked)) fs.renameSync(unpacked, realUnpacked);
        fs.mkdirSync(appAsar);
    }

    const fluxerPkg = JSON.parse(asar.extractFile(realAsar, "package.json").toString());
    for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(appAsar, f));
    // Same name/version as Fluxer's so Electron keeps using Fluxer's data folder
    fs.writeFileSync(path.join(appAsar, "package.json"), JSON.stringify({ ...fluxerPkg, main: "index.cjs" }, null, 2));
    fs.writeFileSync(marker, "Installed by Equiflux. Run `npm run uninstall:desktop` to restore Fluxer.\n");
    console.log(`Installed Equiflux into ${appAsar}. Start Fluxer.`);
    console.log("Fluxer updates replace these files, so run this again after an update.");
} else {
    console.error("usage: node scripts/desktop.mjs install|uninstall [resources folder]");
    process.exit(2);
}
