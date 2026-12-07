# Prime Auto Care — SSH and Secure Access Notes

## Purpose

This document explains how to set up SSH access safely for repository or server administration. SSH is not required to install or use the Prime Auto Care Android or Windows application.

## Security rules

- Never send a private SSH key, server password, recovery code, Supabase service-role key, API token or signing keystore in chat.
- Never commit private keys, `.env` files, credentials or pairing codes to GitHub.
- Share only the public key (the file ending in `.pub`) with the administrator or service that is meant to authorize it.
- Use a separate key for each trusted device or administrator, and revoke lost-device keys.
- Prefer least-privilege accounts and disable password login only after key-based access has been tested in a second session.
- Keep an offline copy of recovery instructions; do not store the private key in the project ZIP.

## Generate a key on Windows PowerShell

Open PowerShell under the Windows account that will use SSH:

```powershell
ssh-keygen -t ed25519 -C "prime-auto-care-admin"
```

Accept the default file location or choose a dedicated filename. Use a strong passphrase. This creates a private key and a public key. The private key has no `.pub` suffix; the public key ends in `.pub`.

Start the Windows SSH agent and add the private key:

```powershell
Get-Service ssh-agent | Set-Service -StartupType Automatic
Start-Service ssh-agent
ssh-add "$env:USERPROFILE\.ssh\id_ed25519"
```

Copy only the public key when a trusted administrator asks for it:

```powershell
Get-Content "$env:USERPROFILE\.ssh\id_ed25519.pub" | Set-Clipboard
```

Do not copy or upload `id_ed25519` (without `.pub`).

## Test GitHub SSH access

After adding the public key to the correct GitHub account, test:

```powershell
ssh -T git@github.com
```

The first connection may ask you to verify GitHub's host fingerprint. Confirm it against GitHub's published SSH host fingerprints before accepting.

## Test a server connection

Use the actual host, port and username issued by the server administrator:

```powershell
ssh -p 22 your-user@your-server-host
```

Replace the example values; they are not Prime Auto Care credentials. Do not guess a server IP, username or port.

## Rotate or revoke access

If a device is lost or a key may be exposed, remove its public key from GitHub and/or the server's `~/.ssh/authorized_keys`, then issue a replacement key from a trusted device. Review authorized users regularly.

## Project and release package

The source and release archives intentionally exclude private SSH keys, credentials, API tokens, OAuth secrets, signing keystores and passwords. This document is a setup guide, not a copy of any private key or server credential.
