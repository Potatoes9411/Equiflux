// Builds the release: dist/release/Equiflux-Setup.zip (double-click installer) plus the files and
// update.json that installed copies download to update themselves. Upload everything in dist/release
// to a GitHub release tagged v<version>.
import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
if (!pkg.equiflux?.repo) console.warn("Warning: package.json equiflux.repo isn't set, so this build won't auto-update.");

execSync("node scripts/build.mjs", { stdio: "inherit" });

const out = "dist/release";
const stage = "dist/setup/Equiflux";
fs.rmSync(out, { recursive: true, force: true });
fs.rmSync("dist/setup", { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(stage, { recursive: true });

const updateFiles = ["Equiflux.js", "index.cjs", "preload.cjs"];
const files = {};
for (const f of updateFiles) {
    fs.copyFileSync(path.join("dist/desktop", f), path.join(out, f));
    fs.copyFileSync(path.join("dist/desktop", f), path.join(stage, f));
}
// Theme images: shipped as their own files so Equiflux.js stays small; the updater fetches them like the rest
const themeAssets = fs.readdirSync("themes").filter(f => /^theme-[\w-]+\.(png|jpe?g|webp)$/.test(f));
for (const f of themeAssets) {
    fs.copyFileSync(path.join("themes", f), path.join(out, f));
    fs.copyFileSync(path.join("themes", f), path.join(stage, f));
    updateFiles.push(f);
}
fs.copyFileSync("installer/install.ps1", path.join(out, "install.ps1"));
// Linux: install-linux.sh, run with `curl -fsSL .../releases/latest/download/install-linux.sh | bash`
fs.writeFileSync(path.join(out, "install-linux.sh"), fs.readFileSync("installer/install-linux.sh", "utf8").replace(/\r\n/g, "\n"));
fs.copyFileSync("installer/install.ps1", path.join(stage, "install.ps1"));
fs.copyFileSync("LICENSE", path.join(stage, "LICENSE"));

for (const f of [...updateFiles, "install.ps1", "install-linux.sh"])
    files[f] = crypto.createHash("sha256").update(fs.readFileSync(path.join(out, f))).digest("hex");
fs.writeFileSync(path.join(out, "update.json"), JSON.stringify({ version: pkg.version, files }, null, 2));

// Equiflux-Setup.exe: the graphical installer, with the files above embedded as payload.zip.
// Compiled with the .NET Framework compiler every Windows has, so the exe needs nothing installed to run.
const payload = path.resolve("dist/setup/payload.zip");
const tar = process.platform === "win32" ? `"${process.env.SystemRoot}\\System32\\tar.exe"` : "bsdtar";
execSync(`${tar} -a -c -f "${payload}" *`, { cwd: stage, stdio: "inherit" });

const fw = `${process.env.SystemRoot}\\Microsoft.NET\\Framework64\\v4.0.30319`;
fs.writeFileSync("dist/setup/Version.cs", `namespace EquifluxSetup { static partial class Program { public const string Version = "${pkg.version}"; } }`);
const refs = ["WPF\\PresentationFramework.dll", "WPF\\PresentationCore.dll", "WPF\\WindowsBase.dll", "System.Xaml.dll",
    "System.IO.Compression.dll", "System.IO.Compression.FileSystem.dll", "System.Web.Extensions.dll"].map(r => `/r:"${fw}\\${r}"`).join(" ");
execSync(`"${fw}\\csc.exe" /nologo /optimize+ /target:winexe /out:"${path.resolve(out, "Equiflux-Setup.exe")}" ` +
    `/win32manifest:installer\\setup\\app.manifest /resource:"${payload}",payload.zip ${refs} installer\\setup\\Setup.cs dist\\setup\\Version.cs`, { stdio: "inherit" });

console.log(`Release ${pkg.version} ready in ${out}. Upload all of it to a GitHub release tagged v${pkg.version}.`);
