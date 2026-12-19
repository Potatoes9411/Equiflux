/*
 * Equiflux, a port of Equicord to Fluxer
 * Eclipse Crimson: the "obsidian glass" look of DLSS 5 SUITE and CrimsonCapture, by Potatoes9411.
 * Nebula and star artwork from DLSS 5 SUITE; motion re-created from its MainWindow (twinkle and shooting stars).
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Theme } from "./index";

const ACCENT = "#E11D48";

// Fluxer's colour variables, re-pointed at the crimson palette. Surfaces are glass over the backdrop.
const css = `
:root, .theme-dark, html, body {
    --brand-primary: ${ACCENT} !important;
    --brand-primary-light: #F43F5E !important;
    --brand-primary-fill: ${ACCENT} !important;
    --brand-primary-foreground: #FFFFFF !important;
    --text-on-brand-primary: #FFFFFF !important;
    --text-link: #FDA4AF !important;
    --text-primary: #F5F5F7 !important;
    --text-chat: #F5F5F7 !important;
    --text-secondary: #CBD5E1 !important;
    --text-primary-muted: #A3AEC0 !important;
    --text-tertiary: #94A3B8 !important;
    --background-primary: rgba(16, 11, 14, .55) !important;
    --background-secondary: rgba(16, 11, 14, .62) !important;
    --background-secondary-alt: rgba(20, 14, 18, .70) !important;
    --background-secondary-lighter: rgba(255, 255, 255, .06) !important;
    --background-tertiary: rgba(13, 7, 9, .72) !important;
    --background-header-secondary: rgba(16, 11, 14, .50) !important;
    --background-modifier-hover: rgba(255, 255, 255, .07) !important;
    --background-modifier-selected: rgba(225, 29, 72, .22) !important;
    --background-modifier-accent: rgba(255, 255, 255, .09) !important;
    --surface-interactive-hover-bg: rgba(255, 255, 255, .08) !important;
    --form-surface-background: rgba(255, 255, 255, .08) !important;
    --settings-surface-background: rgba(16, 11, 14, .80) !important;
    --border-color: rgba(255, 255, 255, .12) !important;
    --settings-border-color: rgba(255, 255, 255, .12) !important;
    --user-area-divider-color: rgba(255, 255, 255, .08) !important;
}
html, body, #root { background: #12070A !important; }
#root { position: relative; z-index: 1; background: transparent !important; }
::selection { background: rgba(225, 29, 72, .45); }

#equiflux-eclipse { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; background: #12070A; }
#equiflux-eclipse > * { position: absolute; inset: -3%; background-size: cover; background-position: center; will-change: opacity; }
#equiflux-eclipse .nebula { opacity: .82; }
#equiflux-eclipse .stars { opacity: .6; }
#equiflux-eclipse .vignette { inset: 0; background: radial-gradient(circle at 50% 50%, transparent 40%, rgba(15, 2, 6, .55) 100%); }
#equiflux-eclipse .diffusion { inset: 0; background: rgba(0, 0, 0, .09); }
#equiflux-eclipse .shooter { inset: auto; top: 0; left: 0; width: 150px; height: 2px; border-radius: 1px; opacity: 0;
    transform-origin: 100% 50%;
    background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,228,236,.2) 55%, rgba(255,255,255,.8) 93%, #fff 100%);
    filter: drop-shadow(0 0 4px rgba(255, 59, 107, .8)); }
`;

let root: HTMLElement | null = null;
let frame = 0;

export const eclipseCrimson: Theme = {
    id: "eclipse-crimson",
    name: "Eclipse Crimson",
    author: "Potatoes9411",
    description: "Dark crimson nebula with twinkling stars and shooting stars, from DLSS 5 SUITE and CrimsonCapture.",
    css,

    start(asset) {
        root = document.createElement("div");
        root.id = "equiflux-eclipse";
        const layer = (cls: string, img?: string | null) => {
            const d = document.createElement("div");
            d.className = cls;
            if (img) d.style.backgroundImage = `url("${img}")`;
            root!.append(d);
            return d;
        };
        layer("nebula", asset("theme-eclipse-nebula.jpg"));
        const stars = [1, 2, 3].map(i => layer("stars", asset(`theme-stars-${i}.png`)));
        const shooters = [0, 1, 2].map(() => layer("shooter"));
        layer("vignette");
        layer("diffusion");
        document.body.prepend(root);

        // Twinkle: three plates on periods that share no factor, so their peaks never line up
        const plan = [[3.1, 0], [4.3, 2.1], [5.9, 4.2]];
        // Shooting stars: rare on purpose, one every 12 to 40 seconds per slot, staggered start
        const st = shooters.map((_, i) => ({ e: 0, dur: 0, x: 0, y: 0, dx: 0, dy: 0, next: 4 + i * 9 + Math.random() * 10 }));
        const t0 = performance.now();
        let last = 0, lastTwinkle = 0;
        const tick = () => {
            frame = requestAnimationFrame(tick);
            if (document.hidden) return;
            const t = (performance.now() - t0) / 1000;
            const step = Math.min(Math.max(t - last, 0), 0.25);
            last = t;
            if (t - lastTwinkle > 0.05) {
                lastTwinkle = t;
                stars.forEach((s, i) => { s.style.opacity = String(0.58 + 0.42 * Math.sin(2 * Math.PI * t / plan[i][0] + plan[i][1])); });
            }
            const w = Math.max(400, innerWidth), h = Math.max(300, innerHeight);
            shooters.forEach((s, i) => {
                const q = st[i];
                if (q.dur <= 0) {
                    if (t < q.next) return;
                    const angle = Math.random() < .5 ? .35 + Math.random() * .5 : Math.PI - (.35 + Math.random() * .5);
                    const travel = 260 + Math.random() * 420;
                    Object.assign(q, { e: 0, dur: .55 + Math.random() * .5, x: Math.random() * w, y: Math.random() * h * .6,
                        dx: Math.cos(angle) * travel, dy: Math.sin(angle) * travel });
                    s.style.width = `${110 + Math.random() * 90}px`;
                    return;
                }
                q.e += step;
                const p = q.e / q.dur;
                if (p >= 1) { s.style.opacity = "0"; q.dur = 0; q.next = t + 12 + Math.random() * 28; return; }
                // In fast, out slow: the head leads and the streak dies away
                s.style.transform = `translate(${q.x + q.dx * p}px, ${q.y + q.dy * p}px) rotate(${Math.atan2(q.dy, q.dx)}rad)`;
                s.style.opacity = String(Math.sin(Math.PI * p ** .75));
            });
        };
        frame = requestAnimationFrame(tick);
    },

    stop() {
        cancelAnimationFrame(frame);
        root?.remove();
        root = null;
    },
};
