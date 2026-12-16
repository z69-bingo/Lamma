"""Extra platform features (ported from the "Campus Leisure Platform" idea):
join requests, equipment requests, club open days + membership, event registration,
free university services, business offers with QR codes, sponsorship brokering,
content moderation and statistics. Registered as a Flask blueprint by server.py."""
import hmac
import os
import secrets
import uuid
from datetime import date, datetime, timedelta

import segno
from flask import Blueprint, jsonify, request, session

import accounts as ACC
import i18n as I
import storage as S

bp = Blueprint("features", __name__)
COMMISSION_PCT = float(os.getenv("COMMISSION_PCT", "10"))
DEPTS = ("student_activities", "university_services")


# ---------- helpers ----------
def _lang():
    return I.lang_ok(request.args.get("lang") or (request.get_json(silent=True) or {}).get("lang") or "ar")


def _body():
    return request.get_json(silent=True) or {}


def _msg(ok, code, status=200, **kw):
    return jsonify({"ok": ok, "msg": I.tr(code, _lang(), **kw)}), status


def _now():
    return datetime.now().isoformat(timespec="seconds")


def _dev_ok():
    expected = ACC.password_of("developer")
    return bool(expected) and hmac.compare_digest(request.headers.get("X-Dev-Key", "").encode(), expected.encode())


def _dev_only():
    return None if _dev_ok() else _msg(False, "need_dev", 401)


def _name(b, key="name"):
    return (b.get(key) or "").strip()[:40]


def _club(db, cid):
    return next((c for c in db["clubs"] if c["id"] == cid), None)


def _valid_date(v):
    try:
        return date.fromisoformat(v or "")
    except ValueError:
        return None


def _valid_time(v):
    try:
        return S.to_min(v or "")
    except (ValueError, AttributeError):
        return None


# ---------- 1. spontaneous activities: join requests ----------
@bp.post("/api/join")
def join():
    lang, b, db = _lang(), _body(), S.load()
    name = _name(b) or "Student"
    a = S.activity_by_id(db, b.get("id"))
    if not a or a["status"] != "approved":
        return _msg(False, "not_available")
    if name in a["joined"]:
        return _msg(False, "already_joined")
    title = I.loc(a, "title", lang)
    if a.get("needs_approval") and name != a["host"]:
        reqs = a.setdefault("requests", [])
        cur = next((r for r in reqs if r["name"] == name), None)
        if cur and cur["status"] == "pending":
            return _msg(False, "request_pending")
        if cur and cur["status"] == "declined":
            return _msg(False, "request_declined")
        if len(a["joined"]) >= a["seats"]:
            return _msg(False, "full")
        reqs.append({"name": name, "status": "pending", "at": _now()})
        S.save(db)
        return _msg(True, "join_requested", title=title)
    ok, code, _p = S.join(db, a["id"], name)
    return _msg(ok, code, title=title)


@bp.post("/api/join/respond")
def join_respond():
    b, db = _body(), S.load()
    a = S.activity_by_id(db, b.get("id"))
    if not a or a.get("host_type") != "student" or a["host"] != _name(b):
        return _msg(False, "not_host", 403)
    r = next((r for r in a.get("requests", []) if r["name"] == b.get("student") and r["status"] == "pending"), None)
    if not r:
        return _msg(False, "not_found", 404)
    if b.get("accept"):
        if len(a["joined"]) >= a["seats"]:
            return _msg(False, "full")
        r["status"] = "accepted"
        a["joined"].append(r["name"])
        S.save(db)
        return _msg(True, "req_accepted")
    r["status"] = "declined"
    S.save(db)
    return _msg(True, "rejected")


# ---------- 2. equipment ----------
def eq_available(db, gear_id, d, ignore_id=None):
    g = next((g for g in db["gear"] if g["id"] == gear_id), None)
    if not g:
        return 0
    used = sum(r["qty"] for r in db["equipment_requests"]
               if r["gear_id"] == gear_id and r["date"] == d and r["id"] != ignore_id and r["status"] in ("approved", "handed"))
    return g["qty"] - used


