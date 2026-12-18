const { loadModules } = await import("./fluxerModules.mjs");
const [needle, ...keys] = process.argv.slice(2);
const m = loadModules("../live/chunks");
for (const [id, { code }] of m) if (code.includes(needle)) {
    console.log("== " + id + " " + code.length);
    for (const k of keys) { let i = -1; while ((i = code.indexOf(k, i + 1)) >= 0) console.log("### " + k + "\n" + code.slice(Math.max(0, i - 350), i + 250) + "\n"); }
}
