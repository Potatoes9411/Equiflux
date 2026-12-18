/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Commonly used Fluxer modules. Fluxer's stores are MobX singletons whose method names
 * survive minification, so they're found by the methods they have (see fluxer_app/src/features/<feature>/state).
 */

import type * as ReactType from "react";
import type * as ReactDOMClientType from "react-dom/client";

import { findLazy, findStoreLazy, waitFor } from "./webpack";

const hasFunctions = (...names: string[]) => (m: any) => m != null && names.every(n => typeof m[n] === "function");
const isReact = hasFunctions("useState", "useEffect", "createElement", "memo");
// react-dom/client. Fluxer's build drops unused exports like hydrateRoot, and other modules
// also have a createRoot property, so match React's own createRoot by its code
const isReactDOMClient = (m: any) => typeof m?.createRoot === "function" && String(m.createRoot).includes("unstable_strictMode");

export let React: typeof ReactType = findLazy(isReact);
export const ReactDOMClient: typeof ReactDOMClientType = findLazy(isReactDOMClient);

waitFor(isReact, m => React = m);

/** features/user/state/Users.ts */
export const UserStore = findStoreLazy("getUserByTag", "getCurrentUser", "getUser");
/** features/channel/state/Channels.ts */
export const ChannelStore = findStoreLazy("getGuildChannels", "getPrivateChannels", "getChannel");
/** features/messaging/state/MessagingMessages.ts */
export const MessageStore = findStoreLazy("getMessage", "getCachedMessages", "getMessages");
/** features/guild/state/Guilds.ts */
export const GuildStore = findStoreLazy("getGuild", "getGuildRoles", "getOwnedGuilds");
/** features/member/state (guild members) */
export const GuildMemberStore = findStoreLazy("getMember", "isMembershipKnown");
/** features/navigation/state/SelectedChannel.ts */
export const SelectedChannelStore = findStoreLazy("selectChannel", "getNavigableSelectedChannelId");
