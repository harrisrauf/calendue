# Changelog

All notable changes to Calendue are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.1] - 2026-12-23

### Changed

- Removed the dark glass tile background from the app icon, Windows tray icon, Start menu/taskbar icon, and top-bar brand mark. The Calendue glyph now renders on a transparent background everywhere, with no blue glass glow behind it in the top bar.
- Refreshed the README desktop screenshots with the transparent icon.
- Rebuilt the Windows installers with the updated icon.

## [0.1.0] - 2026-12-22

First release.

### Added

- **Calendar and events:** month view, day event lists, timed and all-day events, eight event colors, descriptions, desktop notifications, 1/2/3-day reminders, monthly recurring events with per-occurrence exceptions, and an All Events panel with past-event cleanup.
- **Daily Routine:** a daily checklist with today's progress and a seven-day Weekly Report graded A to F, including missed routines and local completion history.
- **Todo-day:** a quick checklist for today's tasks, synced as dated reminders.
- **Notes:** an autosaving scratchpad, saved notes with pin/edit/delete, and `Ctrl+F` access.
- **Projects:** expandable project checklists with completion counts.
- **CalDAV sync:** optional two-way sync for events, monthly events, Todo-day tasks, and today's routine instances, with automatic sync on launch, after edits, at midnight, and on demand. Passwords are stored in Windows Credential Manager.
- **Phone setup:** iPhone Calendar and Reminders account instructions, plus any CalDAV-capable client.
- **CalDAV server:** a single-user Radicale 3.8.3 Docker image with bcrypt auth, persistent storage, and a Railway deployment guide.
- **Desktop shell:** Tauri v2 app with system tray, single-instance launch, Windows startup registration for release builds, and an about 4 MB Windows installer.
- **Responsive layout:** a two-row compact header with labeled panel tabs and a centered month selector below 1360px, single-pane panels under the header, and compact calendar cells on phone-width layouts. Desktop 1360px+ keeps the split-pane layout.
- **Local-first storage:** plain JSON data file, synchronous localStorage mirror, automatic migration, corrupt-file preservation, and a `data.dev.json` separation for development builds.

[Unreleased]: https://github.com/harrisrauf/calendue/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/harrisrauf/calendue/releases/tag/v0.1.1
[0.1.0]: https://github.com/harrisrauf/calendue/releases/tag/v0.1.0
