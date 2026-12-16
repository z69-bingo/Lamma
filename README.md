# Lamma · لَمّة 📍

**Bootcamp 1.0 · Campus Reboot (Loisir) — Team Zodiac**

*Chaque activité, chaque espace, au même endroit.* · كل نشاط، كل مساحة، في مكان واحد.

Nous certifions que le code et le prototype ont été réalisés pendant les 24 heures du hackathon (bibliothèques open source documentées ci-dessous).

## 🌐 Démo en ligne

**Lien :** https://REMPLACEZ-PAR-VOTRE-LIEN.onrender.com

⏳ Le serveur gratuit se met en veille : la première ouverture peut prendre ~50 secondes.

## 🔑 Comptes de test pour le jury

| Rôle | E-mail | Mot de passe |
|---|---|---|
| 🎓 Étudiant | `student@lamma.dz` | `Lamma-Student-2026` |
| 🏛️ Club | `club1@lamma.dz` | `Lamma-Club-2026` |
| 🛡️ Administration | `admin@lamma.dz` | `Lamma-Admin-2026` |
| Activités étudiantes | `activities@lamma.dz` | `Lamma-Act-2026` |
| Services universitaires | `services@lamma.dz` | `Lamma-Serv-2026` |

Autres clubs : `club2@lamma.dz`, `club3@lamma.dz`, `club4@lamma.dz` (même mot de passe que le club).

**Parcours conseillé :** le Club demande une salle ➜ l'Administration approuve ➜ l'activité apparaît sur la carte Étudiant ➜ l'étudiant rejoint.

## ✨ Fonctionnalités

- Carte interactive du campus avec activités et espaces.
- Trois profils : 🎓 Étudiant · 🏛️ Club · 🛡️ Administration.
- Réservation de salles avec prévention automatique des conflits.
- Assistant intelligent (Gemini) avec mode hors ligne de secours (AR / Darija / FR / EN).
- Interface en **العربية / Français / English**.
- Événements publiés par les départements (Activités étudiantes, Services universitaires).

## 📁 Code et documentation complète

**[LAMMA-v7_2-fixed/LAMMA](LAMMA-v7_2-fixed/LAMMA)**

## ▶️ Lancer en local

```bash
cd LAMMA-v7_2-fixed/LAMMA
python -m venv venv
venv\Scripts\activate        # Windows (Mac/Linux : source venv/bin/activate)
pip install -r requirements.txt
python server.py             # → http://localhost:8000
```

Production : `gunicorn server:app`.

Assistants (optionnel) : copier `.env.example` en `.env` et définir `GEMINI_API_KEY`. Sans clé, ils fonctionnent en mode hors ligne.

## 🧩 Bibliothèques et services open source

**Backend (Python)**

| Bibliothèque | Usage |
|---|---|
| [Flask](https://flask.palletsprojects.com/) | API et serveur web |
| [Gunicorn](https://gunicorn.org/) | Serveur de production |
| [segno](https://github.com/heuer/segno) | Génération de codes QR |
| [Pillow](https://python-pillow.org/) et [pillow-heif](https://github.com/bigcat88/pillow_heif) | Traitement des images |
| [google-genai](https://github.com/googleapis/python-genai) | Assistant (Gemini) |

**Frontend**

| Bibliothèque / service | Usage |
|---|---|
| [Leaflet](https://leafletjs.com/) | Carte interactive |
| OpenStreetMap / CARTO | Fonds de carte |
| Google Fonts | Polices |

Toutes ces bibliothèques sont open source et utilisées conformément à leurs licences. Le reste du code (logique métier, interface, données de démonstration) a été écrit par l'équipe pendant le hackathon.

## 👥 Équipe

Team Zodiac — Belmanaa Moncef et coéquipiers.
