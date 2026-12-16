"""Server-side messages in Arabic / French / English, and helpers to localize stored data."""

LANGS = ("ar", "fr", "en")
LANG_NAMES = {"ar": "Arabic", "fr": "French", "en": "English"}

# code: (ar, fr, en)
MSG = {
    "space_unavailable": ("هذه المساحة غير متاحة للحجز حاليًا.", "Cet espace n'est pas disponible à la réservation pour le moment.", "This space isn't available for booking right now."),
    "time_order": ("وقت النهاية يجب أن يكون بعد وقت البداية.", "L'heure de fin doit être après l'heure de début.", "The end time must be after the start time."),
    "past_date": ("لا يمكن الحجز في تاريخ مضى.", "Impossible de réserver à une date passée.", "You can't book a date in the past."),
    "hours": ("«{space}» متاحة من {open} إلى {close} فقط.", "« {space} » est ouvert de {open} à {close} seulement.", "“{space}” is only open from {open} to {close}."),
    "capacity": ("سعة «{space}» هي {cap} فقط.", "La capacité de « {space} » est de {cap} personnes seulement.", "“{space}” holds {cap} people at most."),
    "conflict": ("تعارض مع «{title}» ({start} – {end}) في نفس المساحة.", "Conflit avec « {title} » ({start} – {end}) dans le même espace.", "Clashes with “{title}” ({start} – {end}) in the same space."),
    "title_required": ("اكتب عنوانًا للنشاط.", "Saisissez un titre pour l'activité.", "Enter a title for the activity."),
    "bad_input": ("بيانات غير صالحة. راجع الحقول.", "Données invalides. Vérifiez les champs.", "Invalid data. Check the fields."),
    "approved": ("تمت الموافقة على «{title}» وظهر على خريطة الطلبة.", "« {title} » est approuvée et apparaît maintenant sur la carte des étudiants.", "“{title}” is approved and now shows on the student map."),
    "rejected": ("تم رفض الطلب.", "Demande refusée.", "Request rejected."),
    "not_found": ("الطلب غير موجود.", "Demande introuvable.", "Request not found."),
    "not_available": ("النشاط غير متاح.", "Activité indisponible.", "This activity isn't available."),
    "already_joined": ("أنت مسجّل في هذا النشاط بالفعل.", "Vous êtes déjà inscrit à cette activité.", "You've already joined this activity."),
    "full": ("اكتملت المقاعد.", "Il n'y a plus de places.", "No seats left."),
    "joined": ("تم تسجيلك في «{title}». نراك هناك!", "Vous êtes inscrit à « {title} ». À bientôt !", "You're in for “{title}”. See you there!"),
    "request_sent": ("وصل الطلب إلى الإدارة. سيظهر النشاط على الخريطة فور الموافقة.", "Demande envoyée à l'administration. L'activité apparaîtra sur la carte dès son approbation.", "Request sent to the administration. The activity will appear on the map once approved."),
    "activity_published": ("تم نشر نشاطك وظهر على الخريطة مباشرة.", "Votre activité est publiée et apparaît directement sur la carte.", "Your activity is published and now appears on the map."),
    "reset_done": ("تمت إعادة ضبط بيانات العرض.", "Les données de démonstration ont été réinitialisées.", "Demo data has been reset."),
    # assistant
    "student_match": ("هذه أنسب الأنشطة لك حسب ما كتبت. اختر واحدًا وسأريك مكانه على الخريطة.", "Voici les activités qui correspondent le mieux à votre demande. Choisissez-en une et je vous montre où c'est sur la carte.", "Here are the best matches for what you wrote. Pick one and I'll show you where it is on the map."),
    "student_nearest": ("لا يوجد نشاط مطابق تمامًا الآن، وهذه أقرب الأنشطة القادمة. يمكنك أيضًا إطلاق نشاطك الخاص.", "Rien ne correspond exactement pour l'instant ; voici les prochaines activités. Vous pouvez aussi lancer la vôtre.", "Nothing matches exactly right now, so here's what's coming up next. You can also launch your own activity."),
    "student_empty": ("لا توجد أنشطة قادمة حاليًا. أطلق نشاطك الخاص من قائمة «أطلق نشاطًا».", "Aucune activité à venir pour le moment. Lancez la vôtre depuis « Lancer une activité ».", "No upcoming activities yet. Launch your own from “Launch an activity”."),
    "club_found": ("اقترحت «{space}» فهي تتسع لـ {n} وخالية في هذا الوقت. راجع التفاصيل ثم أرسل الطلب.", "J'ai choisi « {space} » : elle accueille {n} personnes et est libre à ce créneau. Vérifiez les détails puis envoyez la demande.", "I picked “{space}”: it fits {n} people and is free at that time. Check the details, then send the request."),
    "club_none": ("لا توجد مساحة خالية تناسب هذا العدد في هذا الوقت. جرّب يومًا أو وقتًا آخر.", "Aucun espace libre ne convient à ce nombre à cette heure. Essayez un autre jour ou une autre heure.", "No free space fits that group size at that time. Try another day or time."),
    "club_swapped": ("المساحة الأولى غير مناسبة ({err}) فاخترت «{space}» لأنها تناسب الحضور وخالية.", "Le premier espace ne convenait pas ({err}), j'ai donc choisi « {space} », adapté et libre.", "The first space didn't work ({err}), so I picked “{space}”: it fits and it's free."),
    "club_noswap": ("لا توجد مساحة خالية بهذا التوقيت ({err}) جرّب وقتًا أو يومًا آخر.", "Aucun espace libre à ce créneau ({err}). Essayez un autre moment ou un autre jour.", "No space is free at that slot ({err}). Try another time or day."),
    "default_title": ("نشاط النادي", "Activité du club", "Club activity"),
    # ---- extra features ----
    "join_requested": ("أُرسل طلبك إلى منظّم «{title}». سنخبرك عند الرد.", "Demande envoyée à l'organisateur de « {title} ». Réponse bientôt.", "Request sent to the host of “{title}”. You'll see the answer soon."),
    "request_pending": ("طلبك قيد الانتظار بالفعل.", "Votre demande est déjà en attente.", "Your request is already pending."),
    "request_declined": ("تم رفض طلبك السابق لهذا النشاط.", "Votre demande précédente a été refusée.", "Your earlier request for this activity was declined."),
    "not_host": ("هذا الإجراء لمنظّم النشاط فقط.", "Réservé à l'organisateur.", "Only the host can do this."),
    "req_accepted": ("تم قبول الطالب وأُضيف إلى النشاط.", "Étudiant accepté et ajouté à l'activité.", "Student accepted and added to the activity."),
    "reason_required": ("اكتب سببًا للرفض.", "Indiquez un motif de refus.", "Please give a reason for the rejection."),
    "eq_requested": ("وصل طلب المعدات إلى الإدارة.", "Demande de matériel envoyée à l'administration.", "Equipment request sent to the administration."),
    "eq_unavailable": ("المتوفر من هذه المعدّة في ذلك اليوم: {n} فقط.", "Seulement {n} disponible(s) ce jour-là.", "Only {n} available on that day."),
    "eq_done": ("تم تحديث حالة طلب المعدات.", "Statut de la demande mis à jour.", "Equipment request updated."),
    "openday_saved": ("نُشر إعلان اليوم المفتوح.", "Journée portes ouvertes publiée.", "Open day published."),
    "removed": ("تم الحذف.", "Supprimé.", "Removed."),
    "member_requested": ("أُرسل طلب الانضمام إلى النادي.", "Demande d'adhésion envoyée au club.", "Membership request sent to the club."),
    "already_member": ("أنت عضو في هذا النادي بالفعل.", "Vous êtes déjà membre de ce club.", "You're already a member of this club."),
    "member_ok": ("تم قبول العضو.", "Membre accepté.", "Member accepted."),
    "ev_registered": ("تم تسجيلك في الفعالية.", "Vous êtes inscrit à l'événement.", "You're registered for the event."),
    "ev_cancelled": ("أُلغي تسجيلك.", "Inscription annulée.", "Registration cancelled."),
    "ev_full": ("اكتملت مقاعد الفعالية.", "L'événement est complet.", "The event is full."),
    "ev_already": ("أنت مسجّل بالفعل.", "Vous êtes déjà inscrit.", "You're already registered."),
    "sponsor_sent": ("نُشر طلب الرعاية. ستتواصل المنصة مع الشركات.", "Demande de sponsoring publiée. La plateforme contactera les entreprises.", "Sponsorship request posted. The platform will approach businesses."),
    "sponsor_matched": ("تم ربط الطلب بشركة وتسجيل العمولة.", "Mise en relation enregistrée avec la commission.", "Match recorded with commission."),
    "saved": ("تم الحفظ.", "Enregistré.", "Saved."),
    "need_dev": ("يلزم تسجيل دخول فريق المنصة.", "Connexion de l'équipe plateforme requise.", "Platform team login required."),
    "offer_invalid": ("العرض غير صالح أو منتهٍ.", "Offre invalide ou expirée.", "Offer invalid or expired."),
    "qr_unknown": ("رمز غير معروف.", "Code inconnu.", "Unknown code."),
    "redeemed": ("تم تسجيل خصم {percent}% للطالب {student} لدى {business}.", "Remise de {percent}% validée pour {student} chez {business}.", "{percent}% discount validated for {student} at {business}."),
    "chat_empty": ("اكتب رسالتك أولًا 🙂", "Écrivez d'abord votre message 🙂", "Type your message first 🙂"),
    "chat_error": ("حدث خطأ غير متوقع في المساعد. حاول مرة أخرى.", "Une erreur inattendue est survenue. Réessayez.", "Something went wrong in the assistant. Please try again."),
    "login_bad": ("البريد الإلكتروني أو كلمة المرور غير صحيحة.", "E-mail ou mot de passe incorrect.", "Wrong e-mail or password."),
    "login_locked": ("محاولات كثيرة. انتظر بضع دقائق ثم أعد المحاولة.", "Trop de tentatives. Réessayez dans quelques minutes.", "Too many attempts. Please wait a few minutes and try again."),
    "login_disabled": ("هذه الواجهة غير مفعّلة بعد: عيّن كلمة مرورها في إعدادات الخادم.", "Cet espace n'est pas encore activé : définissez son mot de passe sur le serveur.", "This space isn't enabled yet: set its password in the server settings."),
    "forbidden": ("غير مسموح.", "Non autorisé.", "Not allowed."),
}


def lang_ok(lang):
    return lang if lang in LANGS else "ar"


def tr(code, lang, **kw):
    ar, fr, en = MSG[code]
    return {"ar": ar, "fr": fr, "en": en}[lang_ok(lang)].format(**kw)


def loc(obj, field, lang):
    """Localized field of a seed object (falls back to the stored base text)."""
    lang = lang_ok(lang)
    if lang != "ar":
        v = (obj.get("i18n", {}).get(lang) or {}).get(field)
        if v:
            return v
    return obj.get(field)


def err_text(err, lang, db):
    """Turns a (code, params) pair from storage.validate_request into a sentence."""
    import storage as S
    code, p = err
    kw = dict(p)
    if "space_id" in p:
        kw["space"] = loc(S.space_by_id(db, p["space_id"]), "name", lang)
    if "activity_id" in p:
        kw["title"] = loc(S.activity_by_id(db, p["activity_id"]), "title", lang)
    return tr(code, lang, **kw)
