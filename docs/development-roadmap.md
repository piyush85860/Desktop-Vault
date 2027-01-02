# Development Roadmap

This roadmap tracks the requirements in the repository-root `Plan.md`. Status describes implemented behavior, not just planned design.

| Phase | Area | Status | Notes |
|---|---|---|---|
| 1 | C++ fundamentals and toolchain | Blocked | MSVC Build Tools are present, but the available setup lacks the Windows SDK resource compiler (`rc.exe`); the libsodium dependency cannot currently be built. |
| 2 | OS and Windows filesystem fundamentals | Planned | Study Windows file APIs and handle semantics alongside implementation. |
| 3 | Basic C++ file manager | Planned | Build a non-encrypted learning prototype isolated from vault data. |
| 4 | Cryptography | In progress | Added an uncompiled C++ VEK wrapping API using libsodium Argon2id and XChaCha20-Poly1305. No encryption of file contents exists yet. |
| 5 | Encrypted storage | Planned | No vault format, encrypted file data, authenticated metadata, atomicity, or crash recovery is implemented. |
| 6 | Authentication and recovery | Preview only | Onboarding shows a locally generated recovery-key preview and save confirmation. No credentials or envelopes are persisted and password reset is not implemented. |
| 7 | Vault management | Planned | Implement lifecycle and lock semantics. |
| 8 | Internal explorer | Preview only | UI operations change demo metadata in browser local storage. Real file contents and backend operations are not connected. |
| 9 | WinFsp integration | Planned | Add virtual drive backed by the same storage API. |
| 10 | Import/export | Planned | Design transactional transfers and plaintext handling. |
| 11 | Reliability/security hardening | Planned | No reliability or security verification of a storage engine has been done. |
| 12 | Installer/packaging | Planned | Preserve user vault data on uninstall. |

## Architecture decisions from the plan

- Windows desktop target using Electron, React, and TypeScript.
- C++ core backend with WinFsp filesystem integration.
- libsodium, Argon2id, authenticated encryption, and SQLite metadata.
- Internal explorer and virtual drive use the same backend/storage engine.
- Vault data remains separate from application installation data.
- Each vault is stored as a directory on user-provided existing storage; encrypted contents are decrypted for authorized operations after the VEK is unlocked.
- A vault encryption key is independently protected by master-password and recovery-key mechanisms.
- The physical vault format remains undecided; do not assume file-object or chunk storage.

## Current implementation boundary

The current code is a UI preview, typed read-only backend status IPC, and an initial key-protection source slice. There is no native addon or executable integration, actual vault creation, encrypted storage, SQLite schema, WinFsp drive, or real import/export. The key-protection source is not compiled on this host.

## Next work in dependency order

1. Restore a usable Windows C++ toolchain including the Windows SDK resource compiler and libsodium, then compile and review the existing crypto slice.
2. Decide and document the vault envelope, metadata schema, encrypted object/chunk format, atomic write strategy, and recovery behavior before writing user vault data.
3. Implement and persist vault key envelopes and authentication in the native backend; connect only typed operations through Electron main/preload IPC.
4. Implement vault lifecycle, encrypted file operations, and lock semantics in the shared backend.
5. Connect the internal explorer to real backend state, then implement import/export and WinFsp on the same storage interfaces.
6. Harden reliability, security, and packaging, including preservation of user data on uninstall.
