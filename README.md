# Desktop Locker

Desktop Locker is a Windows desktop application for encrypted vault storage, an in-app file explorer, and a WinFsp-backed virtual drive. This repository is the initial project scaffold based on `C:\Users\Asus\Documents\locker plan.txt`.

## Repository layout

- `apps/desktop` — Electron main/preload process and React + TypeScript renderer.
- `backend` — C++ core, split by authentication, cryptography, storage, vault, filesystem, and import/export responsibilities.
- `packages/shared` — shared TypeScript contracts and types.
- `docs` — architecture, threat model, and development notes.
- `scripts` — local developer and packaging helpers.
- `installer` — future Windows installer configuration.

## Development status

This is a structure-only starting point. Security-sensitive behavior, storage formats, IPC contracts, and WinFsp integration must be designed and reviewed before implementation. See [docs/development-roadmap.md](docs/development-roadmap.md) for the planned phases.

## Planned stack

Electron, React, TypeScript, Tailwind CSS, C++20, WinFsp, libsodium, Argon2id, and SQLite. Exact dependency versions and native build requirements will be selected when the corresponding phase begins.

## Getting started

The scaffold does not yet contain runnable application code. The next milestone is to settle the build toolchain and create the first minimal Electron/React shell plus a CMake-based C++ backend skeleton.

