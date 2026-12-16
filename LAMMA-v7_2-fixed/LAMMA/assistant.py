"""Smart assistant: Gemini when a key is available, otherwise an offline rule-based fallback.
Understands Arabic (incl. Darija), French and English."""
import json
import os
import re
from datetime import date, datetime, timedelta

import i18n as I
import storage as S

MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

FREE_WORDS = ["ببلاش", "ببلاش", "بلاش", "مجاني", "مجانا", "مجانًا", "مجانية", "بدون فلوس", "بلا فلوس", "ما عنديش فلوس", "ماعنديش فلوس", "0 دج", "0 دينار", "free", "gratuit", "gratuite", "gratis", "sans argent", "no money", "zero budget", "ballach", "blach", "belach", "blash", "0 da", "0 dzd", "0da", "0 dinar"]
KIND_WORDS = {
    "sport": ["كرة", "رياضة", "جري", "مشي", "كيك", "كاراتي", "sport", "foot", "basket", "gym", "kick", "running", "course à pied", "marche", "walk"],
    "culture": ["رسم", "خط", "فن", "ثقافة", "موسيقى", "مسرح", "غيتار", "culture", "art", "peinture", "calligraph", "music", "musique", "drawing"],
    "study": ["مراجعة", "دراسة", "ورشة", "ورشات", "برمجة", "امتحان", "python", "atelier", "révis", "revis", "workshop", "study", "exam", "cours", "coding", "code"],
    "game": ["شطرنج", "لعب", "ألعاب", "مسابقة", "chess", "échecs", "echecs", "jeu", "game", "quiz", "concours", "tournoi", "tournament"],
}
WEEKDAYS = {
    0: ["الاثنين", "الإثنين", "lundi", "monday"], 1: ["الثلاثاء", "mardi", "tuesday"],
    2: ["الأربعاء", "الاربعاء", "mercredi", "wednesday"], 3: ["الخميس", "jeudi", "thursday"],
    4: ["الجمعة", "vendredi", "friday"], 5: ["السبت", "samedi", "saturday"], 6: ["الأحد", "الاحد", "dimanche", "sunday"],
}
NOW_WORDS = ["دابا", "الآن", "الان", "توا", "maintenant", "now", "right now", "tout de suite"]
TODAY_W = ["اليوم", "today", "aujourd"]
TOMORROW_W = ["غد", "غدا", "غدًا", "غدوة", "غدوه", "بكري", "demain", "tomorrow"]
AFTER_W = ["بعد غد", "après-demain", "apres-demain", "day after tomorrow"]


_AR = "\u0600-\u06ff"


def _has(t, words):
    """Whole-word match. Latin words may take a plural/suffix; Arabic words may take a one-letter
    prefix (و ب ل ف) and the article «ال». Prevents false hits such as «اين» inside «كاين»."""
    t = _norm(t)
    for w in words:
        w = _norm(w)
        if not w:
            continue
        if w.isascii():
            if re.search(r"(?<![a-z0-9])" + re.escape(w), t):
                return True
        elif re.search(r"(?<![" + _AR + r"])[وبلف]?(?:ال)?" + re.escape(w) + r"(?![" + _AR + r"])", t):
            return True
    return False


# ---------- Gemini ----------
def _api_key():
    return os.getenv("GEMINI_API_KEY") or None


def ai_mode():
    return "gemini" if _api_key() else "fallback"


def _call_gemini(system, prompt):
    key = _api_key()
    if not key:
        return None
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=key, http_options=types.HttpOptions(timeout=20000))
        resp = client.models.generate_content(
            model=MODEL, contents=prompt,
            config=types.GenerateContentConfig(system_instruction=system, response_mime_type="application/json", temperature=0.3),
        )
        text = re.sub(r"^```(?:json)?|```$", "", (resp.text or "").strip()).strip()
        return json.loads(text)
    except Exception:
        return None  # offline / quota / bad key -> fallback


def _now_line():
    n = datetime.now()
    return f"Today is {n.date().isoformat()} ({n:%A}), time {n:%H:%M}."


# ---------- text helpers ----------
def _hhmm(m):
    return f"{m // 60:02d}:{m % 60:02d}"


def _parse_times(t):
    """Returns (start_min, end_min|None, text_without_times)."""
    rng = re.search(r"(?:من|de|from|between|entre)\s*(\d{1,2})(?:[:h](\d{2}))?\s*h?\s*(?:-|–|to|à|إلى|الى|حتى|and|et)\s*(\d{1,2})(?:[:h](\d{2}))?\s*h?", t)
    if rng:
        a, b = int(rng.group(1)), int(rng.group(3))
        if 0 <= a <= 23 and 0 < b <= 24 and a < b:
            s, e = a * 60 + int(rng.group(2) or 0), b * 60 + int(rng.group(4) or 0)
            return s, e, t[:rng.start()] + " " + t[rng.end():]
    pats = [
        r"(?:à|at|vers|@)\s*(\d{1,2})\s*(?:(?:h|:)\s*(\d{2})?|\s*(am|pm))",
        r"(?:à|at|vers|@)\s*(\d{1,2})(?![\d:]|\s*(?:étudiant|etudiant|student|personne|people|persons|participant|طالب|شخص))",
        r"(?:الساعة|الساعه)\s*(\d{1,2})(?::(\d{2}))?",
        r"\b(\d{1,2}):(\d{2})\b",
    ]
    for p in pats:
        m = re.search(p, t)
        if m:
            h = int(m.group(1))
            mins = int(m.group(2)) if m.lastindex and m.lastindex >= 2 and (m.group(2) or "").isdigit() else 0
            if m.lastindex and m.lastindex >= 3 and m.group(3) == "pm" and h < 12:
                h += 12
            if 0 <= h <= 23:
                return h * 60 + mins, None, t[:m.start()] + " " + t[m.end():]
    return None, None, t


