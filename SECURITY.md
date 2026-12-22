# Security Policy

Calendue handles personal calendars, tasks, and notes, so reports about security or privacy problems are taken seriously.

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x (latest release) | Yes |
| Older builds | No |

Please test against the latest release from the [Releases page](https://github.com/harrisrauf/calendue/releases/latest) before reporting.

## Reporting a vulnerability

**Do not report security issues in public issues, discussions, or pull requests.**

Use GitHub's private vulnerability reporting:

1. Open the [Security Advisories page](https://github.com/harrisrauf/calendue/security/advisories/new) for this repository.
2. Describe the problem, including:
   - the affected version and Windows version;
   - clear steps to reproduce or a proof of concept;
   - the impact you believe it has (data exposure, credential access, arbitrary code execution, etc.);
   - any suggested fix or mitigation, if you have one.
3. Redact real CalDAV passwords, server credentials, and personal calendar or note data from screenshots and logs.

You should receive an acknowledgement when the report is reviewed. Fixes and disclosures are coordinated through the private advisory, and reporters are credited if they want to be.

## Scope

In scope:

- The Calendue desktop application code in this repository.
- The CalDAV sync client, iCalendar generation/parsing, and local data storage code.
- The `caldav-server/` Docker image and Radicale configuration.

Out of scope:

- Vulnerabilities in third-party CalDAV servers, clients, or cloud hosting providers (report those upstream).
- SmartScreen or antivirus warnings caused by the current unsigned Windows installers.
- Attacks that require an already-unlocked desktop, local administrator access, or physical access to unencrypted files on the machine.
- Social engineering or denial-of-service against your own self-hosted server.

## Security design notes

- Calendue has no accounts, analytics, or telemetry. It makes network requests only when you enable CalDAV sync against a server URL you configure.
- CalDAV passwords are stored in Windows Credential Manager under the service name `glasscalendar-caldav`, not in `data.json` or `sync-state.json`.
- Notes, projects, and routine history stay local; only calendar events, Todo-day tasks, and today's routine instances are sent to your CalDAV server.
- The desktop webview runs with a restricted Content Security Policy, and native HTTP requests go through Tauri's Rust-backed HTTP plugin.
