# Plan audit

This audit compares `Plan.md` with the implementation currently in the repository. “Preview” means the UI demonstrates a flow with local demo state; it does not mean the planned backend behavior exists.

| Plan area | Current state | Gap |
|---|---|---|
| Electron, React, TypeScript UI | Present as a browser preview and Electron shell | The renderer is not connected to persistent vault operations. |
| Explorer operations | Preview metadata supports navigation, tabs, sorting, favorites, rename, trash, and related UI | Entries are names and metadata in browser local storage; file bytes are not read, written, or encrypted. |
| First-run setup | Preview includes password confirmation and recovery-key display, copy, download, print, and a save-confirmation checkbox | Setup is not a real vault creation flow. The displayed key is generated in the renderer, is not the backend recovery secret, and is not saved as a key envelope. |
| Typed Electron IPC | Read-only backend status call is exposed with context isolation and sender validation | There is no native backend loading or vault/authentication IPC. No credentials should be passed until the backend interface and secret lifetime are implemented. |
| C++ key protection | Source includes secure-memory wrapper and a VEK wrapping design using Argon2id and XChaCha20-Poly1305 | It has not compiled on this machine; no persisted metadata, actual file encryption, or IPC connection exists. |
| Storage model | Plan calls for encrypted vault data on existing NTFS storage | A vault is a directory on user-selected existing storage, not an app-owned device or separate physical volume. Its contents must be encrypted in place by the backend. |
| Vault lifecycle and authentication | Not implemented | No create/open/unlock/lock lifecycle, password verification, recovery reset, or password change. |
| Encrypted storage and SQLite | Not implemented | Format and schema, metadata confidentiality, integrity, atomicity, and crash recovery remain to be decided and built. |
| WinFsp virtual drive | Not implemented | No visible locked drive, filesystem callbacks, authorization enforcement, or shared storage adapter. |
| Import/export | UI explains the preview limitation | No real file transfer, verification, resume, or plaintext export warning flow. |
| Data preservation and packaging | Not implemented | No installer/uninstaller policy or reinstall discovery for user vault data. |
| Security and reliability | Draft threat model and architecture notes exist | No implemented storage system to harden; no evidence yet for handle revocation, concurrency, corruption recovery, or crash safety. |

## Work completed from this audit

- Updated `docs/development-roadmap.md` to reflect actual implementation status and dependency order.
- Corrected the local `AGENT.md` handoff note: `Plan.md` is populated, and the recovery-key UI remains a preview rather than real authentication.
- Confirmed the preview's recovery-key save confirmation and download affordance are present. They must be replaced with backend-issued key material when native vault creation is connected.

## Immediate blocker

The backend cannot be treated as ready until it compiles against libsodium. The current Windows setup is missing `rc.exe`, which prevented the vcpkg libsodium build. Once the toolchain is available, compile the crypto slice before adding persistence or exposing secret-bearing IPC.
