# DESKTOP LOCKER
### Encrypted Storage & Virtual Filesystem for Windows

## 1. Project Overview

Desktop Locker is a Windows desktop application that provides secure, password-protected storage through an encrypted vault system.

The application will have its own file explorer and will also expose encrypted vaults as a virtual drive inside Windows Explorer.

Users will be able to:

- Create multiple encrypted vaults.
- Protect files and folders using a master password.
- Import existing files and folders from Windows.
- Browse and manage files through our built-in explorer.
- Access vault contents through a Windows virtual drive.
- Lock and unlock vaults.
- Recover access using a recovery key if they forget their master password.
- Export files whenever they need ordinary Windows files.

The central idea is to build our own encrypted storage system rather than simply hiding folders or changing Windows permissions.

---

# 2. Application Interface

We will build our own file explorer inside Desktop Locker using Electron, React and TypeScript.

### Proposed interface

```text
┌─────────────────────────────────────────────────────────────┐
│ Desktop Locker                              ⚙ Settings      │
├───────────────┬─────────────────────────────────────────────┤
│               │                                             │
│  VAULTS       │  Personal                                   │
│               │                                             │
│  📁 Personal  │  📁 Documents                               │
│  📁 Work      │  📁 Pictures                                │
│  📁 Projects  │  📄 notes.txt                               │
│               │  📄 passwords.pdf                           │
│               │                                             │
│               │                                             │
│               │                                             │
├───────────────┴─────────────────────────────────────────────┤
│ Storage: 12.4 GB                 Status: Unlocked            │
└─────────────────────────────────────────────────────────────┘
```

### File Explorer Features

**Basic operations**
- Create files and folders.
- Delete files and folders.
- Rename.
- Copy and paste.
- Cut and move.
- Drag and drop.
- Search.
- Sort and filter.
- File properties.

**Advanced features**
- Multiple tabs.
- Breadcrumb navigation.
- File previews.
- Context menus.
- Storage usage.
- File metadata.
- Import and export.
- Vault management.

The objective is to provide an experience similar to Windows Explorer, but specifically designed for encrypted storage.

---

# 3. Virtual Drive Integration

One of the main features will be a virtual drive visible inside Windows Explorer.

We will use WinFsp to implement this.

### Proposed Windows Explorer view

```text
This PC
│
├── Local Disk (C:)
│
├── Local Disk (D:)
│
└── Desktop Locker (Z:)
```

The drive letter should be configurable.

### Virtual Drive States

| State | Behaviour |
|---|---|
| Locked | Drive remains visible, contents inaccessible |
| Authenticating | Authentication required |
| Unlocked | Normal file operations allowed |

Example:

```text
Z:\
│
├── Personal
│    ├── Documents
│    └── Pictures
│
├── Work
│    ├── Projects
│    └── Reports
│
└── Other
```

### Important Behaviour

- The drive should remain visible when locked.
- Unauthorized read/write operations must be rejected.
- Opening the drive can trigger an authentication window.
- Successful authentication makes the relevant vault accessible.
- Locking a vault must prevent new unauthorized operations.

We must also handle existing file handles, memory-mapped files, caching and concurrent operations safely.

A password prompt alone is not sufficient. WinFsp and our backend must enforce access restrictions.

---

# 4. C++ Backend Architecture

We have decided to use C++ for the core backend.

The backend will coordinate encryption, storage, authentication, vault management and filesystem operations.

### Backend Components

| Component | Responsibility |
|---|---|
| Vault Manager | Create, open, close and manage vaults |
| Authentication Manager | Master password verification |
| Key Manager | Generate, protect and manage encryption keys |
| Encryption Engine | Encrypt and decrypt data |
| Storage Manager | Read and write encrypted data |
| File Operations | Create, delete, rename, move and copy |
| Import/Export Manager | Transfer files between Windows and vaults |
| Filesystem Interface | Connect our backend to WinFsp |

### Overall Architecture

```text
                 Desktop Locker
                        |
                Electron + React
                        |
                    IPC Bridge
                        |
                  C++ Backend
                        |
       ┌────────────────┼────────────────┐
       │                │                │
  Vault Manager   Encryption Engine  Storage Manager
       │                │                │
       └────────────────┼────────────────┘
                        |
                 Storage Engine
                        |
              ┌─────────┴─────────┐
              │                   │
       Internal Explorer       WinFsp
                                  |
                            Windows Explorer
                                  |
                                 Z:
```

