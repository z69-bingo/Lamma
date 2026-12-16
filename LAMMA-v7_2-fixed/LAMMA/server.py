"""Lamma web server (Flask). Run:  python server.py   then open http://localhost:8000"""
import hmac
import os
import uuid
from datetime import date
from pathlib import Path

from functools import wraps

from flask import Flask, jsonify, request, send_from_directory, session

ROOT = Path(__file__).parent


def _load_env():
    f = ROOT / ".env"
    if f.exists():
        for line in f.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


_load_env()

import accounts as ACC  # noqa: E402
import images as IMG  # noqa: E402
import assistant as AI  # noqa: E402  (after .env is loaded)
import features as F  # noqa: E402
import i18n as I  # noqa: E402
import storage as S  # noqa: E402

app = Flask(__name__, static_folder="static", static_url_path="/static")
app.secret_key = os.getenv("SESSION_SECRET", "development-only-change-this-before-deploying")
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax",
                  SESSION_COOKIE_SECURE=os.getenv("COOKIE_SECURE", "0") == "1",
                  MAX_CONTENT_LENGTH=80 * 1024 * 1024)  # 6 photos x 12 MB + form fields; each file is checked again in images.py
app.register_blueprint(F.bp)  # join requests, equipment, open days, offers/QR, sponsorship, stats


def _lang():
    return I.lang_ok((request.args.get("lang") or (request.get_json(silent=True) or {}).get("lang") or "ar"))


def _host_label(db, a, lang):
    if a["host_type"] == "club":
        c = next((c for c in db["clubs"] if c["name"] == a["host"]), None)
        if c:
            return I.loc(c, "name", lang)
    return I.loc(a, "host", lang)


def _activity_out(db, a, lang):
    sp = S.space_by_id(db, a["space_id"])
    out = {
        "id": a["id"], "title": I.loc(a, "title", lang), "kind": a["kind"], "space_id": a["space_id"],
        "space_name": I.loc(sp, "name", lang), "date": a["date"], "start": a["start"], "end": a["end"],
        "price": a["price"], "seats": a["seats"], "joined": a["joined"], "host": _host_label(db, a, lang),
        "host_type": a["host_type"], "host_raw": a["host"], "status": a["status"],
        "free_entry": a.get("free_entry", True), "desc": I.loc(a, "desc", lang),
        "upcoming": S.is_upcoming(a), "lat": sp["lat"], "lng": sp["lng"], "conflict": None,
        "images": a.get("images", []), "needs_approval": a.get("needs_approval", False),
        "requests": a.get("requests", []), "reason": a.get("reason", ""),
    }
    if a["status"] == "pending":
        err = S.validate_request(db, a["space_id"], a["date"], a["start"], a["end"], a["seats"], ignore_id=a["id"])
        out["conflict"] = I.err_text(err, lang, db) if err else None
    return out


def _event_out(db, e, lang):
    sp = S.space_by_id(db, e.get("space_id"))
    if not sp and (e.get("lat") is None or e.get("lng") is None):
        return None
    return {
        "id": e["id"], "title": e.get("title", ""), "category": e.get("category", "general"),
        "space_id": e.get("space_id", ""), "space_name": e.get("location_name") or (I.loc(sp, "name", lang) if sp else "موقع محدد"), "lat": e.get("lat", sp["lat"] if sp else None), "lng": e.get("lng", sp["lng"] if sp else None),
        "date": e["date"], "start": e["start"], "end": e["end"], "organizer": e.get("organizer", ""),
        "department": e.get("department", "student_activities"), "description": e.get("description", ""),
        "contact": e.get("contact", ""), "registration_url": e.get("registration_url", ""),
        "free_entry": e.get("free_entry", True), "image": (e.get("images") or [e.get("image", "")])[0] if (e.get("images") or e.get("image")) else "",
        "images": e.get("images") or ([e["image"]] if e.get("image") else []), "created_at": e.get("created_at", ""),
        "seats": e.get("seats", 0), "registered": e.get("registered", []),
        "services": {k: bool((e.get("services") or {}).get(k)) for k in ("transport", "accommodation", "meals")},
        "inter_university": bool(e.get("inter_university", False)),
    }


MAX_EVENT_IMAGES = 6


def _save_images(files, subdir, limit=MAX_EVENT_IMAGES):
    """Validate (by content, not by name) and store uploaded images. Returns (urls, error_message)."""
    return IMG.save_uploads(files, ROOT / "static" / "uploads" / subdir, f"/static/uploads/{subdir}", limit)


