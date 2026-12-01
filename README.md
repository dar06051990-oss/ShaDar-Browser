# ShaDar Browser

<img src="ShaDar.png" width="96" alt="ShaDar Browser icon">

**A personal Chromium-based desktop browser with Opera-inspired tab islands and Speed Dial.** Built with Electron for Windows x64. Current version: **0.6.5 (preview)**.

## Features

- Automatic, color-coded tab islands; collapsing keeps the active page visible; tabs can be moved without activating them.
- Custom Speed Dial with folders, backgrounds, search and configurable tiles.
- Sidebar, bookmarks, browsing history, session restoration and three recovery backups.
- Highlight matching open tabs when hovering links, duplicate tabs or saved bookmarks.
- Built-in ad/tracker filtering and popup blocking, with site exceptions.
- In-page Google translation (experimental), language rules and original-text restoration.
- Download progress, speed, pause/resume, history and file location shortcuts.
- Bookmark, tab and CSV password imports; experimental encrypted password manager.
- Fullscreen video, experimental picture-in-picture and browser keyboard shortcuts.

## Installation (Windows x64)

Use the installer published under Releases when available. The online installer needs internet access to obtain runtime components. The offline installer built below includes Electron and runtime dependencies. Installers are unsigned; Windows may display a warning.

## Run from source

Install [Node.js LTS](https://nodejs.org/) and run `Start.bat`, or execute:

```sh
npm install
npm start
```

## Build the standalone installer

Run `Build Setup.bat` on Windows with Node.js LTS and internet access, or:

```sh
npm install
npm test
npm run build:setup
```

The NSIS installer is generated in `dist/ShaDar-Browser-Setup-v0.6.5.exe`. The bundled application does not require Node.js to be installed separately. Electron and electron-builder currently use `latest`; builds are not pinned to a reproducible engine version.

## Profile and privacy

The existing profile is retained at `%APPDATA%\PersonalBrowser`. Back up this folder before upgrading. Do not publish profile contents, exported password CSV files, cookies or session data.

Ad filtering uses [Ghostery Adblocker](https://github.com/ghostery/adblocker) and public filter lists. Page translation uses an unofficial Google Translate endpoint and sends selected page text to Google; availability and confidentiality depend on the service. Password storage uses Electron safeStorage on Windows. The password manager has not undergone an independent security audit.

## Project status

This is a development preview, not a security-audited general-purpose browser. Do not use it for banking, sensitive accounts or other high-risk activities. Windows installer execution, live filtering, translation and credential handling require further integration testing. Chromium extension compatibility, DRM, sync and complete site permissions are not implemented. `npm test` runs 19 suites of unit and simulated integration tests; these do not replace testing in a real browser.

See `README.txt` for development history and `BUILD-README.txt` for Russian-language build instructions.

## License

Project license has not yet been selected. Third-party components retain their respective licenses.