@bp.post("/api/equipment/request")
def equipment_request():
    b, db = _body(), S.load()
    club = _club(db, b.get("club_id"))
    gear = next((g for g in db["gear"] if g["id"] == b.get("gear_id")), None)
    d = _valid_date(b.get("date"))
    try:
        qty = int(b.get("qty"))
    except (TypeError, ValueError):
        qty = 0
    if not club or not gear or not d or d < date.today() or qty < 1 or qty > 1000:
        return _msg(False, "bad_input")
    avail = eq_available(db, gear["id"], d.isoformat())
    if qty > avail:
        return _msg(False, "eq_unavailable", n=max(avail, 0))
    db["equipment_requests"].append({
        "id": "q" + uuid.uuid4().hex[:7], "club_id": club["id"], "gear_id": gear["id"], "qty": qty,
        "date": d.isoformat(), "note": (b.get("note") or "").strip()[:160], "status": "pending", "reason": "", "created_at": _now()})
    S.save(db)
    return _msg(True, "eq_requested")


@bp.post("/api/equipment/decide")
def equipment_decide():
    if session.get("role") != "admin":
        return _msg(False, "forbidden", 403)
    b, db = _body(), S.load()
    r = next((r for r in db["equipment_requests"] if r["id"] == b.get("id")), None)
    if not r:
        return _msg(False, "not_found", 404)
    action = b.get("action")
    if action == "approve" and r["status"] == "pending":
        avail = eq_available(db, r["gear_id"], r["date"], ignore_id=r["id"])
        if r["qty"] > avail:
            return _msg(False, "eq_unavailable", n=max(avail, 0))
        r["status"] = "approved"
    elif action == "reject" and r["status"] == "pending":
        reason = (b.get("reason") or "").strip()[:200]
        if not reason:
            return _msg(False, "reason_required")
        r["status"], r["reason"] = "rejected", reason
    elif action == "handover" and r["status"] == "approved":
        r["status"] = "handed"
    elif action == "return" and r["status"] == "handed":
        r["status"] = "returned"
    else:
        return _msg(False, "bad_input")
    S.save(db)
    return _msg(True, "eq_done")


# ---------- 3. clubs: open days + membership ----------
@bp.post("/api/openday")
def openday_add():
    b, db = _body(), S.load()
    club = _club(db, b.get("club_id"))
    d, s, e = _valid_date(b.get("date")), _valid_time(b.get("start")), _valid_time(b.get("end"))
    title = (b.get("title") or "").strip()[:100]
    if not club or not title or not d or d < date.today() or s is None or e is None or e <= s:
        return _msg(False, "bad_input")
    db["open_days"].append({
        "id": "d" + uuid.uuid4().hex[:7], "club_id": club["id"], "title": title, "date": d.isoformat(),
        "start": b["start"], "end": b["end"], "place": (b.get("place") or "").strip()[:100],
        "desc": (b.get("desc") or "").strip()[:300]})
    S.save(db)
    return _msg(True, "openday_saved")


@bp.post("/api/openday/delete")
def openday_delete():
    b, db = _body(), S.load()
    od = next((x for x in db["open_days"] if x["id"] == b.get("id") and x["club_id"] == b.get("club_id")), None)
    if not od:
        return _msg(False, "not_found", 404)
    db["open_days"].remove(od)
    S.save(db)
    return _msg(True, "removed")


@bp.post("/api/club/join")
def club_join():
    b, db = _body(), S.load()
    name = _name(b) or "Student"
    if not _club(db, b.get("club_id")):
        return _msg(False, "not_found", 404)
    cur = next((r for r in db["club_requests"] if r["club_id"] == b["club_id"] and r["student"] == name), None)
    if cur and cur["status"] == "accepted":
        return _msg(False, "already_member")
    if cur and cur["status"] == "pending":
        return _msg(False, "request_pending")
    if cur:  # declined earlier: allow a fresh request
        cur.update(status="pending", at=_now())
    else:
        db["club_requests"].append({"id": "m" + uuid.uuid4().hex[:7], "club_id": b["club_id"], "student": name, "status": "pending", "at": _now()})
    S.save(db)
    return _msg(True, "member_requested")


