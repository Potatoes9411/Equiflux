import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

const watch = process.argv.includes("--watch");
const dev = watch || process.argv.includes("--dev");
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const out = "dist/extension";

fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync("browser")) fs.copyFileSync(path.join("browser", f), path.join(out, f));

const manifest = JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8"));
manifest.version = pkg.version;
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 4));

const options = {
    entryPoints: ["src/index.ts"],
    outfile: path.join(out, "Equiflux.js"),
    bundle: true,
    format: "iife",
    globalName: "Equiflux",
    target: ["chrome111", "firefox128"],
    loader: { ".css": "text" },
    jsxFactory: "React.createElement",
    jsxFragment: "React.Fragment",
    minify: !dev,
    keepNames: true,
    sourcemap: dev ? "inline" : false,
    legalComments: "inline",
    banner: { js: `// Equiflux ${pkg.version}, a port of Equicord (https://github.com/Equicord/Equicord) to Fluxer. GPL-3.0-or-later` },
    define: {
        IS_DEV: String(dev),
        IS_EXTENSION: "true",
        VERSION: JSON.stringify(pkg.version),
    },
    logLevel: "info",
};

const desktopOut = "dist/desktop";
fs.mkdirSync(desktopOut, { recursive: true });
const repo = pkg.equiflux?.repo ?? "";
for (const f of fs.readdirSync("desktop")) {
    const text = fs.readFileSync(path.join("desktop", f), "utf8")
        .replaceAll("__EQUIFLUX_REPO__", repo)
        .replaceAll("__EQUIFLUX_VERSION__", pkg.version);
    fs.writeFileSync(path.join(desktopOut, f), text);
}
const desktopOptions = {
    ...options,
    outfile: path.join(desktopOut, "Equiflux.js"),
    define: { ...options.define, IS_EXTENSION: "false" },
};

if (watch) {
    for (const o of [options, desktopOptions]) await (await esbuild.context(o)).watch();
} else {
    await Promise.all([esbuild.build(options), esbuild.build(desktopOptions)]);
}
