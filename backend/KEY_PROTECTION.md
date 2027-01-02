# Key protection core, version 1

This module is the first cryptographic backend slice. `Backend::createVaultKeyMaterial()` creates a random 32-byte vault encryption key (VEK), creates a random recovery secret, and produces independent password and recovery envelopes. It does not store vault files or metadata and it is not connected to the Electron UI yet.

## Credential wrapping

- `generateVek()` creates a fresh 32-byte VEK with libsodium's CSPRNG.
- `wrapWithPassword()` derives a 32-byte wrapping key with libsodium Argon2id using the version 1 moderate work factors, a random 16-byte salt, and a fresh 24-byte XChaCha20-Poly1305 nonce.
- `wrapWithRecoverySecret()` uses a separately generated 32-byte random recovery secret directly as the wrapping key and a fresh XChaCha20-Poly1305 nonce.
- Both methods authenticate the versioned domain string and vault ID as associated data. Moving a wrapped key to another vault ID therefore fails authentication.
- The password and recovery secret are not part of `KeyEnvelope`. The caller persists a distinct envelope for each credential.

`SecureBytes` uses `sodium_malloc`, is move-only, and wipes its contents before freeing. Callers still need to control the lifetime of source spans and should not log or serialize them.

## Versioning boundary

The C++ struct is not an on-disk format. SQLite schema, envelope serialization, migration policy, file-object/chunk layout, and crash-safe writes remain undecided. Do not connect this module to user vault data until those boundaries are specified and reviewed. Future KDF work-factor changes require a new envelope version or explicit stored parameters with strict upper bounds.

## Build dependency

The backend CMake target requires the libsodium C header and library to be discoverable by `find_path` and `find_library`. vcpkg and its CMake tool were downloaded into the workspace, but its libsodium build stopped because the MSVC Windows SDK resource compiler (`rc.exe`) is missing. This source has not been compiled here.