def _guess_kind(t):
    for kind, words in KIND_WORDS.items():
        if _has(t, words):
            return kind
    return None


def _explicit_day(t):
    today = date.today()
    if _has(t, AFTER_W):
        return today + timedelta(days=2)
    if _has(t, TOMORROW_W):
        return today + timedelta(days=1)
    if _has(t, TODAY_W):
        return today
    for wd, names in WEEKDAYS.items():
        if _has(t, names):
            return today + timedelta(days=(wd - today.weekday()) % 7 or 7)
    return None


def _duration_minutes(t):
    if "ساعتين" in t:
        return 120
    m = re.search(r"(\d+)\s*(ساعات|ساعة|heures?|h\b|hours?|hrs?)", t)
    if m:
        return int(m.group(1)) * 60
    m = re.search(r"(\d+)\s*(دقيقة|دقائق|min)", t)
    if m:
        return int(m.group(1))
    if _has(t, ["ساعة", "heure", "hour"]):
        return 60
    return None


# ---------- student assistant ----------
# Concept groups: words (AR / Darija / FR / EN) that mean the same thing. Used to match the
# student's message against events, activities and places even when the wording differs.
CONCEPTS = {
    "scholarship": ["منحة", "منح", "bourse", "bourses", "scholarship", "scholarships", "طلب منحة"],
    "transport": ["نقل", "حافلة", "حافلات", "باص", "bus", "transport", "navette", "shuttle"],
    "housing": ["اقامة", "إقامة", "سكن", "ايواء", "إيواء", "حي جامعي", "cite", "cité", "residence", "résidence", "hebergement", "hébergement", "dorm", "housing", "hostel"],
    "food": ["مطعم", "اكل", "أكل", "اطعام", "إطعام", "وجبة", "غداء", "عشاء", "restaurant", "restauration", "cantine", "repas", "food", "meal", "lunch", "dinner", "canteen"],
    "health": ["صحة", "صحي", "طبيب", "طب", "مستشفى", "عيادة", "تلقيح", "santé", "sante", "medecin", "médecin", "clinique", "vaccin", "health", "doctor", "clinic", "medical"],
    "library": ["مكتبة", "مطالعة", "قراءة", "قاعة المطالعة", "bibliotheque", "bibliothèque", "salle de lecture", "library", "reading"],
    "lecture": ["مدرج", "امفي", "amphi", "amphitheatre", "amphithéâtre", "lecture theatre", "محاضرة", "محاضرات", "conference", "conférence", "cours", "talk", "lecture hall", "salle de cours", "قاعة محاضرات"],
    "pitch": ["ملعب", "terrain", "pitch", "stadium", "court"],
    "football": ["كرة القدم", "كرة", "فوت", "foot", "football", "mini-foot", "soccer"],
    "basket": ["سلة", "basket", "basketball"],
    "sport": ["رياضة", "رياضي", "جري", "مشي", "كيك", "كاراتي", "sport", "sports", "gym", "running", "course", "marche", "walk", "tournoi", "tournament", "بطولة", "sporty", "sportif", "sportive", "sportifs", "sportives", "نلعب", "نمارس", "تمرين", "تمارين", "entrainement", "entraînement", "workout", "exercise", "fitness", "play", "jouer", "كورة", "kora", "koora"],
    "culture": ["ثقافة", "ثقافي", "فن", "رسم", "خط", "موسيقى", "مسرح", "غيتار", "معرض", "culture", "culturel", "art", "peinture", "calligraphie", "music", "musique", "exposition", "exhibition", "cultural"],
    "study": ["دراسة", "مراجعة", "ورشة", "ورشات", "برمجة", "امتحان", "دورة", "تكوين", "اكاديمي", "أكاديمي", "atelier", "revision", "révision", "workshop", "study", "exam", "formation", "coding", "code", "python", "academic", "académique", "academique", "training", "نراجع", "راجع", "نقرا", "نقرى", "نتعلم", "تعلم", "réviser", "reviser", "révise", "revise", "review", "étudier", "etudier", "learn", "learning", "apprendre", "studying", "studies"],
    "game": ["شطرنج", "العاب", "ألعاب", "مسابقة", "chess", "echecs", "échecs", "jeu", "jeux", "game", "games", "quiz", "concours", "competition", "compétition", "نلعب", "play", "jouer", "games", "لعبة"],
    "admin": ["اداري", "إداري", "خدمات", "تسجيل", "ملف", "وثائق", "شهادة", "administratif", "administrative", "services", "inscription", "registration", "documents", "papers"],
    "green": ["حديقة", "ساحة", "خضراء", "جردين", "jardin", "garden", "esplanade", "green", "square", "park"],
    "youth": ["دار الشباب", "شباب", "jeunes", "jeunesse", "youth", "dar chabab", "chabab", "shabab", "maison de jeunes"],
    "club": ["نادي", "نوادي", "club", "clubs", "جمعية", "association"],
    "free": ["ببلاش", "مجاني", "مجانا", "مجانًا", "مجانية", "gratuit", "gratuite", "gratis", "free", "libre"],
}
ASK_EVENT = ["فعالية", "فعاليات", "حدث", "احداث", "أحداث", "event", "events", "evenement", "événement", "événements", "evenements", "حفل", "ملتقى", "يوم دراسي", "تظاهرة"]
ASK_ACTIVITY = ["نشاط", "نشاطات", "انشطة", "أنشطة", "activity", "activities", "activité", "activités", "activite", "activites"]
ASK_PLACE = ["وين", "فين", "اين", "أين", "مكان", "اماكن", "أماكن", "موقع", "كيفاش نروح", "where", "location", "place", "places", "où", "ou est", "où est", "lieu", "lieux", "emplacement"]
STOP = {"today", "tomorrow", "demain", "aujourd", "hui", "hour", "hours", "heure", "heures", "ساعة", "ساعه", "ساعات", "فراغ", "temps", "time", "dzd", "budget", "something", "truc", "quelque", "chose", "others", "autres", "زملائي", "زملاء", "فلوس", "عنديش", "argent", "money", "dinar", "دينار", "ماعنديش", "عند", "kayen", "kayn", "wach", "win", "nbghi", "nhab", "bghit", "chkoun", "ou", "où", "la", "le", "les", "de", "du", "un", "et", "en", "au", "aux", "ce", "se", "ca", "ça", "il", "je", "tu", "me", "te", "is", "it", "to", "of", "in", "on", "at", "a", "an", "do", "does", "where", "which", "there", "فيه", "فيها", "حاجة", "حاجه", "شي", "شيء", "شيئ", "كاين", "كاينه", "وقتاش", "امتى", "متى", "كيفاش", "كيف", "غدوة", "غدوه", "بعد", "عندكم", "عندك", "the", "and", "for", "with", "what", "when", "show", "find", "please", "any", "there", "have", "has", "are", "can", "you", "give", "tell", "about", "want", "need", "like", "des", "les", "une", "pour", "avec", "quoi", "quand", "est", "sont", "dans", "sur", "que", "qui", "moi", "veux", "cherche", "montre", "trouve", "من", "في", "على", "عن", "الى", "إلى", "هل", "واش", "اعطيني", "أعطني", "وريني", "ورني", "كاين", "كاينة", "عندي", "حاب", "نحب", "نبغي", "ابغي", "اريد", "أريد", "ممكن", "لو", "سمحت", "من فضلك", "شنو", "ايش", "ماذا", "هذا", "هاذ", "هادي", "هذه", "اليوم", "غدا", "بكري", "دابا", "الان"}


