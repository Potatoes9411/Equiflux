/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const SYM_LAZY_GET = Symbol.for("Equiflux.lazy.get");
export const SYM_LAZY_CACHED = Symbol.for("Equiflux.lazy.cached");

export function makeLazy<T>(factory: () => T, attempts = 5): () => T {
    let tries = 0;
    let cache: T;
    return () => {
        if (cache === undefined && attempts > tries++) {
            cache = factory();
            if (cache === undefined && attempts === tries) console.error("Lazy factory failed:", factory);
        }
        return cache;
    };
}

const handler: ProxyHandler<any> = {};
for (const method of [
    "apply", "construct", "defineProperty", "deleteProperty", "getOwnPropertyDescriptor",
    "getPrototypeOf", "has", "isExtensible", "ownKeys", "preventExtensions", "set", "setPrototypeOf"
] as const) {
    (handler as any)[method] = (target: any, ...args: any[]) => (Reflect as any)[method](target[SYM_LAZY_GET](), ...args);
}
handler.ownKeys = target => {
    const v = target[SYM_LAZY_GET]();
    const keys = Reflect.ownKeys(v);
    for (const key of Reflect.ownKeys(target)) if (!keys.includes(key)) keys.push(key);
    return keys;
};
handler.getOwnPropertyDescriptor = (target, p) => {
    if (typeof p === "string" && (p === "prototype" || p === "arguments" || p === "caller"))
        return Reflect.getOwnPropertyDescriptor(target, p);
    const descriptor = Reflect.getOwnPropertyDescriptor(target[SYM_LAZY_GET](), p);
    if (descriptor) Object.defineProperty(target, p, descriptor);
    return descriptor;
};
handler.get = (target, p, receiver) => {
    if (p === SYM_LAZY_CACHED || p === SYM_LAZY_GET) return Reflect.get(target, p, receiver);
    const lazyTarget = target[SYM_LAZY_GET]();
    if (typeof lazyTarget === "object" || typeof lazyTarget === "function") return Reflect.get(lazyTarget, p, receiver);
    throw new Error("proxyLazy called on a primitive value.");
};

/**
 * Wraps the result of factory in a Proxy you can consume as if it wasn't lazy.
 * The factory runs on first property access.
 */
export function proxyLazy<T = any>(factory: () => T, attempts = 5, isChild = false): T {
    const get = makeLazy(factory, attempts) as any;
    let isSameTick = true;
    if (!isChild) setTimeout(() => isSameTick = false, 0);

    const proxyDummy = Object.assign(function () { }, {
        [SYM_LAZY_CACHED]: undefined as T | undefined,
        [SYM_LAZY_GET]() {
            if (!proxyDummy[SYM_LAZY_CACHED]) {
                proxyDummy[SYM_LAZY_CACHED] = get();
                if (!proxyDummy[SYM_LAZY_CACHED]) throw new Error(`proxyLazy factory failed:\n${factory}`);
            }
            return proxyDummy[SYM_LAZY_CACHED];
        }
    });

    return new Proxy(proxyDummy, {
        ...handler,
        get(target, p, receiver) {
            if (p === SYM_LAZY_CACHED || p === SYM_LAZY_GET) return Reflect.get(target, p, receiver);
            // If we're still in the same tick, it means the lazy was immediately used.
            // Return a child proxy so destructuring at module level works.
            if (!isChild && isSameTick)
                return proxyLazy(() => {
                    const lazyTarget = target[SYM_LAZY_GET]();
                    return Reflect.get(lazyTarget, p, lazyTarget);
                }, attempts, true);
            const lazyTarget = target[SYM_LAZY_GET]();
            if (typeof lazyTarget === "object" || typeof lazyTarget === "function") return Reflect.get(lazyTarget, p, receiver);
            throw new Error("proxyLazy called on a primitive value.");
        }
    }) as T;
}

/** A lazy React component: renders null until the underlying component can be found. */
export function LazyComponent<T extends object = any>(factory: () => any, attempts = 5) {
    const get = makeLazy(factory, attempts);
    const Lazy = (props: T) => {
        const Component = get() ?? (() => null);
        return (window as any).Equiflux.Webpack.Common.React.createElement(Component, props);
    };
    (Lazy as any).$$equifluxGetWrapped = get;
    return Lazy;
}
