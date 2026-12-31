# Development Roadmap

This roadmap follows the project plan in `C:\Users\Asus\Documents\locker plan.txt`. Update phase status when implementation work is actually completed.

| Phase | Area | Status | Notes |
|---|---|---|---|
| 1 | C++ fundamentals and toolchain | Planned | Establish compiler, CMake, dependency strategy, and minimal native target. |
| 2 | OS and Windows filesystem fundamentals | Planned | Study Windows file APIs and handle semantics. |
| 3 | Basic C++ file manager | Planned | Build a non-encrypted learning prototype isolated from vault data. |
| 4 | Cryptography | Planned | Select vetted libsodium APIs and document the threat model/key lifecycle first. |
| 5 | Encrypted storage | Planned | Decide format, atomicity, integrity, and crash recovery. |
| 6 | Authentication and recovery | Planned | Define password/recovery key wrapping and UX. |
| 7 | Vault management | Planned | Implement lifecycle and lock semantics. |
| 8 | Internal explorer | Planned | Connect UI to shared backend contracts. |
| 9 | WinFsp integration | Planned | Add virtual drive backed by the same storage API. |
| 10 | Import/export | Planned | Design transactional transfers and plaintext handling. |
| 11 | Reliability/security hardening | Planned | Add dedicated security and fault-injection coverage. |
| 12 | Installer/packaging | Planned | Preserve user vault data on uninstall. |

## Architecture decisions from the plan

- Windows desktop target using Electron, React, and TypeScript.
- C++ core backend with WinFsp filesystem integration.
- libsodium, Argon2id, authenticated encryption, and SQLite metadata.
- Internal explorer and virtual drive use the same backend/storage engine.
- Vault data remains separate from application installation data.
- A vault encryption key is independently protected by master-password and recovery-key mechanisms.
- The physical vault format remains undecided; do not assume file-object or chunk storage.

## First implementation milestone

1. Confirm available Windows toolchain (Node, package manager, CMake, MSVC, and WinFsp SDK).
2. Choose and document the desktop build setup and C++ build generator.
3. Add minimal build configuration without implementing cryptographic or filesystem behavior.
4. Create a threat-model/architecture note before implementing key handling or vault format.