@app.get("/api/state")
def state():
    lang, db = _lang(), S.load()
    return jsonify({
        "lang": lang, "today": date.today().isoformat(), "center": db["center"], "ai": AI.ai_mode(),
        "maptiler_key": os.getenv("MAPTILER_KEY", ""), "demo": ACC.demo_hints(db),
        "spaces": [{**{k: s[k] for k in ("id", "lat", "lng", "capacity", "open", "close", "bookable")},
                    "active": s.get("active", True), "image": s.get("image", ""), "image_credit": s.get("image_credit", ""), "image_license": s.get("image_license", ""), "image_source_url": s.get("image_source_url", ""), "description": I.loc(s, "description", lang),
                    "name": I.loc(s, "name", lang), "type": I.loc(s, "type", lang)} for s in db["spaces"]],
        "clubs": [{"id": c["id"], "name": I.loc(c, "name", lang), "about": I.loc(c, "about", lang), "raw": c["name"]} for c in db["clubs"]],
        "activities": [_activity_out(db, a, lang) for a in db["activities"]],
        "events": [x for x in (_event_out(db, e, lang) for e in db.get("events", [])) if x],
        "gear": [{"id": g["id"], "name": I.loc(g, "name", lang), "place": I.loc(g, "place", lang), "qty": g["qty"]} for g in db["gear"]],
        "equipment_requests": [{**r, "gear_name": I.loc(next((g for g in db["gear"] if g["id"] == r["gear_id"]), {"name": "?"}), "name", lang),
                                "club_name": I.loc(next((c for c in db["clubs"] if c["id"] == r["club_id"]), {"name": "?"}), "name", lang)}
                               for r in db["equipment_requests"]],
        "open_days": [{**d, "club_name": I.loc(next((c for c in db["clubs"] if c["id"] == d["club_id"]), {"name": "?"}), "name", lang)}
                      for d in db["open_days"] if d["date"] >= date.today().isoformat()],
        "club_requests": db["club_requests"],
        "businesses": db["businesses"],
        "offers": [{**o, "live": F.offer_live(o)} for o in db["offers"]],
        "sponsor_requests": [{k: v for k, v in r.items() if k not in ("commission", "commission_pct")} |
                             {"club_name": I.loc(next((c for c in db["clubs"] if c["id"] == r["club_id"]), {"name": "?"}), "name", lang),
                              "business_name": next((b["name"] for b in db["businesses"] if b["id"] == r["business_id"]), "")}
                             for r in db["sponsor_requests"]],
        "stats": F.university_stats(db),
        "deals": [{"place": I.loc(d, "place", lang), "offer": I.loc(d, "offer", lang), "hours": I.loc(d, "hours", lang), "price": d["price"]} for d in db["deals"]],
    })


def _res(ok, code, lang, db, params=None):
    p = dict(params or {})
    if "activity_id" in p:
        a = S.activity_by_id(db, p["activity_id"])
        p["title"] = I.loc(a, "title", lang) if a else ""
    return jsonify({"ok": ok, "msg": I.tr(code, lang, **p)})


# Developer dashboard: set DEV_PASSWORD in the deployment environment before publishing.
def _dev_ok():
    expected = ACC.password_of("developer")
    return bool(expected) and hmac.compare_digest(request.headers.get("X-Dev-Key", "").encode(), expected.encode())


def admin_only(fn):
    """Admin endpoints need a signed-in administrator session."""
    @wraps(fn)
    def wrapper(*a, **kw):
        if session.get("role") != "admin":
            return jsonify({"ok": False, "msg": I.tr("forbidden", _lang())}), 403
        return fn(*a, **kw)
    return wrapper


@app.post("/api/login")
def login():
    """One sign-in for every interface: role + e-mail + password."""
    lang, b, db = _lang(), request.get_json(silent=True) or {}, S.load()
    ip = request.remote_addr or "?"
    if ACC.locked(ip):
        return jsonify({"ok": False, "msg": I.tr("login_locked", lang)}), 429
    role = str(b.get("role") or "")
    status, club_id = ACC.check(role, str(b.get("email") or ""), str(b.get("password") or ""), db)
    if status == "disabled":
        return jsonify({"ok": False, "msg": I.tr("login_disabled", lang)}), 503
    if status != "ok":
        ACC.fail(ip)
        return jsonify({"ok": False, "msg": I.tr("login_bad", lang)}), 401
    ACC.clear(ip)
    session.clear()
    session["role"] = role
    if role in DEPARTMENT_CONFIG:
        session["department"] = role
    if club_id:
        session["club_id"] = club_id
    return jsonify({"ok": True, "role": role, "club_id": club_id})


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


