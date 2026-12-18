/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { PatchReplacement, ReplaceFn } from "./types";

/** Matches a minified identifier. `\i` in patch matches expands to this. */
export const IDENTIFIER_SOURCE = String.raw`(?:[A-Za-z_$][\w$]*)`;

export function canonicalizeMatch<T extends RegExp | string>(match: T): T {
    if (typeof match === "string") return match;
    const canonSource = match.source.replaceAll(/(?<!\\)\\i/g, IDENTIFIER_SOURCE);
    return new RegExp(canonSource, match.flags) as T;
}

export function canonicalizeReplace<T extends string | ReplaceFn>(replace: T, pluginName: string): T {
    const self = `Equiflux.Plugins.plugins[${JSON.stringify(pluginName)}]`;
    if (typeof replace !== "function") return replace.replaceAll("$self", self) as T;
    return ((...args: Parameters<ReplaceFn>) => replace(...args).replaceAll("$self", self)) as T;
}

export function canonicalizeReplacement(replacement: Pick<PatchReplacement, "match" | "replace">, pluginName: string) {
    replacement.match = canonicalizeMatch(replacement.match);
    replacement.replace = canonicalizeReplace(replacement.replace, pluginName);
}

/**
 * Turns the source of a module factory into an expression that can be evaluated.
 * Rspack emits factories as object methods (`123(e,t,n){...}`), which aren't valid on their own.
 */
export function wrapFactorySource(source: string) {
    const isArrowFunction = source.startsWith("(");
    const functionKeyword = isArrowFunction ? "" : "function";
    return "0," + functionKeyword + source.slice(source.indexOf("("));
}
