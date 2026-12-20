/*
 * Equiflux, a port of Equicord to Fluxer
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "../api/Settings";
import { quickToggle } from "../utils/quickToggle";
import definePlugin, { OptionType } from "../utils/types";

// Common texting shorthand -> full words. Matched as whole words, case-insensitive.
const SHORTHAND: Record<string, string> = {
    u: "you", ur: "your", r: "are", y: "why", n: "and", b4: "before", bc: "because", cuz: "because", coz: "because",
    pls: "please", plz: "please", thx: "thanks", ty: "thank you", tysm: "thank you so much", np: "no problem",
    idk: "I don't know", idc: "I don't care", imo: "in my opinion", imho: "in my honest opinion", tbh: "to be honest",
    ngl: "not gonna lie", brb: "be right back", btw: "by the way", omw: "on my way", rn: "right now", atm: "at the moment",
    nvm: "never mind", jk: "just kidding", ik: "I know", iirc: "if I remember correctly", afaik: "as far as I know",
    fyi: "for your information", irl: "in real life", smh: "shaking my head", wdym: "what do you mean", wyd: "what are you doing",
    hbu: "how about you", wbu: "what about you", ofc: "of course", tho: "though", thru: "through", gonna: "going to",
    wanna: "want to", gotta: "got to", dunno: "don't know", lemme: "let me", gimme: "give me", k: "okay", kk: "okay", ok: "okay",
    msg: "message", ppl: "people", sry: "sorry", srry: "sorry", abt: "about", w: "with", wo: "without", bday: "birthday",
    prob: "probably", prolly: "probably", def: "definitely", obv: "obviously", tmrw: "tomorrow", tmr: "tomorrow", "2day": "today",
    "2nite": "tonight", l8r: "later", gr8: "great", m8: "mate", ttyl: "talk to you later", gtg: "got to go", g2g: "got to go",
};

// Missing apostrophes and lone "i"
const GRAMMAR: Record<string, string> = {
    i: "I", im: "I'm", ive: "I've", ill: "I'll", id: "I'd", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't",
    wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", couldnt: "couldn't", shouldnt: "shouldn't",
    wouldnt: "wouldn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", thats: "that's", whats: "what's", wheres: "where's",
    theres: "there's", youre: "you're", youve: "you've", youll: "you'll", theyre: "they're", theyve: "they've", lets: "let's",
    alot: "a lot", definately: "definitely", recieve: "receive", seperate: "separate", untill: "until", wierd: "weird", teh: "the",
};

const settings = definePluginSettings({
    active: {
        type: OptionType.BOOLEAN,
        description: "Change your messages. Alt+Shift+G switches this on or off from anywhere." ,
        default: true,
    },
    shorthand: { type: OptionType.BOOLEAN, description: "Expand texting shorthand (u → you, idk → I don't know, rn → right now…)", default: true },
    grammar: { type: OptionType.BOOLEAN, description: "Fix common mistakes (i → I, dont → don't, alot → a lot…)", default: true },
    punctuate: { type: OptionType.BOOLEAN, description: "End sentences with a full stop (or ? for questions)", default: true },
    spacing: { type: OptionType.BOOLEAN, description: "Tidy spacing (double spaces, space before punctuation)", default: true },
    keepSlang: { type: OptionType.STRING, description: "Words never to change, separated by spaces (e.g. lol lmao)", default: "lol lmao lmfao rofl xd" },
});

const QUESTION = /^(who|what|when|where|why|how|which|whose|is|are|am|was|were|do|does|did|can|could|will|would|should|shall|have|has|had|may|might|isn't|aren't|don't|doesn't|didn't|can't|won't|wouldn't|shouldn't)\b/i;

function fixPlain(text: string) {
    const s = settings.store;
    const keep = new Set(String(s.keepSlang ?? "").toLowerCase().split(/\s+/).filter(Boolean));
    const dict: Record<string, string> = { ...(s.shorthand ? SHORTHAND : {}), ...(s.grammar ? GRAMMAR : {}) };
    // Words, leaving URLs, mentions, emoji and anything with other symbols alone
    text = text.replace(/(^|[\s(])([A-Za-z0-9']+)(?=$|[\s.,!?;:)])/g, (m, pre, word) => {
        const lw = word.toLowerCase();
        if (keep.has(lw) || !(lw in dict)) return m;
        let out = dict[lw];
        if (word.length > 1 && word === word.toUpperCase() && /[A-Z]/.test(word)) return m; // ALL CAPS: on purpose
        if (word[0] !== word[0].toLowerCase() && out[0] !== "I") out = out[0].toUpperCase() + out.slice(1);
        return pre + out;
    });
    if (s.spacing) text = text.replace(/[ \t]{2,}/g, " ").replace(/ +([,.!?;:])(?=\s|$)/g, "$1");
    // Sentences: split on line breaks and end punctuation
    return text.split(/(\n)/).map(line => {
        if (line === "\n" || !line.trim()) return line;
        let l = line;
        if (s.punctuate && /[A-Za-z0-9]$/.test(l.trimEnd()) && l.trim().split(/\s+/).length >= 3) {
            const lastSentence = l.split(/[.!?]\s+/).pop()!.trim();
            l = l.trimEnd() + (QUESTION.test(lastSentence) ? "?" : ".");
        }
        return l;
    }).join("");
}

// Leave code, links, mentions, custom emoji and timestamps exactly as typed
const PROTECTED = /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|<[@#:a-z!&][^>\s]*>|:[\w~-]+:)/g;

function fix(content: string) {
    if (!content || content.startsWith("/")) return content;
    const parts = content.split(PROTECTED);
    // Fix the plain parts; protected parts are kept as placeholders so sentence rules see the whole line
    const marks: string[] = [];
    const joined = parts.map((p, i) => i % 2 ? (marks.push(p), `\u0000${marks.length - 1}\u0000`) : p).join("");
    return fixPlain(joined).replace(/\u0000(\d+)\u0000/g, (_, n) => marks[+n]);
}

export default definePlugin({
    name: "AutoGrammar",
    description: "Expands texting shorthand and fixes grammar and end-of-sentence punctuation as you send (pair with WriteUpperCase for capitals)",
    tags: ["Chat", "Utility"],
    authors: [{ name: "Equiflux" }],
    settings,
    start() { this.stopToggle = quickToggle("AutoGrammar", "G", settings.store); },
    stop() { this.stopToggle?.(); },
    stopToggle: undefined as undefined | (() => void),

    onBeforeMessageSend(_, msg) { if (settings.store.active) msg.content = fix(msg.content); },
    onBeforeMessageEdit(_cid, _mid, msg) { msg.content = fix(msg.content); },
});
