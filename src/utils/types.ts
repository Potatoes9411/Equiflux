/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { ContextMenuPatch, NavId } from "../api/ContextMenu";
import type { MessageObject } from "../api/MessageEvents";

export type ReplaceFn = (match: string, ...groups: string[]) => string;

export interface PatchReplacement {
    /** The match for the patch replacement. `\i` matches any minified identifier */
    match: string | RegExp;
    /** The replacement string or function. `$self` refers to the plugin object */
    replace: string | ReplaceFn;
    /** Do not warn if this replacement did no changes */
    noWarn?: boolean;
}

export interface Patch {
    plugin: string;
    /** A string or RegExp which is only included/matches in the module code you wish to patch */
    find: string | RegExp;
    replacement: PatchReplacement | PatchReplacement[];
    /** Whether this patch should apply to multiple modules */
    all?: boolean;
    /** Do not warn if this patch did no changes */
    noWarn?: boolean;
    /** Only apply this set of replacements if all of them succeed. Use this if your replacements depend on each other */
    group?: boolean;
    /** Plugin settings whose value must be truthy for this patch to be applied */
    predicate?(): boolean;
}

export interface PluginAuthor {
    name: string;
    id?: string;
}

export const enum OptionType {
    STRING,
    NUMBER,
    BOOLEAN,
    SELECT,
    /** The plugin draws its own editor; the value is whatever it stores */
    CUSTOM,
}

interface PluginSettingBase {
    description: string;
    /** If true, the plugin must be reloaded (page refresh) for a change to apply */
    restartNeeded?: boolean;
    hidden?: boolean;
    onChange?(newValue: any): void;
}

export interface PluginSettingStringDef extends PluginSettingBase { type: OptionType.STRING; default?: string; placeholder?: string; multiline?: boolean; }
export interface PluginSettingNumberDef extends PluginSettingBase { type: OptionType.NUMBER; default?: number; }
export interface PluginSettingBooleanDef extends PluginSettingBase { type: OptionType.BOOLEAN; default?: boolean; }
export interface PluginSettingSelectOption { label: string; value: string | number | boolean; default?: boolean; }
export interface PluginSettingSelectDef extends PluginSettingBase { type: OptionType.SELECT; options: readonly PluginSettingSelectOption[]; }

export interface PluginSettingCustomDef extends PluginSettingBase { type: OptionType.CUSTOM; default?: any; component(): any; }

export type PluginSettingDef =
    | PluginSettingCustomDef
    | PluginSettingStringDef
    | PluginSettingNumberDef
    | PluginSettingBooleanDef
    | PluginSettingSelectDef;

export type SettingsDefinition = Record<string, PluginSettingDef>;

type SettingValue<D extends PluginSettingDef> =
    D extends PluginSettingStringDef ? string :
    D extends PluginSettingNumberDef ? number :
    D extends PluginSettingBooleanDef ? boolean :
    D extends PluginSettingSelectDef ? D["options"][number]["value"] :
    D extends PluginSettingCustomDef ? any :
    never;

export type SettingsStore<D extends SettingsDefinition> = { [K in keyof D]: SettingValue<D[K]> };

export interface DefinedSettings<D extends SettingsDefinition = SettingsDefinition> {
    store: SettingsStore<D>;
    def: D;
    /** Name of the plugin these settings belong to, set by the plugin manager */
    pluginName: string;
    use<K extends keyof D>(keys?: K[]): Pick<SettingsStore<D>, K>;
}

export interface PluginDef {
    name: string;
    description: string;
    authors: PluginAuthor[];
    tags?: string[];
    /** Plugins that are always on and can't be turned off */
    required?: boolean;
    /** Whether this plugin is on by default */
    enabledByDefault?: boolean;
    /** Names of plugins this plugin needs; they get enabled with it */
    dependencies?: string[];
    patches?: Omit<Patch, "plugin">[];
    settings?: DefinedSettings;
    start?(): void | Promise<void>;
    stop?(): void;
    /** Called before a message is sent. Return `{ cancel: true }` to drop the message */
    onBeforeMessageSend?(channelId: string, message: MessageObject): void | { cancel: boolean } | Promise<void | { cancel: boolean }>;
    /** Called before a message is edited */
    onBeforeMessageEdit?(channelId: string, messageId: string, message: MessageObject): void | { cancel: boolean } | Promise<void | { cancel: boolean }>;
    /** Gateway events to listen to while running, e.g. { MESSAGE_CREATE(data) {} } */
    gateway?: Record<string, (data: any) => void>;
    /** Items to add to right-click menus while running */
    contextMenus?: Partial<Record<NavId, ContextMenuPatch>>;
    /** CSS injected while the plugin is running */
    css?: string;
    /** Set by the plugin manager */
    started?: boolean;
    isDependency?: boolean;
    [key: string]: any;
}

export type Plugin = PluginDef;

export default function definePlugin<P extends PluginDef>(p: P & ThisType<P & PluginDef>): P & PluginDef {
    return p;
}

export const Devs = {
    Vendicated: { name: "Vendicated" },
    adryd: { name: "adryd" },
    thororen: { name: "thororen" },
    DustyAngel47: { name: "DustyAngel47" },
    rae: { name: "rae" },
    pylix: { name: "pylix" },
    outfoxxed: { name: "outfoxxed" },
    Ven: { name: "Vee" },
    Nuckyz: { name: "Nuckyz" },
    Equiflux: { name: "Equiflux contributors" },
} satisfies Record<string, PluginAuthor>;