@bp.post("/api/club/respond")
def club_respond():
    b, db = _body(), S.load()
    r = next((r for r in db["club_requests"] if r["id"] == b.get("id") and r["club_id"] == b.get("club_id")), None)
    if not r or r["status"] != "pending":
        return _msg(False, "not_found", 404)
    r["status"] = "accepted" if b.get("accept") else "declined"
    S.save(db)
    return _msg(True, "member_ok" if b.get("accept") else "rejected")


# ---------- 4. campus events: registration + free services ----------
@bp.post("/api/event/register")
def event_register():
    b, db = _body(), S.load()
    name = _name(b) or "Student"
    e = next((e for e in db["events"] if e["id"] == b.get("id")), None)
    if not e:
        return _msg(False, "not_found", 404)
    reg = e.setdefault("registered", [])
    if name in reg:
        return _msg(False, "ev_already")
    if e.get("seats", 0) and len(reg) >= e["seats"]:
        return _msg(False, "ev_full")
    reg.append(name)
    S.save(db)
    return _msg(True, "ev_registered")


@bp.post("/api/event/cancel")
def event_cancel():
    b, db = _body(), S.load()
    e = next((e for e in db["events"] if e["id"] == b.get("id")), None)
    if not e or _name(b) not in e.get("registered", []):
        return _msg(False, "not_found", 404)
    e["registered"].remove(_name(b))
    S.save(db)
    return _msg(True, "ev_cancelled")


@bp.post("/api/department/events/services")
def event_services():
    dept = session.get("department")
    if dept not in DEPTS:
        return _msg(False, "need_dev", 401)
    b, db = _body(), S.load()
    e = next((e for e in db["events"] if e["id"] == b.get("id")), None)
    # the university-services department may toggle any event; a department only its own
    if not e or (dept != "university_services" and e.get("department") != dept):
        return _msg(False, "forbidden", 403)
    e["services"] = {k: bool(b.get(k)) for k in ("transport", "accommodation", "meals")}
    e["inter_university"] = bool(b.get("inter_university"))
    S.save(db)
    return _msg(True, "saved")


# ---------- 5. businesses, offers (ads/discounts) and QR codes ----------
def offer_live(o, today=None):
    today = today or date.today().isoformat()
    return bool(o.get("active", True)) and o["start"] <= today <= o["end"]


def _qr_svg(payload):
    return segno.make(payload, error="m").svg_inline(scale=1, border=2, dark="#14283A", omitsize=True)


@bp.get("/api/offers/<oid>/qr")
def offer_qr(oid):
    db = S.load()
    name = (request.args.get("name") or "").strip()[:40]
    o = next((o for o in db["offers"] if o["id"] == oid), None)
    if not o or not name or not offer_live(o):
        return _msg(False, "offer_invalid", 404)
    rd = next((r for r in db["redemptions"] if r["offer_id"] == oid and r["student"] == name), None)
    if not rd:  # one code per student + offer
        rd = {"id": "r" + uuid.uuid4().hex[:7], "offer_id": oid, "student": name, "token": secrets.token_hex(5).upper(), "issued_at": _now(), "redeemed": []}
        db["redemptions"].append(rd)
        S.save(db)
    return jsonify({"ok": True, "token": rd["token"], "svg": _qr_svg("LAMMA:" + rd["token"]), "uses": len(rd["redeemed"]), "valid_until": o["end"]})


@bp.post("/api/dev/redeem")
def dev_redeem():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    token = (b.get("token") or "").strip().upper().replace("LAMMA:", "").replace("UNIVIBE:", "")
    rd = next((r for r in db["redemptions"] if r["token"] == token), None)
    if not rd:
        return _msg(False, "qr_unknown", 404)
    o = next((o for o in db["offers"] if o["id"] == rd["offer_id"]), None)
    if not o or not offer_live(o):
        return _msg(False, "offer_invalid")
    biz = next((x for x in db["businesses"] if x["id"] == o["business_id"]), {"name": "?"})
    rd["redeemed"].append(_now())
    S.save(db)
    return _msg(True, "redeemed", percent=o["percent"], student=rd["student"], business=biz["name"])


