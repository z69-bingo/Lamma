"""Storage and core logic: a simple JSON database + booking validation and conflict prevention.
Functions return message *codes* (see i18n.py) so the UI can answer in Arabic, French or English."""
import json
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
SEED_FILE = DATA_DIR / "seed.json"
DB_FILE = DATA_DIR / "db.json"
# Places added in Developer mode live in this COMMITTED file (db.json is git-ignored), so they travel
# with the project to GitHub and show up on every computer that runs it.
CUSTOM_PLACES_FILE = DATA_DIR / "custom_places.json"

KIND_KEYS = ("sport", "culture", "study", "game")


# ---------- قراءة وكتابة ----------
def _build_from_seed() -> dict:
    seed = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    today = date.today()
    for a in seed["activities"]:
        offset = a.pop("day_offset", 0)
        if offset == 0 and a["end"] < datetime.now().strftime("%H:%M"):
            offset = 1  # انتهى وقته اليوم ← ننقله للغد ليبقى العرض غنيًا
        a["date"] = (today + timedelta(days=offset)).isoformat()
    for dd in seed.get("open_days", []):
        dd["date"] = (today + timedelta(days=dd.pop("day_offset", 0))).isoformat()
    for o in seed.get("offers", []):
        o["start"] = (today + timedelta(days=o.pop("start_offset", 0))).isoformat()
        o["end"] = (today + timedelta(days=o.pop("end_offset", 60))).isoformat()
    return seed


def load_custom_places() -> list:
    try:
        data = json.loads(CUSTOM_PLACES_FILE.read_text(encoding="utf-8"))
        return [p for p in data if isinstance(p, dict) and p.get("id")]
    except (OSError, ValueError):
        return []


def save_custom_places(places: list) -> None:
    CUSTOM_PLACES_FILE.write_text(json.dumps(places, ensure_ascii=False, indent=2), encoding="utf-8")


def sync_custom_places(db: dict) -> bool:
    """Make db['spaces'] contain exactly the places of custom_places.json (keeping local open/closed state)."""
    existing = [x for x in db["spaces"] if x.get("custom")]
    active = {x["id"]: x.get("active", True) for x in existing}
    merged = []
    for p in load_custom_places():
        q = dict(p, custom=True)
        q["active"] = active.get(q["id"], q.get("active", True))
        merged.append(q)
    if merged == existing:
        return False
    db["spaces"] = [x for x in db["spaces"] if not x.get("custom")] + merged
    return True


def save(db: dict) -> None:
    DB_FILE.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")


def reset() -> dict:
    db = _build_from_seed()
    db.setdefault("events", [])
    _migrate(db)
    sync_custom_places(db)
    save(db)
    return db


NEW_KEYS = ("businesses", "offers", "open_days", "equipment_requests", "club_requests", "redemptions", "sponsor_requests")


def _migrate(db: dict) -> bool:
    """Fill collections added in newer versions without wiping existing data."""
    changed = False
    fresh = None
    for k in NEW_KEYS:
        if k not in db:
            fresh = fresh or _build_from_seed()
            db[k] = fresh.get(k, [])
            changed = True
    for i, g in enumerate(db.get("gear", [])):
        if "id" not in g:
            g["id"] = f"g{i + 1}"
            changed = True
    return changed


def load() -> dict:
    seed_version = json.loads(SEED_FILE.read_text(encoding="utf-8")).get("version", 1)
    if not DB_FILE.exists():
        return reset()
    db = json.loads(DB_FILE.read_text(encoding="utf-8"))
    if db.get("version", 1) != seed_version:  # old data format: rebuild from the seed
        return reset()
    changed = False
    if "events" not in db:
        db["events"] = []
        changed = True
    if _migrate(db) | sync_custom_places(db) | changed:
        save(db)
    return db


# ---------- أدوات مساعدة ----------
def to_min(t: str) -> int:
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def space_by_id(db: dict, space_id: str):
    return next((s for s in db["spaces"] if s["id"] == space_id), None)


def activity_by_id(db: dict, activity_id: str):
    return next((a for a in db["activities"] if a["id"] == activity_id), None)


def bookable_spaces(db: dict) -> list:
    return [s for s in db["spaces"] if s.get("bookable") and s.get("active", True)]


