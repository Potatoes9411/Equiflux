// Equiflux background worker. Only fetches from an allowlist, so pages can't use it as an open proxy.
const ALLOWED = [
    "https://raw.githubusercontent.com/ClearURLs/Rules/",
];

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type !== "fetchJson") return;
    if (typeof msg.url !== "string" || !ALLOWED.some(prefix => msg.url.startsWith(prefix))) {
        sendResponse({ error: "URL not allowed" });
        return;
    }
    fetch(msg.url)
        .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
        .then(result => sendResponse({ result }), err => sendResponse({ error: String(err?.message ?? err) }));
    return true;
});
