/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { LazyComponent, makeLazy, proxyLazy } from "../utils/lazy";
import { Logger } from "../utils/Logger";
import { canonicalizeMatch } from "../utils/patches";

const logger = new Logger("Webpack");

export type ModuleExports = any;
export type FilterFn = (mod: any) => boolean;
export type CallbackFn = (mod: any, id: PropertyKey) => void;

export interface Module { id: PropertyKey; loaded: boolean; exports: any; }

/** Rspack's require function (Fluxer's bundle calls it `u` / `n`) */
export interface WebpackRequire {
    (id: PropertyKey): any;
    m: Record<PropertyKey, Function>;
    /** Not present in Fluxer's runtime; we keep our own cache in {@link cache} */
    c?: Record<PropertyKey, Module>;
    d: (exports: any, getters: Record<string, () => any>, values?: Record<string, any>) => void;
    e?: (chunkId: PropertyKey) => Promise<unknown>;
    p?: string;
    u?: (chunkId: PropertyKey) => string;
}

export let wreq: WebpackRequire;

/**
 * Fluxer's Rspack runtime doesn't expose a module cache (`wreq.c`), so we record
 * every module ourselves as its factory runs. See patchWebpack.ts.
 */
export const cache: Record<PropertyKey, Module> = Object.create(null);

export const factoryListeners = new Set<(factory: Function, moduleId: PropertyKey) => void>();
export const moduleListeners = new Set<CallbackFn>();
export const waitForSubscriptions = new Map<FilterFn, CallbackFn>();

export function _initWebpack(webpackRequire: WebpackRequire) {
    wreq = webpackRequire;
}

const stringMatches = (s: string, filter: (string | RegExp)[]) =>
    filter.every(f => typeof f === "string" ? s.includes(f) : (f.global && (f.lastIndex = 0), f.test(s)));

export const filters = {
    byProps: (...props: PropertyKey[]): FilterFn =>
        props.length === 1
            ? m => m?.[props[0]] !== void 0
            : m => props.every(p => m?.[p] !== void 0),

    byCode: (...code: (string | RegExp)[]): FilterFn => {
        const parsed = code.map(canonicalizeMatch);
        const filter: FilterFn = m => {
            if (typeof m !== "function") return false;
            let s: string;
            try { s = Function.prototype.toString.call(m); } catch { return false; }
            return stringMatches(s, parsed);
        };
        return filter;
    },

    /** Fluxer's stores are MobX singletons. Their method names survive minification, so match on those */
    byStoreProps: (...props: string[]): FilterFn =>
        m => m != null && typeof m === "object" && props.every(p => typeof m[p] === "function" || p in m),

    /** Matches React components by their source */
    componentByCode: (...code: (string | RegExp)[]): FilterFn => {
        const byCodeFilter = filters.byCode(...code);
        return m => {
            if (byCodeFilter(m)) return true;
            if (!m?.$$typeof) return false;
            if (m.type) return m.type.render ? byCodeFilter(m.type.render) : byCodeFilter(m.type); // memo
            if (m.render) return byCodeFilter(m.render); // forwardRef
            return false;
        };
    },
};

/** Marks exports that should be skipped when searching (window, DOM nodes, proxies that throw on access) */
export function _shouldIgnoreValue(value: any) {
    if (value == null) return true;
    if (value === window) return true;
    if (value === document || value === document.documentElement) return true;
    if (value[Symbol.toStringTag] === "DOMTokenList" || value[Symbol.toStringTag] === "IntlMessagesProxy") return true;
    return false;
}

function testExports(exports: any, filter: FilterFn, isIndirect: boolean): any {
    if (_shouldIgnoreValue(exports)) return;
    try {
        if (filter(exports)) return isIndirect ? undefined : exports;
    } catch { }
    if (typeof exports !== "object") return;
    for (const key in exports) {
        let value: any;
        try { value = exports[key]; } catch { continue; }
        if (_shouldIgnoreValue(value)) continue;
        try {
            if (filter(value)) return value;
        } catch { }
    }
}

/** Find the first already-loaded module export matching the filter */
export function find(filter: FilterFn, { isIndirect = false, isWaitFor = false }: { isIndirect?: boolean; isWaitFor?: boolean; } = {}) {
    if (typeof filter !== "function") throw new Error("Invalid filter. Expected a function got " + typeof filter);

    for (const key in cache) {
        const mod = cache[key];
        if (!mod?.loaded || mod.exports == null) continue;
        const found = testExports(mod.exports, filter, isIndirect);
        if (found !== undefined) return isWaitFor ? [found, key] : found;
    }

    if (!isIndirect) logger.warn("find: no module matched filter", filter);
    return isWaitFor ? [null, null] : null;
}

