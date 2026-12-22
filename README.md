<div align="center">
  <img src="assets/calendue-banner.png" alt="Calendue logo" width="820" />
  <h3>One click. Instantly open. Instantly add a task.</h3>
  <p>The lightweight personal hub for your calendar, routines, to-dos, notes, and projects.<br />
  Built with Tauri v2, it opens full-screen in an instant and waits in your tray. Release builds start with Windows, and optional CalDAV sync keeps your phone in step.</p>
  <p>
    <a href="https://github.com/harrisrauf/calendue/releases/latest"><img src="https://img.shields.io/badge/Download_for_Windows-Latest-2563eb?style=for-the-badge&logo=windows11&logoColor=white" alt="Download Calendue for Windows" /></a>
  </p>
  <p>
    <a href="https://github.com/harrisrauf/calendue/releases/latest"><img src="https://img.shields.io/github/v/release/harrisrauf/calendue?style=flat-square&label=release" alt="Latest release" /></a>
    <img src="https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0078D4?style=flat-square&logo=windows11&logoColor=white" alt="Platform: Windows 10/11 x64" />
    <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Built with Tauri v2" />
    <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
    <img src="https://img.shields.io/badge/License-MIT-22c55e?style=flat-square" alt="MIT License" />
  </p>
  <p>
    <a href="#screenshots">Screenshots</a> ·
    <a href="#whats-inside">What's inside</a> ·
    <a href="#keyboard-shortcuts">Keyboard shortcuts</a> ·
    <a href="#install-calendue">Install</a> ·
    <a href="#sync-with-your-phone">Phone sync</a> ·
    <a href="#run-your-own-caldav-server">Self-host CalDAV</a> ·
    <a href="#build-from-source">Build from source</a> ·
    <a href="#your-data-and-privacy">Data &amp; privacy</a> ·
    <a href="#contributing">Contributing</a>
  </p>
</div>

## Screenshots

![Calendue desktop app showing the month calendar and Notes panel](assets/screenshots/desktop.png)

<p align="center">
  <img src="assets/screenshots/compact.png" alt="Calendue compact layout with centered month selector and panel tabs" width="270" />
  &nbsp;&nbsp;&nbsp;
  <img src="assets/screenshots/routine.png" alt="Calendue Daily Routine weekly report on a narrow window" width="270" />
</p>
<p align="center"><sub>The desktop split view with Notes open, the compact layout with its centered month switcher, and the seven-day Routine report.</sub></p>

## Why Calendue

You have a thought, a task, an appointment, or a habit to track. You should not need a login screen and four clicks to write it down. Calendue takes you from your desktop to a full-screen month view in one click, with the notes scratchpad already open on the right so you can capture something straight away.

- **Fast to open, small to install.** Built on Tauri v2 and the system webview, with no bundled browser. The v0.1.0 Windows installers are under 4 MB (NSIS) and under 6 MB (MSI).
- **Always a click away.** Release builds start with Windows, close to the system tray, and bring the existing window forward when launched again.
- **Covers the whole day.** Calendar events, monthly recurring events, daily routines with a seven-day report card, a Todo-day hit list, a scratchpad with saved notes, and project checklists.
- **Brings your phone along.** Two-way CalDAV sync puts events in iPhone Calendar and tasks and routines in iPhone Reminders. Any CalDAV-capable client can use the same server.
- **Stays yours.** All content lives in a plain JSON file on your machine, and sync runs against a CalDAV server you host. Calendue has no telemetry and makes no network requests until you turn sync on.

## What's inside

### 🗓 Calendar and events

The month view is home base: seven columns, today highlighted in blue, and each day tile previewing up to three events with a `+N more` counter.

- **Click any day** to open that day's event list. If the day is empty, you land straight in the Add Event form with the title field focused. `Ctrl+N` opens a new event for the selected day (or today).
- **Event details:** title, optional time, description, one of eight colors (blue, red, green, amber, purple, pink, cyan, gray), and an optional reminder for 1, 2, or 3 days before.
- **Desktop reminders:** when an event enters its reminder window, Calendue sends a desktop notification. Reminders are checked on launch and when the app crosses midnight.
- **Monthly recurring events:** flip the **Monthly** toggle and the event repeats on the same day of every month. Deleting a recurring event asks whether to remove just this occurrence (remembered as an exception) or the whole series.
- **All Events panel:** every dated event in chronological order, plus a strip listing your recurring events. Click a date to jump the calendar to it, or use **Clear Past Events** (with confirmation) to tidy up everything before today.