LICENSES = {"own": "صورتي الخاصة", "cc-by": "CC BY", "cc-by-sa": "CC BY-SA", "cc0": "CC0 / ملك عام", "permission": "بإذن من صاحبها"}
PLACE_IMG_DIR = ROOT / "static" / "place-images"  # committed to git, unlike static/uploads


def _write_credits(places):
    """docs/IMAGE_CREDITS.md: one line per place picture (author, license, source) for the repo / the jury."""
    rows = ["# Image credits", "", "Pictures of campus places added from Developer mode. Each picture is used with the credit below.", "",
            "| Place | File | Credit / author | License | Source link |", "|---|---|---|---|---|"]
    for p in places:
        if p.get("image"):
            esc = lambda v: str(v or "—").replace("|", "/").replace("\n", " ")
            rows.append(f"| {esc(p['name'])} | {esc(Path(p['image']).name)} | {esc(p.get('image_credit'))} | {esc(LICENSES.get(p.get('image_license'), p.get('image_license')))} | {esc(p.get('image_source_url'))} |")
    (ROOT / "docs").mkdir(exist_ok=True)
    (ROOT / "docs" / "IMAGE_CREDITS.md").write_text("\n".join(rows) + "\n", encoding="utf-8")


@app.post("/api/dev/places")
def dev_add_place():
    if not _dev_ok():
        return jsonify({"ok": False, "msg": "Developer authentication required."}), 401
    b = request.form
    try:
        name = (b.get("name") or "").strip()[:100]
        typ = (b.get("type") or "").strip()[:60]
        lat, lng = float(b.get("lat")), float(b.get("lng"))
        capacity = max(0, min(10000, int(b.get("capacity") or 0)))
        if not name or not typ or not (-90 <= lat <= 90) or not (-180 <= lng <= 180):
            raise ValueError("Invalid fields")
    except (TypeError, ValueError):
        return jsonify({"ok": False, "msg": "Enter a name, type and valid coordinates."}), 400
    image = request.files.get("image")
    image_url, credit, lic, src = "", "", "", ""
    if image and image.filename:
        credit = (b.get("image_credit") or "").strip()[:200]
        lic = b.get("image_license") or ""
        src = (b.get("image_source_url") or "").strip()[:300]
        if len(credit) < 3 or lic not in LICENSES:
            return jsonify({"ok": False, "msg": "كل صورة تحتاج مرجعًا: اكتب صاحب الصورة أو مصدرها واختر الترخيص. · Every picture needs a credit and a license."}), 400
        if src and not src.lower().startswith(("http://", "https://")):
            return jsonify({"ok": False, "msg": "Source link must start with http:// or https://"}), 400
        urls, img_err = IMG.save_uploads([image], PLACE_IMG_DIR, "/static/place-images", 1, name_len=12)
        if img_err:
            return jsonify({"ok": False, "msg": img_err}), 400
        image_url = urls[0]
    place = {"id": "p" + uuid.uuid4().hex[:7], "name": name, "type": typ, "lat": lat, "lng": lng,
             "capacity": capacity, "open": b.get("open") or "08:00", "close": b.get("close") or "18:00",
             "bookable": b.get("bookable") == "on", "active": True, "image": image_url,
             "image_credit": credit, "image_license": lic, "image_source_url": src,
             "description": (b.get("description") or "").strip()[:500], "custom": True,
             "added_at": __import__("datetime").datetime.now().isoformat(timespec="seconds")}
    custom = S.load_custom_places(); custom.append(place); S.save_custom_places(custom); _write_credits(custom)
    db = S.load()  # load() merges custom_places.json into the database
    return jsonify({"ok": True, "id": place["id"], "msg": "Place added. It is saved in data/custom_places.json and will travel with the project."})


@app.post("/api/dev/places/delete")
def dev_delete_place():
    if not _dev_ok():
        return jsonify({"ok": False, "msg": "Developer authentication required."}), 401
    b = request.get_json(silent=True) or {}; db = S.load()
    place = next((x for x in db["spaces"] if x["id"] == b.get("id")), None)
    if not place:
        return jsonify({"ok": False, "msg": "Place not found."}), 404
    # Do not delete a place referenced by existing activities.
    if any(a.get("space_id") == place["id"] for a in db["activities"]) or any(e.get("space_id") == place["id"] for e in db.get("events", [])):
        return jsonify({"ok": False, "msg": "This place is used by activities or events; deactivate it instead."}), 409
    custom = [p for p in S.load_custom_places() if p["id"] != place["id"]]
    S.save_custom_places(custom); _write_credits(custom)
    img = place.get("image") or ""
    if img.startswith("/static/place-images/"):
        try:
            (PLACE_IMG_DIR / Path(img).name).unlink()
        except OSError:
            pass
    db["spaces"].remove(place); S.save(db)
    return jsonify({"ok": True, "msg": "Place deleted."})


