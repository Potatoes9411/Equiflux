/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Equicord's Snowfall (CopleSnow). Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import definePlugin, { OptionType } from "../utils/types";

const SNOWFLAKE_SVGS = [
    // 6-pointed snowflake
    "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="white" d="M50,10 L55,45 L50,50 L45,45 Z M50,90 L55,55 L50,50 L45,55 Z M10,50 L45,55 L50,50 L45,45 Z M90,50 L55,55 L50,50 L55,45 Z M25,25 L45,45 L50,40 L40,30 Z M75,75 L55,55 L50,60 L60,70 Z M75,25 L55,45 L60,50 L70,40 Z M25,75 L45,55 L40,50 L30,60 Z"/><circle cx="50" cy="50" r="8" fill="white"/></svg>'),
    // 8-pointed star snowflake
    "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="white"><rect x="47" y="5" width="6" height="90" rx="2"/><rect x="5" y="47" width="90" height="6" rx="2"/><rect x="47" y="5" width="6" height="90" rx="2" transform="rotate(45 50 50)"/><rect x="47" y="5" width="6" height="90" rx="2" transform="rotate(-45 50 50)"/><circle cx="50" cy="50" r="10" fill="white"/></g></svg>'),
];

const settings = definePluginSettings({
    typeOfSnow: {
        description: "Change the type of snow displayed (Affects performance).",
        type: OptionType.SELECT,
        options: [
            { label: "Solid (Highest Performance)", value: "solid" },
            { label: "Text (Medium Performance)", value: "text", default: true },
            { label: "Image (Lowest Performance)", value: "image" },
        ],
    },
    maxSize: { description: "Maximum snowflake size (10-50)", type: OptionType.NUMBER, default: 30 },
    speed: { description: "Snowfall speed, higher = faster fall (50-500)", type: OptionType.NUMBER, default: 50 },
    flakesPerSecond: { description: "Snowflakes per second, higher = denser snowfall (1-60)", type: OptionType.NUMBER, default: 5 },
});

const clamp = (v: number, lo: number, hi: number, d: number) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const random = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1) + min);

let field: HTMLDivElement | null = null;
let timer: number | null = null;
const queue: HTMLElement[] = [];

function createFlake(type: string) {
    const el = type === "image" ? document.createElement("img") : document.createElement("div");
    if (type === "image") { (el as HTMLImageElement).src = SNOWFLAKE_SVGS[random(0, SNOWFLAKE_SVGS.length - 1)]; el.setAttribute("draggable", "false"); }
    else if (type === "text") el.textContent = "❄";
    el.className = `snowflake snowflake-${type}`;
    el.dataset.type = type;
    return el;
}

function spawn() {
    if (!field) return;
    const s = settings.store;
    const type = s.typeOfSnow as string;
    const w = innerWidth, h = innerHeight;
    const size = random(10, Math.max(10, clamp(s.maxSize, 10, 50, 30)));
    const opacity = random(5, 10) / 10;
    const angle = random(0, h * 0.8);
    const duration = (h * 10) / (clamp(s.speed, 50, 500, 50) / 50);
    let flake = queue.shift();
    if (!flake || flake.dataset.type !== type) flake = createFlake(type);
    else if (type === "image") (flake as HTMLImageElement).src = SNOWFLAKE_SVGS[random(0, SNOWFLAKE_SVGS.length - 1)];
    Object.assign(flake.style, {
        top: `${-2 * size}px`, left: `${random(0, w - size)}px`, opacity: String(opacity), transform: "none",
        transition: `${duration}ms linear`,
        width: type === "text" ? "" : `${size}px`, height: type === "solid" ? `${size}px` : type === "image" ? "auto" : "",
        fontSize: type === "text" ? `${size}px` : "",
    });
    field.append(flake);
    setTimeout(() => {
        flake!.style.transform = `translate(${random(-100, 100)}px, ${h + size * 2}px) rotate(${angle}deg)`;
        flake!.style.opacity = "0";
    }, 100);
}

function play() {
    if (timer !== null || document.hidden || !document.hasFocus()) return;
    timer = window.setInterval(spawn, 1000 / clamp(settings.store.flakesPerSecond, 1, 60, 5));
}
function pause() { if (timer !== null) { clearInterval(timer); timer = null; } }
const onVisibility = () => document.hidden ? pause() : play();

export default definePlugin({
    name: "Snowfall",
    description: "Let it snow on Fluxer",
    tags: ["Appearance", "Fun"],
    authors: [{ name: "ZcraftElite" }, { name: "square" }],
    settings,
    css: `
#snowfield { pointer-events: none; user-select: none; z-index: 100000; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; overflow: hidden; }
.snowflake { position: absolute; color: #fff; line-height: 1; -webkit-font-smoothing: antialiased; }
.snowflake-solid { border-radius: 50%; background: #ffffff; }
.snowflake-image { filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.5)); }
`,

    start() {
        field = document.createElement("div");
        field.id = "snowfield";
        // Recycle flakes once they finish falling
        field.addEventListener("transitionend", e => {
            const el = e.target as HTMLElement;
            if (el.classList.contains("snowflake") && el.parentNode === field && el.style.opacity === "0") { el.remove(); queue.push(el); }
        });
        document.body.append(field);
        addEventListener("blur", pause);
        addEventListener("focus", play);
        document.addEventListener("visibilitychange", onVisibility);
        play();
    },

    stop() {
        pause();
        removeEventListener("blur", pause);
        removeEventListener("focus", play);
        document.removeEventListener("visibilitychange", onVisibility);
        field?.remove();
        field = null;
        queue.length = 0;
    },
});