Both explorers must communicate with the same underlying storage engine.

We should not implement separate encryption or file-management logic for the two interfaces.

The internal explorer should also continue working independently of WinFsp whenever the backend and vault are operational.

---

# 5. Physical Storage Architecture — NTFS

We will use the existing Windows filesystem, NTFS, for physically storing encrypted vault data.

We are not building a replacement for NTFS.

We are building a storage system on top of it.

### Proposed storage structure

```text
D:\
│
└── DesktopLockerData\
     │
     ├── Vaults\
     │    │
     │    ├── Personal\
     │    │    ├── encrypted_data
     │    │    └── metadata
     │    │
     │    └── Work\
     │         ├── encrypted_data
     │         └── metadata
     │
     └── Database\
          └── locker.db
```

The exact physical storage format will be finalized during implementation.

Possible approaches include encrypted file objects or encrypted chunks.

The important requirement is that the underlying managed storage must not expose the original documents as readable plaintext files.

### Responsibilities

| Technology | Responsibility |
|---|---|
| NTFS | Physical storage |
| C++ | Storage and application logic |
| WinFsp | Virtual filesystem |
| libsodium | Cryptographic operations |
| SQLite | Metadata database |

Our backend will communicate with NTFS through normal Windows filesystem APIs.

---

# 6. Encryption Architecture

Security is the foundation of Desktop Locker.

We will implement actual encryption rather than relying on hidden folders or Windows permissions.

### Proposed cryptographic technologies

| Technology | Purpose |
|---|---|
| Argon2id | Password-based key derivation |
| libsodium | Cryptographic library |
| XChaCha20-Poly1305 | Authenticated encryption |
| Random encryption keys | Protect vault data |

We will use established cryptographic implementations rather than creating our own algorithms.

### Vault Encryption Key

Each vault will have its own randomly generated Vault Encryption Key (VEK).

This key encrypts the actual files.

The master password will not directly encrypt every file.

Instead, it will protect access to the VEK.

This separation is important because changing a password should not require encrypting all the files again.

---

# 7. Master Password Authentication

Every vault will have its own authentication mechanism.

### Initial Setup

1. User creates a vault.
2. User sets a master password.
3. Application generates a random VEK.
4. Argon2id derives a key from the master password.
5. The derived key protects the VEK.
6. The protected VEK is stored with the vault metadata.

The master password itself must never be stored.

### Unlocking

When the user enters their master password:

1. Backend derives the password-based key.
2. Attempts to unlock the protected VEK.
3. Authenticated decryption verifies whether the correct key was derived.
4. If successful, the vault becomes accessible.

---

# 8. Forgot Password and Recovery System

This is a mandatory security feature.

We do not want users permanently losing access to their files simply because they forgot their master password.

However, we also cannot secretly recover encrypted data without another way to access its encryption key.

Our solution will be a recovery key.

## 8.1 Recovery Key Generation

During vault creation:

1. Generate the VEK.
2. Generate a random recovery secret.
3. Create a recovery-based key-protection mechanism.
4. Protect the same VEK using the recovery secret.
5. Display the recovery key to the user.

The VEK will have two independent ways of being unlocked:

- Master password.
- Recovery key.

Conceptually:

```text
             Vault Encryption Key
                      |
             ┌────────┴────────┐
             |                |
       Master Password   Recovery Key
             |                |
       Argon2id KDF      Recovery KDF
             |                |
             v                v
       Wrapped VEK       Wrapped VEK
             |                |
             └────────┬───────┘
                      |
                Same VEK
                      |
              Decrypts Vault
```

Both credentials independently protect access to the same encryption key.

The actual implementation must use separate key derivation, authentication and wrapping parameters for each mechanism.

## 8.2 Saving the Recovery Key

Users should be able to:

- Copy the recovery key.
- Download a recovery file.
- Print it.
- Store it in a password manager.

We should recommend storing it somewhere separate from the computer containing the vault.

The application should ask the user to confirm that they have saved it before completing vault creation.

## 8.3 Forgot Password Workflow

Suppose someone forgets their master password.

They select:

**Forgot Master Password?**

The application asks for their recovery key.

