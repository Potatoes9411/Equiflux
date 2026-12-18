/*
 * Equiflux, a port of Equicord to Fluxer
 * Based on Vencord/Equicord. Copyright (c) Vendicated, Equicord and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export class Logger {
    constructor(public name: string, public color = "#c79bff") { }

    private _log(level: "log" | "info" | "warn" | "error" | "debug", args: any[]) {
        if (level !== "debug") {
            try { (window as any).EquifluxNative?.log?.(`${level} [${this.name}]`, ...args.map(a => a instanceof Error ? a.stack : String(a))); } catch { }
        }
        console[level](
            `%c Equiflux %c %c ${this.name} `,
            "background: #c79bff; color: black; font-weight: bold; border-radius: 5px;",
            "",
            `background: ${this.color}; color: black; font-weight: bold; border-radius: 5px;`,
            ...args
        );
    }

    log(...args: any[]) { this._log("log", args); }
    info(...args: any[]) { this._log("info", args); }
    warn(...args: any[]) { this._log("warn", args); }
    error(...args: any[]) { this._log("error", args); }
    debug(...args: any[]) { if (IS_DEV) this._log("debug", args); }
}
