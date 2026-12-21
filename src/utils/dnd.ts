/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { UserStore } from "../webpack/common";
import { findStoreLazy } from "../webpack/webpack";

const PresenceStore: { getStatus(id: string): string | undefined; } = findStoreLazy("getStatus", "isMobile");

/** True while you're on Do Not Disturb, so sound plugins can stay quiet */
export function isDnd() {
    try { return PresenceStore.getStatus(UserStore.currentUserId) === "dnd"; } catch { return false; }
}