```text
┌──────────────────────────────────────┐
│                                      │
│          Recover Your Vault          │
│                                      │
│  Enter your recovery key             │
│                                      │
│  [____________________________]      │
│                                      │
│              [Recover]               │
│                                      │
└──────────────────────────────────────┘
```

After successful recovery:

1. Unlock the VEK using the recovery key.
2. Ask the user to create a new master password.
3. Derive a new password-based key.
4. Re-protect the VEK using the new key.
5. Update vault metadata.
6. Restore normal access.

We do not need to decrypt and re-encrypt the entire vault.

Only the protection mechanism for the VEK changes.

## 8.4 What if Both Credentials Are Lost?

| Situation | Recovery |
|---|---|
| Master password available | Yes |
| Password forgotten, recovery key available | Yes |
| Recovery key lost, password available | Yes |
| Both lost | No |
| Password forgotten while vault is still unlocked | Potentially, while the VEK remains available |

We must clearly explain this limitation during setup.

## 8.5 Change Master Password

Provide:

Settings → Security → Change Master Password.

Process:

1. Enter current password.
2. Verify it.
3. Enter new password.
4. Re-protect the VEK.
5. Save updated metadata.

The recovery key should remain valid after a normal password change.

---

# 9. Importing Existing Windows Files

Users should be able to import existing files and folders into encrypted storage.

Example:

```text
D:\Personal Documents\
```

User selects:

Import Folder → Personal Documents.

### Import Process

```text
Original Windows Folder
          |
          v
     Import Manager
          |
          v
      C++ Backend
          |
          v
    Encryption Engine
          |
          v
     Storage Manager
          |
          v
     Encrypted Vault
```

### Safety Requirements

- Original files remain untouched during import.
- Support large files and folders.
- Handle interrupted imports.
- Verify imported content.
- Detect incomplete or corrupted transfers.
- Allow safe resumption where possible.

After successful verification, the application may offer to delete the original files.

Deletion must always require explicit user confirmation.

---

# 10. Exporting Files

Users should be able to export their encrypted files to normal Windows directories.

```text
Encrypted Vault
       |
       v
Encryption Engine
       |
       v
 Decrypted Files
       |
       v
Normal Windows Folder
```

Exported files are ordinary, unprotected files.

The application must clearly warn users that exported copies are no longer protected by Desktop Locker.

---

# 11. Locking and Unlocking Vaults

When a user locks a vault:

1. Stop accepting new unauthorized operations.
2. Safely finish or reject ongoing operations.
3. Flush pending writes.
4. Handle open file handles.
5. Remove active access to encryption keys.
6. Clear key material from memory as far as practical.
7. Make vault contents inaccessible through the virtual drive.

When unlocking:

1. Authenticate the user.
2. Unlock the VEK.
3. Initialize the vault filesystem.
4. Allow authorized file operations.

We must remember that applications may already have copied plaintext data into memory or temporary files. Locking Desktop Locker cannot erase every external copy.

---

# 12. Uninstallation and Data Preservation

Application files and user data must remain separate.

### Proposed directory structure

```text
Windows
│
├── Program Files
│    └── Desktop Locker
│         ├── DesktopLocker.exe
│         ├── Backend.exe
│         └── Dependencies
│
└── User Data
     └── Desktop Locker
          ├── Vaults
          └── Database
```

### Uninstallation Behaviour

| Component | Result |
|---|---|
| Electron application | Removed |
| C++ backend | Removed |
| Virtual drive integration | Removed |
| Encrypted vaults | Preserved |
| User data | Preserved |

WinFsp dependency management must be handled carefully because other applications may use it.

### Reinstallation

After reinstalling:

1. Application detects existing vaults.
2. User selects an existing vault.
3. User authenticates.
4. Application restores access.

The vault must not depend on the original installation directory.

---

# 13. Additional Security and Reliability Requirements

These requirements will guide implementation.

### Security

- No plaintext storage inside managed vaults.
- No master password storage.
- Secure key management.
- Authenticated encryption.
- Secure handling of temporary plaintext.
- Secure IPC between processes.
- Proper access restrictions.
- No passwords in command-line arguments or search queries.

### Reliability

- Crash-safe imports.
- Atomic metadata updates.
- Safe file writes.
- Corruption detection.
- Recovery from interrupted operations.
- Database transaction management.
- Proper handling of concurrent requests.

### Recovery