def _norm(s):
    """Normalize text: lowercase, strip Arabic diacritics/tatweel, unify alef/yaa/taa-marbuta, strip accents."""
    import unicodedata
    s = (s or "").lower()
    s = re.sub(r"[\u064b-\u065f\u0670\u0640]", "", s)
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    return s


def _stem(w):
    for pre in ("وال", "بال", "فال", "كال", "لل", "ال", "l'", "d'", "le ", "la "):
        if w.startswith(pre) and len(w) - len(pre) >= 3:
            w = w[len(pre):]
            break
    if len(w) > 4 and w.endswith("s") and w.isascii():
        w = w[:-1]
    return w


def _tokens(text):
    out = []
    for w in re.findall(r"\w+", _norm(text)):
        if len(w) < 3 or w in STOP_N:
            continue
        out.append(_stem(w))
    return out


STOP_N = {_norm(x) for x in STOP}
_CONCEPT_INDEX = {}
for _c, _ws in CONCEPTS.items():
    for _w in _ws:
        _CONCEPT_INDEX.setdefault(_norm(_w), set()).add(_c)


def _concepts(text):
    """Concept ids found in a text (phrase and single-word matches)."""
    n = _norm(text)
    found = set()
    for phrase, cs in _CONCEPT_INDEX.items():
        if " " in phrase or "-" in phrase:
            if phrase in n:
                found |= cs
    for tok in re.findall(r"\w+", n):
        for cand in (tok, _stem(tok)):
            if cand in _CONCEPT_INDEX:
                found |= _CONCEPT_INDEX[cand]
    return found


def _score(q_tokens, q_concepts, fields, wide_text=""):
    """fields: list of (text, weight). Returns relevance score."""
    sc = 0.0
    for text, wgt in fields:
        if not text:
            continue
        n = _norm(text)
        toks = set(_tokens(text))
        for qt in q_tokens:
            if qt in toks:
                sc += 3 * wgt
            elif len(qt) >= 4 and qt in n:
                sc += 1.5 * wgt
        for c in _concepts(text) & q_concepts:
            sc += 2.5 * wgt
    return sc


def _event_cat_concepts(cat):
    return {"sport": {"sport"}, "culture": {"culture"}, "academic": {"study"}, "health": {"health"}, "administrative": {"admin"}}.get(cat, set())


def _place_name(db, e, lang):
    sp = S.space_by_id(db, e.get("space_id")) if e.get("space_id") else None
    return e.get("location_name") or (I.loc(sp, "name", lang) if sp else "")


def _msg(lang, ar, fr, en):
    return ar if lang == "ar" else (fr if lang == "fr" else en)


