/*
 * Equiflux, a port of Equicord to Fluxer
 * Holo: when someone says "holo", a hole tears open in the middle of the Fluxer window and you can see through it.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import { isDnd } from "../utils/dnd";
import definePlugin, { OptionType } from "../utils/types";
import { SelectedChannelStore, UserStore } from "../webpack/common";

const settings = definePluginSettings({
    size: { type: OptionType.NUMBER, description: "How big the hole gets, in percent of the window", default: 45 },
    seconds: { type: OptionType.NUMBER, description: "How long the hole stays open, in seconds", default: 2.5 },
    onlyCurrentChannel: { type: OptionType.BOOLEAN, description: "Only for messages in the channel you have open", default: true },
    includeSelf: { type: OptionType.BOOLEAN, description: "Also when you say holo yourself", default: true },
    sound: { type: OptionType.BOOLEAN, description: "Play a tearing sound (not on Do Not Disturb)", default: true },
});

const native = () => (window as any).EquifluxNative;
let busy = false;
let canvas: HTMLCanvasElement | undefined;
let ctx: AudioContext | undefined;

// A jagged ring: radius per angle, so the edge looks torn rather than round
function makeEdge(points = 72) {
    const r: number[] = [];
    for (let i = 0; i < points; i++) r.push(0.72 + Math.random() * 0.4 - (i % 3 === 0 ? Math.random() * 0.25 : 0));
    return r;
}
function radiusAt(edge: number[], a: number) {
    const n = edge.length, f = ((a / (Math.PI * 2)) % 1 + 1) % 1 * n, i = Math.floor(f), t = f - i;
    return edge[i] * (1 - t) + edge[(i + 1) % n] * t;
}

/** The window minus the hole, as horizontal strips (fractions of the window) */
function shapeFor(edge: number[], R: number, W: number, H: number) {
    const rects: { x: number; y: number; w: number; h: number; }[] = [];
    const step = 4, cx = W / 2, cy = H / 2;
    for (let y = 0; y < H; y += step) {
        const dy = y + step / 2 - cy;
        // Find where this row enters and leaves the hole
        let left = Infinity, right = -Infinity;
        for (let x = 0; x < W; x += 3) {
            const dx = x - cx, d = Math.hypot(dx, dy);
            if (d < R * radiusAt(edge, Math.atan2(dy, dx))) { left = Math.min(left, x); right = Math.max(right, x); }
        }
        if (left === Infinity) rects.push({ x: 0, y: y / H, w: 1, h: step / H });
        else {
            if (left > 0) rects.push({ x: 0, y: y / H, w: left / W, h: step / H });
            if (right < W) rects.push({ x: (right + 3) / W, y: y / H, w: (W - right - 3) / W, h: step / H });
        }
    }
    return rects;
}

type Bit = { x: number; y: number; vx: number; vy: number; r: number; spin: number; a: number; life: number; };
let bits: Bit[] = [];
function burst(W: number, H: number, R: number, edge: number[]) {
    for (let i = 0; i < 70; i++) {
        const a = Math.random() * Math.PI * 2, r = R * radiusAt(edge, a), sp = 4 + Math.random() * 11;
        bits.push({ x: W / 2 + Math.cos(a) * r, y: H / 2 + Math.sin(a) * r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3, r: 2 + Math.random() * 7, spin: Math.random() * 6, a, life: 1 });
    }
}
function drawBits(g: CanvasRenderingContext2D) {
    for (const b of bits) {
        b.x += b.vx; b.y += b.vy; b.vy += 0.6; b.vx *= 0.98; b.spin += 0.3; b.life -= 0.025;
        if (b.life <= 0) continue;
        g.save(); g.globalAlpha = Math.max(0, b.life); g.translate(b.x, b.y); g.rotate(b.spin);
        g.fillStyle = Math.random() < 0.15 ? "rgba(255,150,70,.9)" : "rgba(30,26,34,.95)";
        g.beginPath(); g.moveTo(-b.r, -b.r * 0.4); g.lineTo(b.r * 0.8, -b.r * 0.7); g.lineTo(b.r * 0.4, b.r); g.closePath(); g.fill();
        g.restore();
    }
    bits = bits.filter(b => b.life > 0);
}

