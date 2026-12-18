// Static (parse-only, never executed) extraction of Fluxer's rspack module factories from downloaded chunks.
import fs from "node:fs";
import path from "node:path";
import * as acorn from "acorn";

export function loadModules(dir) {
    const mods = new Map();
    for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith(".js")) continue;
        const src = fs.readFileSync(path.join(dir, f), "utf8");
        if (!src.includes("rspackChunkfluxer_app")) continue;
        let ast;
        try { ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "script" }); } catch { continue; }
        const visit = node => {
            if (!node || typeof node.type !== "string") return;
            if (node.type === "CallExpression" && node.callee.type === "MemberExpression" && node.callee.property.name === "push") {
                const arr = node.arguments[0];
                const obj = arr?.type === "ArrayExpression" ? arr.elements[1] : null;
                if (obj?.type === "ObjectExpression") {
                    for (const p of obj.properties) {
                        const id = p.key.type === "Literal" ? String(p.key.value) : p.key.name;
                        const code = p.method ? src.slice(p.start, p.end) : src.slice(p.value.start, p.value.end);
                        mods.set(id, { file: f, code });
                    }
                    return;
                }
            }
            for (const k in node) {
                const v = node[k];
                if (Array.isArray(v)) v.forEach(visit);
                else if (v && typeof v.type === "string") visit(v);
            }
        };
        visit(ast);
    }
    return mods;
}

if (process.argv[1]?.endsWith("fluxerModules.mjs")) {
    const [, , dir, needle, ctx = "300"] = process.argv;
    const mods = loadModules(dir);
    console.error(mods.size + " modules");
    for (const [id, { file, code }] of mods) {
        const i = code.indexOf(needle);
        if (i < 0) continue;
        console.log(`== ${id} (${file}, ${code.length} chars)\n` + code.slice(Math.max(0, i - +ctx), i + +ctx));
    }
}
