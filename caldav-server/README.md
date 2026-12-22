<div align="center">
  <h1>Calendue CalDAV Server</h1>
  <p><strong>A minimal, single-user Radicale 3 server that puts Calendue on your phone.</strong><br />
  Events land in your phone's calendar. Todo-day tasks and today's routines land in its reminders.</p>
</div>

This folder is the self-hosted sync half of Calendue. It packages [Radicale 3](https://radicale.org/v3.html) as a small Docker image, ready for Railway or local Docker. The desktop app manages two collections on it:

- `glasscalendar` — events and monthly recurring events (`VEVENT`)
- `glassreminders` — Todo-day tasks and today's routine checklist (`VTODO`)

Those collection names are kept for compatibility with existing installs and servers, so they are the calendar and list names you will see on your phone for now.

## What's in this folder

| File | Purpose |
| --- | --- |
| `Dockerfile` | `python:3.13.17-alpine` plus `radicale[bcrypt]==3.8.3`; copies the config and entrypoint and sets `RADICALE_CONFIG`. |
| `config` | htpasswd/bcrypt auth, filesystem storage at `/var/lib/radicale/collections`, owner-only rights, `urldecode_username = true` for iOS, `max_connections = 8`, a 30-second timeout, and warning-level logging. |
| `entrypoint.sh` | Requires `CALDAV_USER` and `CALDAV_PASSWORD`, creates the bcrypt htpasswd file on first boot, then starts Radicale on `0.0.0.0:$PORT` (default `5232`). |

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `CALDAV_USER` | Yes | The single account's username. Must not contain `:`. |
| `CALDAV_PASSWORD` | Yes | Strong, unique password. Stored only as a bcrypt hash. |
| `PORT` | No | Listen port; defaults to `5232`. Railway injects this automatically. |

The container exits with an error if `CALDAV_USER` or `CALDAV_PASSWORD` is missing.

## Authentication and storage

- First boot creates `/var/lib/radicale/users` with one line, `CALDAV_USER:<bcrypt hash>`, and permissions `600`.
- Later boots reuse that file. **Changing `CALDAV_USER` or `CALDAV_PASSWORD` after the first boot does not change the existing password.** To rotate credentials, delete `/var/lib/radicale/users` from the volume and restart the container with the new values. Then update the password in Calendue's **Sync** panel (click **Save changes**) and on your phone.
- Calendar data is stored under `/var/lib/radicale/collections`.
- Mount a persistent volume at `/var/lib/radicale` so both the user file and collections survive restarts and redeploys. Deploying without a volume loses both on the next deploy.
- This server is single-user with owner-only rights. Run a separate service and volume for each person who needs an account.
- The container listens over plain HTTP on `$PORT`. Railway provides HTTPS at its public domain; for local Docker testing, desktop clients can use `http://localhost:5232`, while real phones need HTTPS.

## Deploy on Railway

Railway supplies the public HTTPS URL that iOS expects.

1. Create a Railway service from this `caldav-server/` directory: deploy the repo with `caldav-server` as the root directory, or deploy from the CLI below.
2. Add a volume mounted at `/var/lib/radicale`.
3. Set the service variables `CALDAV_USER` and `CALDAV_PASSWORD`.
4. Deploy, then generate a public domain.

From this directory with the Railway CLI:

```bash
railway link          # choose your project and service
railway volume add --mount-path /var/lib/radicale
railway up -d
railway domain        # create or print the public HTTPS URL
```

Set `CALDAV_USER` and `CALDAV_PASSWORD` in the Railway dashboard before the first boot. When the service is up, check it from your machine:

```bash
curl -i https://<your-domain>/
```

A `302` redirect means Radicale is answering. Then enter `https://<your-domain>` (no trailing path needed), the username, and the password in Calendue's **Sync** panel. Use the same values on your phone.

## Add it to iPhone

Connect Calendue once from the desktop first, so the `glasscalendar` and `glassreminders` collections exist.

1. On the iPhone open **Settings → Calendar → Accounts → Add Account → Other → Add CalDAV Account**.
2. Fill in:
   - **Server:** your public HTTPS URL, for example `https://your-service.up.railway.app`
   - **User Name:** the value of `CALDAV_USER`
   - **Password:** the value of `CALDAV_PASSWORD`
   - **Description:** anything you like, for example `Calendue`
3. Tap **Next** and wait for verification.
4. Enable both **Calendars** and **Reminders** for the account, then tap **Save**.
5. Open **Calendar** and **Reminders** and pull down to refresh. If `glasscalendar` isn't visible in Calendar, tap **Calendars** at the bottom of the screen and tick it.

What appears where:

- `glasscalendar` becomes a calendar containing your events and monthly recurring events.
- `glassreminders` receives Todo-day tasks and today's routine checklist as dated to-dos. Only today's routine instances stay on the server; the desktop app purges older ones during each sync.

Any other CalDAV client can connect with the same URL and credentials. Choose a client that supports both `VEVENT` and `VTODO` if you want events and tasks.

## Test locally with Docker

```bash
docker build -t calendue-caldav .
docker run --rm -p 5232:5232 \
  -e CALDAV_USER=glass \
  -e CALDAV_PASSWORD=dev-password \
  -v calendue-caldav-data:/var/lib/radicale \
  calendue-caldav
```

- Check the server: `curl -i http://localhost:5232/` should return a `302` redirect.
- In the desktop app's **Sync** panel, use `http://localhost:5232`, username `glass`, password `dev-password`.
- Stop the container with `Ctrl+C`; the named volume keeps the data. Remove the volume with `docker volume rm calendue-caldav-data`.
- The container speaks plain HTTP. For a physical phone, terminate HTTPS in front of it or deploy to Railway.

To rotate the local test password, stop the container, remove the generated user file, and restart with a new `CALDAV_PASSWORD`:

```bash
docker run --rm -v calendue-caldav-data:/var/lib/radicale alpine rm /var/lib/radicale/users
```

## Backup and restore

- **Back up:** snapshot or copy the volume mounted at `/var/lib/radicale`, including `users` and `collections/`.
- **Restore:** attach a volume containing that data and start the container; the existing `users` file is reused.
- **Start fresh:** use a new empty volume and set `CALDAV_USER` and `CALDAV_PASSWORD` again.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Container exits immediately | Both `CALDAV_USER` and `CALDAV_PASSWORD` must be set. Remove `:` from the username. |
| `401 Unauthorized` in the app or phone | The credentials don't match the generated htpasswd file. If you changed environment variables after first boot, delete `/var/lib/radicale/users` and restart. |
| iPhone can't verify the account | Use the public HTTPS URL, confirm the certificate is valid, and make sure the URL is reachable from the phone (not `localhost`). |
| Account connects but shows no calendars or tasks | Click **Sync now** in Calendue once so `glasscalendar` and `glassreminders` exist. On iPhone enable both Calendars and Reminders, then pull to refresh. |
| Data disappeared after a redeploy | The volume wasn't mounted at `/var/lib/radicale`, or the service is using a different volume. |
| Old routine tasks still appear | The desktop app purges non-today routines on every sync. Click **Sync now**, then refresh Reminders on the phone. |
| Requests time out under load | The config caps connections at 8 with a 30-second timeout, sized for single-user sync. |
