/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */


import { Menu } from "../api/ContextMenu";
import definePlugin, { Devs } from "../utils/types";
import { React } from "../webpack/common";

const Engines = {
    Google: "https://lens.google.com/uploadbyurl?url=",
    Yandex: "https://yandex.com/images/search?rpt=imageview&url=",
    SauceNAO: "https://saucenao.com/search.php?url=",
    IQDB: "https://iqdb.org/?url=",
    Bing: "https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:",
    TinEye: "https://www.tineye.com/search?url=",
    ImgOps: "https://imgops.com/start?url=",
} as const;

function search(src: string, engine: string) {
    window.open(engine + encodeURIComponent(src), "_blank", "noopener");
}

export default definePlugin({
    name: "ReverseImageSearch",
    description: "Adds reverse image search to the right-click menu of images.",
    authors: [Devs.Ven],
    tags: ["Media", "Utility"],
    dependencies: ["ContextMenuAPI"],

    contextMenus: {
        media: props => {
            const src: string = props.originalSrc ?? props.proxyURL;
            if (!src || !["image", "gif", "gifv"].includes(props.type)) return null;
            return (
                <Menu.SubMenu key="search-image" label="Search image">
                    {Object.entries(Engines).map(([name, url]) => (
                        <Menu.MenuItem key={name} label={name} onSelect={() => search(src, url)} />
                    ))}
                    <Menu.MenuItem key="all" label="All" onSelect={() => Object.values(Engines).forEach(e => search(src, e))} />
                </Menu.SubMenu>
            );
        },
    },
});