@bp.post("/api/dev/businesses")
def dev_business_add():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    name = (b.get("name") or "").strip()[:80]
    if not name:
        return _msg(False, "bad_input")
    db["businesses"].append({"id": "b" + uuid.uuid4().hex[:7], "name": name, "activity": (b.get("activity") or "").strip()[:60],
                             "address": (b.get("address") or "").strip()[:120], "logo": (b.get("logo") or "🏪").strip()[:4]})
    S.save(db)
    return _msg(True, "saved")


@bp.post("/api/dev/businesses/delete")
def dev_business_delete():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    db["businesses"] = [x for x in db["businesses"] if x["id"] != b.get("id")]
    db["offers"] = [o for o in db["offers"] if o["business_id"] != b.get("id")]
    S.save(db)
    return _msg(True, "removed")


@bp.post("/api/dev/offers")
def dev_offer_add():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    s, e = _valid_date(b.get("start")), _valid_date(b.get("end"))
    try:
        percent, fee = int(b.get("percent")), max(0, int(b.get("ad_fee") or 0))
    except (TypeError, ValueError):
        return _msg(False, "bad_input")
    title = (b.get("title") or "").strip()[:100]
    if not any(x["id"] == b.get("business_id") for x in db["businesses"]) or not title or not s or not e or e < s or not 1 <= percent <= 90:
        return _msg(False, "bad_input")
    db["offers"].append({"id": "o" + uuid.uuid4().hex[:7], "business_id": b["business_id"], "title": title, "percent": percent,
                         "start": s.isoformat(), "end": e.isoformat(), "active": True, "featured": bool(b.get("featured")), "ad_fee": fee})
    S.save(db)
    return _msg(True, "saved")


@bp.post("/api/dev/offers/update")
def dev_offer_update():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    o = next((o for o in db["offers"] if o["id"] == b.get("id")), None)
    if not o:
        return _msg(False, "not_found", 404)
    for k in ("active", "featured"):
        if k in b:
            o[k] = bool(b[k])
    if "percent" in b:
        try:
            p = int(b["percent"])
        except (TypeError, ValueError):
            return _msg(False, "bad_input")
        if not 1 <= p <= 90:
            return _msg(False, "bad_input")
        o["percent"] = p
    if "end" in b:
        e = _valid_date(b["end"])
        if not e or e.isoformat() < o["start"]:
            return _msg(False, "bad_input")
        o["end"] = e.isoformat()
    S.save(db)
    return _msg(True, "saved")


@bp.post("/api/dev/offers/delete")
def dev_offer_delete():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    db["offers"] = [o for o in db["offers"] if o["id"] != b.get("id")]
    S.save(db)
    return _msg(True, "removed")


# ---------- 6. sponsorship brokering ----------
@bp.post("/api/sponsor/request")
def sponsor_request():
    b, db = _body(), S.load()
    club = _club(db, b.get("club_id"))
    title = (b.get("title") or "").strip()[:100]
    try:
        amount = int(b.get("amount") or 0)
    except (TypeError, ValueError):
        amount = -1
    if not club or not title or amount < 0 or amount > 100000000:
        return _msg(False, "bad_input")
    db["sponsor_requests"].append({
        "id": "sp" + uuid.uuid4().hex[:7], "club_id": club["id"], "title": title, "need": (b.get("need") or "").strip()[:300],
        "amount": amount, "status": "open", "business_id": "", "deal_amount": 0, "commission_pct": 0, "commission": 0, "created_at": _now()})
    S.save(db)
    return _msg(True, "sponsor_sent")


@bp.post("/api/dev/sponsor/match")
def dev_sponsor_match():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    r = next((r for r in db["sponsor_requests"] if r["id"] == b.get("id")), None)
    if not r or not any(x["id"] == b.get("business_id") for x in db["businesses"]):
        return _msg(False, "bad_input")
    try:
        deal = int(b.get("deal_amount"))
        pct = float(b.get("commission_pct") if b.get("commission_pct") not in (None, "") else COMMISSION_PCT)
    except (TypeError, ValueError):
        return _msg(False, "bad_input")
    if deal < 0 or not 0 <= pct <= 100:
        return _msg(False, "bad_input")
    r.update(status="matched", business_id=b["business_id"], deal_amount=deal, commission_pct=pct, commission=round(deal * pct / 100))
    S.save(db)
    return _msg(True, "sponsor_matched")