- Independent recovery key for every vault.
- Recovery key export.
- Password reset through recovery.
- Vault compatibility across reinstallations.
- Clear warnings about irreversible credential loss.

---

# 14. Technology Stack

| Layer | Technology |
|---|---|
| Desktop Framework | Electron |
| Frontend | React |
| Frontend Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | C++ |
| Virtual Filesystem | WinFsp |
| Cryptography | libsodium |
| Password KDF | Argon2id |
| Metadata Database | SQLite |
| Physical Filesystem | NTFS |
| Operating System | Windows |

---

# 15. Knowledge and Learning Requirements

We want to understand the underlying computer science rather than blindly implement features.

### A. Operating Systems

- Kernel and user space.
- System calls.
- Processes and threads.
- Memory management.
- File handles.
- Access control.
- Windows architecture.

### B. Filesystems

- Filesystem fundamentals.
- NTFS architecture.
- File metadata.
- Directory structures.
- Permissions.
- File handles.
- Symbolic links.
- Hard links.
- Junctions.
- Reparse points.
- Volumes and partitions.

### C. C++

- Pointers and references.
- Stack and heap.
- Memory management.
- RAII.
- Smart pointers.
- Move semantics.
- Multithreading.
- Synchronization.
- File handling.
- Windows API.

### D. Cryptography

- Symmetric encryption.
- Asymmetric encryption.
- Hashing.
- Salting.
- Key derivation.
- Nonces.
- Initialization vectors.
- Authenticated encryption.
- Key management.
- Key wrapping.

### E. Windows Filesystem Development

- Windows filesystem APIs.
- WinFsp architecture.
- Filesystem callbacks.
- File operations.
- Caching.
- Memory-mapped files.
- Concurrent filesystem requests.

### F. System Design

- Modular architecture.
- IPC.
- Race conditions.
- Deadlocks.
- Crash recovery.
- Atomic operations.
- Data integrity.
- Fault tolerance.
- Threat modelling.

---

# 16. Development Roadmap

We will build the application incrementally.

| Phase | Work | Expected Result |
|---|---|---|
| 1 | C++ fundamentals | Understand C++ |
| 2 | OS and Windows filesystem fundamentals | Understand file operations |
| 3 | Basic C++ file manager | Read/write/manage files |
| 4 | Cryptography implementation | Encryption/decryption engine |
| 5 | Encrypted storage architecture | Managed encrypted storage |
| 6 | Authentication and recovery | Password and recovery system |
| 7 | Vault management | Create, open and lock vaults |
| 8 | Internal file explorer | Electron integration |
| 9 | WinFsp integration | Virtual Z: drive |
| 10 | Import/export | Safe file transfers |
| 11 | Reliability and security testing | Harden the application |
| 12 | Installer and packaging | Distributable application |

We will learn the relevant concepts alongside implementation rather than trying to finish every theoretical subject beforehand.

---

# 17. Project Principles

These principles should remain consistent throughout development.

1. Security must not be sacrificed for convenience.
2. Both explorers must use the same storage engine.
3. Managed vault contents must remain encrypted at rest.
4. Uninstalling the application must not delete user data.
5. Interrupted operations must not corrupt vaults.
6. We will never implement our own cryptographic algorithms.
7. Every backend component should have a defined responsibility.
8. Password recovery must be designed into the encryption architecture.
9. The application must clearly communicate what happens when a vault is unlocked.
10. User data ownership remains separate from application ownership.

---

# 18. Final Product Vision

Imagine the complete application.

A user installs Desktop Locker.

They create a vault named Personal.

They set a master password and save their recovery key.

They import their Documents and Pictures folders.

The application encrypts the data and stores it on an existing NTFS drive.

They can browse the files through Desktop Locker's own explorer.

They can also open Windows Explorer and access the same files through:

```text
This PC
│
├── C:
├── D:
└── Desktop Locker (Z:)
     │
     └── Personal
          ├── Documents
          └── Pictures
```

They lock the vault.

The virtual drive remains visible, but the contents become inaccessible.

They forget their master password.

They use their recovery key to regain access and set a new password.

They uninstall Desktop Locker.

Their encrypted vault remains untouched.

They reinstall Desktop Locker, authenticate and regain access.

**That is Desktop Locker: an independent encrypted storage environment integrated into Windows, with its own explorer, virtual drive, authentication and recovery system.**
