# Threat Model (Draft)

This document is a checklist for design work, not a claim that the scaffold is secure.

## Assets

- Plaintext file contents while a vault is unlocked.
- Vault Encryption Keys and password/recovery-derived wrapping keys.
- Vault metadata and directory/file names.
- User data integrity and availability.

## Trust boundaries to analyze

- Renderer to Electron main process.
- Electron main process to C++ backend.
- Backend to Windows/NTFS and WinFsp.
- Application installation directory versus user data directory.
- Locked vault versus unlocked vault, including already-open handles and caches.

## Initial risks from the plan

- Malware or another local process may observe plaintext while files are open/exported.
- A copied recovery key grants vault access; recovery must remain user-controlled.
- Abrupt termination during writes/imports can damage availability without transactional storage design.
- A visible locked drive must reject operations in the backend, including operations initiated through stale handles.

## Open questions

- What local attacker and administrator capabilities are in scope?
- Are filenames and directory structure encrypted, and what metadata leakage is acceptable?
- How are in-memory secrets cleared, and what guarantees are realistically supportable on Windows?
- What happens to open handles and mapped files during lock?
- What is the exact encrypted object/chunk format and crash-consistency protocol?
