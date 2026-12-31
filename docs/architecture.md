# Architecture Notes

## System boundary

The Electron renderer presents the user interface. The Electron main process owns privileged desktop integration and communicates with the C++ backend through a narrowly scoped IPC boundary. The backend owns vault lifecycle, authentication, keys, storage, file operations, import/export, and the WinFsp adapter. The built-in explorer and WinFsp must call the same backend storage interfaces.

## Data locations

Keep installed application files separate from user-managed vault data. The final default data location and portable vault discovery behavior remain open decisions. The on-disk vault format is also open; do not create user data until those decisions are made.

## Security design work required before implementation

- Define assets, trust boundaries, attacker capabilities, and plaintext exposure points.
- Specify password and recovery key derivation, wrapped VEK metadata, nonce handling, and versioning using vetted library APIs.
- Specify lock behavior for outstanding handles, concurrent operations, caches, and memory-mapped access.
- Specify authenticated metadata, atomic updates, interrupted import recovery, and corruption handling.
- Define IPC authentication/authorization and secret lifetime rules.