function drawRim(edge: number[], R: number, W: number, H: number, cracks: number[][], crackGrow = 1) {
    if (!canvas) return;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    if (R < 2) { drawBits(g); return; }
    const cx = W / 2, cy = H / 2;
    const path = (scale: number) => {
        g.beginPath();
        for (let i = 0; i <= 144; i++) {
            const a = i / 144 * Math.PI * 2, r = R * radiusAt(edge, a) * scale;
            const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.closePath();
    };
    // Scorched, torn rim
    g.save();
    g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = 28;
    path(1.04); g.lineWidth = 14; g.strokeStyle = "rgba(20,10,8,.95)"; g.stroke();
    g.restore();
    path(1.09); g.lineWidth = 3; g.strokeStyle = "rgba(255,140,60,.55)"; g.stroke();
    // Cracks running out from the hole
    g.strokeStyle = "rgba(0,0,0,.75)"; g.lineWidth = 2;
    for (const [a, len, bend] of cracks) {
        const r0 = R * radiusAt(edge, a);
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        const L = len * R * crackGrow, mid = r0 + L * 0.5;
        g.lineTo(cx + Math.cos(a + bend) * mid, cy + Math.sin(a + bend) * mid);
        g.lineTo(cx + Math.cos(a - bend) * (r0 + L), cy + Math.sin(a - bend) * (r0 + L));
        g.stroke();
    }
    drawBits(g);
}

/** Quick jolt of the whole app when the hole rips open */
function shake() {
    const el = document.getElementById("root") ?? document.body;
    el.animate([
        { transform: "translate(0,0)" }, { transform: "translate(-9px,6px) rotate(-.4deg)" }, { transform: "translate(8px,-7px) rotate(.4deg)" },
        { transform: "translate(-6px,-4px)" }, { transform: "translate(5px,5px)" }, { transform: "translate(-2px,2px)" }, { transform: "translate(0,0)" },
    ], { duration: 380, easing: "ease-out" });
}

function tearSound() {
    if (!settings.store.sound || isDnd()) return;
    ctx ??= new AudioContext();
    const ac = ctx, t = ac.currentTime;
    const b = ac.createBuffer(1, ac.sampleRate * 0.7, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.35);
    const src = ac.createBufferSource(); src.buffer = b;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(3500, t + 0.6);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    src.connect(f).connect(g).connect(ac.destination); src.start(t);
}

async function tear() {
    const hole = native()?.windowHole;
    if (busy || !hole) return;
    busy = true;
    const edge = makeEdge();
    const cracks = Array.from({ length: 9 }, () => [Math.random() * Math.PI * 2, 0.15 + Math.random() * 0.35, (Math.random() - 0.5) * 0.15]);
    const W = innerWidth, H = innerHeight;
    const maxR = Math.min(W, H) * Math.max(10, Math.min(90, Number(settings.store.size) || 45)) / 200;
    const hold = Math.max(0.5, Math.min(10, Number(settings.store.seconds) || 2.5)) * 1000;
    canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646";
    document.body.append(canvas);
    tearSound();

    let crackGrow = 0;
    const frame = async (R: number) => { drawRim(edge, R, W, H, cracks, crackGrow); await hole(R < 2 ? [] : shapeFor(edge, R, W, H)); };
    const animate = async (from: number, to: number, ms: number, ease: (x: number) => number, opening = false) => {
        const t0 = performance.now();
        for (;;) {
            const p = Math.min(1, (performance.now() - t0) / ms);
            if (opening) {
                // The torn edge keeps shifting while it rips, and the cracks race outward
                for (let i = 0; i < edge.length; i++) edge[i] = Math.max(0.5, Math.min(1.25, edge[i] + (Math.random() - 0.5) * 0.06 * (1 - p)));
                crackGrow = Math.min(1, p * 1.4);
            }
            await frame(from + (to - from) * ease(p));
            if (p >= 1) break;
            await new Promise(r => setTimeout(r, 33));
        }
    };
    try {
        shake();
        burst(W, H, maxR * 0.25, edge);
        await animate(0, maxR, 450, x => 1 - (1 - x) ** 3, true);  // rips open fast
        burst(W, H, maxR, edge);
        // Hold open, still drawing so the debris finishes falling
        const until = performance.now() + hold;
        while (performance.now() < until) { drawRim(edge, maxR, W, H, cracks, 1); await new Promise(r => setTimeout(r, 33)); }
        await animate(maxR, 0, 700, x => x * x);                    // heals shut
    } catch (e) {
        console.warn("[Equiflux] Holo:", e);
    } finally {
        await hole([]).catch(() => { });
        canvas?.remove(); canvas = undefined;
        bits = [];
        busy = false;
    }
}

export default definePlugin({
    name: "Holo",
    description: "When someone says \"holo\", a hole tears through the middle of the Fluxer window so you can see what's behind it. Windows and Linux only.",
    tags: ["Fun"],
    authors: [{ name: "Potatoes9411" }],
    dependencies: ["GatewayAPI"],
    settings,
    gateway: {
        MESSAGE_CREATE(m: any) {
            if (!/\bholo\b/i.test(m?.content ?? "")) return;
            if (!settings.store.includeSelf && m.author?.id === UserStore.currentUserId) return;
            if (settings.store.onlyCurrentChannel && m.channel_id !== SelectedChannelStore.currentChannelId) return;
            if (!document.hasFocus()) return;
            void tear();
        },
    },
    stop() { void native()?.windowHole?.([]); canvas?.remove(); canvas = undefined; ctx?.close(); ctx = undefined; busy = false; },
});
