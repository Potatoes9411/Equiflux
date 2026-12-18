// Equiflux isolated-world content script: relays allowlisted fetches from the page to the background worker.
window.addEventListener("message", e => {
    if (e.source !== window || e.data?.type !== "equiflux:fetchJson") return;
    const { id, url } = e.data;
    chrome.runtime.sendMessage({ type: "fetchJson", url }, response => {
        const error = chrome.runtime.lastError?.message ?? response?.error;
        window.postMessage({ type: "equiflux:fetchJson:result", id, result: response?.result, error }, location.origin);
    });
});