### ✅ Daily Routine

A standing checklist for the things you want to do every day, with a weekly report card.

- **Today's checklist:** add routines once, then tick them off each day. The progress bar tracks `done/total` for today.
- **Weekly Report:** the chart button in the panel header grades your last seven days from A to F based on completion percentage, with a day-by-day breakdown, progress bars, and the routines you missed.
- **History that stays put:** completion logs cover the last seven days and are kept on your machine.
- **Phone-friendly routine sync:** today's routines sync as dated tasks in `glassreminders`. Each sync removes older routine instances from the server, so you never wake up to a wall of overdue red tasks. Ticking or unticking today's instance on the phone updates today's tick in the app.

### ☑️ Todo-day

A clean hit list for today, separate from your standing routines.

- Type a task, press `Enter`, and it is on the list. Tick it off when it's done, delete it, or use **Clear Done** to sweep away finished items.
- The list sticks around until you clear it, so tomorrow's carryovers are already waiting for you.
- Synced items appear in `glassreminders` as to-dos dated for today. Checking one on your phone checks it here too.

### 📝 Notes

`Ctrl+F` toggles the Notes panel. On first launch it is already open, with the scratchpad ready and waiting.

- **Scratchpad:** just start typing. It autosaves while you type, with a `Saved` / `Typing...` indicator.
- **Save as Note:** turn the scratchpad into a saved note with a timestamped title, leaving an empty pad for the next thought.
- **Saved Notes:** star a note to pin it to the top, expand it to read, edit the title and content, or delete it. Pinned notes come first; the rest sort newest-first.
- Notes and saved notes stay on your machine and are not sent to your CalDAV server.

### 📁 Projects

For the bigger things that need more than a single checkbox.

- **Add Project**, then expand it to build a checklist. The project header shows `done/total` progress.
- Tick, add, or remove checklist items; delete a project when it's finished.
- Projects are local-only, keeping rough plans and half-formed ideas off your phone.

### ☁️ CalDAV Sync

Keep your desktop and phone on the same page without a proprietary cloud in the middle. Calendue speaks CalDAV through `tsdav` and iCalendar through `ical.js`, and the `caldav-server/` folder gives you a tiny Radicale server to host yourself.

- **Two-way, automatic sync** at launch, about five seconds after an edit, at midnight while the app is running, and on demand with **Sync now**.
- **Events and tasks, each in their place:** events and monthly events go to `glasscalendar` (VEVENT); Todo-day items and today's routines go to `glassreminders` (VTODO). Both collections are created automatically on first sync.
- **A tidy Reminders list:** only today's routine instances exist on the server. Every sync purges older instances before pulling changes.
- **Safe conflict handling:** remote changes win when both sides changed since the last sync. Local pushes use ETag preconditions (`If-Match` / `If-None-Match`); a failed push reconciles against the server on the next sync, with the remote copy winning any conflict.
- **Clear controls:** **Test connection**, **Enable sync** / **Save changes**, **Sync now**, and **Disable sync & remove password**. The dot on the top-bar Sync button shows status at a glance.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `←` / `→` | Previous / next month |
| `T` | Jump to today and select it |
| `Ctrl+F` (or `⌘F`) | Toggle the Notes panel |
| `Ctrl+N` (or `⌘N`) | New event on the selected day (defaults to today) |
| `Esc` | Close the event modal, or cancel an inline add input |
| `Enter` | Save an inline add input (routine, to-do, project, checklist item) |
| Click a day | Open its events, or go straight to Add Event if the day is empty |
| Click a top-bar tab | Toggle Events, Projects, Routine, Todo-day, Notes, or Sync |

Shortcuts pause while you are typing in an input or textarea (except `Esc`, which still closes the event modal).

## Install Calendue

### Use a release installer (Windows)