@bp.post("/api/dev/sponsor/close")
def dev_sponsor_close():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    r = next((r for r in db["sponsor_requests"] if r["id"] == b.get("id")), None)
    if not r:
        return _msg(False, "not_found", 404)
    r["status"] = "closed"
    S.save(db)
    return _msg(True, "saved")


# ---------- 7. moderation ----------
@bp.post("/api/dev/moderate/delete")
def dev_moderate():
    if (deny := _dev_only()):
        return deny
    b, db = _body(), S.load()
    key = {"activity": "activities", "event": "events"}.get(b.get("kind"))
    if not key:
        return _msg(False, "bad_input")
    before = len(db[key])
    db[key] = [x for x in db[key] if x["id"] != b.get("id")]
    if len(db[key]) == before:
        return _msg(False, "not_found", 404)
    S.save(db)
    return _msg(True, "removed")


# ---------- 8. statistics ----------
def university_stats(db):
    today = date.today()
    days = {(today + timedelta(i)).isoformat() for i in range(7)}
    approved = [a for a in db["activities"] if a["status"] == "approved"]
    rooms, used_all, avail_all = [], 0, 0
    for sp in S.bookable_spaces(db):
        avail = (S.to_min(sp["close"]) - S.to_min(sp["open"])) * 7
        used = sum(S.duration_min(a) for a in approved if a["space_id"] == sp["id"] and a["date"] in days)
        used_all, avail_all = used_all + used, avail_all + avail
        rooms.append({"id": sp["id"], "pct": round(100 * used / avail) if avail else 0})
    return {
        "activities": len(approved), "events": len(db["events"]), "pending": sum(1 for a in db["activities"] if a["status"] == "pending"),
        "participants": sum(len(a["joined"]) for a in approved) + sum(len(e.get("registered", [])) for e in db["events"]),
        "usage_pct": round(100 * used_all / avail_all) if avail_all else 0, "rooms": rooms,
        "eq_pending": sum(1 for r in db["equipment_requests"] if r["status"] == "pending")}


@bp.get("/api/dev/overview")
def dev_overview():
    if (deny := _dev_only()):
        return deny
    db = S.load()
    live = [o for o in db["offers"] if offer_live(o)]
    names = set()
    for a in db["activities"]:
        names.update(a["joined"])
    for e in db["events"]:
        names.update(e.get("registered", []))
    names.update(r["student"] for r in db["redemptions"])
    matched = [r for r in db["sponsor_requests"] if r["status"] == "matched"]
    biz = {b["id"]: b["name"] for b in db["businesses"]}
    offers = {o["id"]: o for o in db["offers"]}
    clubs = {c["id"]: c["name"] for c in db["clubs"]}
    return jsonify({
        "ok": True,
        "stats": {
            "students": len(names), "businesses": len(db["businesses"]), "offers_live": len(live),
            "ads_live": sum(1 for o in live if o.get("featured")), "qr_issued": len(db["redemptions"]),
            "redemptions": sum(len(r["redeemed"]) for r in db["redemptions"]),
            "events": len(db["events"]), "activities": sum(1 for a in db["activities"] if a["status"] == "approved"),
            "sponsor_open": sum(1 for r in db["sponsor_requests"] if r["status"] == "open"), "sponsor_matched": len(matched),
            "commission": sum(r["commission"] for r in matched),
            "ad_revenue": sum(o.get("ad_fee", 0) for o in live if o.get("featured"))},
        "redemptions": [{"student": r["student"], "offer": offers.get(r["offer_id"], {}).get("title", "?"),
                         "business": biz.get(offers.get(r["offer_id"], {}).get("business_id"), "?"),
                         "uses": len(r["redeemed"]), "last": (r["redeemed"] or [""])[-1], "issued_at": r["issued_at"]}
                        for r in sorted(db["redemptions"], key=lambda r: r["issued_at"], reverse=True)[:50]],
        "sponsors": [{**r, "club_name": clubs.get(r["club_id"], "?"), "business_name": biz.get(r["business_id"], "")}
                     for r in sorted(db["sponsor_requests"], key=lambda r: r["created_at"], reverse=True)],
        "commission_default": COMMISSION_PCT})