def ask_student(db, question, lang="ar", history=None):
    lang = _detect_lang(question, I.lang_ok(lang))  # answer in the language the student actually wrote
    today = date.today().isoformat()
    acts = [a for a in db["activities"] if a["status"] == "approved" and S.is_upcoming(a)]
    events = [e for e in db.get("events", []) if e.get("date", "") >= today and (e.get("lat") is not None or e.get("space_id"))]
    spaces = [s for s in db["spaces"] if s.get("active", True)]
    compact_acts = [{
        "id": a["id"], "title": I.loc(a, "title", lang), "kind": a["kind"],
        "place": I.loc(S.space_by_id(db, a["space_id"]), "name", lang), "date": a["date"], "start": a["start"], "end": a["end"],
        "price_da": a["price"], "seats_left": a["seats"] - len(a["joined"]), "about": I.loc(a, "desc", lang),
    } for a in acts]
    compact_events = [{
        "id": e["id"], "title": e.get("title", ""), "category": e.get("category", "general"), "place": _place_name(db, e, lang),
        "date": e.get("date"), "start": e.get("start"), "end": e.get("end"), "organizer": e.get("organizer", ""),
        "description": (e.get("description") or "")[:300], "free": e.get("free_entry", True),
    } for e in events]
    compact_places = [{"id": s["id"], "name": I.loc(s, "name", lang), "type": I.loc(s, "type", lang), "open": s["open"], "close": s["close"],
                       "about": I.loc(s, "description", lang) if s.get("description") else ""} for s in spaces]
    system = (
        "You are Lamma (لَمّة), a friendly and precise campus guide for Algerian university students. "
        "You know ONLY the supplied data: published events, student activities and campus places. Never invent anything. "
        "Understand Arabic, Algerian Darija, French and English (also mixed and with typos). "
        "Read the student's message carefully and answer what was actually asked: "
        "if they want an event -> recommend matching events; an activity -> activities; where something is / how to find a place -> places; "
        "a greeting or general question -> answer briefly and offer help. Use the conversation history for follow-up questions. "
        "Match topic, category, date (today/tomorrow/weekday), time, price and place. "
        "In 'message' write 2-4 short natural sentences that mention the exact title, place, date and time of the best match. "
        "If nothing matches, say so honestly and suggest the closest alternatives from the data (never empty promises). "
        f"Reply in the language of the student's last message; if unclear use {I.LANG_NAMES[lang]}. "
        'Return JSON only: {"event_ids": [], "activity_ids": [], "place_ids": [], "message": "..."} with up to 3 ids per list, only ids from the data.'
    )
    hist = ""
    for m in (history or [])[-6:]:
        if isinstance(m, dict) and m.get("text"):
            hist += f"{'STUDENT' if m.get('who') == 'me' else 'ASSISTANT'}: {str(m['text'])[:300]}\n"
    prompt = (f"{_now_line()}\nEVENTS: {json.dumps(compact_events, ensure_ascii=False)}\nACTIVITIES: {json.dumps(compact_acts, ensure_ascii=False)}\n"
              f"PLACES: {json.dumps(compact_places, ensure_ascii=False)}\nHISTORY:\n{hist}\nSTUDENT: {question}")
    data = _call_gemini(system, prompt)
    if isinstance(data, dict) and data.get("message"):
        ev_ids = [i for i in (data.get("event_ids") or []) if any(e["id"] == i for e in events)][:3]
        ac_ids = [i for i in (data.get("activity_ids") or []) if any(a["id"] == i for a in acts)][:3]
        pl_ids = [i for i in (data.get("place_ids") or []) if any(s["id"] == i for s in spaces)][:3]
        return {"ids": ac_ids, "event_ids": ev_ids, "place_ids": pl_ids, "message": str(data["message"]), "mode": "gemini"}
    return _student_fallback(db, acts, events, spaces, question, lang)


_FR_HINT = re.compile(r"\b(le|la|les|des|une?|est|pour|avec|je|j|où|ou|quoi|quel|quelle|gratuit\w*|demain|aujourd|salut|bonjour|bonsoir|cherche|veux|atelier|séance|activités?|événements?|bibliothèque|merci|comment|y a|il y a|jai)\b")
_EN_HINT = re.compile(r"\b(the|is|are|what|where|any|for|with|have|want|free|today|tomorrow|hello|hi|please|something|can|how|do|does|i|thanks|thank|show|find)\b")
_ARABIZI = re.compile(r"\b(wach|win|fin|kayen|kayn|nbghi|nhab|bghit|chkoun|ch7al|ballach|blach|belach|3andi|rani|chabab|kora|koora|saha)\b")


def _detect_lang(q, ui):
    """Language of the student's own message (the UI language only breaks ties)."""
    if re.search(r"[\u0600-\u06ff]", q):
        return "ar"
    low = q.lower()
    fr, en, az = len(_FR_HINT.findall(low)), len(_EN_HINT.findall(low)), len(_ARABIZI.findall(low))
    if re.search(r"[àâçéèêëîïôûùüœ]", low):
        fr += 1
    if az and az >= fr and az >= en:
        return "ar"
    if fr > en:
        return "fr"
    if en > fr:
        return "en"
    return ui


_DAYS = {
    "ar": ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"],
    "fr": ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
    "en": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
}


def _fmt_day(iso, lang):
    try:
        d = date.fromisoformat(iso)
    except Exception:
        return iso
    delta = (d - date.today()).days
    if delta == 0:
        return _msg(lang, "اليوم", "aujourd’hui", "today")
    if delta == 1:
        return _msg(lang, "غدًا", "demain", "tomorrow")
    if 1 < delta < 7:
        return f"{_DAYS[lang][d.weekday()]} {d.day:02d}/{d.month:02d}"
    return f"{d.day:02d}/{d.month:02d}/{d.year}"