DEPARTMENT_CONFIG = {
    "student_activities": "STUDENT_ACTIVITIES_PASSWORD",
    "university_services": "UNIVERSITY_SERVICES_PASSWORD",
}


def _department_required():
    return session.get("department") in DEPARTMENT_CONFIG


@app.post("/api/department/events")
def department_add_event():
    if not _department_required():
        return jsonify({"ok": False, "msg": "Department login required."}), 401
    b = request.form
    try:
        title = (b.get("title") or "").strip()[:120]
        category = (b.get("category") or "general").strip()[:40]
        space_id = (b.get("space_id") or "").strip()
        lat, lng = float(b.get("lat") or "nan"), float(b.get("lng") or "nan")
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("Select an exact point on the map")
        event_date = date.fromisoformat(b.get("date") or "")
        start, end = b.get("start") or "", b.get("end") or ""
        S.to_min(start); S.to_min(end)
        if S.to_min(end) <= S.to_min(start) or event_date < date.today():
            raise ValueError("Invalid event date or time")
        db = S.load()
        place = S.space_by_id(db, space_id) if space_id else None
        if not title:
            raise ValueError("Enter an event title")
        if not place and space_id:
            space_id = ""
        if place and not place.get("active", True):
            raise ValueError("Selected place is inactive")
    except Exception as exc:
        text = str(exc)
        msg = text if text in ("Select an exact point on the map", "Enter an event title", "Selected place is inactive") else "Check the title, map point, future date and event times."
        return jsonify({"ok": False, "msg": msg}), 400

    try:
        seats = max(0, min(100000, int(b.get("seats") or 0)))
    except ValueError:
        seats = 0
    image_urls, img_err = _save_images(request.files.getlist("images") + request.files.getlist("image"), "events")
    if img_err:
        return jsonify({"ok": False, "msg": img_err}), 400

    event = {
        "id": "e" + uuid.uuid4().hex[:8], "title": title, "category": category, "space_id": space_id,
        "lat": lat, "lng": lng, "location_name": (b.get("location_name") or "موقع محدد")[:120],
        "date": event_date.isoformat(), "start": start, "end": end,
        "organizer": (b.get("organizer") or ("الأنشطة الطلابية" if session["department"] == "student_activities" else "الخدمات الجامعية"))[:100],
        "department": session["department"], "description": (b.get("description") or "").strip()[:1000],
        "contact": (b.get("contact") or "").strip()[:120],
        "registration_url": (b.get("registration_url") or "").strip()[:500],
        "free_entry": b.get("free_entry") == "on", "images": image_urls, "image": image_urls[0] if image_urls else "",
        "seats": seats, "registered": [], "inter_university": b.get("inter_university") == "on",
        "services": {"transport": b.get("svc_transport") == "on", "accommodation": b.get("svc_accommodation") == "on", "meals": b.get("svc_meals") == "on"},
        "created_at": __import__("datetime").datetime.now().isoformat(timespec="seconds")
    }
    db.setdefault("events", []).append(event)
    S.save(db)
    return jsonify({"ok": True, "id": event["id"], "msg": "Event published. It is now visible to students."})


@app.post("/api/department/events/delete")
def department_delete_event():
    if not _department_required():
        return jsonify({"ok": False, "msg": "Department login required."}), 401
    b = request.get_json(silent=True) or {}
    db = S.load()
    event = next((e for e in db.get("events", []) if e.get("id") == b.get("id") and e.get("department") == session.get("department")), None)
    if not event:
        return jsonify({"ok": False, "msg": "Event not found or not owned by this department."}), 404
    db["events"].remove(event)
    S.save(db)
    IMG.delete_by_urls(event.get("images"), ROOT)
    return jsonify({"ok": True, "msg": "Event removed."})


