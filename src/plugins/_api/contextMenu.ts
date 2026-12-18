/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import definePlugin, { Devs } from "../../utils/types";

export default definePlugin({
    name: "ContextMenuAPI",
    description: "API to add items to right-click menus.",
    authors: [Devs.Equiflux],
    tags: ["API"],
    required: true,
    patches: [
        {
            // features/ui/action_menu/ContextMenu.tsx
            find: "ui.action-menu.context-menu.reactive-menu-content",
            group: true,
            replacement: [
                {
                    // <ReactiveMenuContent render={() => contextMenu.render({onClose: close})} />
                    match: /render:\(\)=>(\i)\.render\(\{onClose:(\i)\}\)/,
                    replace: "render:()=>Equiflux.Api.ContextMenu._wrap($1.render({onClose:$2}),$2)"
                },
                {
                    // Capture MenuGroup: const MenuGroup = observer(({children}) => ...)
                    match: /(\i=)(\(0,\i\.\i\)\(\(\{children:\i\}\)=>\{let \i=\i\.Children\.toArray\(\i\)\.filter\()/,
                    replace: "$1Equiflux.Api.ContextMenu._setMenuGroup($2"
                },
                {
                    match: /("data-flx":"ui\.action-menu\.context-menu\.menu-group\.group",children:\i\}\)\}\))/,
                    replace: "$1)"
                }
            ]
        }
    ]
});