1. Download the latest installer from the [Releases page](https://github.com/harrisrauf/calendue/releases/latest): `Calendue_<version>_x64-setup.exe` (NSIS) or `Calendue_<version>_x64_en-US.msi` (MSI).
2. Run the installer. The NSIS setup installs per-user into `%LOCALAPPDATA%\Calendue`, so no administrator prompt is needed.
3. Launch **Calendue** from the Start menu and allow notifications if Windows asks, so event reminders can reach you.

> **SmartScreen note:** the Windows installers are not code-signed yet, so Windows may show "Windows protected your PC". Choose **More info → Run anyway** if you downloaded the file from this repository's Releases page. The full source is available to audit and build yourself with [Build from source](#build-from-source).

### What happens on first launch

- **Full-screen, frameless, glassy.** The window opens full-screen in a dark glass style. In windowed mode, drag the top bar to move it; the top-right controls minimize, toggle fullscreen, and close to the tray.
- **Closing hides, quitting exits.** The close button sends Calendue to the system tray. Left-click the tray icon to show or hide the app, or use the tray menu for **Show Calendue** and **Quit**. Choose **Quit** when you want the process to exit completely.
- **Starts with Windows.** Release builds register themselves for startup at login under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` (value `Calendue`) and refresh that entry on each launch, so upgrades and moves don't leave a dead path behind. Development builds never register for startup.
- **One window, always.** Launching Calendue while it is already running brings the existing window forward instead of opening a second copy.
- **Notes are open first on desktop.** At 1360px and wider, the scratchpad is visible on the right at launch; `Ctrl+F` or the Notes tab tucks it away, and any top-bar tab swaps the side panel. Below 1360px the app uses a compact two-row header with labeled panel tabs and opens on the calendar; panels open below the header so the tabs stay reachable.

## Sync with your phone

CalDAV sync is optional. When enabled, Calendue keeps its local data and your CalDAV server in step, so events appear in your phone's calendar and tasks appear in its reminders.

### What travels where

| Calendue item | Stored locally | Synced over CalDAV | On your phone |
| --- | --- | --- | --- |
| Dated events | Yes | Yes, as `VEVENT` | Event in the `glasscalendar` calendar |
| Monthly recurring events | Yes | Yes, as a recurring `VEVENT` with exceptions | Repeating event in `glasscalendar` |
| Todo-day tasks | Yes | Yes, as a `VTODO` dated today | To-do in `glassreminders` |
| Daily routines | Yes, including seven-day history | Today's instances only, as `VTODO` | Today's to-dos in `glassreminders` |
| Notes and saved notes | Yes | No | Stays on your desktop |
| Projects and checklists | Yes | No | Stays on your desktop |

Event reminders sync as calendar alarms: one for the chosen days-before value and one at the event's start. Synced tasks do not carry `VALARM`; iPhone Reminders applies its own all-day reminder time to them.

> **About the collection names:** `glasscalendar` and `glassreminders` are kept for compatibility with existing servers, sync state, and phone accounts. Those are the calendar and list names you will see on your phone for now.

### Connect the desktop app

1. Open the **Sync** panel from the top bar.
2. Enter the **Server URL** (use HTTPS; `http://localhost:5232` also works from the desktop app for local Docker testing), **Username**, and **Password**.
3. Click **Test connection**. You should see `Connection successful.`
4. Click **Enable sync**. The password is stored in Windows Credential Manager under the service name `glasscalendar-caldav` (a legacy name kept so existing saved passwords keep working); your data files store only the server URL and username.
5. The first sync creates `glasscalendar` and `glassreminders` on the server if they don't exist, then exchanges your data. The status strip reports the result and pull/push counts.

### Add it to your iPhone (Calendar + Reminders)

Run the desktop sync once first so the two collections exist. Then on the iPhone:

1. Open **Settings → Calendar → Accounts → Add Account → Other → Add CalDAV Account**.
2. Enter the same **Server** URL (HTTPS with a valid certificate; iOS requires it), **User Name**, and **Password**. Set **Description** to anything you like, such as `Calendue`.
3. Tap **Next** and wait for verification. Enable both **Calendars** and **Reminders** for the account, then tap **Save**.
4. Open **Calendar** and **Reminders** and pull down to refresh. If the calendar isn't visible in Calendar, tap **Calendars** at the bottom of the screen and make sure `glasscalendar` is ticked.

Other phones and desktop clients can connect with the same URL and credentials from any CalDAV client that supports events (`VEVENT`) and tasks (`VTODO`).

### How sync behaves

- **When it runs:** at launch when sync is enabled, about five seconds after any edit (debounced), when you click **Sync now**, and at midnight rollover while the app is open.
- **Conflicts:** remote changes win when both sides changed since the last sync. Local edits are pushed with `If-Match` / `If-None-Match` preconditions. If a push fails, the next sync reconciles against the server; when both sides have a copy, the remote one wins. `sync-state.json` stores ETags, hrefs, hashes, and sequence numbers so unchanged items don't churn.
- **Deletions:** deleting an item in the app deletes it on the server, and deleting it on the server removes it locally. The one exception is today's routine: deleting it on your phone hides it for the rest of the day without ticking it off, and it comes back fresh tomorrow.
- **Routine rollover:** only today's routine instances are kept on the server. Every sync purges older routine instances before pulling, and checks arriving for an old date are ignored so they can't create false ticks in your history.
- **Phone ticks:** ticking or unticking today's routine on the phone updates today's tick in the app, even if no local log existed for the day yet.
- **Turning it off:** **Disable sync & remove password** deletes the stored password from Windows Credential Manager and switches sync off. Your local data stays where it is, and the server keeps its copy.
- **Local-only data:** notes, saved notes, projects, routine definitions, and routine history never leave your machine.

## Run your own CalDAV server

Calendue is a client. You point it at a CalDAV server you control, and the `caldav-server/` folder contains everything needed for a minimal single-user [Radicale 3](https://radicale.org/v3.html) server packaged for Docker and Railway.

### What the bundled server gives you

- Python 3.13 Alpine with Radicale 3.8.3 and bcrypt password hashing.
- Single user, owner-only access, and file storage on a persistent volume.
- Listens on `$PORT` (default `5232`), so it fits Railway's injected port.
- Full server notes, credential rotation, backups, and troubleshooting live in [`caldav-server/README.md`](caldav-server/README.md).

### Deploy on Railway

Railway terminates HTTPS for you, which iOS requires.

1. Create a Railway service from this repo's `caldav-server/` directory.
2. Add a volume and mount it at `/var/lib/radicale`.
3. Set the service variables `CALDAV_USER` (no `:` characters) and `CALDAV_PASSWORD` (strong and unique). The container refuses to start without both.
4. Deploy and generate a public domain. Use that `https://...` URL as the server URL.

From the `caldav-server/` folder with the Railway CLI:

```bash
railway link             # choose your project and service
railway volume add --mount-path /var/lib/radicale
railway up -d
railway domain           # creates/prints the public HTTPS URL
```

Set the two variables in the Railway dashboard before the first boot, then enter the HTTPS URL, username, and password in Calendue's **Sync** panel and on your phone.

### Run it locally with Docker

```bash
cd caldav-server
docker build -t calendue-caldav .
docker run --rm -p 5232:5232 \
  -e CALDAV_USER=glass \
  -e CALDAV_PASSWORD=dev-password \
  -v calendue-caldav-data:/var/lib/radicale \
  calendue-caldav
```

`curl -i http://localhost:5232/` should return a `302` redirect. For local testing, use `http://localhost:5232` in the desktop app with username `glass` and password `dev-password`. For a real phone, terminate HTTPS in front of it or deploy to Railway.

### Credentials and storage

- On first boot, `entrypoint.sh` hashes the username and password into `/var/lib/radicale/users` on the volume. The password is only read when that file does not exist. To change it later, delete `/var/lib/radicale/users` on the volume and restart with the new `CALDAV_PASSWORD`; then update the password in the app's Sync panel and on your phone.
- Mount a persistent volume at `/var/lib/radicale`. It holds both the user file and the calendar collections; without it, a redeploy loses your server data.
- This server is single-user by design. Give each person their own service and volume.

## Build from source

### Prerequisites

- **Windows 10 or 11 x64** (the release builds and installers target Windows).
- **Node.js 20.19+ or 22.12+** with npm (Node 22 LTS recommended; required by Vite 8).
- **Rust stable** installed through [rustup](https://rustup.rs/).
- **Tauri v2 prerequisites for Windows:** Microsoft C++ Build Tools with the "Desktop development with C++" workload, plus the WebView2 Runtime (already present on Windows 11 and current Windows 10). See the [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/).

### Run in development

```bash
npm install
npm run tauri dev
```

- Vite serves the frontend at `http://localhost:8989` with `strictPort: true`, so free that port if the dev server fails to start.
- Development builds read and write `data.dev.json` and `sync-state.dev.json`, so experimenting never touches your installed app's `data.json`.
- Autostart registration is disabled in development builds, so a dev run cannot hijack Windows startup.
- `npm run dev` alone opens the UI in a browser at `http://localhost:8989` as a quick preview. It stores data in localStorage only; desktop features (tray, notifications, native CalDAV transport, and credential storage) need the Tauri app.

### Build installers

```bash
npm run tauri build
```

With version 0.1.0, the build writes:

- `src-tauri/target/release/Calendue.exe` — the release executable
- `src-tauri/target/release/bundle/nsis/Calendue_0.1.0_x64-setup.exe` — NSIS installer
- `src-tauri/target/release/bundle/msi/Calendue_0.1.0_x64_en-US.msi` — MSI installer

### Scripts

| Command | What it does |
| --- | --- |
| `npm run tauri dev` | Start Vite and the Tauri desktop app in development |
| `npm run tauri build` | Type-check, build the frontend, compile Rust, and produce the MSI and NSIS installers |
| `npm run dev` | Run the frontend-only Vite dev server on port 8989 |
| `npm run build` | Run `tsc` and build the frontend into `dist/` |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run preview` | Serve the built frontend with Vite preview |
| `npm run tauri` | Pass arguments through to the Tauri CLI |

### Project map

```text
.
├─ App.tsx                  app shell, panels, shortcuts, reminders, midnight rollover
├─ assets/                  master app icon, README/social banner, and documentation screenshots
├─ components/              calendar grid, event modal, and the six side panels
├─ lib/
│  ├─ storage.ts            JSON file + localStorage mirror, migration, corruption guards
│  ├─ sync.ts               debounced sync controller
│  ├─ syncState.ts          sync-state.json bookkeeping
│  └─ caldav/               CalDAV client, credential bridge, iCal mapping, two-way engine
├─ logos/                   supplied horizontal wordmark logo
├─ .github/                 CI/release workflows, Dependabot, issue forms, and PR template
├─ src-tauri/               Rust shell: window config, tray, single instance, autostart, keyring, icon set
└─ caldav-server/           Radicale Docker image, config, entrypoint, deployment guide
```

## Your data and privacy

Calendue is local-first. Your content lives in JSON files on your machine, and the only network traffic is the CalDAV sync you configure. Calendue doesn't ask you to sign up and includes no analytics or telemetry.

### Where your stuff lives (Windows)

| Location | What it is |
| --- | --- |
| `%APPDATA%\com.harris.calendue\data.json` | All your content and settings: events, monthly events, notes, saved notes, Todo-day tasks, routines, seven-day routine logs, projects, sidebar width, and the sync URL/username |
| `%APPDATA%\com.harris.calendue\sync-state.json` | CalDAV bookkeeping: collection URLs, ETags, content hashes, sequence numbers, and last sync result |
| `%APPDATA%\com.harris.calendue\data.dev.json` and `sync-state.dev.json` | The same files for development builds |
| Windows Credential Manager, service `glasscalendar-caldav` | Your CalDAV password, never written to the JSON files; the service name is kept from earlier builds so saved passwords continue to work |
| localStorage key `glasscalendar_data` in the WebView2 profile (`%LOCALAPPDATA%\com.harris.calendue`) | Synchronous mirror of your app data, updated on every edit; also where browser preview keeps its data |

### How saving works

- Every edit mirrors immediately to localStorage, then writes the JSON file after a 250 ms debounce. On launch, whichever copy has the newer `lastModified` wins.
- Existing localStorage data migrates to the JSON file automatically and the localStorage copy is kept as a backup.
- If `data.json` contains invalid JSON, the original text is preserved as `data.json.corrupt-<timestamp>` before new data is written. If the file can't be read at all, the app keeps running from the localStorage mirror and refuses to overwrite the unreadable file.
- Routine logs older than the last seven days are trimmed on save.

### Back up, restore, and reset

- **Back up:** choose **Quit** from the tray, then copy `%APPDATA%\com.harris.calendue\data.json` somewhere safe. `sync-state.json` is optional bookkeeping; your content is in `data.json`.
- **Restore:** quit the app, replace `%APPDATA%\com.harris.calendue\data.json` with your backup, and delete `%LOCALAPPDATA%\com.harris.calendue` so the old localStorage mirror can't win the "newer copy" check. Relaunch. This also resets WebView2 cache and notification permission.
- **Full reset:** quit the app, uninstall Calendue, delete `%APPDATA%\com.harris.calendue` and `%LOCALAPPDATA%\com.harris.calendue`, and remove the `Calendue` value under `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` if it is still there. Server data on your CalDAV volume is separate; delete that volume too if you want it gone.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Closing the window made the app vanish | It is in the system tray. Left-click the tray icon, or use the tray menu's **Show Calendue**. Use **Quit** in that menu to exit fully. |
| The app didn't start at login | Autostart only registers from a release build. Launch the installed Calendue once after installing or moving it; the startup entry refreshes on every release launch. Check Task Manager → Startup apps or `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` for `Calendue`. |
| No desktop notifications | Allow notifications for Calendue in Windows settings, then relaunch. Reminders are checked at launch and when the app crosses midnight. |
| **Test connection** fails | Check the URL, username, and password. Use `https://` for Railway or `http://localhost:5232` for local Docker. Make sure the server is running and has `CALDAV_USER` and `CALDAV_PASSWORD` set. |
| Sync works on desktop, phone shows nothing | Click **Sync now** once so the collections exist, confirm the phone account has both **Calendars** and **Reminders** enabled, then pull to refresh in both apps. |
| iPhone refuses the CalDAV account | iOS needs a public HTTPS URL with a valid certificate. A local `http://` address only works for desktop testing. |
| Changed the server password and auth now fails | The server only writes the password hash on first boot. Delete `/var/lib/radicale/users` on the volume, restart with the new `CALDAV_PASSWORD`, update the password in the app's Sync panel (then **Save changes**) and on your phone. |
| Yesterday's routines are still in Reminders | Open **Sync → Sync now**. Only today's routines stay on the server; each sync purges older instances. Also make sure you are refreshing the sync account's list. |
| A routine disappeared from the phone | If you deleted it in Reminders today, Calendue keeps it hidden until tomorrow without marking it done. If you deleted the routine in the desktop app, it is gone for good. |
| Data looks wrong or reset | Check `%APPDATA%\com.harris.calendue` for `data.json` and any `data.json.corrupt-*` files, and keep corrupt files aside. Restore from backup using the steps above. |
| Dev server or build fails | Confirm Node 18+, Rust, C++ Build Tools, and WebView2 are installed. Free port `8989` (`strictPort` is on), then try `npm run typecheck` and `npm run tauri dev`. |

## Under the hood

- **Desktop shell:** Tauri v2 (Rust), single-instance plugin, system tray, Windows registry autostart, `keyring` for credential storage, `tauri-plugin-http` for CORS-free CalDAV requests, `tauri-plugin-fs` for data files, and `tauri-plugin-notification` for event reminders.
- **Frontend:** React 18, TypeScript 5, Vite 8, Tailwind CSS 3, Framer Motion, and lucide-react.
- **CalDAV and iCalendar:** `tsdav` for CalDAV, `ical.js` for generating and parsing `VEVENT` and `VTODO`.
- **Server:** Radicale 3.8.3 with bcrypt auth on Python 3.13 Alpine (`caldav-server/`).
- **Sync model:** each synced item has a stable key (`<id>@event:<date>`, `<id>@monthly`, `<id>@todo`, `<routineId>@routine:<date>`) tracked in `sync-state.json` by remote href, ETag, model hash, and sequence. A sync cycle ensures collections, purges non-today routines, pulls remote changes (remote wins), pushes local changes, then pushes local deletions.
- **iCalendar mapping:** timed events use UTC date-times with a 30-minute duration; all-day events use `VALUE=DATE`; tasks carry `STATUS`, `COMPLETED`, and `PERCENT-COMPLETE` with both `DTSTART` and `DUE`; routines get one `VTODO` UID per routine per day.
- **Local storage:** JSON file plus synchronous localStorage mirror, 250 ms debounced writes, automatic migration, and corrupt-file preservation.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, the layout and compatibility checklist, and pull request expectations. Use the issue templates for reproducible bugs and focused feature ideas, and join [Discussions](https://github.com/harrisrauf/calendue/discussions) for questions, setups, and general ideas. Everyone participating is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Please report security or privacy issues privately through GitHub's [private vulnerability reporting](https://github.com/harrisrauf/calendue/security/advisories/new) instead of opening a public issue. See [SECURITY.md](SECURITY.md) for supported versions, scope, and what to include in a report.

## License

Calendue is released under the [MIT License](LICENSE). © 2026 Muhammad Harris Rauf.