@app.post("/api/request")
def new_request():
    lang, db = _lang(), S.load()
    b = request.get_json(silent=True) if request.is_json else request.form.to_dict()
    b = b or {}
    try:
        title = (b.get("title") or "").strip()
        if not title:
            return jsonify({"ok": False, "msg": I.tr("title_required", lang)})
        kind = b.get("kind") if b.get("kind") in S.KIND_KEYS else "study"
        seats, price = int(b["seats"]), max(0, int(b.get("price") or 0))
        d, start, end, space_id = b["date"], b["start"], b["end"], b["space_id"]
        date.fromisoformat(d); S.to_min(start); S.to_min(end)
    except Exception:
        return jsonify({"ok": False, "msg": I.tr("bad_input", lang)})
    err = S.validate_request(db, space_id, d, start, end, seats)
    if err:
        return jsonify({"ok": False, "msg": I.err_text(err, lang, db)})
    if b.get("host_type") == "club":
        club = next((c for c in db["clubs"] if c["id"] == b.get("club_id")), db["clubs"][0])
        host, host_type, free = club["name"], "club", price == 0
    else:
        host, host_type = (b.get("host_name") or "Student").strip()[:40], "student"
        free = str(b.get("free_entry", "true")).lower() not in ("false", "0", "off", "")
    # Images are stored only now, after every other check passed, and are attached to THIS activity only.
    image_urls, img_err = _save_images(request.files.getlist("images"), "activities")
    if img_err:
        return jsonify({"ok": False, "msg": img_err})
    S.add_activity(db, title=title[:80], kind=kind, space_id=space_id, date=d, start=start, end=end, price=price,
                   seats=seats, host=host, host_type=host_type, desc=(b.get("desc") or "").strip()[:160], free_entry=free, images=image_urls,
                   needs_approval=(host_type == "student"), requests=[],
                   status=("approved" if host_type == "student" else "pending"))
    return _res(True, "activity_published" if host_type == "student" else "request_sent", lang, db)


@app.post("/api/approve")
@admin_only
def approve():
    lang, b, db = _lang(), request.get_json(force=True), S.load()
    ok, code, p = S.approve(db, b.get("id"))
    if ok or code == "not_found":
        return _res(ok, code, lang, db, p)
    return jsonify({"ok": False, "msg": I.err_text((code, p), lang, db)})


@app.post("/api/reject")
@admin_only
def reject():
    lang, b, db = _lang(), request.get_json(force=True), S.load()
    reason = (b.get("reason") or "").strip()[:200]
    if not reason:
        return jsonify({"ok": False, "msg": I.tr("reason_required", lang)})
    ok, code, p = S.reject(db, b.get("id"), reason)
    return _res(ok, code, lang, db, p)


@app.post("/api/toggle_space")
@admin_only
def toggle_space():
    b = request.get_json(force=True)
    S.toggle_space(S.load(), b.get("id"), bool(b.get("active")))
    return jsonify({"ok": True})


@app.post("/api/reset")
@admin_only
def reset():
    S.reset()
    return jsonify({"ok": True, "msg": I.tr("reset_done", _lang())})


@app.post("/api/chat")
def chat():
    b = request.get_json(silent=True) or {}
    lang, db = _lang(), S.load()
    q = str(b.get("q") or "").strip()[:500]
    if not q:
        return jsonify({"ok": True, "ids": [], "event_ids": [], "place_ids": [], "mode": AI.ai_mode(),
                        "message": I.tr("chat_empty", lang)})
    history = b.get("history") if isinstance(b.get("history"), list) else []
    try:
        if b.get("role") == "club":
            r = AI.ask_club(db, q, lang)
            sp = S.space_by_id(db, r["space_id"]) if r.get("space_id") else None
            r["space_name"] = I.loc(sp, "name", lang) if sp else None
            return jsonify({"ok": True, "draft": None if r.get("no_draft") else r, "message": r["message"], "mode": r["mode"]})
        r = AI.ask_student(db, q, lang, history)
    except Exception:  # never leave the chat hanging on an unexpected bug
        app.logger.exception("chat failed")
        return jsonify({"ok": False, "message": I.tr("chat_error", lang)}), 500
    return jsonify({"ok": True, "ids": r["ids"], "event_ids": r.get("event_ids", []), "place_ids": r.get("place_ids", []), "message": r["message"], "mode": r["mode"]})


@app.errorhandler(413)
def upload_too_large(_error):
    return jsonify({"ok": False, "msg": "الملفات المرفوعة كبيرة جدًا (الحد 12 ميغابايت للصورة). · Upload too large (max 12 MB per image)."}), 413


@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 8000)), debug=bool(os.getenv("DEBUG")))
