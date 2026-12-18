// End-to-end test of the patcher against a synthetic runtime shaped like Fluxer's Rspack output
// (u.m=n; u.p=...; chunk global rspackChunkfluxer_app; method-shorthand factories; mangled exports).
import esbuild from "esbuild";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const entry = `
import { patches } from "./src/webpack/patchWebpack.ts";
export * as Webpack from "./src/webpack/webpack.ts";
import { canonicalizeMatch, canonicalizeReplacement } from "./src/utils/patches.ts";
export function addPatch(p) {
    p.find = canonicalizeMatch(p.find);
    p.replacement = [p.replacement].flat().map(r => (canonicalizeReplacement(r, p.plugin), r));
    patches.push(p);
}
export { patches };
`;
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "equiflux-test-")), "t.mjs");
await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts" },
    outfile: tmp, bundle: true, format: "esm", platform: "node", logLevel: "error",
    define: { IS_DEV: "false", IS_EXTENSION: "true", VERSION: '"test"' },
});
const noop = () => { };
globalThis.window = globalThis;
globalThis.document = { addEventListener: noop };

const { Webpack, addPatch, patches } = await import(pathToFileURL(tmp).href);

globalThis.Equiflux = { Plugins: { plugins: { TestPlugin: { suppress: () => "patched!" } } } };
addPatch({
    plugin: "TestPlugin",
    find: "Failed to send typing indicator",
    replacement: { match: /async postTyping\((\i)\)\{/, replace: "$&return $self.suppress($1);" }
});

// Runtime chunk, trimmed from Fluxer's real runtime structure
const runtime = `(()=>{"use strict";var c,n={},i={};function u(s){var e=i[s];if(void 0!==e)return e.exports;var H=i[s]={exports:{}};return n[s].call(H.exports,H,H.exports,u),H.exports}
u.m=n,u.o=(s,e)=>Object.prototype.hasOwnProperty.call(s,e),u.d=(s,e)=>{for(var H in e)u.o(e,H)&&!u.o(s,H)&&Object.defineProperty(s,H,{enumerable:!0,get:e[H]})};
u.p="https://fluxerstatic.com/";var f={1:0};
var S=(s,e)=>{var H,[r,a,x]=e,c=0;if(r.some(s=>0!==f[s])){for(H in a)u.o(a,H)&&(u.m[H]=a[H]);if(x)x(u)}for(s&&s(e);c<r.length;c++)f[r[c]]=0};
(c=globalThis.rspackChunkfluxer_app||=[]).forEach(S.bind(null,0)),c.push=S.bind(null,c.push.bind(c));globalThis.__req=u})();`;

const chunk = `"use strict";(globalThis.rspackChunkfluxer_app||=[]).push([[2],{
100(e,t,n){n.d(t,{A:()=>r});let r=new class{users={1:{id:"1"}};getUser(e){return this.users[e]}getUserByTag(e){}getCurrentUser(){return this.users[1]}}},
200(e,t,n){n.d(t,{Xq:()=>a});let s=n(100);class a{async postTyping(e){console.error(\`Failed to send typing indicator to channel \${e}\`);return "original"}}},
300(e,t,n){e.exports={useState(){},useEffect(){},createElement(){}}}
},e=>{e(100)}]);`;

vm.runInThisContext(runtime, { filename: "https://fluxerstatic.com/assets/915cd8128c9c291c.js" });
vm.runInThisContext(chunk, { filename: "https://fluxerstatic.com/assets/deac1e47f9abcb17.js" });

// The runtime was detected and the main require captured
assert.equal(Webpack.wreq, globalThis.__req, "main Rspack require should be captured");

// Module 100 ran on chunk load: it's in our own cache, and store finders work on it
const UserStore = Webpack.findStore("getUserByTag", "getCurrentUser");
assert.equal(UserStore?.getCurrentUser().id, "1", "findStore should find the MobX-style store singleton");

// waitFor fires for modules loaded later
let found = null;
Webpack.waitFor(Webpack.filters.byProps("useState", "createElement"), m => found = m);
const React = globalThis.__req(300);
assert.equal(found, React, "waitFor should fire when the module loads");

// Patch applied to module 200 when it runs, mangled export found by code
const { TypingSender } = Webpack.mapMangledModule("Failed to send typing indicator", { TypingSender: Webpack.filters.byCode("postTyping") });
assert.ok(TypingSender, "mapMangledModule should map the mangled export");
assert.equal(await new TypingSender().postTyping("123"), "patched!", "patch should replace the method body");
assert.equal(patches.length, 0, "applied patch should be consumed");

// Finders still see original (unpatched) source through toString
const ids = Object.keys(Webpack.search("Failed to send typing indicator"));
assert.deepEqual(ids, ["200"]);
assert.ok(!String(globalThis.__req.m[200]).includes("$self"), "toString should not leak patched code");

console.log("runtime test passed");
