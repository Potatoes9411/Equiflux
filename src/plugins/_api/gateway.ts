/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin, { Devs } from "../../utils/types";

export default definePlugin({
    name: "GatewayAPI",
    description: "API to listen to and intercept gateway events, like Discord's Flux dispatcher.",
    authors: [Devs.Equiflux],
    tags: ["API"],
    required: true,
    patches: [
        {
            // ForegroundGatewayDispatchProcessor.dispatch: `const handler = this.handlerRegistry.get(delivery.type)`
            find: "this.handlerRegistry.get(",
            replacement: {
                match: /(\i)=this\.handlerRegistry\.get\((\i)\.type\)/,
                replace: "$1=Equiflux.Api.Gateway._intercept($2.type,$2.data,this.handlerRegistry.get($2.type))"
            }
        }
    ]
});