GREET_W = {"سلام", "السلام", "مرحبا", "اهلا", "صباح", "مساء", "صباحو", "salut", "bonjour", "bonsoir", "coucou", "hello", "hi", "hey", "salam", "slm", "cc", "yo", "ahlan", "marhaba"}
THANKS_W = ["شكرا", "شكرن", "بارك الله", "يعطيك الصحة", "صحا", "merci", "thanks", "thank you", "thx", "saha", "barakallah"]
HELP_W = ["what can you do", "who are you", "help me", "help", "how does this work", "how do you work", "qui es-tu", "qui etes-vous", "tu peux faire", "vous pouvez faire", "que peux-tu", "aide-moi", "aidez-moi", "aide", "comment ca marche", "ماذا تفعل", "من انت", "منو انت", "شنو تقدر", "واش تقدر", "ماذا تستطيع", "ساعدني", "مساعدة", "كيف تعمل", "اش تعمل"]
HOW_W = ["كيفاش", "كيف", "how", "comment", "kifach", "kifeh"]
LAUNCH_W = ["نطلق", "اطلق", "أطلق", "انشئ", "أنشئ", "ننشئ", "ننظم", "نظم", "نعمل نشاط", "launch", "create", "organise", "organize", "start an activity", "host", "lancer", "créer", "creer", "organiser", "proposer"]
JOIN_W = ["نشارك", "اشارك", "انضم", "ننضم", "نسجل", "نشترك", "join", "participate", "sign up", "register", "rejoindre", "participer", "inscrire", "m'inscrire"]


def _intent(t, lang):
    """Small-talk / how-to answers that need no data. Returns a message or None."""
    words = t.split()
    how = _has(t, HOW_W)
    if how and _has(t, LAUNCH_W) and not _has(t, ["club", "نادي"]):
        return _msg(lang, "من القائمة اختر «أطلق نشاطًا»، اكتب العنوان والمكان والوقت وأرسل الطلب. تظهر طلبات الطلبة في الخريطة بعد موافقة الإدارة، وتظهر أنشطة النوادي مباشرة بعد الموافقة.",
                    "Dans le menu, ouvrez « Lancer une activité », indiquez titre, lieu et horaire, puis envoyez. L’activité apparaît sur la carte après l’accord de l’administration.",
                    "Open “Launch an activity” in the menu, enter the title, place and time, then send it. It shows on the map once the administration approves it.")
    if how and _has(t, JOIN_W):
        return _msg(lang, "افتح بطاقة النشاط على الخريطة واضغط «انضم». إذا كان النشاط من إطلاق طالب فيُرسل طلبك إلى منظّمه ويردّ عليك.",
                    "Ouvrez la fiche de l’activité sur la carte et appuyez sur « Rejoindre ». Si elle est lancée par un étudiant, votre demande part à l’organisateur.",
                    "Open the activity card on the map and tap “Join”. If a student launched it, your request goes to the host, who answers it.")
    if len(words) <= 6 and _has(t, THANKS_W):
        return _msg(lang, "العفو! 😊 إذا احتجت شيئًا آخر اسألني عن نشاط أو فعالية أو مكان في الجامعة.", "Avec plaisir ! 😊 Demandez-moi une activité, un événement ou un lieu du campus quand vous voulez.", "You’re welcome! 😊 Ask me about an activity, event or place on campus any time.")
    if len(words) <= 8 and _has(t, HELP_W):
        return _msg(lang, "أنا «الدليل»: أبحث لك عن الأنشطة والفعاليات والأماكن في الجامعة وأريك موقعها على الخريطة. جرّب: «كاين كرة اليوم؟»، «وين المكتبة؟»، «شيء ببلاش غدًا».",
                    "Je suis « Le Guide » : je trouve activités, événements et lieux du campus et je les montre sur la carte. Essayez : « du sport aujourd’hui ? », « où est la bibliothèque ? », « quelque chose de gratuit demain ».",
                    "I’m the Guide: I find activities, events and places on campus and show them on the map. Try: “any sport today?”, “where is the library?”, “something free tomorrow”.")
    toks = set(re.findall(r"\w+", t))
    if len(words) <= 4 and toks & {_norm(g) for g in GREET_W}:
        return _msg(lang, "أهلاً بيك! 👋 قولي واش تحب: فعالية (منحة، ثقافة، رياضة...)، نشاط، ولا مكان في الجامعة (مدرج، مكتبة، ملعب...) ونوريك مكانه على الخريطة.",
                    "Salut ! 👋 Dites-moi ce que vous cherchez : un événement, une activité ou un lieu du campus, et je vous le montre sur la carte.",
                    "Hi! 👋 Tell me what you’re looking for: an event, an activity or a place on campus, and I’ll show it on the map.")
    return None


_IGNORE_TOK = set()
for _w in FREE_WORDS + TODAY_W + TOMORROW_W + AFTER_W + NOW_WORDS + [n for v in WEEKDAYS.values() for n in v] + ASK_EVENT + ASK_ACTIVITY + ASK_PLACE + ["الان", "بعد", "midi", "soir", "matin", "morning", "evening", "afternoon"]:
    for _t in re.findall(r"\w+", _norm(_w)):
        _IGNORE_TOK.add(_stem(_t))


def _empty(lang, **kw):
    return {"ids": [], "event_ids": [], "place_ids": [], "mode": "fallback", **kw}


