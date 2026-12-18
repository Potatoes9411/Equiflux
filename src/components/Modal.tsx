/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * A simple modal rendered with Fluxer's React into its own root, styled like the settings window.
 */

import type { ReactNode } from "react";

import { React, ReactDOMClient } from "../webpack/common";

function ModalFrame({ title, onClose, children, width }: { title: string; onClose(): void; children: ReactNode; width?: number; }) {
    React.useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            onClose();
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, []);

    return (
        <div className="equiflux-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
            <div className="equiflux-modal equiflux-modal-auto" role="dialog" aria-modal="true" aria-label={title} style={width ? { width: `min(${width}px, 94vw)` } : undefined}>
                <header className="equiflux-header">
                    <h2>{title}</h2>
                    <span style={{ flex: 1 }} />
                    <button type="button" className="equiflux-close" aria-label="Close" onClick={onClose}>×</button>
                </header>
                <div className="equiflux-body">{children}</div>
            </div>
        </div>
    );
}

/** Opens a modal. Returns a function that closes it */
export function openModal(title: string, render: (close: () => void) => ReactNode, options: { width?: number; } = {}) {
    const container = document.createElement("div");
    container.className = "equiflux-modal-root";
    document.body.append(container);
    const root = ReactDOMClient.createRoot(container);
    let closed = false;
    const close = () => {
        if (closed) return;
        closed = true;
        root.unmount();
        container.remove();
    };
    root.render(<ModalFrame title={title} onClose={close} width={options.width}>{render(close)}</ModalFrame>);
    return close;
}

export function CodeBlock({ content, lang }: { content: string; lang?: string; }) {
    const [copied, setCopied] = React.useState(false);
    return (
        <div className="equiflux-codeblock">
            <div className="equiflux-codeblock-bar">
                <span>{lang}</span>
                <button type="button" className="equiflux-link" onClick={() => {
                    navigator.clipboard.writeText(content);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                }}>{copied ? "Copied" : "Copy"}</button>
            </div>
            <pre>{content}</pre>
        </div>
    );
}
