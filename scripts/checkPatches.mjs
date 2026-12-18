// Applies every plugin patch to a downloaded copy of Fluxer's bundle WITHOUT executing it:
// modules are extracted by parsing, patches applied as text, and the result is parsed again to catch syntax errors.
// Usage: node scripts/checkPatches.mjs <dir with Fluxer's assets/*.js>
import esbuild from "esbuild";
import * as acorn from "acorn";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadModules } from "./fluxerModules.mjs";

const dir = process.argv[2];
if (!dir) { console.error("usage: node scripts/checkPatches.mjs <chunks dir>"); process.exit(2); }

const entry = `
export { default as plugins } from "./src/plugins/index.ts";
export { canonicalizeMatch, canonicalizeReplace, wrapFactorySource } from "./src/utils/patches.ts";
`;
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "equiflux-")), "patches.mjs");
await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts" },
    outfile: tmp, bundle: true, format: "esm", platform: "node", logLevel: "error",
    loader: { ".css": "text" }, jsxFactory: "React.createElement",
    define: { IS_DEV: "false", IS_EXTENSION: "true", VERSION: '"check"' },
});

// Minimal browser stubs so the plugin modules can be imported (nothing here touches Fluxer's code)
const noop = () => { };
globalThis.window = { localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop, location: { origin: "" } };
globalThis.document = { addEventListener: noop, removeEventListener: noop };
const { plugins, canonicalizeMatch, canonicalizeReplace, wrapFactorySource } = await import(pathToFileURL(tmp).href);

const mods = loadModules(dir);
console.log(`Loaded ${mods.size} Fluxer modules\n`);

let failures = 0;
const applied = new Map();
for (const plugin of Object.values(plugins)) {
    for (const patch of plugin.patches ?? []) {
        const find = canonicalizeMatch(patch.find);
        const matches = [...mods].filter(([, m]) => typeof find === "string" ? m.code.includes(find) : find.test(m.code));
        const label = `${plugin.name}: find ${JSON.stringify(String(patch.find))}`;
        if (matches.length !== 1 && !patch.all) {
            console.log(`FAIL ${label}: matched ${matches.length} modules (${matches.map(([id]) => id).join(", ")})`);
            failures++;
            continue;
        }
        for (const [id, { code }] of matches) {
            let patched = wrapFactorySource(code);
            // Patches stack on the same module, like at runtime
            if (applied.has(id)) patched = applied.get(id);
            for (const r of [patch.replacement].flat()) {
                const match = canonicalizeMatch(r.match);
                const next = patched.replace(match, canonicalizeReplace(r.replace, plugin.name));
                if (next === patched) {
                    console.log(`FAIL ${label} in module ${id}: replacement ${match} had no effect`);
                    failures++;
                    continue;
                }
                const at = patched.search(match);
                const delta = next.length - patched.length;
                const end = at + (patched.match(match)?.[0].length ?? 0);
                console.log(`ok   ${label} in module ${id}\n       ${next.slice(Math.max(0, at - 40), end + delta + 40)}`);
                patched = next;
            }
            try {
                // Each patch is compiled on its own at runtime, so it must parse on its own
                acorn.parse(patched, { ecmaVersion: "latest", sourceType: "script" });
                applied.set(id, patched);
            } catch (err) {
                console.log(`FAIL ${label} in module ${id}: patched code doesn't parse: ${err.message}`);
                failures++;
            }
        }
    }
}

console.log(failures ? `\n${failures} problem(s)` : "\nAll patches apply cleanly");
process.exit(failures ? 1 : 0);