def _student_fallback(db, acts, events, spaces, question, lang):
    """Offline matcher: scores every event / activity / place against the message (multilingual concepts)."""
    t = _norm(question)
    if len(re.sub(r"[\W_]+", "", t)) < 2:
        return _empty(lang, message=_msg(lang, "اكتب لي ما تبحث عنه (نشاط، فعالية، مكان…) وسأساعدك.", "Dites-moi ce que vous cherchez (activité, événement, lieu…).", "Tell me what you’re looking for (an activity, event or place…)."))
    small = _intent(t, lang)
    if small:
        return _empty(lang, message=small)

    q_concepts = _concepts(question)
    q_tokens = [w for w in _tokens(question) if w not in _IGNORE_TOK]
    wants_event = _has(t, ASK_EVENT)
    wants_act = _has(t, ASK_ACTIVITY) and not wants_event
    wants_place = _has(t, ASK_PLACE)
    budget = 0 if ("free" in q_concepts or _has(t, FREE_WORDS)) else None
    m = re.search(r"(\d+)\s*(دج|da\b|dzd|دينار|dinars?)", t)
    if m:
        budget = int(m.group(1))
    day = _explicit_day(t)
    now_mode = _has(t, NOW_WORDS)
    today_iso = date.today().isoformat()

    topic_concepts = q_concepts - {"free"}
    topic_tokens = q_tokens
    has_topic = bool(topic_concepts or topic_tokens)

    def day_ok(d_iso):
        return (not day or d_iso == day.isoformat()) and (not now_mode or d_iso == today_iso)

    ev_scored = []
    for e in events:
        sc = _score(topic_tokens, topic_concepts, [(e.get("title", ""), 3), (e.get("description", ""), 1), (e.get("organizer", ""), 1), (_place_name(db, e, lang), 1.5)])
        sc += 3 * len(_event_cat_concepts(e.get("category")) & topic_concepts)
        if budget == 0 and not e.get("free_entry", True):
            sc -= 5
        if day and e.get("date") == day.isoformat():
            sc += 4
        elif day:
            sc -= 2
        if now_mode and e.get("date") == today_iso:
            sc += 3
        ev_scored.append((sc, e))
    ac_scored = []
    for a in acts:
        sp = S.space_by_id(db, a["space_id"])
        sc = _score(topic_tokens, topic_concepts, [(I.loc(a, "title", lang), 3), (I.loc(a, "desc", lang), 1), (I.loc(sp, "name", lang), 1.5), (a["host"], 1)])
        if a["kind"] in topic_concepts:
            sc += 6
        if budget is not None and a["price"] > budget:
            sc -= 8
        if day and a["date"] == day.isoformat():
            sc += 4
        elif day:
            sc -= 3
        if now_mode and a["date"] == today_iso:
            sc += 3
        ac_scored.append((sc, a))
    pl_scored = []
    for s_ in spaces:
        sc = _score(topic_tokens, topic_concepts, [(I.loc(s_, "name", lang), 3), (I.loc(s_, "type", lang), 2), (s_.get("name", ""), 2), (s_.get("type", ""), 1.5), (I.loc(s_, "description", lang) if s_.get("description") else "", 1)])
        pl_scored.append((sc, s_))

    ev, ac, pl = [], [], []
    note = None
    if has_topic:
        best = max([sc for sc, _ in ev_scored + ac_scored + pl_scored] or [0])
        cut = max(2.5, best * 0.5)
        ev = [e for sc, e in sorted(ev_scored, key=lambda x: (-x[0], x[1]["date"], x[1]["start"])) if sc >= cut][:3]
        ac = [a for sc, a in sorted(ac_scored, key=lambda x: (-x[0], S.start_dt(x[1]))) if sc >= cut][:3]
        pl = [s_ for sc, s_ in sorted(pl_scored, key=lambda x: -x[0]) if sc >= cut][:3]
        # Respect what the student asked for (event / activity / place).
        if wants_event and not wants_act:
            ac = [] if ev else ac[:2]
        if wants_act:
            ev = [] if ac else ev[:2]
        if (ev or ac) and not wants_place:
            pl = []
        if wants_place and pl:
            ev, ac = ev[:1], ac[:1]
    else:
        # No topic: filter upcoming things by price / day / "now".
        pool_ev = [e for e in events if day_ok(e["date"]) and (budget != 0 or e.get("free_entry", True))]
        pool_ac = [a for a in acts if day_ok(a["date"]) and (budget is None or a["price"] <= budget)]
        if now_mode:
            nowt = datetime.now()
            pool_ac = [a for a in pool_ac if S.start_dt(a) <= nowt + timedelta(hours=3)]
        ev = sorted(pool_ev, key=lambda e: (e["date"], e["start"]))[:3]
        ac = sorted(pool_ac, key=S.start_dt)[:3]
        if wants_event and not wants_act:
            ac = [] if ev else ac
        elif wants_act:
            ev = [] if ac else ev
        if not ev and not ac and (day or budget is not None or now_mode):
            why = _msg(lang, "ما لقيتش شيئًا بهذه الشروط (اليوم/السعر).", "Rien ne correspond à ces critères (jour / prix).", "Nothing matches those filters (day / price).")
            nxt = sorted(acts, key=S.start_dt)[:2]
            if nxt:
                ac = nxt
                note = why + " " + _msg(lang, "هذه أقرب الأنشطة القادمة:", "Voici les prochaines activités :", "Here’s what’s coming up instead:")
            else:
                return _empty(lang, message=why)
        elif not ev and not ac:
            upcoming_ev = sorted(events, key=lambda e: (e["date"], e["start"]))[:3]
            upcoming_ac = sorted(acts, key=S.start_dt)[:3]
            if wants_event or not upcoming_ac:
                ev = upcoming_ev
            elif wants_act:
                ac = upcoming_ac
            else:
                ev, ac = upcoming_ev[:2], upcoming_ac[:3]
            note = _msg(lang, "هذا الجديد القادم في الجامعة:", "Voici ce qui arrive sur le campus :", "Here is what’s coming up on campus:")

    lines = []
    for e in ev:
        lines.append(_msg(lang, f"📅 {e['title']} — {_place_name(db, e, lang) or 'موقع محدد'}، {_fmt_day(e['date'], lang)} {e['start']}–{e['end']}",
                          f"📅 {e['title']} — {_place_name(db, e, lang) or 'lieu précis'}, {_fmt_day(e['date'], lang)} {e['start']}–{e['end']}",
                          f"📅 {e['title']} — {_place_name(db, e, lang) or 'pinned location'}, {_fmt_day(e['date'], lang)} {e['start']}–{e['end']}"))
    for a in ac:
        sp = S.space_by_id(db, a["space_id"])
        price = _msg(lang, "مجاني" if a["price"] == 0 else f"{a['price']} دج", "gratuit" if a["price"] == 0 else f"{a['price']} DA", "free" if a["price"] == 0 else f"{a['price']} DA")
        lines.append(f"🏃 {I.loc(a, 'title', lang)} — {I.loc(sp, 'name', lang)}, {_fmt_day(a['date'], lang)} {a['start']}–{a['end']} · {price}")
    for s_ in pl:
        lines.append(f"📍 {I.loc(s_, 'name', lang)} ({I.loc(s_, 'type', lang)}) · {s_['open']}–{s_['close']}")

    if lines:
        head = note or _msg(lang, "لقيتلك هذا حسب طلبك:", "Voilà ce que j’ai trouvé selon votre demande :", "Here is what I found for your request:")
        return {"ids": [a["id"] for a in ac], "event_ids": [e["id"] for e in ev], "place_ids": [s_["id"] for s_ in pl],
                "message": head + "\n" + "\n".join(lines), "mode": "fallback"}
    return _empty(lang, message=_msg(lang,
        "ما لقيتش فعالية أو نشاط أو مكان يطابق طلبك حاليًا. جرّب كلمات أخرى (مثلاً: منحة، رياضة، مكتبة، مدرج) أو اذكر اليوم والمكان.",
        "Je n’ai trouvé aucun événement, activité ou lieu correspondant. Essayez d’autres mots (bourse, sport, bibliothèque, amphi…) ou précisez le jour.",
        "I couldn’t find an event, activity or place matching that. Try other words (scholarship, sport, library, lecture theatre…) or mention a day."))


