import bigFileUpload from "./bigFileUpload";
import moyai from "./moyai";
import noBlockedMessages from "./noBlockedMessages";
import sendTimestamps from "./sendTimestamps";
import relationshipNotifier from "./relationshipNotifier";
import dearrow from "./dearrow";
import fakePlutonium from "./fakePlutonium";
import revealAllSpoilers from "./revealAllSpoilers";
import readAllNotificationsButton from "./readAllNotificationsButton";
import showMeYourName from "./showMeYourName";
import noIdleKick from "./noIdleKick";
import vcNarrator from "./vcNarrator";
import youtubeFixes from "./youtubeFixes";
import youtubeTimestamps from "./youtubeTimestamps";
/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import type { Plugin } from "../utils/types";
import alwaysTrust from "./alwaysTrust";
import contextMenuAPI from "./_api/contextMenu";
import copyUserMention from "./copyUserMention";
import gatewayAPI from "./_api/gateway";
import messageClickActions from "./messageClickActions";
import messageLogger from "./messageLogger";
import messageNotifier from "./messageNotifier";
import noDevtoolsWarning from "./noDevtoolsWarning";
import reverseImageSearch from "./reverseImageSearch";
import textReplace from "./textReplace";
import alwaysAnimate from "./alwaysAnimate";
import noTypingAnimation from "./noTypingAnimation";
import snowfall from "./snowfall";
import autoGrammar from "./autoGrammar";
import writeUpperCase from "./writeUpperCase";
import squareAvatars from "./squareAvatars";
import keyboardSounds from "./keyboardSounds";
import friendOnlineNotifier from "./friendOnlineNotifier";
import animalese from "./animalese";
import translate from "./translate";
import bypassStatus from "./bypassStatus";
import poke from "./poke";
import holo from "./holo";
import profileBanners from "./profileBanners";
import hideTimestamps from "./hideTimestamps";
import unindent from "./unindent";
import viewRaw from "./viewRaw";
import messageEventsAPI from "./_api/messageEvents";
import equifluxSettings from "./_core/settings";
import settingsTab from "./_core/settingsTab";
import clearURLs from "./clearURLs";
import consoleShortcuts from "./consoleShortcuts";
import noReplyMention from "./noReplyMention";
import silentTyping from "./silentTyping";

const list: Plugin[] = [
    alwaysTrust,
    contextMenuAPI,
    copyUserMention,
    gatewayAPI,
    messageClickActions,
    messageLogger,
    messageNotifier,
    noDevtoolsWarning,
    reverseImageSearch,
    textReplace,
    alwaysAnimate,
    noTypingAnimation,
    snowfall,
    autoGrammar,
    writeUpperCase,
    squareAvatars,
    keyboardSounds,
    friendOnlineNotifier,
    animalese,
    translate,
    bypassStatus,
    poke,
    holo,
    profileBanners,
    hideTimestamps,
    viewRaw,
    messageEventsAPI,
    equifluxSettings,
    settingsTab,
    bigFileUpload,
    relationshipNotifier,
    dearrow,
    moyai,
    noBlockedMessages,
    sendTimestamps,
    unindent,
    fakePlutonium,
    revealAllSpoilers,
    readAllNotificationsButton,
    showMeYourName,
    noIdleKick,
    vcNarrator,
    youtubeFixes,
    youtubeTimestamps,
    clearURLs,
    consoleShortcuts,
    noReplyMention,
    silentTyping,
];

export default Object.fromEntries(list.map(p => [p.name, p])) as Record<string, Plugin>;
