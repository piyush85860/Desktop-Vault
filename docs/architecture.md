# Architecture Notes

## System boundary

The Electron renderer presents the user interface. The Electron main process owns privileged desktop integration and communicates with the C++ backend through a narrowly scoped IPC boundary. The backend owns vault lifecycle, authentication, keys, storage, file operations, import/export, and the WinFsp adapter. The built-in explorer and WinFsp must call the same backend storage interfaces.

## Data locations

Vaults are ordinary directories created on storage the user already has, such as a selected folder on an NTFS drive. Desktop Locker owns the vault format inside that directory; vault file contents and protected metadata are encrypted at rest. This is not a separate physical volume or storage device owned by the application. The installation directory stays separate from user vault directories so uninstalling the app does not remove vault data. Default location selection and portable vault discovery remain open decisions. The on-disk vault format is also open; do not create user data until those decisions are made.

When a vault is unlocked, the backend uses the master password to unwrap its VEK (or the recovery key to unwrap it during recovery). The VEK decrypts file contents for authorized operations. The master password itself is not the file encryption key and must not be stored. Locking removes backend access to the VEK and rejects further vault operations, subject to the documented handling of in-flight and already-open handles.

## Security design work required before implementation

- Define assets, trust boundaries, attacker capabilities, and plaintext exposure points.
- Specify password and recovery key derivation, wrapped VEK metadata, nonce handling, and versioning using vetted library APIs.
- Specify lock behavior for outstanding handles, concurrent operations, caches, and memory-mapped access.
- Specify authenticated metadata, atomic updates, interrupted import recovery, and corruption handling.
- Define IPC authentication/authorization and secret lifetime rules.

## Current backend slice

`backend/src/crypto/key_protection.cpp` starts the VEK key-protection boundary. A random 32-byte VEK can be wrapped independently with a master-password-derived Argon2id key or a random recovery secret, using XChaCha20-Poly1305 with the vault ID as associated data. The master password is not stored. This module is deliberately not connected to the renderer or persistent vault data yet.

The C++ compiler is present. vcpkg downloaded its CMake tool, but the libsodium package build stopped because the Visual Studio installation does not include the Windows SDK resource compiler (`rc.exe`). The module must be compiled and reviewed before it is integrated with vault creation.

Electron now exposes a typed, read-only `getBackendStatus()` IPC call. The main process reports that the native core is not linked; no secret or vault operation is sent across IPC yet.
