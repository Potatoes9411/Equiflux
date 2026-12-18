# Equiflux

A port of [Equicord](https://github.com/Equicord/Equicord) (a [Vencord](https://github.com/Vendicated/Vencord) fork) to [Fluxer](https://github.com/fluxerapp/fluxer), for the desktop app and the web client.
Not affiliated with Fluxer, Equicord or Vencord. GPL-3.0-or-later, like Equicord.

## Install (Fluxer desktop app, Windows)

1. Download **Equiflux-Setup.exe** from the [latest release](https://github.com/Potatoes9411/Equiflux/releases/latest).
2. Run it and click **Install**. Fluxer closes for a moment and reopens with Equiflux.
   The installer isn't code-signed yet, so Windows may show "Windows protected your PC": click **More info**, then **Run anyway**.
3. In Fluxer, open **Settings**: there's a new **Equiflux** section with Plugins, QuickCSS and About & Updates.

Equiflux updates itself from this repo's releases (you can turn that off in About & Updates), and puts itself back
automatically after Fluxer updates. Uninstall it from Windows **Settings > Apps > Equiflux for Fluxer**.
No admin rights needed; everything goes in `%LOCALAPPDATA%\Equiflux`.

## Install (Fluxer desktop app, Linux)

```sh
curl -fsSL https://github.com/Potatoes9411/Equiflux/releases/latest/download/install-linux.sh | bash
```

Works with Fluxer's .deb, .rpm and AUR packages and the tarball. It asks for sudo when Fluxer is installed system-wide
(in `/opt`), keeps Equiflux in `~/.local/share/equiflux` and checks every download against the release's checksums.
The AppImage and Flatpak versions of Fluxer are read-only, so they can't be modded.
Uninstall with `bash ~/.local/share/equiflux/install-linux.sh --uninstall`. After a Fluxer update installed with sudo, run the install command again.

### From source

Quit Fluxer completely (tray icon, Quit), then `npm install` and `npm run install:desktop`.
`npm run uninstall:desktop` restores Fluxer's original files. `npm run release` builds the installer and update files into `dist/release`.

How it works: like Equicord on Discord, Fluxer's `resources/app.asar` is moved to `_app.asar` and a folder named `app.asar` holds a small loader.
That loader adds `'unsafe-eval'` to Fluxer's own CSP (nothing else changes), registers a preload that injects Equiflux into the page before Fluxer's scripts,
then starts Fluxer's real archive. Startup is logged to `equiflux.log`.

## Install (browser extension)

```
npm install
npm run build
```

Then load `dist/extension` as an unpacked extension:

- **Chrome / Edge** (111+): `chrome://extensions` → Developer mode → Load unpacked → pick `dist/extension`.
- **Firefox** (128+): `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → pick `dist/extension/manifest.json`.

Open https://web.fluxer.app and press **Ctrl+Shift+E** for the Equiflux settings window.

For a self-hosted Fluxer instance, add its host to `matches`, `host_permissions` (manifest.json) and `requestDomains` (rules.json) in `browser/`.

## What's ported

| Equicord piece | Equiflux | Notes |
| --- | --- | --- |
| Webpack patcher (`patchWebpack.ts`) | `src/webpack/patchWebpack.ts` | Hooks Fluxer's Rspack runtime; same `find`/`replacement`/`\i`/`$self` patch format |
| Finders (`findByProps`, `findByCode`, `mapMangledModule`, `waitFor`, `search`, `extract`…) | `src/webpack/webpack.ts` | Plus `findStore` for Fluxer's MobX stores |
| Plugin manager, `definePlugin`, plugin settings | `src/api/PluginManager.ts`, `src/api/Settings.ts` | Settings in `localStorage` |
| MessageEvents API | `src/api/MessageEvents.ts`, `src/plugins/_api` | Pre-send and pre-edit listeners |
| QuickCSS, settings UI | `src/plugins/_core/settings.ts`, `src/components` | Own window (Ctrl+Shift+E), not yet a tab in Fluxer's settings |
| Context menu API, gateway events API (Flux dispatcher equivalent), modals | `src/api/ContextMenu.ts`, `src/api/Gateway.ts`, `src/components/Modal.tsx` | Menus are told apart by their props (`message`, `user`, `media`, `channel`, `guild`) |
| AlwaysTrust, ClearURLs, ConsoleShortcuts, CopyUserMention, MessageClickActions, MessageLogger, MessageNotifier, NoDevtoolsWarning, NoReplyMention, ReverseImageSearch, SilentTyping, TextReplace, Unindent, ViewRaw | `src/plugins` | |

## How it differs from Discord

- **Rspack, not Webpack.** The runtime has the same shape (`u.m`, `u.d`, `u.p`), with the chunk global `rspackChunkfluxer_app`. Factories are object methods (`123(e,t,n){…}`).
- **No module cache.** Fluxer's runtime doesn't expose `wreq.c`, so the patcher records every module in its own `cache` as it runs.
- **Export names are mangled** (`n.d(t,{pU:()=>o})`). Use `findByCode`/`mapMangledModule` for functions. Store **method** names are kept, so stores are found with `findStore("getUser", "getUserByTag")`. Find the method names in `fluxer_app/src/features/<feature>/state/*.ts`.
- **Strict CSP.** Fluxer's CSP blocks `eval`, which the patcher needs, and inline scripts. The extension removes the CSP header on web.fluxer.app, as Equicord's own web extension does on Discord. That also removes the CSP's protection for that page. A userscript can't do this, so there's no userscript build.
- **Good patch anchors.** Fluxer keeps its log messages (`"Enqueueing message for channel"`) and every component's `data-flx` label (`"ui.action-menu.context-menu.menu-group.group"`) in production, which work well as `find` strings.
- **Components are MobX `observer`s**, which hide their source from `findComponentByCode`. Capture them with a patch instead (see `plugins/_api/contextMenu.ts`).

## Writing / porting a plugin

Equicord plugins can't be copied as they are: their `find`s and regexes target Discord's code. Keep the plugin's logic and rewrite its patches against Fluxer's source. Then check them against the live bundle:

```
# download the current bundle (the runtime chunk lists every chunk hash)
npm run checkPatches -- path/to/downloaded/assets
npm test
```

`checkPatches` parses the bundle without running it. It applies every patch and fails if a `find` doesn't match exactly one module, a replacement has no effect, or the patched code doesn't parse.

## Not done yet

- Re-installing automatically after Fluxer updates.
- A tab inside Fluxer's own settings modal.
- The other ~300 Equicord plugins: each one needs its patches rewritten for Fluxer.

## Credits

Equiflux is built on the work of [Vencord](https://github.com/Vendicated/Vencord) by Vendicated and contributors, and
[Equicord](https://github.com/Equicord/Equicord) by the Equicord contributors. The patcher and the ported plugins are based on their code,
licensed under the GNU GPL v3 or later; see [LICENSE](LICENSE). Not affiliated with or supported by Fluxer, Equicord or Vencord.
