/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Adds an "Equiflux" section to Fluxer's own settings sidebar, like Equicord does in Discord.
 * Fluxer's sidebar components are captured by the patches below so the tabs look native.
 * Which Equiflux tab is open is kept here, outside Fluxer's tab state.
 */

import { AboutTab, ChangelogTab, CssTab, PluginsTab, ThemesTab } from "../../components/SettingsModal";
import definePlugin, { Devs } from "../../utils/types";
import { React } from "../../webpack/common";

type TabId = "plugins" | "themes" | "css" | "changelog" | "about";
const TABS: { id: TabId; label: string; render: () => React.ReactNode; }[] = [
    { id: "plugins", label: "Plugins", render: () => <PluginsTab /> },
    { id: "themes", label: "Themes", render: () => <ThemesTab /> },
    { id: "css", label: "QuickCSS", render: () => <CssTab /> },
    { id: "changelog", label: "Changelog", render: () => <ChangelogTab /> },
    { id: "about", label: "About & Updates", render: () => <AboutTab /> },
];

const listeners = new Set<() => void>();

function Icon(props: { className?: string; size?: number | string; }) {
    const size = props.size ?? 20;
    return (
        <svg className={props.className} width={size} height={size} viewBox="0 0 256 256" fill="currentColor">
            <path d="M208 56H96l-8-16a8 8 0 0 0-7-4H48a16 16 0 0 0-16 16v152a16 16 0 0 0 16 16h160a16 16 0 0 0 16-16V72a16 16 0 0 0-16-16Zm-48 104h-48a8 8 0 0 1 0-16h48a8 8 0 0 1 0 16Zm0-32h-48a8 8 0 0 1 0-16h48a8 8 0 0 1 0 16Z" />
        </svg>
    );
}

export default definePlugin({
    name: "SettingsTab",
    description: "Adds Equiflux to Fluxer's settings menu.",
    authors: [Devs.Equiflux],
    required: true,

    Category: null as any,
    Title: null as any,
    Item: null as any,
    active: null as TabId | null,

    patches: [{
        find: '"app.desktop-settings-view.settings-modal-sidebar-category"',
        group: true,
        replacement: [
            {
                // Capture the sidebar category and its title
                match: /\(0,(\i)\.jsxs\)\((\i\.\i),\{"data-flx":"app\.desktop-settings-view\.settings-modal-sidebar-category",children:\[\(0,(\i)\.jsx\)\((\i\.\i),/,
                replace: '(0,$1.jsxs)(($self.Category=$2),{"data-flx":"app.desktop-settings-view.settings-modal-sidebar-category",children:[(0,$3.jsx)(($self.Title=$4),',
            },
            {
                // Capture the sidebar item, unselect Fluxer's tab while ours is open, and close ours when one of Fluxer's is clicked
                match: /selected:(\i),(attentionLabel:.{0,80}?onClick:\(\)=>)(\i)\((\i)\.type\),/,
                replace: "selected:!$self.active&&$1,$2($self.setActive(null),$3($4.type)),",
            },
            {
                match: /\((\i\.\i),\{icon:(\i)\.icon,/,
                replace: "(($self.Item=$1),{icon:$2.icon,",
            },
            {
                // Our section, after Fluxer's categories
                match: /(\]\},\i\.type\)\}\)\]\},\i\)\)),/,
                replace: "$1,$self.renderSidebar(),",
            },
            {
                match: /\{title:(\i),pageLinkHref:/,
                replace: "{title:$self.active?$self.getTitle():$1,pageLinkHref:",
            },
            {
                match: /("data-flx":"app\.desktop-settings-view\.settings-modal-desktop-scroll",children:)/,
                replace: "$1$self.active?$self.renderContent():",
            },
        ],
    }],

    setActive(id: TabId | null) {
        this.active = id;
        listeners.forEach(l => l());
    },

    getTitle() {
        return `Equiflux ${TABS.find(t => t.id === this.active)?.label ?? ""}`;
    },

    renderContent() {
        return <div className="equiflux-settings-page">{TABS.find(t => t.id === this.active)?.render()}</div>;
    },

    renderSidebar() {
        // Called during Fluxer's render, always, so hooks are safe here
        const [, force] = React.useReducer((x: number) => x + 1, 0);
        React.useEffect(() => {
            listeners.add(force);
            return () => {
                listeners.delete(force);
                if (!listeners.size) this.active = null; // settings closed
            };
        }, []);
        const { Category, Title, Item } = this;
        if (!Category || !Title || !Item) return null;
        return (
            <Category key="equiflux">
                <Title>Equiflux</Title>
                {TABS.map(t => (
                    <Item
                        key={t.id}
                        icon={Icon}
                        label={t.label}
                        selected={this.active === t.id}
                        onClick={() => this.setActive(t.id)}
                    />
                ))}
            </Category>
        );
    },
});
