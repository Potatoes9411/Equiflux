/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


/*
 * Context menu API. Every Fluxer context menu is rendered through one ContextMenu host
 * (features/ui/action_menu/ContextMenu.tsx); plugins/_api/contextMenu.ts wraps what it renders,
 * so plugins can add groups of items to the end of any menu.
 *
 * Menus are identified by their props, since Fluxer's menu components are anonymous MobX observers.
 */

import type { ReactNode } from "react";

import { Logger } from "../utils/Logger";
import { React } from "../webpack/common";
import { mapMangledModuleLazy } from "../webpack/webpack";

const logger = new Logger("ContextMenu");

/** message: a message (incl. its media), user: a user or member, media: an image/video, channel, guild, other */
export type NavId = "message" | "user" | "media" | "channel" | "guild" | "other";

export interface MenuContext {
    navId: NavId;
    onClose(): void;
}

export type ContextMenuPatch = (props: any, ctx: MenuContext) => ReactNode | ReactNode[] | null | undefined | void;

const patches = new Map<NavId, Set<ContextMenuPatch>>();

export function addContextMenuPatch(navIds: NavId | NavId[], patch: ContextMenuPatch) {
    for (const id of [navIds].flat()) {
        let set = patches.get(id);
        if (!set) patches.set(id, set = new Set());
        set.add(patch);
    }
    return () => removeContextMenuPatch(navIds, patch);
}

export function removeContextMenuPatch(navIds: NavId | NavId[], patch: ContextMenuPatch) {
    for (const id of [navIds].flat()) patches.get(id)?.delete(patch);
}

/** Fluxer's menu primitives (MenuItem, SubMenu, CheckboxItem). MenuGroup is captured by the patch */
export const Menu = mapMangledModuleLazy("ui.action-menu.context-menu.reactive-menu-content", {
    MenuItem: m => m?.displayName === "MenuItem",
    SubMenu: m => m?.displayName === "SubMenu",
    CheckboxItem: m => m?.displayName === "CheckboxItem",
}) as {
    MenuItem: React.ComponentType<{ label?: string; children?: ReactNode; onSelect?(): void; icon?: ReactNode; danger?: boolean; disabled?: boolean; hint?: ReactNode; closeOnSelect?: boolean; }>;
    SubMenu: React.ComponentType<{ label: string; children?: ReactNode; render?(): ReactNode; disabled?: boolean; hint?: ReactNode; }>;
    CheckboxItem: React.ComponentType<{ label?: string; children?: ReactNode; checked: boolean; onCheckedChange(checked: boolean): void; disabled?: boolean; }>;
};

/** Set by the patch to Fluxer's MenuGroup, which draws a group with a separator */
export let _MenuGroup: React.ComponentType<{ children?: ReactNode; }> | null = null;
export function _setMenuGroup(c: any) {
    _MenuGroup = c;
    return c;
}

export function getNavId(props: any): NavId {
    if (!props || typeof props !== "object") return "other";
    if (props.user) return "user";
    if (props.originalSrc && props.message) return "media";
    if (props.message) return "message";
    if (props.guild) return "guild";
    if (props.channel) return "channel";
    return "other";
}

/** Called by the patched ContextMenu host with what the menu rendered */
export function _wrap(element: any, onClose: () => void) {
    try {
        if (!React.isValidElement(element) || !_MenuGroup) return element;
        const props = element.props as any;
        const navId = getNavId(props);
        const set = patches.get(navId);
        if (!set?.size) return element;

        const ctx: MenuContext = { navId, onClose };
        const items: ReactNode[] = [];
        for (const patch of set) {
            try {
                const result = patch(props, ctx);
                if (result) items.push(...[result].flat());
            } catch (err) {
                logger.error(`Patch for the ${navId} menu errored\n`, err);
            }
        }
        if (!items.length) return element;

        return React.createElement(React.Fragment, null,
            element,
            React.createElement(_MenuGroup, { key: "equiflux" }, ...items.map((item, i) => React.isValidElement(item) && item.key == null ? React.cloneElement(item, { key: i }) : item))
        );
    } catch (err) {
        logger.error("Failed to add plugin items to a menu\n", err);
        return element;
    }
}
