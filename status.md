# Desktop Locker project status

Last reviewed: 2027-01-02

This file tracks the implementation against [`Plan.md`](Plan.md). It describes what runs today, what remains, the intended implementation order, and current blockers.

## Product model

Desktop Locker will create a vault directory on storage the user already has, such as a chosen folder on an NTFS drive. The app does not provide a separate physical storage device. Files and vault metadata inside that directory will be encrypted at rest.

The master password will unlock a vault encryption key (VEK); the VEK will encrypt and decrypt file data. The master password is not itself the file encryption key and must not be saved. A separate recovery key will independently unlock the same VEK. While the vault is unlocked, authorized operations can use the VEK. Locking should remove backend access to the key and reject later operations, with explicit handling for active and stale file handles.

## What is in place

- Electron, React, and TypeScript project structure and an explorer UI preview based on the supplied PDF.
- Preview UI for navigation, tabs, file and folder metadata actions, details, and the compact Sessions rail.
- First-run preview with master-password confirmation and recovery-key display, copy, download, print, and save confirmation.
- Typed, read-only Electron IPC for reporting whether the native backend is connected. The main process validates the calling window; context isolation is enabled.
- C++ key-protection source for secure memory, random VEK and recovery-secret creation, password-based Argon2id wrapping, and XChaCha20-Poly1305 key envelopes.
- Architecture, threat-model, plan-audit, and development-roadmap documentation.
- Frontend `npm.cmd run typecheck` and production `npm.cmd run build` pass.

## Important limits of the current implementation

- The explorer is still a preview. It stores demo names and metadata in browser local storage; it does not read, create, or encrypt real files.
- The onboarding form does not create a vault. Its recovery key is generated in the renderer and is not the C++ recovery secret; the entered password is not sent to or stored by the backend.
- The C++ crypto source has not compiled on this machine and is not loaded by Electron.
- There is no vault directory format, SQLite metadata layer, encrypted file-data engine, real create/unlock/lock flow, or recovery reset.
- There is no WinFsp drive, real import/export, installer behavior, or guarantee of crash-safe operations.
- Do not use the current preview to protect sensitive files.

## Remaining work and implementation plan

Work is ordered by dependency. Each stage should be compiled or reviewed before higher layers depend on it.

1. **Unblock and verify native builds.** Install or select a Windows C++ toolchain that includes the Windows SDK resource compiler (`rc.exe`), CMake, and libsodium. Build the existing C++ target and fix compiler issues before integrating it.
2. **Specify the vault directory format.** Decide where a vault directory can be created, how it is discovered, what metadata SQLite stores, what filenames/metadata remain visible, and how encrypted file objects or chunks are laid out. Define versioning, integrity checks, atomic updates, and interrupted-write recovery. Record the decisions before creating user vault data.
3. **Finish key and credential lifecycle in C++.** Validate password and recovery envelopes; implement serialization and safe persistence; define password reset and change behavior; ensure secret lifetimes and errors are controlled. Keep the VEK independently wrapped by password and recovery credentials.
4. **Create the vault storage engine.** Create/open vault directories on user-selected existing storage, encrypt and decrypt file data through the VEK, persist metadata, and implement file/folder operations. Add lock/unlock behavior that protects concurrent operations and handles.
5. **Connect Electron safely.** Load the native backend from the Electron main process. Add narrow typed IPC operations for vault creation, unlock, listing, file actions, recovery, and lock. Keep passwords and recovery keys out of logs, command-line arguments, and renderer local storage. Replace the renderer-generated recovery preview with backend-issued material and only complete setup after the required user confirmation.
6. **Connect the explorer to real storage.** Replace demo metadata state with backend responses. Keep the PDF-based layout while wiring navigation, empty folders, details, create/rename/delete, search, and other supported operations to the vault.
7. **Implement import and export.** Import without changing originals; handle large and interrupted copies; verify results and support safe resumption. Export to ordinary Windows files with a clear warning that exported copies are unprotected.
8. **Add WinFsp.** Expose vault contents through a configurable Windows drive using the same storage engine as the in-app explorer. Enforce locked-state access in the backend and define behavior for stale handles, mappings, caches, and in-flight writes.
9. **Harden and package.** Review security boundaries, corrupt metadata, crash recovery, concurrency, and data preservation. Package the app and ensure uninstall removes application components without deleting user vault directories; verify reinstall and vault discovery.

## Problems and blockers found so far

- **Native dependency build blocked:** the current Visual Studio setup is missing `rc.exe`. vcpkg could not finish building libsodium, so the C++ key-protection source has not been compiled. This is the immediate technical blocker.
- **Storage design still open:** the project requires vaults to live in user-provided storage, but exact directory contents, encryption layout, SQLite schema, metadata visibility, and atomic-write protocol are not decided. Implementing persistence before these decisions could create an unsafe or incompatible vault format.
- **No native integration:** Electron currently only asks for backend status. The UI cannot create or unlock a real vault until a compiled backend and carefully scoped IPC API exist.
- **Preview can be mistaken for protection:** the onboarding screen looks like setup but does not create encrypted storage. Keep the preview label and explanatory copy until the real backend flow replaces it.
- **Windows desktop runtime issue:** the Electron development process has exited on this host even though the browser preview, typecheck, and production build work. Confirm the Electron runtime and packaging setup separately from the storage-engine work.

## Next milestone

Get the native toolchain working, compile the existing crypto slice, and then write down the vault-directory and encrypted-data format decisions. Do not connect renderer credentials or create real vault data until those steps are complete.
