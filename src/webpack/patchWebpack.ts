/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord's patchWebpack.ts. Copyright (c) 2024 Vendicated, Nuckyz, and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Fluxer is built with Rspack, which emits the same runtime shape as Webpack 5
 * (`u.m = moduleFactories`, `u.d`, `u.p`, chunk global `rspackChunkfluxer_app`).
 * Differences from Discord that this file handles:
 *  - the bundle path is an absolute CDN URL (https://fluxerstatic.com/) or the desktop app's local protocol, not "/assets/"
 *  - the runtime has no module cache (`wreq.c`), so we fill our own `cache` as factories run
 *  - factories are object methods (`123(e,t,n){...}`), handled by wrapFactorySource
 */

import { Logger } from "../utils/Logger";
import { wrapFactorySource } from "../utils/patches";
import type { Patch, PatchReplacement } from "../utils/types";
import { _initWebpack, cache, factoryListeners, moduleListeners, waitForSubscriptions, WebpackRequire, wreq } from "./webpack";

type AnyModuleFactory = ((module: any, exports: any, require: WebpackRequire) => void) & Record<PropertyKey, any>;

export const patches = [] as Patch[];

export const SYM_ORIGINAL_MODULE_FACTORIES = Symbol("EquifluxPatcher.originalModuleFactories");
export const SYM_ORIGINAL_FACTORY = Symbol("EquifluxPatcher.originalFactory");
export const SYM_PATCHED_SOURCE = Symbol("EquifluxPatcher.patchedSource");
export const SYM_PATCHED_BY = Symbol("EquifluxPatcher.patchedBy");
export const allWebpackInstances = new Set<WebpackRequire>();

const logger = new Logger("WebpackPatcher", "#8caaee");

/** Source of every patched factory, for debugging: Equiflux.Webpack.getPatchedSource(id) */
export const patchedSources = new Map<PropertyKey, { source: string; by: Set<string>; }>();

const define: typeof Reflect.defineProperty = (target, p, attributes) => {
    if (Object.hasOwn(attributes, "value")) attributes.writable = true;
    return Reflect.defineProperty(target, p, { configurable: true, enumerable: true, ...attributes });
};

/** The file name of the chunk running the current stack, if any */
const CHUNK_FILE_RE = /\/assets\/([\w.-]+?\.js)/;

// Rspack assigns `require.m = moduleFactories` in the runtime chunk. `require` is a plain function,
// so defining a setter on Function.prototype lets us intercept the module factories object before any module runs.
define(Function.prototype, "m", {
    enumerable: false,

    set(this: WebpackRequire, originalModules: WebpackRequire["m"]) {
        define(this, "m", { value: originalModules });

        const { stack } = new Error();
        // Only consider Rspack runtimes loaded from Fluxer's chunks (web CDN or desktop local protocol),
        // and skip bundled libs / other extensions which also use Webpack-like runtimes.
        if (!stack || !CHUNK_FILE_RE.test(stack) || !String(this).includes("exports:{}")) return;

        const fileName = stack.match(CHUNK_FILE_RE)?.[1];

        // Only runtimes with chunk loading set the bundle path. When it's set, this is Fluxer's main runtime.
        define(this, "p", {
            enumerable: false,
            set(this: WebpackRequire, bundlePath: string) {
                define(this, "p", { value: bundlePath });
                clearTimeout(bundlePathTimeout);

                if (wreq == null) {
                    logger.info(`Main Rspack instance found in ${fileName} (bundle path ${bundlePath}), initializing internal references`);
                    _initWebpack(this);
                }

                patchThisInstance();
            }
        });

        const bundlePathTimeout = setTimeout(() => Reflect.deleteProperty(this, "p"), 0);

        const patchThisInstance = () => {
            if (allWebpackInstances.has(this)) return;
            logger.info(`Found module factories in ${fileName}`);
            allWebpackInstances.add(this);

            for (const moduleId in originalModules) {
                proxyFactory(originalModules, moduleId, originalModules[moduleId] as AnyModuleFactory, originalModules);
            }

            define(originalModules, Symbol.toStringTag, { value: "ModuleFactories", enumerable: false });
            define(this, "m", { value: new Proxy(originalModules, moduleFactoriesHandler) });

            // Make exports configurable so plugins can replace them when needed
            this.d = function (exports, getters, values) {
                const defineProps = (definitions: Record<PropertyKey, any> | undefined, kind: "get" | "value") => {
                    for (const key in definitions) {
                        if (Object.hasOwn(definitions, key) && !Object.hasOwn(exports, key)) {
                            Object.defineProperty(exports, key, { enumerable: true, configurable: true, [kind]: definitions[key] });
                        }
                    }
                };
                defineProps(getters, "get");
                defineProps(values, "value");
            };
        };
    }
});

const moduleFactoriesHandler: ProxyHandler<WebpackRequire["m"]> = {
    get(target, p, receiver) {
        if (p === SYM_ORIGINAL_MODULE_FACTORIES) return target;
        return Reflect.get(target, p, receiver);
    },
    set: (target, p, newValue, receiver) => proxyFactory(target, p, newValue, receiver)
};

const moduleFactoryHandler: ProxyHandler<AnyModuleFactory> = {
    apply(target, thisArg, argArray: Parameters<AnyModuleFactory>) {
        // Factories are stored under their module id, which is also their function name
        const moduleId = target.name;
        return runFactoryWithWrap(patchFactory(moduleId, target), moduleId, target, thisArg, argArray);
    },

    get(target, p, receiver) {
        // Keep toString returning the original source so finders and other mods see unpatched code
        if (p === "toString") return target.toString.bind(target);
        return Reflect.get(target, p, receiver);
    }
};

function proxyFactory(moduleFactories: WebpackRequire["m"], moduleId: PropertyKey, newFactory: AnyModuleFactory, receiver: any) {
    for (const listener of factoryListeners) {
        try { listener(newFactory, moduleId); } catch (err) { logger.error("Error in factory listener:\n", err); }
    }
    return Reflect.set(moduleFactories, moduleId, new Proxy(newFactory, moduleFactoryHandler), receiver);
}

function runFactoryWithWrap(patchedFactory: AnyModuleFactory, moduleId: PropertyKey, originalFactory: AnyModuleFactory, thisArg: unknown, argArray: Parameters<AnyModuleFactory>) {
    const [module, , require] = argArray;

    // Restore the original factory so our proxy can be garbage collected
    for (const instance of allWebpackInstances) define(instance.m[SYM_ORIGINAL_MODULE_FACTORIES] ?? instance.m, moduleId, { value: originalFactory });

    if (wreq == null && typeof require === "function" && require.m != null) {
        logger.warn("Rspack require was not initialized, falling back to the one passed to module " + String(moduleId));
        _initWebpack(require);
    }

    // Record the module in our own cache, since Fluxer's runtime doesn't keep one we can reach
    const cacheEntry = { id: moduleId, loaded: false, exports: module.exports };
    cache[moduleId] = cacheEntry;

    let factoryReturn: unknown;
    try {
        factoryReturn = patchedFactory.apply(thisArg, argArray);
    } catch (err) {
        if (patchedFactory === originalFactory) throw err;
        logger.error(`Error in patched module factory ${String(moduleId)}, falling back to the original:\n`, err);
        factoryReturn = originalFactory.apply(thisArg, argArray);
    }

    const exports = module.exports;
    cacheEntry.exports = exports;
    cacheEntry.loaded = true;

    if (exports == null) return factoryReturn;

    for (const callback of moduleListeners) {
        try { callback(exports, moduleId); } catch (err) { logger.error("Error in module listener:\n", err); }
    }

    for (const [filter, callback] of waitForSubscriptions) {
        try {
            if (filter(exports)) {
                waitForSubscriptions.delete(filter);
                callback(exports, moduleId);
                continue;
            }
            if (typeof exports !== "object") continue;
            for (const key in exports) {
                let value: any;
                try { value = exports[key]; } catch { continue; }
                if (value != null && filter(value)) {
                    waitForSubscriptions.delete(filter);
                    callback(value, moduleId);
                    break;
                }
            }
        } catch (err) {
            logger.error("Error while filtering or firing callback for waitFor subscription:\n", err, filter);
        }
    }

    return factoryReturn;
}

/** Apply every matching patch to a module factory. Returns the original factory if nothing matched */
export function patchFactory(moduleId: PropertyKey, originalFactory: AnyModuleFactory): AnyModuleFactory {
    let code: string | undefined;
    let patchedCode = "";
    let patchedFactory = originalFactory;
    let patchedBy: Set<string> | undefined;

    for (let i = 0; i < patches.length; i++) {
        const patch = patches[i];
        code ??= Function.prototype.toString.call(originalFactory);

        const { find } = patch;
        if (typeof find !== "string" && find.global) find.lastIndex = 0;
        if (!(typeof find === "string" ? code.includes(find) : find.test(code))) continue;

        if (!patchedBy) {
            patchedBy = new Set();
            patchedCode = wrapFactorySource(code);
        }

        const previousCode = patchedCode;
        const previousFactory = patchedFactory;
        let restorePrevious = false;

        // Apply all of this patch's replacements, then compile once: replacements of a group may only be valid together
        let changed = false;
        for (const replacement of patch.replacement as PatchReplacement[]) {
            const { match } = replacement;
            if (typeof match !== "string" && match.global) match.lastIndex = 0;

            try {
                const newCode = patchedCode.replace(match, replacement.replace as string);
                if (newCode === patchedCode) {
                    if (!(patch.noWarn || replacement.noWarn)) logger.warn(`Patch by ${patch.plugin} had no effect (module ${String(moduleId)}): ${match}`);
                    if (patch.group) { restorePrevious = true; break; }
                    continue;
                }
                patchedCode = newCode;
                changed = true;
            } catch (err) {
                logger.error(`Patch by ${patch.plugin} errored (module ${String(moduleId)}): ${match}\n`, err);
                if (patch.group) { restorePrevious = true; break; }
            }
        }

        if (changed && !restorePrevious) {
            const by = [...patchedBy, patch.plugin].filter((v, idx, arr) => arr.indexOf(v) === idx).join(", ");
            const source = `// Rspack Module ${String(moduleId)} - Patched by ${by}\n${patchedCode}\n//# sourceURL=file:///EquifluxModule${String(moduleId)}`;
            try {
                // Requires 'unsafe-eval' in the page CSP. The extension and desktop loaders take care of that.
                patchedFactory = (0, eval)(source);
                patchedBy.add(patch.plugin);
                patchedSources.set(moduleId, { source, by: patchedBy });
            } catch (err) {
                logger.error(`Patch by ${patch.plugin} produced invalid code (module ${String(moduleId)})\n`, err);
                restorePrevious = true;
            }
        }

        if (restorePrevious) {
            logger.warn(`Undoing patch group ${patch.find} by ${patch.plugin}`);
            patchedCode = previousCode;
            patchedFactory = previousFactory;
        }

        if (!patch.all) patches.splice(i--, 1);
    }

    return patchedFactory;
}