# ---------- club assistant ----------
EVENT_NOUNS = ["ورشة", "ورشات", "مباراة", "مسابقة", "بطولة", "لقاء", "محاضرة", "ندوة", "معرض", "حفل", "نشاط", "دورة", "حصة", "اجتماع", "atelier", "workshop", "match", "tournoi", "tournament", "conférence", "conference", "séance", "seance", "session", "exposition", "concert", "rencontre", "meeting", "réunion", "reunion", "activité", "activite", "activity", "event", "événement", "evenement", "cours", "formation", "training", "quiz", "compétition", "competition", "room", "salle", "قاعة", "ملعب", "ساحة"]
CLUB_HELP = ("اكتب طلب الحجز بكلماتك: ماذا تنظّمون، لكم طالب، وأي يوم ووقت. مثال: «ورشة برمجة لـ 30 طالبًا غدًا من 14:00 إلى 16:00».",
             "Décrivez votre demande : quoi, pour combien d’étudiants, quel jour et à quelle heure. Exemple : « Atelier de code pour 30 étudiants demain de 14h à 16h ».",
             "Describe your request: what you’re running, for how many students, and which day and time. Example: “Coding workshop for 30 students tomorrow from 14:00 to 16:00”.")


def _looks_like_request(text):
    t = _norm(text)
    if re.search(r"\d", t) or _guess_kind(t) or _explicit_day(t) or _has(t, EVENT_NOUNS):
        return True
    return bool(LEAD.match(text.strip()) and LEAD.match(text.strip()).end() > 0)


def ask_club(db, text, lang="ar"):
    lang = _detect_lang(text, I.lang_ok(lang))
    if not _looks_like_request(text):
        n = _norm(text)
        small = _intent(n, lang) if _has(n, THANKS_W) else None  # greetings get the club-specific hint below
        return {"no_draft": True, "space_id": None, "mode": "fallback", "message": small or _msg(lang, *CLUB_HELP)}
    spaces = [{"id": s["id"], "name": I.loc(s, "name", lang), "type": I.loc(s, "type", lang), "capacity": s["capacity"], "open": s["open"], "close": s["close"]}
              for s in S.bookable_spaces(db)]
    busy = [{"space_id": a["space_id"], "date": a["date"], "start": a["start"], "end": a["end"]}
            for a in db["activities"] if a["status"] == "approved" and S.is_upcoming(a)]
    system = (
        "You are the club assistant of Lamma. Turn the club's request into a space-booking request. "
        "Pick a space that fits the audience, is inside its opening hours and does not overlap the booked slots. "
        "Write the title and the message in the language of the request (Arabic, French or English). "
        'Answer with JSON only: {"title": "...", "kind": "sport|culture|study|game", "expected": 0, "space_id": "...", '
        '"date": "YYYY-MM-DD", "start": "HH:MM", "end": "HH:MM", "price": 0, "message": "one short sentence"}'
    )
    prompt = f"{_now_line()}\nSpaces: {json.dumps(spaces, ensure_ascii=False)}\nBooked: {json.dumps(busy, ensure_ascii=False)}\nClub request: {text}"
    data = _call_gemini(system, prompt)
    if data:
        req = _normalize_club(db, data, lang)
        if req:
            req["mode"] = "gemini"
            return req
    return _club_fallback(db, text, lang)


