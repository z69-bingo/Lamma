"""Simple per-interface accounts: every role signs in with its own e-mail + password.

Local / demo mode (COOKIE_SECURE=0, the default): ready-made demo accounts work out of the box
and are pre-filled on the landing page.
Production (COOKIE_SECURE=1): demo accounts are OFF; a role can sign in only when its password
is set in the environment (see .env.example)."""
import hmac
import os
import time

ROLES = ("student", "club", "admin", "student_activities", "university_services", "developer")

# role: (e-mail, demo password, environment variable holding the real password)
DEFAULTS = {
    "student": ("student@lamma.dz", "student123", "STUDENT_PASSWORD"),
    "admin": ("admin@lamma.dz", "admin123", "ADMIN_PASSWORD"),
    "student_activities": ("activities@lamma.dz", "activities123", "STUDENT_ACTIVITIES_PASSWORD"),
    "university_services": ("services@lamma.dz", "services123", "UNIVERSITY_SERVICES_PASSWORD"),
    "developer": ("dev@lamma.dz", "dev123", "DEV_PASSWORD"),
}
CLUB_PASSWORD_ENV, CLUB_DEMO_PASSWORD = "CLUB_PASSWORD", "club123"
_PLACEHOLDERS = ("replace-with", "change-this", "your_key")


def demo_mode():
    return os.getenv("COOKIE_SECURE", "0") != "1"


def _env(name):
    v = (os.getenv(name) or "").strip()
    return "" if (not v or any(p in v.lower() for p in _PLACEHOLDERS)) else v


def email_of(role):
    return (_env(role.upper() + "_EMAIL") or DEFAULTS[role][0]).lower()


def password_of(role):
    """Real password if configured, else the demo one (demo mode only), else None (login disabled)."""
    if role == "club":
        return _env(CLUB_PASSWORD_ENV) or (CLUB_DEMO_PASSWORD if demo_mode() else None)
    return _env(DEFAULTS[role][2]) or (DEFAULTS[role][1] if demo_mode() else None)


def club_email(club_id):
    digits = "".join(ch for ch in str(club_id) if ch.isdigit())
    return f"club{digits or club_id}@lamma.dz".lower()


def demo_hints(db):
    """Shown on the landing page in demo mode only."""
    if not demo_mode():
        return {}
    out = {r: {"email": email_of(r), "password": password_of(r)} for r in DEFAULTS}
    out["club"] = {"email": club_email(db["clubs"][0]["id"]) if db.get("clubs") else "club1@lamma.dz", "password": password_of("club")}
    return out


def check(role, email, password, db):
    """Returns (status, club_id): 'ok' | 'bad' | 'disabled'."""
    if role not in ROLES:
        return "bad", None
    expected = password_of(role)
    if not expected:
        return "disabled", None
    email = (email or "").strip().lower()
    club_id = None
    if role == "club":
        club = next((c for c in db.get("clubs", []) if club_email(c["id"]) == email), None)
        email_ok, club_id = club is not None, (club or {}).get("id")
    else:
        email_ok = hmac.compare_digest(email.encode(), email_of(role).encode())
    pw_ok = hmac.compare_digest((password or "").encode(), expected.encode())
    return ("ok", club_id) if (email_ok and pw_ok) else ("bad", None)


# ---- tiny brute-force guard (per IP, in memory) ----
_FAILS = {}
LIMIT, WINDOW = 8, 300


def locked(ip):
    now = time.time()
    _FAILS[ip] = [t for t in _FAILS.get(ip, []) if now - t < WINDOW]
    return len(_FAILS[ip]) >= LIMIT


def fail(ip):
    _FAILS.setdefault(ip, []).append(time.time())


def clear(ip):
    _FAILS.pop(ip, None)
