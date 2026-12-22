# Contributing to Calendue

Thanks for taking the time to improve Calendue. Bug reports, focused pull requests, documentation fixes, and sample setups are all welcome.

## Before you start

- Search [existing issues](https://github.com/harrisrauf/calendue/issues) and [Discussions](https://github.com/harrisrauf/calendue/discussions) first.
- For a larger feature or refactor, open an issue or start a Discussion before writing code so we can agree on the shape of the change.
- Report security problems privately as described in [SECURITY.md](SECURITY.md), never in a public issue.
- By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).

## Development setup

Prerequisites:

- Windows 10 or 11 x64 (the primary target; the UI also works in narrow resize layouts).
- Node.js 20.19+ or 22.12+ with npm (Node 22 LTS recommended; required by Vite 8).
- Rust stable via [rustup](https://rustup.rs/).
- Tauri v2 prerequisites: Microsoft C++ Build Tools with **Desktop development with C++**, plus the WebView2 Runtime.

```bash
npm install
npm run tauri dev
```

Useful commands:

| Command | Purpose |
| --- | --- |
| `npm run tauri dev` | Run the full desktop app with hot reload |
| `npm run dev` | Browser-only UI preview on `http://localhost:8989` (localStorage only) |
| `npm run typecheck` | TypeScript check with `tsc --noEmit` |
| `npm run build` | Type-check and build the frontend into `dist/` |
| `npm run tauri build` | Build the release executable and MSI/NSIS installers |
| `npm run preview` | Serve the production frontend build |

Development builds use `data.dev.json` and `sync-state.dev.json`, so they never touch an installed copy's data. Autostart is disabled in dev builds.

## Making changes

- Keep changes focused and consistent with the existing React, TypeScript, and Tailwind style.
- **Keep desktop intact.** At 1360px and wider, preserve the split-pane desktop layout, resizable sidebar, and one-row top bar. Check compact layouts (1200, 768, 600, 390, 360, and 320px wide) when touching UI.
- **Preserve compatibility identifiers** unless you are also providing a migration: CalDAV collections `glasscalendar` and `glassreminders`, iCalendar UID suffixes, `data.json` / `sync-state.json` formats, localStorage key `glasscalendar_data`, and the Windows Credential Manager service `glasscalendar-caldav`.
- Do not commit personal data, CalDAV server URLs or passwords, `.env` files, `data.json`, build output, or generated tooling folders.

## Pull requests

Before opening a pull request:

1. Run `npm run typecheck` and `npm run build`.
2. If you changed Rust/Tauri code or desktop behavior, run `npm run tauri build`.
3. For UI changes, test both desktop width and at least one compact width, and attach before/after screenshots.
4. Update the README, `caldav-server/README.md`, or `CHANGELOG.md` when behavior, setup, or compatibility changes.
5. Fill in the pull request template and keep the description clear about what changed and how you tested it.

Small, well-tested pull requests are much easier to review and merge than large mixed ones. Thanks for helping make Calendue better.
