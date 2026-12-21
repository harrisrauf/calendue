#!/bin/sh
set -e

: "${CALDAV_USER:?CALDAV_USER is required}"
: "${CALDAV_PASSWORD:?CALDAV_PASSWORD is required}"
PORT="${PORT:-5232}"

USERS_FILE=/var/lib/radicale/users

if [ ! -f "$USERS_FILE" ]; then
  python - <<'PY' > "$USERS_FILE"
import bcrypt, os
user = os.environ["CALDAV_USER"]
password = os.environ["CALDAV_PASSWORD"]
if ":" in user:
    raise SystemExit("CALDAV_USER must not contain ':'")
print(f"{user}:{bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()}")
PY
  chmod 600 "$USERS_FILE"
  echo "Created htpasswd for user ${CALDAV_USER}"
fi

exec python -m radicale --server-hosts "0.0.0.0:${PORT}"
