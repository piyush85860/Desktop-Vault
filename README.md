# Desktop Locker

Desktop Locker is a Windows desktop application for encrypted vault storage, an in-app file explorer, and a WinFsp-backed virtual drive. This repository currently contains a browser preview of the explorer UI; encrypted storage is not connected.

## Run the UI preview

1. Install Node.js 22.12 or newer.
2. From the repository root, run `npm.cmd install`.
3. Run `npm.cmd run dev` to open the preview at `http://127.0.0.1:5173/`.

The Electron development command is `npm.cmd run dev:desktop`. The native Electron runtime must be installed for it to launch.

## Explorer preview features

The sample workspace includes multiple vaults and tabs, breadcrumbs, search, list/grid views, sorting, type filters, favorites, recent items, item properties, metadata creation and rename, Trash/restore, copy/cut/paste, drag-and-drop moves, and metadata-only import. Export explains why real files are not available yet.

**Preview data is not encrypted.** The UI saves sample metadata to browser local storage and does not read or store imported file contents. Do not use this preview to protect real data.

## Repository layout

- `apps/desktop` — Electron main/preload, React + TypeScript renderer, and browser preview config.
- `backend` — C++ core scaffold with an initial VEK key-protection module. It is not compiled or connected to vault storage yet.
- `packages/shared` — shared TypeScript contracts.
- `docs` — architecture, threat model, and development roadmap.
- `scripts` and `installer` — future developer and Windows packaging work.
