# لَمّة · Lamma 📍
**كل نشاط، كل مساحة، في مكان واحد.** · *Chaque activité, chaque espace, au même endroit.* · *Every activity, every space, in one place.*

Bootcamp 1.0 · Campus Reboot (Loisir): interactive campus map + smart assistant. Interface in **العربية / Français / English**.
## Certification

Nous certifions que le code et le prototype ont été réalisés pendant les 24 heures du hackathon (bibliothèques open source documentées ci-dessous).

## Bibliothèques et services open source utilisés

**Backend (Python)**
| Bibliothèque | Usage |
|---|---|
| [Flask](https://flask.palletsprojects.com/) | API et serveur web |
| [Gunicorn](https://gunicorn.org/) | Serveur de production |
| [segno](https://github.com/heuer/segno) | Génération de codes QR |
| [Pillow](https://python-pillow.org/) et [pillow-heif](https://github.com/bigcat88/pillow_heif) | Traitement des images téléversées |
| [google-genai](https://github.com/googleapis/python-genai) | Assistant intelligent (Gemini), avec mode hors ligne de secours |

**Frontend**
| Bibliothèque / service | Usage |
|---|---|
| [Leaflet](https://leafletjs.com/) | Carte interactive du campus |
| OpenStreetMap / CARTO | Fonds de carte |
| Google Fonts | Polices de caractères |

Toutes ces bibliothèques sont open source et sont utilisées conformément à leurs licences. Le reste du code (logique métier, interface, données de démonstration) a été écrit par l'équipe pendant le hackathon.
## Flow
1. On entry you choose **who you are**: 🎓 Student · 🏛️ Club · 🛡️ Administration.
2. **Student**: map of activities (filters: free / today / kind, search), detail card, join in one tap, launch an activity, clubs, resources, profile, and the **Guide chatbot**.
3. **Club**: map of spaces with availability per day, request a room (or just write it to the **club chatbot**: it picks a free space and prepares the request), follow request status.
4. **Administration**: approve / reject requests (clashes are blocked automatically), approved schedule, close spaces temporarily, reset demo data.

Main path: club requests a room → admin approves → activity shows on the student map → student joins.

## Run
```bash
python -m venv venv
venv\Scripts\activate            # Windows   (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
python server.py                 # → http://localhost:8000
```
Production: `gunicorn server:app` (Render, Railway, ...). Streamlit is no longer used.

**Chatbots (optional):** copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Without a key both assistants still work in offline fallback mode (rules for AR / Darija / FR / EN).

## Structure
```
server.py        Flask API + static files
features.py     Blueprint: join requests, equipment, open days, offers + QR, sponsorship, moderation, stats
storage.py       JSON database, booking validation, conflict prevention (returns message codes)
i18n.py          AR/FR/EN messages and localized data helpers
assistant.py     Gemini + offline fallback (student and club assistants)
static/          index.html, style.css, app.js (Leaflet map, role screens, chat)
data/seed.json   demo data with AR/FR/EN texts (see the "i18n" blocks)
```

## Notes
- Demo data; coordinates are approximate. Everyone shares one `data/db.json` (reset it from Admin → Demo tools).
- Roles are chosen on entry (no real accounts yet). Resources/deals pages are visual demos.
- Map tiles: CARTO / OpenStreetMap (needs internet). Fonts: Google Fonts.

Team: Belmanaa Moncef


## Developer dashboard

A Developer role is available on the landing screen. Configure `DEV_PASSWORD` as a strong secret in the server environment before using it. The default is intentionally disabled. The developer can add map places with coordinates, opening hours, capacity, descriptions and an optional JPG/PNG/WEBP image (max 5 MB), and delete unused places. Uploaded images are stored in `static/uploads`. For production, use persistent storage for both `data/db.json` and `static/uploads`, or migrate them to managed storage.


## Department event publishing

The Developer role requires `DEV_PASSWORD`. Two separate department roles are available on the landing screen:
- **Student Activities (الأنشطة الطلابية)**
- **University Services (الخدمات الجامعية)**

Each department signs in with its own password and can publish campus events with a title, category, active campus place, date, start/end time, organizer, description, contact details, optional registration URL, and optional JPG/PNG/WEBP image (max 5 MB). Published events are immediately visible to students in the **Campus events** tab and as calendar pins on the student map. Upcoming-event counts are shown in student navigation. A department can delete only its own events. Places referenced by published events cannot be deleted; deactivate them instead.

Configure these environment variables before using department accounts:
```env
SESSION_SECRET=use-a-random-secret-at-least-32-characters-long
STUDENT_ACTIVITIES_PASSWORD=choose-a-strong-password
UNIVERSITY_SERVICES_PASSWORD=choose-a-different-strong-password
COOKIE_SECURE=1  # production HTTPS; use 0 for localhost
```

Generate a session secret locally with Python:
```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```
Department sign-in is disabled until `SESSION_SECRET` is at least 32 characters and both department passwords are configured.

The app uses Flask signed-cookie sessions for department login. Set a persistent, private `SESSION_SECRET` in production and do not commit `.env`. For production, persist both `data/db.json` and `static/uploads/`, or migrate records/images to managed database/object storage.


## Department event map pins and AI discovery

Both Student Activities and University Services can publish an event by clicking its exact location on the embedded map. Latitude/longitude are stored with the event (not rounded to a predefined place), and the optional JPG/PNG/WEBP poster is shown in student event cards and map popups. The student assistant receives the currently published events and activities as context and must recommend only records that exist in the database; it returns matching event cards with a map-location action.


## Update: smarter assistant, event photos, exact map pins
- **Assistant** (`assistant.py`): answers from real data only and returns matching **events, activities and places** (with "show on map" buttons). Works with Gemini (it receives events, activities, places and recent chat history) and offline (multilingual AR/Darija/FR/EN concept matcher with scoring). Replies in the language of the message.
- **Events**: up to 6 photos per event (resized in the browser, so phone photos never fail); photos appear as a swipeable gallery in event cards, map popups and chat cards.
- **Exact pin**: Student Activities and University Services click the map (marker is draggable); the event is saved and shown at exactly that point. The place name is optional text you can edit; it is only auto-filled when the click is within 35 m of a known place.


## v6: Campus Leisure features (from `docs/idea.md`)
The product idea in `docs/idea.md` is now implemented inside this Flask app (the Next.js notes in the original README/AGENTS files are not used). All texts are in AR / FR / EN. Existing `data/db.json` files are migrated automatically (nothing is wiped).

| Role | What was added |
|---|---|
| **Student** | Spontaneous activities with **join requests** (the host accepts / declines from *My profile*); **personal calendar** (joined activities + registered events + dated notes) and a **notebook** (saved on the device); **register** for campus events; **offers with a QR code** (Resources tab); club **open days** and **request to join a club**; free-services badges on events. |
| **Club** | **Equipment requests** (checked against stock for the chosen day); **open-day announcements**; membership requests (accept / decline) and registrant lists; **sponsorship requests**. |
| **Administration** | Reject with a **mandatory reason** (shown to the requester); **equipment** stock, approve / reject / hand over / return; **campus statistics** (events, participants, 7-day room usage). |
| **University Services / Student Activities** | Events now have seats, **inter-university flag** and free **transport / accommodation / meals** toggles (University Services can edit them on any event). |
| **Developer = platform team** (needs `DEV_PASSWORD`) | Partner **businesses**; **offers and paid ads** (create, pause, delete); **QR verification** and redemption log; **sponsorship brokering** with commission (`COMMISSION_PCT`, default 10%); **content moderation**; platform stats (students, offers, QR, commissions, ad revenue). |

Notes
- A student-launched activity is flagged `needs_approval`; club activities and seeded demo activities still join instantly.
- QR codes are generated on the server (`segno`, added to `requirements.txt`): one code per student + offer, valid until the offer ends, every scan is logged.
- Students are identified by the name typed on entry (no real accounts yet), so QR codes and join requests are demo-grade. Real student verification (university e-mail) needs real accounts and is not included.


## Chatbot fixes (v6.1)
- Offline matcher: whole-word matching (no more `اين` inside `كاين` showing unrelated places), `lecture`/`theatre` no longer confused with library/culture, verbs such as «نراجع / نلعب / réviser / sporty» understood, free/budget/day-only questions ("0 DA", "ببلاش", "tomorrow") filter correctly, replies follow the language of the message, readable weekday dates.
- Small talk: greetings, thanks, "what can you do", "how do I launch / join" get real answers instead of "nothing found".
- Club assistant: no booking draft from a greeting, fixed titles ("We want to…" / "une conférence"), «صباحًا», bare hours ("at 10"), «15h» no longer read as a 15-hour duration, shorter slot tried before giving up, workshops never placed on sports pitches, football/basketball requests prefer the matching court.
- Server: `/api/chat` never returns 500 on bad input, empty messages get a friendly reply; today's finished time slots are rejected; Gemini calls have a 20 s timeout and fall back offline.
- UI: chat error shows the server message; "show location" button is translated.


## Sign-in (v6.2)
Every interface now opens with **e-mail + password**, each with its own account (demo mode, pre-filled on the landing page):

| Interface | E-mail | Password |
|---|---|---|
| Student | student@lamma.dz | student123 |
| Club | club1@lamma.dz … club4@lamma.dz (one per club) | club123 |
| Administration | admin@lamma.dz | admin123 |
| Student Activities | activities@lamma.dz | activities123 |
| University Services | services@lamma.dz | services123 |
| Developer | dev@lamma.dz | dev123 |

- In production (`COOKIE_SECURE=1`) the demo accounts are disabled; set `STUDENT_PASSWORD`, `CLUB_PASSWORD`, `ADMIN_PASSWORD`, `STUDENT_ACTIVITIES_PASSWORD`, `UNIVERSITY_SERVICES_PASSWORD`, `DEV_PASSWORD` (and optionally `<ROLE>_EMAIL`).
- Admin actions (approve / reject / close spaces / reset / equipment decisions) now require an administrator session.
- 8 wrong attempts from one address lock sign-in for 5 minutes. Sign-out is `POST /api/logout`.


## Adding places (Developer mode) and sharing the project (v6.3)

**For the friend who adds places** (Developer → *Place manager*, login `dev@lamma.dz` / `dev123` locally):
1. Run the project (`run.bat` on Windows, `./run.sh` on Mac/Linux), open Developer → Place manager.
2. Fill name, type, **latitude/longitude** (right-click the spot in Google Maps → click the numbers to copy), hours, description.
3. For a picture you must write its **credit** (author or source), choose the **license** (own photo, CC BY, CC BY-SA, CC0, or permission) and, if you can, paste the source link. Don't use pictures taken from Google without permission. Pictures are shrunk in the browser (max 1280 px) to keep the repository light.
4. Everything is saved in files that belong to the project:
   - `data/custom_places.json` – the places
   - `static/place-images/` – the pictures
   - `docs/IMAGE_CREDITS.md` – the credit table (generated automatically)
5. Send back (or `git push`) **those three** (`data/custom_places.json`, `static/place-images/`, `docs/IMAGE_CREDITS.md`).

**For GitHub / the jury:** commit the whole project. `data/db.json`, `.env` and `static/uploads/` are intentionally NOT uploaded (they are per-computer). The places and pictures are, so anybody who clones the repository sees the same places. To run: install Python 3.10+, then double-click `run.bat` (or run `./run.sh`) → http://localhost:8000. Demo accounts are listed in *Sign-in* above and are filled in on the landing page. The map tiles and fonts need an internet connection; the Gemini key is optional (without it the assistant runs in offline mode).

## Image uploads

Uploads (activities, events, places) accept JPG, PNG, WEBP, GIF, HEIC/HEIF, AVIF, BMP and TIFF, up to 12 MB each (6 per activity/event).
The server never trusts the file name or MIME type: `images.py` detects the real format from the file content, rejects anything else
(SVG, HTML, renamed executables, corrupt files, pixel bombs), strips EXIF/GPS data, scales to 2000 px and stores a clean `.webp`
under a random name. After updating, run `pip install -r requirements.txt` (adds Pillow and pillow-heif for HEIC/AVIF).
