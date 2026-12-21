/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findLazy } from "../webpack/webpack";

type Req = (url: string, opts?: { body?: any; }) => Promise<{ body: any; }>;
/** Fluxer's own REST client, so requests carry the normal login */
export const Rest: { get: Req; post: Req; put: Req; patch: Req; delete: Req; } = findLazy(m => m && typeof m === "object" && !(m instanceof Map)
    && ["post", "get", "put", "patch", "delete", "dispatch"].every(k => typeof m[k] === "function")
    && /dispatch\(/.test(String(m.post)));