def _normalize_club(db, d, lang):
    try:
        req = {
            "title": str(d["title"])[:80], "kind": d["kind"] if d.get("kind") in S.KIND_KEYS else "study",
            "expected": int(d["expected"]), "space_id": d["space_id"], "date": d["date"],
            "start": d["start"], "end": d["end"], "price": int(d.get("price", 0)), "message": d.get("message", ""),
        }
        date.fromisoformat(req["date"]); S.to_min(req["start"]); S.to_min(req["end"])
    except Exception:
        return None
    return _fix_space(db, req, lang)


def _fix_space(db, req, lang):
    err = S.validate_request(db, req["space_id"], req["date"], req["start"], req["end"], req["expected"])
    if err is None:
        return req
    why = I.err_text(err, lang, db)
    alt = S.find_space(db, req["expected"], req["date"], req["start"], req["end"], req["kind"])
    if alt:
        req["space_id"] = alt["id"]
        req["message"] = I.tr("club_swapped", lang, err=why, space=I.loc(alt, "name", lang))
    else:
        req["space_id"] = None
        req["message"] = I.tr("club_noswap", lang, err=why)
    return req


LEAD = re.compile(
    r"^\s*(?:(?:نحب|نبغي|نريد|نحتاج|نود|نبغو|نحبو|نريدو)\s*(?:أن|ان)?\s*(?:ننظم|نعمل|نقوم ب|ندير|تنظيم|إنشاء|انشاء)?|(?:ننظم|نظم|تنظيم|إنشاء|انشاء))\s*"
    r"|^\s*(?:nous\s+voulons|on\s+veut|nous\s+souhaitons|on\s+aimerait|nous\s+aimerions|je\s+veux|on\s+voudrait)\s*(?:organiser|faire|animer)?\s*(?:une|un|des)?\s*"
    r"|^\s*(?:we\s+want\s+to|we'd\s+like\s+to|we\s+would\s+like\s+to|i\s+want\s+to|we\s+plan\s+to)\s*(?:organi[sz]e|host|run|do)?\s*(?:a|an)?\s*", re.I)


TAIL = re.compile(r"\s+(?:ل\s*ـ?\s*\d|pour\s+\d|for\s+\d|يوم\s|le\s|on\s|this\s|next\s|tomorrow|demain|غدا|غدًا|اليوم|today|من\s|de\s+\d|from\s+\d|à\s+\d|at\s+\d).*$", re.I)


def _title(text, lang):
    t = TAIL.sub("", LEAD.sub("", text.strip(), count=1)).strip(" .,!؟?")[:60]
    if not t:
        return I.tr("default_title", lang)
    return t[0].upper() + t[1:] if t[0].isascii() else t


def _prefer_space(db, t, n, d, start, end, kind):
    """«football» -> the football pitch, «basket» -> the basketball court, when they are free."""
    hint = None
    if kind == "sport":
        if _has(t, ["كرة القدم", "foot", "football", "soccer", "mini-foot"]):
            hint = ("القدم", "football")
        elif _has(t, ["كرة السلة", "basket", "basketball"]):
            hint = ("السلة", "basket")
    if not hint:
        return None
    for sp in S.bookable_spaces(db):
        names = (sp.get("name", "") + " " + (sp.get("i18n", {}).get("en", {}).get("name", ""))).lower()
        if any(h.lower() in names for h in hint) and S.validate_request(db, sp["id"], d, start, end, n) is None:
            return sp
    return None


def _club_fallback(db, text, lang):
    t = text.lower()
    s_min, e_min, t2 = _parse_times(t)
    dur_in_text = _duration_minutes(t2)  # t2 has the clock time removed, so «15h» is not read as 15 hours
    t2 = re.sub(r"\d+\s*(?:ساعات|ساعة|heures?|hours?|hrs?|h\b|دقيقة|دقائق|min\w*)", " ", t2)  # a duration is not a head-count
    m = re.search(r"(\d+)\s*(طالب|طلبة|طالبا|شخص|أشخاص|personnes?|étudiants?|students?|people|participants?)", t2)
    if m:
        n = int(m.group(1))
    else:
        nums = [int(x) for x in re.findall(r"\d+", t2) if int(x) >= 5]
        n = nums[0] if nums else 30
    d = _explicit_day(t) or date.today() + timedelta(days=1)
    if s_min is None:
        if _has(t, ["صباح", "صباحا", "صباحًا", "صباحاً", "matin", "morning"]):
            s_min = 9 * 60
        elif _has(t, ["مساء", "مساءً", "مساءا", "soir", "evening"]):
            s_min = 16 * 60
        else:
            s_min = 14 * 60
    explicit_end = e_min is not None or dur_in_text is not None
    durations = [(dur_in_text or 120) if e_min is None else e_min - s_min]
    if not explicit_end:
        durations += [90, 60]  # nothing free for 2h? try a shorter slot before giving up
    kind = _guess_kind(t) or "study"
    alt = None
    for dur in durations:
        e_try = min(s_min + dur, 23 * 60 + 59)
        start, end = _hhmm(s_min), _hhmm(e_try)
        alt = _prefer_space(db, t, n, d.isoformat(), start, end, kind) or S.find_space(db, n, d.isoformat(), start, end, kind)
        if alt:
            break
    if not alt:
        start, end = _hhmm(s_min), _hhmm(min(s_min + durations[0], 23 * 60 + 59))
    req = {"title": _title(text, lang), "kind": kind, "expected": n, "space_id": None,
           "date": d.isoformat(), "start": start, "end": end, "price": 0, "message": "", "mode": "fallback"}
    if alt:
        req["space_id"] = alt["id"]
        req["message"] = I.tr("club_found", lang, space=I.loc(alt, "name", lang), n=n)
    else:
        req["message"] = I.tr("club_none", lang)
    return req
