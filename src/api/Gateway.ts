/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


/*
 * Gateway events API, Fluxer's equivalent of Discord's FluxDispatcher subscriptions.
 * Fluxer routes every gateway event through one handler registry
 * (features/gateway/transport/ForegroundGatewayDispatchProcessor.ts); plugins/_api/gateway.ts hooks the lookup.
 */

import { Logger } from "../utils/Logger";

const logger = new Logger("Gateway");

export type GatewayListener = (data: any) => void;
/** Return true to stop Fluxer from handling the event */
export type GatewayInterceptor = (type: string, data: any) => boolean | void;
type Handler = (data: any, context: unknown) => void;

const listeners = new Map<string, Set<GatewayListener>>();
const interceptors = new Set<GatewayInterceptor>();
const swallow: Handler = () => { };

/** Run a listener after Fluxer handles an event, e.g. "MESSAGE_CREATE" */
export function subscribe(type: string, listener: GatewayListener) {
    let set = listeners.get(type);
    if (!set) listeners.set(type, set = new Set());
    set.add(listener);
    return () => void set!.delete(listener);
}

export function addInterceptor(interceptor: GatewayInterceptor) {
    interceptors.add(interceptor);
    return () => void interceptors.delete(interceptor);
}

/** Called by the patched dispatcher with the handler Fluxer was about to run */
let seenEvent = false;

export function _intercept(type: string, data: any, handler: Handler | undefined): Handler | undefined {
    if (!seenEvent) {
        seenEvent = true;
        logger.info(`Receiving gateway events (first: ${type})`);
    }
    for (const interceptor of interceptors) {
        try {
            if (interceptor(type, data) === true) return swallow;
        } catch (err) {
            logger.error(`Interceptor errored on ${type}\n`, err);
        }
    }

    const set = listeners.get(type);
    if (!set?.size) return handler;

    return (d, context) => {
        handler?.(d, context);
        for (const listener of set) {
            try {
                listener(d);
            } catch (err) {
                logger.error(`Listener errored on ${type}\n`, err);
            }
        }
    };
}