export function findAll(filter: FilterFn) {
    const ret: any[] = [];
    for (const key in cache) {
        const mod = cache[key];
        if (!mod?.loaded || mod.exports == null) continue;
        if (_shouldIgnoreValue(mod.exports)) continue;
        try { if (filter(mod.exports)) { ret.push(mod.exports); continue; } } catch { }
        if (typeof mod.exports !== "object") continue;
        for (const k in mod.exports) {
            let v: any;
            try { v = mod.exports[k]; } catch { continue; }
            try { if (!_shouldIgnoreValue(v) && filter(v)) ret.push(v); } catch { }
        }
    }
    return ret;
}

export const findByProps = (...props: PropertyKey[]) => find(filters.byProps(...props), { isIndirect: true }) ?? warn("findByProps", props);
export const findByCode = (...code: (string | RegExp)[]) => find(filters.byCode(...code), { isIndirect: true }) ?? warn("findByCode", code);
export const findStore = (...props: string[]) => find(filters.byStoreProps(...props), { isIndirect: true }) ?? warn("findStore", props);
export const findComponentByCode = (...code: (string | RegExp)[]) => find(filters.componentByCode(...code), { isIndirect: true }) ?? warn("findComponentByCode", code);

function warn(fn: string, args: unknown[]) {
    logger.warn(`${fn}: nothing found for`, ...args);
    return null;
}

export const findLazy = (filter: FilterFn) => proxyLazy(() => find(filter));
export const findByPropsLazy = (...props: PropertyKey[]) => proxyLazy(() => findByProps(...props));
export const findByCodeLazy = (...code: (string | RegExp)[]) => proxyLazy(() => findByCode(...code));
export const findStoreLazy = (...props: string[]) => proxyLazy(() => findStore(...props));
export const findComponentByCodeLazy = (...code: (string | RegExp)[]) => LazyComponent(() => findComponentByCode(...code));

/**
 * Find a module by code and give its mangled exports readable names.
 * Fluxer's production build mangles export names (`n.d(t,{pU:()=>o})`), so this is the main way to grab named exports.
 *
 * @example const { send } = mapMangledModule("Enqueueing message for channel", { send: filters.byCode(".consumeLocalSendReservation(") })
 */
export function mapMangledModule<S extends string>(code: string | RegExp | (string | RegExp)[], mappers: Record<S, FilterFn>): Record<S, any> {
    const exports = {} as Record<S, any>;
    const id = findModuleId(...(Array.isArray(code) ? code : [code]));
    if (id === null) return exports;

    const mod = cache[id]?.exports ?? wreq(id);
    outer:
    for (const key in mod) {
        const member = mod[key];
        for (const newName in mappers) {
            if (exports[newName] === undefined && mappers[newName](member)) {
                exports[newName] = member;
                continue outer;
            }
        }
    }
    return exports;
}

export const mapMangledModuleLazy = <S extends string>(code: string | RegExp | (string | RegExp)[], mappers: Record<S, FilterFn>): Record<S, any> =>
    proxyLazy(() => mapMangledModule(code, mappers));

/** Find the id of the module whose factory source includes all of the given code */
export function findModuleId(...code: (string | RegExp)[]): string | null {
    const parsed = code.map(canonicalizeMatch);
    for (const id in wreq.m) {
        if (stringMatches(String(wreq.m[id]), parsed)) return id;
    }
    logger.warn("findModuleId: no module matched", ...code);
    return null;
}

/** Search all module factories (including not yet loaded ones) for code. Returns `{ id: factory }` */
export function search(...code: (string | RegExp)[]) {
    const parsed = code.map(canonicalizeMatch);
    const results: Record<PropertyKey, Function> = {};
    for (const id in wreq.m) {
        const factory = wreq.m[id];
        if (stringMatches(String(factory), parsed)) results[id] = factory;
    }
    return results;
}

/** Get the source of a module factory, for exploring in devtools */
export function extract(id: PropertyKey) {
    const mod = wreq.m[id];
    if (!mod) return null;
    return `// Webpack Module ${String(id)}\n0,${String(mod)}\n//# sourceURL=EquifluxExtractedWebpackModule${String(id)}`;
}

/** Wait for a module matching the filter to load, then call the callback with it */
export function waitFor(filter: string | PropertyKey[] | FilterFn, callback: CallbackFn, { isIndirect = false } = {}) {
    if (typeof filter === "string") filter = filters.byProps(filter);
    else if (Array.isArray(filter)) filter = filters.byProps(...filter);

    if (wreq != null) {
        const [existing, id] = find(filter, { isIndirect: true, isWaitFor: true });
        if (existing) return void callback(existing, id);
    }

    waitForSubscriptions.set(filter, callback);
}

export const onceFound = (filter: FilterFn) => new Promise<any>(resolve => waitFor(filter, resolve));

export const getLazy = makeLazy;