def start_dt(a: dict) -> datetime:
    return datetime.fromisoformat(f"{a['date']}T{a['start']}")


def end_dt(a: dict) -> datetime:
    return datetime.fromisoformat(f"{a['date']}T{a['end']}")


def is_upcoming(a: dict) -> bool:
    return end_dt(a) >= datetime.now()


def duration_min(a: dict) -> int:
    return to_min(a["end"]) - to_min(a["start"])


# ---------- منع التعارض والتحقق ----------
def has_conflict(db, space_id, d, start, end, ignore_id=None):
    """يرجع النشاط المعتمد المتعارض (نفس المساحة والتاريخ مع تداخل الوقت) أو None."""
    for a in db["activities"]:
        if a["status"] != "approved" or a["id"] == ignore_id:
            continue
        if a["space_id"] == space_id and a["date"] == d:
            if to_min(start) < to_min(a["end"]) and to_min(a["start"]) < to_min(end):
                return a
    return None


def validate_request(db, space_id, d, start, end, seats, ignore_id=None):
    """Returns (code, params) describing the problem, or None if the request is valid."""
    sp = space_by_id(db, space_id)
    if not sp or not sp.get("bookable") or not sp.get("active", True):
        return ("space_unavailable", {})
    if to_min(end) <= to_min(start):
        return ("time_order", {})
    if d < date.today().isoformat():
        return ("past_date", {})
    if d == date.today().isoformat() and to_min(end) <= datetime.now().hour * 60 + datetime.now().minute:
        return ("past_date", {})  # today, but the slot is already over
    if to_min(start) < to_min(sp["open"]) or to_min(end) > to_min(sp["close"]):
        return ("hours", {"space_id": space_id, "open": sp["open"], "close": sp["close"]})
    if seats > sp["capacity"]:
        return ("capacity", {"space_id": space_id, "cap": sp["capacity"]})
    c = has_conflict(db, space_id, d, start, end, ignore_id)
    if c:
        return ("conflict", {"activity_id": c["id"], "start": c["start"], "end": c["end"]})
    return None


def find_space(db, n_people, d, start, end, kind=None):
    """Smallest suitable free space. Pitches are avoided unless the activity is sport."""
    options = [s for s in bookable_spaces(db) if validate_request(db, s["id"], d, start, end, n_people) is None]
    if kind != "sport":  # a workshop / quiz / revision does not belong on a sports pitch
        options = [s for s in options if s["type"] != "ملعب"]
    if not options:
        return None

    def rank(s):
        outdoor = s["type"] == "ملعب"
        penalty = (outdoor and kind != "sport") or (kind == "sport" and not outdoor and s["type"] not in ("ساحة",))
        return (penalty, s["capacity"])

    return min(options, key=rank)


# ---------- العمليات ----------
def add_activity(db, **kw) -> dict:
    a = {
        "id": "a" + uuid.uuid4().hex[:6],
        "joined": [],
        "status": "pending",
        "free_entry": True,
        "desc": "",
    }
    a.update(kw)
    db["activities"].append(a)
    save(db)
    return a


def approve(db, activity_id):
    """Admin approval with a fresh conflict check. Returns (ok, code, params)."""
    a = activity_by_id(db, activity_id)
    if not a:
        return False, "not_found", {}
    err = validate_request(db, a["space_id"], a["date"], a["start"], a["end"], a["seats"], ignore_id=a["id"])
    if err:
        return False, err[0], err[1]
    a["status"] = "approved"
    save(db)
    return True, "approved", {"activity_id": a["id"]}


def reject(db, activity_id, reason=""):
    a = activity_by_id(db, activity_id)
    if not a:
        return False, "not_found", {}
    a["status"] = "rejected"
    a["reason"] = reason
    save(db)
    return True, "rejected", {}


def join(db, activity_id, name):
    a = activity_by_id(db, activity_id)
    if not a or a["status"] != "approved":
        return False, "not_available", {}
    if name in a["joined"]:
        return False, "already_joined", {}
    if len(a["joined"]) >= a["seats"]:
        return False, "full", {}
    a["joined"].append(name)
    save(db)
    return True, "joined", {"activity_id": a["id"]}


def toggle_space(db, space_id, active: bool):
    s = space_by_id(db, space_id)
    if s:
        s["active"] = active
        save(db)
