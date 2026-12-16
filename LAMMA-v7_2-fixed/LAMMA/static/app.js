/* Lamma front end: vanilla JS + Leaflet. Languages: ar / fr / en. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } };

/* ---------- icons ---------- */
const IC = {
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><path d="M9 3v15M15 6v15"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  landmark: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 3 7h18z"/>',
  package: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13l3.5 7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 3c3.5 3 3.5 15 0 18M3 12h18"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.6-2.5H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
  pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1.5-4.5-1.5-5 0-.4 1.9 5.4 1.1 5 3.2-.4 1.6-4.5 1.6-5 0M12 6.5v11"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>',
  check: '<path d="m5 12 5 5 10-11"/>', seat: '<path d="M6 3v8a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V3M9 21v-7M15 21v-7"/>',
  sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v1M14 20h3M20 17v4"/>',
  tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const KICON = { sport: 'ball', culture: 'palette', study: 'book', game: 'dice', space: 'landmark' };
const KINDS = ['sport', 'culture', 'study', 'game'];

/* ---------- translations [ar, fr, en] ---------- */
const T = {
  tag: ['كل نشاط، كل مساحة، في مكان واحد.', 'Chaque activité, chaque espace, au même endroit.', 'Every activity, every space, in one place.'],
  land_h: [
  'المحاضرة تكمّل… والجوّ يبدأ!\nلَمّة تلمّك بناس يشبهو لجوّك.',
  'Le cours se termine… et l’ambiance commence !\nLamma te réunit avec des gens qui partagent ton vibe.',
  'When class ends, the good times begin!\nLamma brings you together with people who match your vibe.'
   ],
  land_p: ['خريطة تفاعلية ومساعد ذكي يربطان الطلبة بالأنشطة الرياضية والثقافية والدراسية، ويمنحان النوادي قاعات وساحات بموافقة الإدارة.', 'Une carte interactive et un assistant intelligent relient les étudiants aux activités sportives, culturelles et d’étude, et donnent aux clubs des salles avec l’accord de l’administration.', 'An interactive map and a smart assistant connect students with sports, culture and study activities, and give clubs rooms and courts with admin approval.'],
  who: ['من أنت؟', 'Vous êtes…', 'Who are you?'],
  role_student: ['الطالب', 'Étudiant', 'Student'], role_club: ['النادي أو الجمعية الطلابية', 'Club ou association étudiante', 'Club or student association'], role_admin: ['إدارة الجامعة', 'Administration de l’université', 'University administration'], role_developer: ['المطوّر', 'Développeur', 'Developer'], role_student_activities: ['الأنشطة الطلابية', 'Activités étudiantes', 'Student activities'], role_university_services: ['إدارة الخدمات الجامعية', 'Direction des services universitaires', 'University services administration'],
  role_student_d: ['اعثر على نشاط قريب منك، انضم بنقرة، أو أطلق نشاطك.', 'Trouvez une activité près de vous, rejoignez-la en un clic ou lancez la vôtre.', 'Find an activity near you, join in one tap, or launch your own.'],
  role_club_d: ['للأندية والجمعيات والأنشطة الطلابية: شاهد المساحات الخالية واطلب قاعة بكتابة جملة واحدة.', 'Pour les clubs, associations et activités étudiantes : voyez les espaces libres et réservez une salle en une phrase.', 'For clubs, associations and student activities: see free spaces and request a room by writing one sentence.'],
  role_admin_d: ['وافق على الطلبات أو ارفضها، والنظام يمنع تعارض المواعيد.', 'Approuvez ou refusez les demandes ; le système bloque les conflits d’horaire.', 'Approve or reject requests; the system blocks schedule clashes.'],
  role_developer_d: ['أضف أماكن جديدة وصورها وإحداثياتها إلى الخريطة.', 'Ajoutez des lieux, photos et coordonnées à la carte.', 'Add places, photos and coordinates to the map.'],
  role_student_activities_d: ['انشر الفعاليات والأنشطة الطلابية في أماكن ومواعيد واضحة.', 'Publiez les événements étudiants avec lieux et horaires.', 'Publish student events with clear places and times.'],
  role_university_services_d: ['انشر إعلانات وفعاليات الخدمات الجامعية للطلبة.', 'Publiez les annonces et événements des services universitaires.', 'Publish university-services announcements and events.'],
  your_name: ['اسمك (اختياري)', 'Votre prénom (facultatif)', 'Your name (optional)'], email_ph: ['البريد الإلكتروني', 'E-mail', 'Email'], pw_ph: ['كلمة المرور', 'Mot de passe', 'Password'], demo_acc: ['حساب تجريبي', 'Compte démo', 'Demo account'], show_pw: ['إظهار كلمة المرور', 'Afficher le mot de passe', 'Show password'], pick_club: ['اختر ناديك', 'Choisissez votre club', 'Choose your club'],
  enter: ['دخول', 'Entrer', 'Enter'], def_student: ['طالب', 'Étudiant', 'Student'], switch: ['تغيير المساحة', 'Changer d’espace', 'Switch space'],
  n_map: ['الخريطة', 'Carte', 'Map'], n_list: ['الأنشطة', 'Activités', 'Activities'], n_launch: ['أطلق نشاطًا', 'Lancer une activité', 'Launch activity'],
  n_clubs: ['النوادي', 'Clubs', 'Clubs'], n_res: ['الموارد والعروض', 'Ressources et offres', 'Resources & deals'], n_me: ['حسابي', 'Mon profil', 'My profile'],
  n_cmap: ['المساحات', 'Espaces', 'Spaces'], n_req: ['طلب حجز', 'Réservation', 'Book a space'], n_mine: ['طلباتي', 'Mes demandes', 'My requests'],
  n_dev_places: ['إدارة الأماكن', 'Gestion des lieux', 'Place manager'], n_events: ['الفعاليات الجامعية', 'Événements du campus', 'Campus events'], n_dept_events: ['إدارة الفعاليات', 'Gestion des événements', 'Manage events'], n_a_req: ['الطلبات', 'Demandes', 'Requests'], n_a_sched: ['الجدول المعتمد', 'Planning validé', 'Schedule'], n_a_spaces: ['المساحات', 'Espaces', 'Spaces'], n_a_demo: ['إدارة العرض', 'Démo', 'Demo tools'],
  ev_h: ['الفعاليات الجامعية القادمة', 'Événements universitaires à venir', 'Upcoming campus events'], ev_s: ['كل ما يحدث في الجامعة مع المكان والتاريخ والصور ومعلومات التسجيل.', 'Tous les événements du campus avec lieu, date, photos et inscription.', 'Discover campus events with location, date, photos and registration details.'], ev_none: ['لا توجد فعاليات منشورة حاليًا. عُد لاحقًا للاطلاع على الجديد.', 'Aucun événement publié pour le moment. Revenez bientôt.', 'No events published yet. Check back soon.'], ev_new: ['جديد', 'Nouveau', 'New'], ev_add_h: ['نشر فعالية جديدة', 'Publier un événement', 'Publish a new event'], ev_title: ['عنوان الفعالية', 'Titre de l’événement', 'Event title'], ev_category: ['التصنيف', 'Catégorie', 'Category'], ev_place: ['مكان الفعالية', 'Lieu', 'Event location'], ev_date: ['التاريخ', 'Date', 'Date'], ev_start: ['وقت البداية', 'Début', 'Start time'], ev_end: ['وقت النهاية', 'Fin', 'End time'], ev_org: ['الجهة المنظمة', 'Organisateur', 'Organizer'], ev_desc: ['تفاصيل الفعالية', 'Détails', 'Event details'], ev_contact: ['معلومات التواصل', 'Contact', 'Contact details'], ev_url: ['رابط التسجيل (اختياري)', 'Lien d’inscription (facultatif)', 'Registration link (optional)'], ev_image: ['صورة الفعالية', 'Image de l’événement', 'Event image'], ev_free: ['فعالية مجانية / مفتوحة', 'Gratuit / ouvert', 'Free / open event'], ev_publish: ['نشر الفعالية للطلبة', 'Publier pour les étudiants', 'Publish for students'], ev_map: ['عرض المكان على الخريطة', 'Voir le lieu sur la carte', 'Show location on map'], ev_delete: ['حذف الفعالية', 'Supprimer', 'Delete event'], ev_register: ['التسجيل', 'S’inscrire', 'Register'], ev_manage_s: ['الفعاليات التي تنشرها جهتك تظهر مباشرة للطلبة في قائمة الفعاليات وعلى الخريطة.', 'Les événements publiés par votre service apparaissent immédiatement aux étudiants.', 'Events published by your department appear immediately to students in the event list and on the map.'],
  search_ph: ['ابحث عن نشاط أو مكان…', 'Rechercher une activité ou un lieu…', 'Search an activity or place…'],
  search_sp: ['ابحث عن مساحة…', 'Rechercher un espace…', 'Search a space…'],
  f_free: ['مجاني', 'Gratuit', 'Free'], f_today: ['اليوم', 'Aujourd’hui', 'Today'],
  k_sport: ['رياضة', 'Sport', 'Sport'], k_culture: ['ثقافة', 'Culture', 'Culture'], k_study: ['دراسة', 'Études', 'Study'], k_game: ['ألعاب', 'Jeux', 'Games'],
  kl_sport: ['رياضة وحركة', 'Sport et mouvement', 'Sport & movement'], kl_culture: ['ثقافة وفن', 'Culture et art', 'Culture & art'], kl_study: ['دراسة وورشات', 'Études et ateliers', 'Study & workshops'], kl_game: ['لعب وتحدٍّ', 'Jeux et défis', 'Games & challenges'], kl_space: ['مساحة جامعية', 'Espace du campus', 'Campus space'],
  join: ['انضم', 'Rejoindre', 'Join'], joined: ['أنت مسجّل', 'Inscrit', 'Joined'], full: ['اكتمل العدد', 'Complet', 'Full'],
  where: ['المكان', 'Lieu', 'Place'], when: ['الموعد', 'Horaire', 'When'], cost: ['المساهمة', 'Participation', 'Cost'], seats: ['المقاعد', 'Places', 'Seats'],
  seats_left: ['{n} متاحة من {t}', '{n} libres sur {t}', '{n} left of {t}'], free_entry: ['دخول حر بدون عضوية', 'Entrée libre sans adhésion', 'Open entry, no membership'],
  by: ['المنظّم', 'Organisé par', 'Hosted by'], nearby: ['أنشطة أخرى', 'D’autres activités', 'More activities'],
  free: ['مجاني', 'Gratuit', 'Free'], cur: ['دج', 'DA', 'DZD'], show_map: ['أرِني على الخريطة', 'Voir sur la carte', 'Show on map'],
  no_acts: ['لا توجد أنشطة بهذه المعايير. غيّر الفلاتر أو أطلق نشاطك.', 'Aucune activité pour ces critères. Changez les filtres ou lancez la vôtre.', 'No activities match. Change the filters or launch your own.'],
  up_n: ['الأنشطة القادمة ({n})', 'Activités à venir ({n})', 'Upcoming activities ({n})'],
  up_next: ['التالي', 'À suivre', 'Up next'], pend_lbl: ['طلبات معلّقة', 'Demandes en attente', 'Pending requests'],
  cap: ['السعة', 'Capacité', 'Capacity'], hours: ['ساعات العمل', 'Horaires', 'Opening hours'], booked: ['المحجوز في هذا اليوم', 'Réservé ce jour-là', 'Booked that day'], no_book: ['لا حجوزات', 'Aucune réservation', 'No bookings'],
  st_free: ['خالية', 'Libre', 'Free'], st_busy: ['فيها حجوزات', 'Partiellement réservé', 'Has bookings'], st_off: ['مغلقة مؤقتًا', 'Fermé temporairement', 'Temporarily closed'], st_nb: ['غير قابلة للحجز', 'Non réservable', 'Not bookable'],
  req_space: ['اطلب هذه المساحة', 'Demander cet espace', 'Request this space'], day: ['اليوم', 'Jour', 'Day'], persons: ['شخص', 'pers.', 'people'],
  f_title: ['عنوان النشاط', 'Titre de l’activité', 'Activity title'], f_kind: ['النوع', 'Type', 'Type'], f_space: ['المكان', 'Lieu', 'Place'], f_date: ['التاريخ', 'Date', 'Date'],
  f_from: ['من', 'De', 'From'], f_to: ['إلى', 'À', 'To'], f_seats: ['عدد الحضور', 'Nombre de participants', 'Attendees'], f_price: ['المساهمة (دج)', 'Participation (DA)', 'Contribution (DZD)'],
  f_desc: ['وصف قصير (اختياري)', 'Courte description (facultatif)', 'Short description (optional)'], f_open: ['دخول حر بدون عضوية', 'Entrée libre sans adhésion', 'Open entry, no membership'],
  publish_now: ['انشر النشاط الآن', 'Publier l’activité', 'Publish activity'],
  send_admin: ['أرسل الطلب إلى الإدارة', 'Envoyer à l’administration', 'Send to admin'],
  launch_h: ['أطلق نشاطًا في 30 ثانية', 'Lancez une activité en 30 secondes', 'Launch an activity in 30 seconds'],
  launch_s: ['يُنشر نشاطك فورًا على الخريطة دون الحاجة إلى موافقة الإدارة، وينضم إليه زملاؤك.', 'Votre activité est publiée immédiatement sur la carte, sans validation de l’administration, et vos camarades peuvent la rejoindre.', 'Your activity is published instantly on the map with no admin approval, and classmates can join.'],
  req_h: ['طلب حجز مساحة', 'Réserver un espace', 'Request a space'],
  req_s: ['اكتب طلبك للمساعد في اللوحة الجانبية فيجهّز لك الحجز، أو املأ الحقول بنفسك.', 'Écrivez votre demande à l’assistant dans le panneau latéral pour préparer la réservation, ou remplissez les champs vous-même.', 'Tell the assistant in the side panel and it prepares the booking, or fill in the fields yourself.'],
  list_h: ['الأنشطة القادمة', 'Activités à venir', 'Upcoming activities'],
  clubs_h: ['النوادي والجهات الشبابية', 'Clubs et structures jeunesse', 'Clubs & youth organisations'], no_ev: ['لا توجد فعاليات قادمة.', 'Aucun événement à venir.', 'No upcoming events.'],
  res_h: ['الموارد والعروض', 'Ressources et offres', 'Resources & deals'], res_note: ['هذا القسم جزء من رؤية المشروع، وهو عرض توضيحي غير مفعّل بعد.', 'Cette section fait partie de la vision du projet ; c’est une démonstration pas encore active.', 'This section is part of the project vision: a demo that isn’t live yet.'],
  gear_h: ['بنك الإعارة ببطاقة الطالب', 'Prêt de matériel avec la carte étudiante', 'Gear lending with your student card'], deals_h: ['عروض الساعات الميتة', 'Offres des heures creuses', 'Off-peak deals'], avail: ['المتوفر', 'Disponible', 'Available'],
  me_h: ['أهلًا {name}', 'Bonjour {name}', 'Hi {name}'], me_j: ['أنشطة سجّلت فيها', 'Activités auxquelles vous êtes inscrit', 'Activities you joined'], me_l: ['أنشطة أطلقتها', 'Activités que vous avez lancées', 'Activities you launched'],
  no_j: ['لم تنضم إلى نشاط بعد.', 'Vous n’avez rejoint aucune activité.', 'You haven’t joined anything yet.'], no_l: ['لم تُطلق نشاطًا بعد.', 'Vous n’avez rien lancé.', 'You haven’t launched anything yet.'],
  s_approved: ['معتمد', 'Approuvée', 'Approved'], s_pending: ['بانتظار الموافقة', 'En attente', 'Pending'], s_rejected: ['مرفوض', 'Refusée', 'Rejected'],
  mine_none: ['لا توجد طلبات بعد. أرسل أول طلب من «طلب حجز».', 'Aucune demande pour l’instant. Envoyez la première depuis « Réservation ».', 'No requests yet. Send your first one from “Book a space”.'],
  a_pend_h: ['طلبات بانتظار القرار', 'Demandes en attente de décision', 'Requests awaiting a decision'], a_none: ['لا توجد طلبات معلّقة.', 'Aucune demande en attente.', 'No pending requests.'],
  approve: ['قبول', 'Approuver', 'Approve'], reject: ['رفض', 'Refuser', 'Reject'], no_conf: ['لا يوجد تعارض في المواعيد.', 'Aucun conflit d’horaire.', 'No schedule clash.'],
  lbl_club: ['نادٍ', 'Club', 'Club'], lbl_student: ['طالب', 'Étudiant', 'Student'],
  th_act: ['النشاط', 'Activité', 'Activity'], th_host: ['المنظّم', 'Organisateur', 'Host'], th_space: ['المساحة', 'Espace', 'Space'], th_date: ['التاريخ', 'Date', 'Date'], th_from: ['من', 'De', 'From'], th_to: ['إلى', 'À', 'To'], th_j: ['المسجّلون', 'Inscrits', 'Joined'],
  sp_h: ['المساحات', 'Espaces', 'Spaces'], sp_s: ['أغلق أي مساحة مؤقتًا (امتحانات، صيانة) فتختفي من إمكانية الحجز.', 'Fermez un espace temporairement (examens, travaux) : il n’est plus réservable.', 'Close a space temporarily (exams, maintenance) and it can’t be booked.'],
  demo_h: ['إدارة العرض', 'Outils de démonstration', 'Demo tools'], demo_s: ['يعيد كل الأنشطة والحجوزات إلى البيانات التجريبية الأصلية.', 'Remet toutes les activités et réservations aux données de démonstration d’origine.', 'Restores all activities and bookings to the original demo data.'], reset: ['إعادة ضبط بيانات العرض', 'Réinitialiser les données de démo', 'Reset demo data'],
  sched_h: ['الجدول المعتمد', 'Planning validé', 'Approved schedule'],
  st_pending: ['بانتظار القرار', 'À décider', 'To decide'], st_approved: ['أنشطة معتمدة', 'Activités approuvées', 'Approved activities'], st_open: ['مساحات مفتوحة', 'Espaces ouverts', 'Open spaces'],
  guide: ['الدليل', 'Le Guide', 'The Guide'], guide_c: ['مساعد النادي', 'Assistant du club', 'Club assistant'], guide_sub: ['مساعد الحرم الجامعي', 'Assistant du campus', 'Campus assistant'],
  ai_g: ['Gemini', 'Gemini', 'Gemini'], ai_f: ['وضع احتياطي', 'Mode hors ligne', 'Offline mode'], ch_ph: ['اكتب رسالتك…', 'Écrivez votre message…', 'Type your message…'], ch_new: ['محادثة جديدة', 'Nouvelle conversation', 'New conversation'],
  greet_s: ['مرحبًا! أنا «الدليل». قل لي كم تملك من وقت وميزانية وماذا تحب، وسأقترح عليك نشاطًا قريبًا منك.', 'Bonjour ! Je suis « Le Guide ». Dites-moi votre temps libre, votre budget et ce qui vous plaît, et je vous propose une activité.', 'Hi! I’m the Guide. Tell me how much time and budget you have and what you enjoy, and I’ll suggest an activity.'],
  greet_c: ['اكتب طلب القاعة بلغتك، مثلًا: «ورشة برمجة لـ 30 طالبًا يوم الأربعاء بعد الظهر»، وسأجهّز لك الحجز.', 'Écrivez votre demande de salle avec vos mots, par exemple : « Atelier de code pour 30 étudiants mercredi après-midi », et je prépare la réservation.', 'Write your room request in your own words, e.g. “Coding workshop for 30 students on Wednesday afternoon”, and I’ll prepare the booking.'],
  draft_h: ['مسودة الطلب', 'Brouillon de demande', 'Draft request'], send_now: ['أرسل إلى الإدارة', 'Envoyer à l’administration', 'Send to admin'], edit: ['عدّل التفاصيل', 'Modifier', 'Edit details'],
  err_net: ['تعذّر الاتصال بالخادم.', 'Connexion au serveur impossible.', 'Can’t reach the server.'], open_chat: ['المساعد', 'Assistant', 'Assistant'],
  mic: ['تحدّث', 'Parler', 'Speak'], close: ['إغلاق', 'Fermer', 'Close'], prev: ['السابق', 'Précédent', 'Previous'], next: ['التالي', 'Suivant', 'Next'],
};
Object.assign(T, {
  /* join requests */
  req_pending: ['طلبك قيد الانتظار', 'Demande en attente', 'Request pending'], req_declined: ['رُفض طلبك', 'Demande refusée', 'Request declined'],
  needs_ok: ['ينضم الطلبة بعد موافقة المنظّم', 'Inscription après accord de l’organisateur', 'Join after host approval'],
  ask_join: ['اطلب الانضمام', 'Demander à rejoindre', 'Ask to join'],
  accept: ['قبول', 'Accepter', 'Accept'], decline: ['رفض', 'Refuser', 'Decline'],
  /* profile: calendar, inbox, notes */
  cal_h: ['تقويمي', 'Mon calendrier', 'My calendar'], cal_none: ['لا مواعيد قادمة. انضم إلى نشاط أو سجّل في فعالية.', 'Rien de prévu. Rejoignez une activité ou inscrivez-vous à un événement.', 'Nothing scheduled. Join an activity or register for an event.'],
  inbox_h: ['طلبات الانضمام إلى أنشطتي', 'Demandes pour mes activités', 'Join requests for my activities'], inbox_none: ['لا طلبات جديدة.', 'Aucune nouvelle demande.', 'No new requests.'],
  asked_h: ['طلباتي للانضمام', 'Mes demandes envoyées', 'My join requests'],
  my_clubs_h: ['نواديّ', 'Mes clubs', 'My clubs'], member: ['عضو', 'Membre', 'Member'], awaiting: ['بانتظار الرد', 'En attente', 'Awaiting reply'],
  notes_h: ['دفتر ملاحظاتي', 'Mon carnet', 'My notebook'], note_ph: ['اكتب ملاحظة أو تذكيرًا…', 'Écrire une note ou un rappel…', 'Write a note or reminder…'], note_add: ['إضافة', 'Ajouter', 'Add'], notes_none: ['لا ملاحظات بعد.', 'Aucune note.', 'No notes yet.'], note_local: ['الملاحظات محفوظة على هذا الجهاز فقط.', 'Les notes restent sur cet appareil.', 'Notes are saved on this device only.'],
  /* clubs + open days */
  od_h: ['الأيام المفتوحة القادمة', 'Journées portes ouvertes à venir', 'Upcoming open days'], join_club: ['اطلب الانضمام للنادي', 'Demander à adhérer', 'Request to join'],
  /* resources: offers + QR */
  offers_h: ['عروض الشركات الشريكة', 'Offres des entreprises partenaires', 'Partner business offers'], offers_none: ['لا توجد عروض سارية حاليًا.', 'Aucune offre en cours.', 'No active offers right now.'],
  off: ['خصم {p}%', '−{p}%', '{p}% off'], get_qr: ['احصل على رمز QR', 'Obtenir mon QR', 'Get my QR'], valid_until: ['صالح حتى {d}', 'Valable jusqu’au {d}', 'Valid until {d}'],
  qr_hint: ['أظهر هذا الرمز عند الشريك للحصول على الخصم.', 'Montrez ce code chez le partenaire pour la remise.', 'Show this code at the partner to get your discount.'], sponsored: ['إعلان', 'Sponsorisé', 'Sponsored'],
  gear_s: ['معدات متوفرة لدى الجامعة. تطلبها النوادي من الإدارة لفعالياتها.', 'Matériel disponible à l’université ; les clubs le demandent à l’administration.', 'Equipment available at the university; clubs request it from the administration.'],
  res_note2: ['عروض حقيقية: احصل على رمزك وأظهره عند الشريك.', 'Offres réelles : obtenez votre code et présentez-le chez le partenaire.', 'Real offers: get your code and show it at the partner.'],
  /* events: registration + free services */
  reg: ['سجّل', 'S’inscrire', 'Register'], reg_done: ['مسجّل · إلغاء', 'Inscrit · annuler', 'Registered · cancel'],
  ev_seats: ['{n} من {t} مسجّلون', '{n} inscrits sur {t}', '{n} of {t} registered'], ev_count: ['{n} مسجّل', '{n} inscrit(s)', '{n} registered'],
  svc_h: ['خدمات جامعية مجانية', 'Services universitaires gratuits', 'Free university services'], svc_transport: ['نقل', 'Transport', 'Transport'], svc_accommodation: ['إقامة', 'Hébergement', 'Accommodation'], svc_meals: ['إطعام', 'Repas', 'Meals'],
  inter_uni: ['فعالية بين الجامعات', 'Événement inter-universitaire', 'Inter-university event'], ev_f_svc: ['فعاليات بخدمات مجانية', 'Avec services gratuits', 'With free services'],
  ev_seats_f: ['عدد المقاعد (0 = غير محدود)', 'Places (0 = illimité)', 'Seats (0 = unlimited)'], svc_save: ['حفظ الخدمات', 'Enregistrer les services', 'Save services'], svc_all_h: ['خدمات مجانية لكل الفعاليات', 'Services gratuits pour tous les événements', 'Free services for all events'],
  ev_regs: ['المسجّلون', 'Inscrits', 'Registered'],
  /* club pages */
  n_c_equip: ['المعدات', 'Matériel', 'Equipment'], n_c_days: ['الأعضاء والأيام المفتوحة', 'Membres et portes ouvertes', 'Members & open days'], n_c_sponsor: ['الرعاة', 'Sponsors', 'Sponsors'],
  eq_h: ['طلب معدات', 'Demander du matériel', 'Request equipment'], eq_s: ['اختر المعدّة والكمية وتاريخ الفعالية، فيصل الطلب إلى الإدارة.', 'Choisissez le matériel, la quantité et la date ; la demande part à l’administration.', 'Pick the item, quantity and event date; the request goes to the administration.'],
  eq_item: ['المعدّة', 'Matériel', 'Item'], eq_qty: ['الكمية', 'Quantité', 'Quantity'], eq_note: ['ملاحظة (اختياري)', 'Note (facultatif)', 'Note (optional)'], eq_send: ['أرسل طلب المعدات', 'Envoyer la demande', 'Send equipment request'],
  eq_mine: ['طلبات المعدات', 'Demandes de matériel', 'Equipment requests'], eq_none: ['لا طلبات معدات بعد.', 'Aucune demande de matériel.', 'No equipment requests yet.'],
  eq_pending: ['بانتظار القرار', 'En attente', 'Pending'], eq_approved: ['موافَق عليها', 'Approuvée', 'Approved'], eq_rejected: ['مرفوضة', 'Refusée', 'Rejected'], eq_handed: ['سُلّمت للنادي', 'Remise au club', 'Handed over'], eq_returned: ['أُعيدت', 'Restituée', 'Returned'],
  reason_lbl: ['السبب', 'Motif', 'Reason'], reason_prompt: ['سبب الرفض؟', 'Motif du refus ?', 'Reason for rejection?'],
  od_add_h: ['نشر يوم مفتوح لاستقطاب أعضاء', 'Publier une journée portes ouvertes', 'Publish an open day to attract members'], od_title: ['عنوان الإعلان', 'Titre', 'Title'], od_place: ['المكان', 'Lieu', 'Place'],
  od_mine: ['أيامنا المفتوحة', 'Nos portes ouvertes', 'Our open days'], od_publish: ['نشر الإعلان', 'Publier', 'Publish'],
  mem_req_h: ['طلبات العضوية', 'Demandes d’adhésion', 'Membership requests'], mem_h: ['الأعضاء', 'Membres', 'Members'], none_yet: ['لا شيء هنا بعد.', 'Rien pour l’instant.', 'Nothing here yet.'],
  regs_h: ['المسجّلون في أنشطتنا', 'Inscrits à nos activités', 'Registrants for our activities'], del: ['حذف', 'Supprimer', 'Delete'],
  sp_h: ['البحث عن راعٍ', 'Trouver un sponsor', 'Find a sponsor'], sp_s: ['انشر حاجتك وتتولى المنصة الوساطة مع الشركات.', 'Publiez votre besoin ; la plateforme fait l’intermédiaire avec les entreprises.', 'Post your need and the platform brokers with businesses.'],
  sp_title: ['المشروع / الفعالية', 'Projet / événement', 'Project / event'], sp_need: ['ما الذي تحتاجه؟', 'De quoi avez-vous besoin ?', 'What do you need?'], sp_amount: ['المبلغ المطلوب (دج)', 'Montant recherché (DA)', 'Amount sought (DZD)'],
  sp_send: ['انشر طلب الرعاية', 'Publier la demande', 'Post request'], sp_mine: ['طلبات الرعاية', 'Demandes de sponsoring', 'Sponsorship requests'],
  sps_open: ['مفتوح', 'Ouvert', 'Open'], sps_matched: ['تم الربط', 'Mis en relation', 'Matched'], sps_closed: ['مغلق', 'Clôturé', 'Closed'], sp_with: ['الراعي', 'Sponsor', 'Sponsor'], sp_deal: ['قيمة الاتفاق', 'Montant', 'Deal amount'],
  /* administration */
  n_a_equip: ['المعدات', 'Matériel', 'Equipment'], n_a_stats: ['الإحصائيات', 'Statistiques', 'Statistics'],
  a_eq_h: ['طلبات المعدات وتسليمها', 'Demandes de matériel', 'Equipment requests & hand-over'], stock: ['المخزون', 'Stock', 'Stock'], handover: ['تسليم', 'Remettre', 'Hand over'], mark_ret: ['تمت الإعادة', 'Restitué', 'Mark returned'],
  st_h: ['إحصائيات الحرم الجامعي', 'Statistiques du campus', 'Campus statistics'], st_events: ['أنشطة وفعاليات', 'Activités et événements', 'Activities & events'], st_part: ['المشاركون', 'Participants', 'Participants'],
  st_usage: ['معدل استغلال القاعات (7 أيام)', 'Taux d’occupation (7 jours)', 'Room usage (7 days)'], st_eq: ['طلبات معدات معلّقة', 'Demandes de matériel en attente', 'Pending equipment requests'],
  /* platform team */
  n_dev_biz: ['الشركات والعروض', 'Entreprises et offres', 'Businesses & offers'], n_dev_sponsor: ['الرعاية والعمولة', 'Sponsoring et commissions', 'Sponsorship'], n_dev_mod: ['الإشراف', 'Modération', 'Moderation'], n_dev_stats: ['إحصائيات المنصة', 'Stats plateforme', 'Platform stats'],
  biz_add_h: ['إضافة شركة شريكة', 'Ajouter une entreprise', 'Add a partner business'], biz_name: ['اسم الشركة', 'Nom', 'Business name'], biz_activity: ['النشاط', 'Activité', 'Activity'], biz_address: ['العنوان', 'Adresse', 'Address'], biz_logo: ['شعار (إيموجي)', 'Logo (emoji)', 'Logo (emoji)'],
  offer_add_h: ['إنشاء عرض أو إعلان', 'Créer une offre ou une pub', 'Create an offer or ad'], offer_biz: ['الشركة', 'Entreprise', 'Business'], offer_title: ['عنوان العرض', 'Titre de l’offre', 'Offer title'], offer_pct: ['نسبة الخصم %', 'Remise %', 'Discount %'],
  offer_start: ['يبدأ', 'Début', 'Starts'], offer_end: ['ينتهي', 'Fin', 'Ends'], offer_feat: ['إعلان مميّز (مدفوع)', 'Mise en avant (payante)', 'Featured ad (paid)'], offer_fee: ['رسوم الإعلان (دج)', 'Frais de pub (DA)', 'Ad fee (DZD)'],
  offer_create: ['إنشاء', 'Créer', 'Create'], pause: ['إيقاف', 'Suspendre', 'Pause'], resume: ['استئناف', 'Reprendre', 'Resume'], paused: ['موقوف', 'Suspendue', 'Paused'], expired: ['منتهٍ', 'Expirée', 'Expired'], live: ['ساري', 'Active', 'Live'],
  biz_list_h: ['الشركات والعروض', 'Entreprises et offres', 'Businesses & offers'], biz_none: ['لا شركات بعد.', 'Aucune entreprise.', 'No businesses yet.'],
  verify_h: ['التحقق من رمز طالب', 'Vérifier le code d’un étudiant', 'Verify a student code'], verify_s: ['أدخل الرمز المطبوع تحت QR (أو الممسوح) لتسجيل الخصم.', 'Saisissez le code sous le QR pour enregistrer la remise.', 'Enter the code printed under the QR to log the discount.'], verify_btn: ['تحقق وسجّل', 'Valider', 'Validate & log'],
  redeem_h: ['سجل الخصومات', 'Journal des remises', 'Redemption log'], r_student: ['الطالب', 'Étudiant', 'Student'], r_offer: ['العرض', 'Offre', 'Offer'], r_uses: ['مرات الاستعمال', 'Utilisations', 'Uses'], r_last: ['آخر استعمال', 'Dernière', 'Last used'],
  spb_h: ['طلبات الرعاية والوساطة', 'Demandes de sponsoring', 'Sponsorship requests & brokering'], spb_none: ['لا طلبات رعاية.', 'Aucune demande.', 'No sponsorship requests.'], match_btn: ['اربط وسجّل العمولة', 'Associer et calculer la commission', 'Match & record commission'],
  commission: ['العمولة', 'Commission', 'Commission'], commission_pct: ['نسبة العمولة %', 'Taux de commission %', 'Commission %'], close_btn: ['إغلاق', 'Clôturer', 'Close'],
  mod_h: ['الإشراف على المحتوى', 'Modération du contenu', 'Content moderation'], mod_s: ['راجع الأنشطة والفعاليات واحذف ما هو غير لائق.', 'Passez en revue les activités et événements et supprimez les contenus inappropriés.', 'Review activities and events and remove anything inappropriate.'], mod_confirm: ['حذف هذا المحتوى؟', 'Supprimer ce contenu ?', 'Remove this content?'],
  ps_students: ['طلبة نشطون', 'Étudiants actifs', 'Active students'], ps_biz: ['شركات', 'Entreprises', 'Businesses'], ps_offers: ['عروض سارية', 'Offres actives', 'Live offers'], ps_ads: ['إعلانات مميّزة', 'Pubs actives', 'Live ads'],
  ps_qr: ['رموز QR صادرة', 'QR émis', 'QR issued'], ps_red: ['خصومات مسجّلة', 'Remises validées', 'Redemptions'], ps_events: ['أنشطة وفعاليات', 'Activités et événements', 'Activities & events'],
  ps_sp_open: ['رعاية مفتوحة', 'Sponsoring ouverts', 'Open sponsorships'], ps_sp_matched: ['رعاية مبرمة', 'Sponsoring conclus', 'Matched sponsorships'], ps_comm: ['إجمالي العمولات (دج)', 'Commissions (DA)', 'Commissions (DZD)'], ps_ad: ['إيراد الإعلانات (دج)', 'Revenus pub (DA)', 'Ad revenue (DZD)'],
  dev_need: ['تعذّر تحميل بيانات المنصة. تأكد من كلمة مرور المطوّر.', 'Données plateforme indisponibles.', 'Could not load platform data.'],
});
const SUGS = {
  student: [['عندي ساعة فراغ و0 دج', 'نبغي نلعب كرة', 'مكان نراجع فيه مع زملائي'], ['J’ai 1h et 0 DA', 'Un truc sportif demain', 'Où réviser en groupe ?'], ['I have 1 hour and 0 DZD', 'Something sporty tomorrow', 'Where can I study with others?']],
  club: [['ورشة Python لـ 30 طالبًا يوم الأربعاء بعد الظهر', 'مباراة شطرنج لـ 20 طالبًا غدًا مساءً'], ['Atelier Python pour 30 étudiants mercredi après-midi', 'Tournoi d’échecs pour 20 étudiants demain soir'], ['Python workshop for 30 students on Wednesday afternoon', 'Chess tournament for 20 students tomorrow evening']],
};
const LI = { ar: 0, fr: 1, en: 2 }, LOC = { ar: 'ar-DZ', fr: 'fr-FR', en: 'en-GB' }, SR = { ar: 'ar-DZ', fr: 'fr-FR', en: 'en-US' };
const NAV = {
  student: [['map', 'map'], ['list', 'list'], ['events', 'calendar'], ['launch', 'plus'], ['clubs', 'users'], ['res', 'package'], ['me', 'user']],
  club: [['cmap', 'map'], ['req', 'plus'], ['mine', 'list'], ['c_equip', 'package'], ['c_days', 'users'], ['c_sponsor', 'coin']],
  admin: [['a_req', 'inbox'], ['a_sched', 'calendar'], ['a_spaces', 'landmark'], ['a_equip', 'package'], ['a_stats', 'chart'], ['a_demo', 'refresh']],
  developer: [['dev_places', 'landmark'], ['dev_biz', 'tag'], ['dev_sponsor', 'coin'], ['dev_mod', 'shield'], ['dev_stats', 'chart']],
  student_activities: [['dept_events', 'calendar']],
  university_services: [['dept_events', 'package']],
};
const ROLE_IC = { student: 'user', club: 'users', admin: 'shield', developer: 'shield', student_activities: 'calendar', university_services: 'package' };

/* ---------- state ---------- */
const nav0 = (navigator.language || 'ar').slice(0, 2);
const S = {
  lang: ['ar', 'fr', 'en'].includes(LS.get('uv_lang')) ? LS.get('uv_lang') : (['fr', 'en'].includes(nav0) ? nav0 : 'ar'),
  role: null, name: '', clubId: null, devKey: '', pick: null, view: '', data: null,
  f: { q: '', kinds: new Set(), free: false, today: false }, sq: '', sel: null, selSp: null, day: null, draft: null,
  chat: { student: [], club: [] }, chatOpen: true, busy: false,
  eventPoint: null, evSvc: false, dev: null,
};
const t = (k, v = {}) => { let s = (T[k] || [k, k, k])[LI[S.lang]]; for (const x in v) s = s.replace(`{${x}}`, v[x]); return s };
const D = () => S.data;
const rng = (a, b) => `<bdi dir="ltr">${a} – ${b}</bdi>`;
const price = p => p === 0 ? t('free') : `${p} ${t('cur')}`;
const fmtD = iso => new Date(iso + 'T12:00:00').toLocaleDateString(LOC[S.lang], { weekday: 'short', day: 'numeric', month: 'short' });
const isMapView = () => (S.role === 'student' && S.view === 'map') || (S.role === 'club' && S.view === 'cmap');
const api = (p, body) => fetch('/api/' + p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...(S.devKey ? { 'X-Dev-Key': S.devKey } : {}) }, body: JSON.stringify({ lang: S.lang, ...body }) } : undefined).then(r => r.json());
const dms = (v, p, n) => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d) * 60 - m) * 60; return `${d}°${String(m).padStart(2, '0')}'${s.toFixed(1).padStart(4, '0')}"${v >= 0 ? p : n}` };
const acts = () => D().activities.filter(a => a.status === 'approved' && a.upcoming).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
const actById = id => D().activities.find(a => a.id === id);
const spById = id => D().spaces.find(s => s.id === id);
const clubObj = () => D().clubs.find(c => c.id === S.clubId) || D().clubs[0];
const filtered = () => {
  const f = S.f, q = f.q.trim().toLowerCase();
  return acts().filter(a => (!f.kinds.size || f.kinds.has(a.kind)) && (!f.free || a.price === 0) && (!f.today || a.date === D().today) &&
    (!q || `${a.title} ${a.space_name} ${a.host} ${a.desc}`.toLowerCase().includes(q)));
};
const myName = () => S.role === 'student' ? S.name : S.role === 'club' ? clubObj().raw : '';
let toastT;
function toast(msg, err) { const el = $('#toast'); el.textContent = msg; el.className = 'show' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(() => el.className = '', 3800) }

/* ---------- language switch ---------- */
const langHTML = () => `<div class="langsw" role="group" aria-label="Language">${['ar', 'fr', 'en'].map(l => `<button data-act="lang" data-l="${l}" class="${S.lang === l ? 'on' : ''}" lang="${l}">${l === 'ar' ? 'عربية' : l.toUpperCase()}</button>`).join('')}</div>`;

/* ---------- landing ---------- */
function renderLanding() {
  const L = $('#landing');
  const card = r => {
    const on = S.pick === r;
    let enter = '';
    if (on) {
      const demo = (D().demo || {})[r];
      const name = r === 'student' ? `<input class="fld" name="name" maxlength="30" placeholder="${esc(t('your_name'))}" value="${esc(S.name)}" autocomplete="given-name">` : '';
      const field = name + `<input class="fld" name="email" type="email" inputmode="email" placeholder="${esc(t('email_ph'))}" value="${esc(demo ? demo.email : '')}" required autocomplete="username" dir="ltr">`
        + `<input class="fld" name="password" type="password" placeholder="${esc(t('pw_ph'))}" value="${esc(demo ? demo.password : '')}" required autocomplete="current-password" dir="ltr">`
        + (demo ? `<small class="demo-hint">${esc(t('demo_acc'))}: <b dir="ltr">${esc(demo.email)}</b> · <b dir="ltr">${esc(demo.password)}</b></small>` : '');
      enter = `<form class="enter" data-form="enter" data-r="${r}">${field}<button class="btn amber" type="submit">${t('enter')} ${ic(S.lang === 'ar' ? 'left' : 'right')}</button></form>`;
    }
    return `<div class="role ${on ? 'on' : ''}"><button type="button" class="rb0" data-act="pick" data-r="${r}"><span class="ic">${ic(ROLE_IC[r])}</span><h3>${t('role_' + r)}</h3><p>${t('role_' + r + '_d')}</p></button>${enter}</div>`;
  };
  L.hidden = false;
  L.innerHTML = `<div class="land"><div class="land-top"><span></span>${langHTML()}</div>
    <div class="land-hero"><img class="land-logo" src="/static/brand/logo-full.png" alt="لَمّة LAMMA"><h1>${t('land_h')}</h1><p>${t('land_p')}</p></div>
    <h2 class="land-q">${t('who')}</h2><div class="roles">${['student', 'club', 'admin', 'university_services', 'developer'].map(card).join('')}</div>
    <div class="land-foot">LAMMA · ${t('tag')}</div></div>`;
}

/* ---------- enter / leave ---------- */
async function enter(role, form) {
  const email = form.elements.email.value.trim(), password = form.elements.password.value;
  let r; try { r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ role, email, password, lang: S.lang }) }).then(x => x.json()) } catch { r = { ok: false, msg: t('err_net') } }
  if (!r.ok) { toast(r.msg || t('err_net'), true); return }
  if (role === 'developer') S.devKey = password;
  if (role === 'club') S.clubId = r.club_id;
  S.role = role; S.view = NAV[role][0][0]; S.sel = null; S.selSp = null; S.draft = null; S.chatOpen = true;
  if (role === 'student') S.name = (form.elements.name.value || '').trim() || t('def_student');
  S.day = D().today; $('#landing').hidden = true; $('#app').hidden = false;
  if (role === 'student' || role === 'club') initMap();
  await refresh();
}
function leave() { fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {}); S.role = null; S.devKey = ''; S.pick = null; $('#app').hidden = true; $('#card').hidden = true; renderLanding() }

/* ---------- map ---------- */
let map, layer;
/* Map tiles: tries several free providers in order and switches by itself if one is blocked/blank. */
function tileProviders() {
  const k = D() && D().maptiler_key, list = [];
  if (k) list.push(['MapTiler', `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${k}`, { maxZoom: 20, tileSize: 512, zoomOffset: -1, attribution: '© MapTiler © OpenStreetMap' }]);
  list.push(['OpenStreetMap', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }]);
  list.push(['Esri', 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Tiles © Esri' }]);
  list.push(['OSM-FR', 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', { maxZoom: 19, subdomains: 'abc', attribution: '© OpenStreetMap France' }]);
  return list;
}
function addTiles(m, host) {
  const provs = tileProviders(); let i = 0, ok = 0, bad = 0, cur;
  const note = document.createElement('div'); note.className = 'map-note'; note.hidden = true;
  note.textContent = 'تعذّر تحميل الخريطة — تحقّق من اتصال الإنترنت أو جرّب شبكة أخرى.'; host.appendChild(note);
  const use = () => {
    if (cur) m.removeLayer(cur); ok = bad = 0;
    const [, url, opt] = provs[i]; cur = L.tileLayer(url, opt).addTo(m);
    cur.on('tileload', () => { ok++; note.hidden = true });
    cur.on('tileerror', () => { bad++; if (!ok && bad >= 3) { if (i < provs.length - 1) { i++; use() } else note.hidden = false } });
  };
  use();
}
/* ---------- "My location" (blue dot) ---------- */
const GEO_MSG = {
  1: ['تم رفض إذن الموقع. اسمح به من أيقونة القفل بجانب العنوان ثم أعد المحاولة.', 'Autorisation refusée. Autorisez la localisation via le cadenas de la barre d’adresse.', 'Location permission denied. Allow it from the lock icon in the address bar.'],
  2: ['تعذّر تحديد موقعك. فعّل GPS أو الموقع في الجهاز.', 'Position indisponible. Activez le GPS / la localisation.', 'Position unavailable. Turn on GPS / location services.'],
  3: ['انتهت مهلة تحديد الموقع. حاول مرة أخرى.', 'Délai dépassé. Réessayez.', 'Location request timed out. Try again.'],
};
const geoErr = e => toast((GEO_MSG[e.code] || GEO_MSG[2])[LI[S.lang]], true);
let meLayer, meWatch, meLast;
function showMe(m, pos, fly) {
  const ll = [pos.coords.latitude, pos.coords.longitude]; meLast = { lat: ll[0], lng: ll[1], acc: pos.coords.accuracy };
  if (!meLayer || meLayer._map !== m) { if (meLayer) meLayer.remove(); meLayer = L.layerGroup().addTo(m); meLayer._acc = L.circle(ll, { radius: pos.coords.accuracy, color: '#2f6fdb', weight: 1, fillColor: '#2f6fdb', fillOpacity: .12, interactive: false }).addTo(meLayer); meLayer._dot = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2f6fdb', fillOpacity: 1 }).addTo(meLayer).bindTooltip(S.lang === 'ar' ? 'أنت هنا' : S.lang === 'fr' ? 'Vous êtes ici' : 'You are here') }
  meLayer._acc.setLatLng(ll).setRadius(pos.coords.accuracy); meLayer._dot.setLatLng(ll);
  if (fly) m.flyTo(ll, Math.max(m.getZoom(), 18), { duration: .6 });
}
function locateMe(m, onFirst) {
  if (!navigator.geolocation) return toast('Geolocation is not supported in this browser.', true);
  if (!window.isSecureContext) return toast('GPS يعمل فقط عبر localhost أو HTTPS.', true);
  let first = true; if (meWatch != null) navigator.geolocation.clearWatch(meWatch);
  meWatch = navigator.geolocation.watchPosition(pos => { showMe(m, pos, first); if (first && onFirst) onFirst(pos); first = false }, geoErr, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
function initMap() {
  if (map) return;
  map = L.map('map', { zoomControl: false }).setView(D().center, 17);
  addTiles(map, $('#map')); setTimeout(() => map.invalidateSize(), 200); addEventListener('resize', () => map && map.invalidateSize());
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  const LocCtl = L.Control.extend({ options: { position: 'bottomright' }, onAdd() {
    const b = L.DomUtil.create('button', 'loc-btn'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/></svg>';
    b.title = b.ariaLabel = S.lang === 'ar' ? 'موقعي' : S.lang === 'fr' ? 'Ma position' : 'My location';
    L.DomEvent.disableClickPropagation(b); L.DomEvent.on(b, 'click', () => locateMe(map)); return b } });
  new LocCtl().addTo(map);
  layer = L.layerGroup().addTo(map);
}
function flyTo(lat, lng) { if (map) map.flyTo([lat, lng], Math.max(map.getZoom(), 17), { duration: .6 }) }
function renderMarkers() {
  if (!map || !layer) return; layer.clearLayers();
  const d = D();
  if (S.role === 'student') {
    const q = S.f.q.trim().toLowerCase();
    d.spaces.forEach(s => {
      const m = L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', html: `<div class="sp s-info"></div>`, iconSize: [16, 16] }), zIndexOffset: -500 }).addTo(layer);
      m.bindTooltip(`${esc(s.name)} · ${esc(s.type)}`, { direction: 'top', offset: [0, -8] });
      const photo = s.image ? `<img src="${esc(s.image)}" alt="${esc(s.name)}" style="width:220px;max-width:100%;height:120px;object-fit:cover;border-radius:9px;margin-bottom:2px">${creditLine(s)}` : '';
      m._spaceId = s.id; m.bindPopup(`${photo}<b>${esc(s.name)}</b><br>${esc(s.type)} · ${s.open}–${s.close}${s.description ? `<br>${esc(s.description)}` : ''}<p>${dirBtn(s.lat, s.lng, 'pop-dir')}</p>`);
    });
    const per = {};
    filtered().forEach(a => {
      const k = per[a.space_id] = (per[a.space_id] ?? -1) + 1, sel = a.id === S.sel;
      const m = L.marker([a.lat + .00009 * k, a.lng + .00009 * k], { icon: L.divIcon({ className: '', html: `<div class="mk ${a.price === 0 ? 'free' : 'paid'} ${sel ? 'sel' : ''}">${ic(KICON[a.kind])}</div>`, iconSize: [34, 34], iconAnchor: [17, 17] }), zIndexOffset: sel ? 900 : 0 }).addTo(layer);
      m.on('click', () => { S.sel = a.id; renderCard(); renderMarkers(); flyTo(a.lat, a.lng) });
      if (sel) m.bindTooltip(esc(a.title), { permanent: true, direction: 'right', className: 'maplabel', offset: [16, 0] });
    });
    (d.events || []).filter(e => e.date >= d.today).forEach(e => {
      const photo = evGallery(e, true);
      const popup = `${photo}<b>${esc(e.title)}</b><br>${esc(e.space_name)}<br>${fmtD(e.date)} · ${e.start}–${e.end}<br><small>${esc(e.organizer)}</small>${e.description ? `<p>${esc(e.description)}</p>` : ''}<p>${dirBtn(e.lat, e.lng, 'pop-dir')}</p>`;
      const m = L.marker([e.lat, e.lng], { icon: L.divIcon({ className: '', html: `<div class="event-map-pin">${ic('calendar')}</div>`, iconSize: [36, 36], iconAnchor: [18, 18] }), zIndexOffset: 700 }).addTo(layer);
      m._eventId = e.id; m.bindTooltip(esc(e.title), { direction: 'top', offset: [0, -15] }); m.bindPopup(popup, { minWidth: 220, maxWidth: 260 });
    });
  } else if (S.role === 'club') {
    const q = S.sq.trim().toLowerCase();
    d.spaces.filter(s => !q || `${s.name} ${s.type}`.toLowerCase().includes(q)).forEach(s => {
      const st = spaceState(s), sel = s.id === S.selSp;
      const cls = { free: 's-free', busy: 's-busy', off: 's-off', nb: 's-info' }[st];
      const m = L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', html: `<div class="sp ${cls} ${sel ? 'sel' : ''}" style="width:22px;height:22px"></div>`, iconSize: [22, 22] }), zIndexOffset: sel ? 900 : 0 }).addTo(layer);
      m.on('click', () => { S.selSp = s.id; renderCard(); renderMarkers(); flyTo(s.lat, s.lng) });
      if (sel) m.bindTooltip(esc(s.name), { permanent: true, direction: 'right', className: 'maplabel', offset: [14, 0] });
    });
  }
}
const booked = s => D().activities.filter(a => a.status === 'approved' && a.date === S.day && a.space_id === s.id);
function spaceState(s) { if (!s.bookable) return 'nb'; if (!s.active) return 'off'; return booked(s).length ? 'busy' : 'free' }

/* ---------- sidebar / tabbar ---------- */
function renderSide() {
  if (!S.role) return;
  const d = D(), pend = d.activities.filter(a => a.status === 'pending').length, eqPend = (d.equipment_requests || []).filter(r => r.status === 'pending').length;
  const eventCount = (d.events || []).filter(e => e.date >= d.today).length;
  const items = NAV[S.role].map(([id, icon]) => `<button class="nav ${S.view === id ? 'on' : ''}" data-act="go" data-v="${id}">${ic(icon)}<span>${t('n_' + id)}</span>${id === 'a_req' && pend ? `<span class="cnt">${pend}</span>` : id === 'a_equip' && eqPend ? `<span class="cnt">${eqPend}</span>` : id === 'events' && eventCount ? `<span class="cnt">${eventCount}</span>` : ''}</button>`).join('');
  let mini = '';
  if (S.role === 'student') { const n = acts()[0]; if (n) mini = `<button class="mini" data-act="sel-act" data-id="${n.id}"><small>${t('up_next')}</small><b>${esc(n.title)}</b><span>${fmtD(n.date)} · ${n.start}</span></button>`; const ev = (d.events || []).filter(e => e.date >= d.today).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))[0]; if (ev) mini += `<button class="mini event-mini" data-act="go" data-v="events"><small>${t('ev_new')} · ${t('n_events')}</small><b>${esc(ev.title)}</b><span>${fmtD(ev.date)} · ${ev.start} · ${esc(ev.space_name)}</span></button>` }
  else if (pend && S.role === 'club') mini = `<button class="mini" data-act="go" data-v="${S.role === 'admin' ? 'a_req' : 'mine'}"><small>${t('pend_lbl')}</small><b>${pend}</b></button>`;
  const who = S.role === 'student' ? S.name : S.role === 'club' ? clubObj().name : t('role_' + S.role);
  $('#side').innerHTML = `<div class="brand"><img class="brand-logo" src="/static/brand/logo-mark-light.png" alt="لَمّة"><b>LAMMA<small>${t('tag')}</small></b></div>${items}<div class="side-sp"></div>${mini}
    <div class="whoami"><span class="av">${esc([...who][0] || '?')}</span><span>${esc(who)}<br><small style="color:#9FB0BF">${t('role_' + S.role)}</small></span><button data-act="leave" title="${esc(t('switch'))}" aria-label="${esc(t('switch'))}">${ic('logout')}</button></div>`;
  $('#tabbar').innerHTML = NAV[S.role].map(([id, icon]) => `<button class="nav ${S.view === id ? 'on' : ''}" data-act="go" data-v="${id}" style="flex:1">${ic(icon)}<span>${t('n_' + id)}</span></button>`).join('') + `<button class="nav" data-act="leave" style="flex:1">${ic('logout')}<span>${t('switch')}</span></button>`;
}

/* ---------- top bar (search + chips) ---------- */
function renderTopbar() {
  const el = $('#topbar'); if (!isMapView()) { el.innerHTML = ''; return }
  const s = S.role === 'student';
  let chips = '';
  if (s) {
    const all = acts(), cnt = k => all.filter(a => a.kind === k).length;
    chips = `<button class="chip ${S.f.free ? 'on' : ''}" data-act="f-free">${t('f_free')} <i>${all.filter(a => a.price === 0).length}</i></button>
      <button class="chip ${S.f.today ? 'on' : ''}" data-act="f-today">${t('f_today')} <i>${all.filter(a => a.date === D().today).length}</i></button>` +
      KINDS.map(k => `<button class="chip ${S.f.kinds.has(k) ? 'on' : ''}" data-act="f-kind" data-k="${k}">${ic(KICON[k])}${t('k_' + k)} <i>${cnt(k)}</i></button>`).join('');
  } else {
    chips = `<label class="chip">${ic('calendar')}${t('day')} <input type="date" id="dayIn" value="${S.day}" min="${D().today}"></label>
      <span class="chip" style="cursor:default"><span class="sp s-free" style="width:11px;height:11px;border-width:1.5px"></span>${t('st_free')}</span>
      <span class="chip" style="cursor:default"><span class="sp s-busy" style="width:11px;height:11px;border-width:1.5px"></span>${t('st_busy')}</span>
      <span class="chip" style="cursor:default"><span class="sp s-off" style="width:11px;height:11px;border-width:1.5px"></span>${t('st_off')}</span>`;
  }
  el.innerHTML = `<div class="search">${ic('search')}<input id="q" type="search" placeholder="${esc(t(s ? 'search_ph' : 'search_sp'))}" value="${esc(s ? S.f.q : S.sq)}" aria-label="${esc(t(s ? 'search_ph' : 'search_sp'))}"></div><div class="chips">${chips}</div>`; placeCard();
}

/* ---------- detail card ---------- */
function renderCard() {
  const el = $('#card'); let h = '';
  if (S.role === 'student' && S.view === 'map') { const a = S.sel && actById(S.sel); if (a) h = activityCard(a) }
  else if (S.role === 'club' && S.view === 'cmap') { const s = S.selSp && spById(S.selSp); if (s) h = spaceCard(s) }
  el.hidden = !h; el.innerHTML = h; placeCard();
}
function placeCard() { const tb = $('#topbar'), c = $('#card'); if (tb && c) c.style.top = innerWidth > 900 ? (tb.offsetHeight + 32) + 'px' : '' }
addEventListener('resize', placeCard);
const infoRow = (icon, label, val) => `<div class="irow">${ic(icon)}<div><small>${label}</small>${val}</div></div>`;
function activityCard(a) {
  const list = filtered(), i = list.findIndex(x => x.id === a.id), left = a.seats - a.joined.length, mine = a.joined.includes(S.name);
  const near = list.filter(x => x.id !== a.id).slice(0, 3);
  return `<div class="hero k-${a.kind}"><button class="xbtn" data-act="close-card" aria-label="${esc(t('close'))}">${ic('x')}</button><span class="big">${ic(KICON[a.kind])}</span><span class="coord">${dms(a.lat, 'N', 'S')} ${dms(a.lng, 'E', 'W')}</span></div>
  <div class="dbody">${evImgs(a).length ? evGallery(a) : ''}<div class="kindline">${t('kl_' + a.kind)}</div><h2>${esc(a.title)}</h2><div class="host">${t('by')}: ${esc(a.host)}</div>
  ${a.desc ? `<p>${esc(a.desc)}</p>` : ''}
  <div class="infobox">${infoRow('pin', t('where'), esc(a.space_name))}${infoRow('clock', t('when'), `${fmtD(a.date)} · ${rng(a.start, a.end)}`)}${infoRow('coin', t('cost'), price(a.price))}${infoRow('seat', t('seats'), t('seats_left', { n: Math.max(left, 0), t: a.seats }))}</div>
  ${a.free_entry ? `<span class="pill">${t('free_entry')}</span>` : ''}${a.needs_approval ? ` <span class="pill amber">${t('needs_ok')}</span>` : ''}
  <div class="actions">${joinBtn(a)}${dirBtn(a.lat, a.lng, 'btn ghost')}
  <button class="sq" data-act="step" data-d="-1" aria-label="${esc(t('prev'))}" ${i <= 0 ? 'disabled' : ''}>${ic('left')}</button><button class="sq" data-act="step" data-d="1" aria-label="${esc(t('next'))}" ${i >= list.length - 1 ? 'disabled' : ''}>${ic('right')}</button></div>
  ${near.length ? `<h4>${t('nearby')}</h4>${near.map(n => `<button class="near" data-act="sel-act" data-id="${n.id}"><span class="dot" style="background:${n.price === 0 ? '#2b6b57' : 'var(--amber)'}">${ic(KICON[n.kind])}</span><span><b>${esc(n.title)}</b><small>${esc(n.space_name)} · ${n.start}</small></span></button>`).join('')}` : ''}</div>`;
}
function spaceCard(s) {
  const st = spaceState(s), bk = booked(s), can = s.bookable && s.active;
  const pill = { free: ['', 'st_free'], busy: ['red', 'st_busy'], off: ['gray', 'st_off'], nb: ['gray', 'st_nb'] }[st];
  return `<div class="hero k-space"><button class="xbtn" data-act="close-card" aria-label="${esc(t('close'))}">${ic('x')}</button><span class="big">${ic('landmark')}</span><span class="coord">${dms(s.lat, 'N', 'S')} ${dms(s.lng, 'E', 'W')}</span></div>
  <div class="dbody"><div class="kindline">${esc(s.type)}</div><h2>${esc(s.name)}</h2><div><span class="pill ${pill[0]}">${t(pill[1])}</span></div>
  <div class="infobox">${s.bookable ? infoRow('users', t('cap'), `${s.capacity} ${t('persons')}`) : ''}${infoRow('clock', t('hours'), `${rng(s.open, s.close)}`)}
  ${s.bookable ? infoRow('calendar', `${t('booked')} (${fmtD(S.day)})`, bk.length ? `<div class="slots">${bk.map(a => `<span class="pill red">${rng(a.start, a.end)}</span>`).join('')}</div>` : t('no_book')) : ''}</div>
  <div class="actions"><button class="btn amber" data-act="req-space" data-id="${s.id}" ${can ? '' : 'disabled'}>${t('req_space')}</button></div></div>`;
}

/* ---------- pages ---------- */
const pageWrap = (h, s, body) => `<div class="pw"><h1>${h}</h1>${s ? `<p class="sub">${s}</p>` : ''}${body}</div>`;
const metaLine = a => `<div class="meta"><span>${ic('pin')}${esc(a.space_name)}</span><span>${ic('calendar')}${fmtD(a.date)}</span><span>${ic('clock')}${rng(a.start, a.end)}</span><span>${ic('coin')}${price(a.price)}</span><span>${ic('users')}${a.joined.length}/${a.seats}</span></div>`;
const statusPill = s => `<span class="pill ${s === 'approved' ? '' : s === 'pending' ? 'amber' : 'red'}">${t('s_' + s)}</span>`;
const dirUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
const dirBtn = (lat, lng, cls = 'btn ghost sm') => `<a class="${cls}" href="${dirUrl(lat, lng)}" target="_blank" rel="noopener noreferrer">${ic('pin')}${S.lang === 'ar' ? 'الاتجاهات' : S.lang === 'fr' ? 'Itinéraire' : 'Directions'}</a>`;
const LIC_L = { own: 'صورتي الخاصة', 'cc-by': 'CC BY', 'cc-by-sa': 'CC BY-SA', cc0: 'CC0', permission: 'بإذن' };
const creditLine = s => s.image && s.image_credit ? `<div class="img-credit">📷 ${esc(s.image_credit)}${s.image_license ? ' · ' + esc(LIC_L[s.image_license] || s.image_license) : ''}${/^https?:\/\//i.test(s.image_source_url || '') ? ` · <a href="${esc(s.image_source_url)}" target="_blank" rel="noopener noreferrer">المصدر</a>` : ''}</div>` : '';
const evImgs = e => (e.images && e.images.length ? e.images : (e.image ? [e.image] : []));
function evGallery(e, small = false) {
  const im = evImgs(e);
  if (!im.length) return small ? '' : `<div class="event-thumb event-noimg">${ic('calendar')}</div>`;
  if (im.length === 1) return `<img src="${esc(im[0])}" alt="${esc(e.title)}" class="${small ? 'ev-pop-img' : 'event-thumb'}" loading="lazy">`;
  return `<div class="ev-gallery ${small ? 'sm' : ''}">${im.map((u, i) => `<img src="${esc(u)}" alt="${esc(e.title)} ${i + 1}" loading="lazy">`).join('')}<span class="ev-count">${im.length} 📷</span></div>`;
}
function eventCard(e, showMap = true) {
  const photo = evGallery(e);
  const link = /^https?:\/\//i.test(e.registration_url || '') ? `<a class="btn ghost sm" href="${esc(e.registration_url)}" target="_blank" rel="noopener noreferrer">${t('ev_register') || 'التسجيل'}</a>` : '';
  return `<article class="pc event-card">${photo}<div class="kindline">${esc(({general:['عام','Général','General'],sport:['رياضي','Sport','Sports'],culture:['ثقافي','Culturel','Cultural'],academic:['أكاديمي','Académique','Academic'],health:['صحي','Santé','Health'],administrative:['خدمات جامعية','Services universitaires','University services']}[e.category] || [e.category,e.category,e.category])[LI[S.lang]])} · <span class="pill">${t('ev_new')}</span></div><h3>${esc(e.title)}</h3><div class="meta"><span>${ic('pin')}${esc(e.space_name)}</span><span>${ic('calendar')}${fmtD(e.date)}</span><span>${ic('clock')}${rng(e.start,e.end)}</span>${regInfo(e) ? `<span>${ic('users')}${regInfo(e)}</span>` : ''}</div>${svcBadges(e) ? `<div class="svcrow"><b>${t('svc_h')}</b> ${svcBadges(e)}</div>` : ''}${e.description ? `<p>${esc(e.description)}</p>` : ''}<div class="host">${esc(e.organizer)}${e.contact ? ` · ${esc(e.contact)}` : ''}</div><div class="row">${regBtn(e)}${showMap ? `<button class="btn sm ghost" data-act="loc-event" data-id="${e.id}">${ic('pin')}${t('ev_map')}</button>` : ''}${dirBtn(e.lat, e.lng)}${link}</div></article>`;
}
function actCard(a) {
  const left = a.seats - a.joined.length, mine = a.joined.includes(S.name);
  return `<div class="pc">${evImgs(a).length ? evGallery(a) : ''}<div class="kindline">${t('kl_' + a.kind)}</div><h3>${esc(a.title)}</h3>${metaLine(a)}${a.desc ? `<div class="host">${esc(a.desc)} (${esc(a.host)})</div>` : ''}${a.free_entry ? `<div><span class="pill">${t('free_entry')}</span></div>` : ''}
  <div class="row"><button class="btn ghost sm" data-act="sel-act" data-id="${a.id}">${ic('pin')}${t('show_map')}</button>${dirBtn(a.lat, a.lng)}${joinBtn(a, 'btn sm')}</div></div>`;
}
function requestForm() {
  const d = S.draft || {}, today = D().today, sp = D().spaces.filter(s => s.bookable && s.active), isClub = S.role === 'club';
  return `<form class="form" data-form="request">
  <label class="w6">${t('f_title')}<input class="fld" name="title" required maxlength="80" value="${esc(d.title || '')}"></label>
  <label>${t('f_kind')}<select class="fld" name="kind">${KINDS.map(k => `<option value="${k}" ${d.kind === k ? 'selected' : ''}>${t('kl_' + k)}</option>`).join('')}</select></label>
  <label class="w4">${t('f_space')}<select class="fld" name="space_id">${sp.map(s => `<option value="${s.id}" ${d.space_id === s.id ? 'selected' : ''}>${esc(s.name)} (${s.capacity})</option>`).join('')}</select></label>
  <label>${t('f_date')}<input class="fld" type="date" name="date" min="${today}" required value="${d.date || today}"></label>
  <label>${t('f_from')}<input class="fld" type="time" name="start" step="900" required value="${d.start || '14:00'}"></label>
  <label>${t('f_to')}<input class="fld" type="time" name="end" step="900" required value="${d.end || '15:00'}"></label>
  <label class="w3">${t('f_seats')}<input class="fld" type="number" name="seats" min="1" max="500" required value="${d.expected || 10}"></label>
  <label class="w3">${t('f_price')}<input class="fld" type="number" name="price" min="0" max="1000" step="50" value="${d.price || 0}"></label>
  <label class="w6">${t('f_desc')}<textarea class="fld" name="desc" maxlength="160" rows="2">${esc(d.desc || '')}</textarea></label>
  <div class="w6 ev-upload"><b>${S.lang === 'ar' ? 'صور النشاط (اختياري، حتى 6)' : S.lang === 'fr' ? 'Photos de l’activité (facultatif, max 6)' : 'Activity photos (optional, up to 6)'}</b><label class="btn ghost sm ev-pick">📷 ${S.lang === 'ar' ? 'إضافة صور' : S.lang === 'fr' ? 'Ajouter des photos' : 'Add photos'}<input id="evImages" type="file" accept="${IMG_ACCEPT}" multiple hidden></label><div id="evPreviews" class="ev-previews"></div></div>
  ${isClub ? '' : `<label class="w6 chk"><input type="checkbox" name="free_entry" checked> ${t('f_open')}</label>`}
  <div class="msg" id="formMsg" hidden></div><div class="w6" style="grid-column:span 6"><button class="btn amber" type="submit">${t(isClub ? 'send_admin' : 'publish_now')}</button></div></form>`;
}
const PAGES = {
  list() { const l = acts(); return pageWrap(t('list_h'), '', l.length ? `<div class="grid">${l.map(actCard).join('')}</div>` : `<div class="empty">${t('no_acts')}</div>`) },
  launch() { return pageWrap(t('launch_h'), t('launch_s'), requestForm()) },
  req() { return pageWrap(t('req_h'), t('req_s'), requestForm()) },
  a_req() {
    const d = D(), p = d.activities.filter(a => a.status === 'pending').sort((a, b) => a.date.localeCompare(b.date));
    const stats = `<div class="stats"><div class="stat"><b>${p.length}</b><span>${t('st_pending')}</span></div><div class="stat"><b>${d.activities.filter(a => a.status === 'approved').length}</b><span>${t('st_approved')}</span></div><div class="stat"><b>${d.spaces.filter(s => s.bookable && s.active).length}</b><span>${t('st_open')}</span></div></div>`;
    return pageWrap(t('a_pend_h'), '', stats + (p.length ? `<div class="grid">${p.map(a => `<div class="pc">${evImgs(a).length ? evGallery(a) : ''}<div class="kindline">${t('kl_' + a.kind)}</div><h3>${esc(a.title)}</h3><div class="host">${t(a.host_type === 'club' ? 'lbl_club' : 'lbl_student')}: ${esc(a.host)}</div>${metaLine(a)}
      ${a.conflict ? `<div class="warn">${ic('alert')}<span>${esc(a.conflict)}</span></div>` : `<div class="okline">${ic('check')} ${t('no_conf')}</div>`}
      <div class="row"><button class="btn sm" data-act="approve" data-id="${a.id}" ${a.conflict ? 'disabled' : ''}>${t('approve')}</button><button class="btn danger sm" data-act="reject" data-id="${a.id}">${t('reject')}</button></div></div>`).join('')}</div>` : `<div class="empty">${t('a_none')}</div>`));
  },
  a_sched() {
    const r = D().activities.filter(a => a.status === 'approved').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    return pageWrap(t('sched_h'), '', `<div class="tw"><table class="tb"><thead><tr>${['th_act', 'th_host', 'th_space', 'th_date', 'th_from', 'th_to', 'th_j'].map(k => `<th>${t(k)}</th>`).join('')}</tr></thead><tbody>${r.map(a => `<tr><td><b>${esc(a.title)}</b></td><td>${esc(a.host)}</td><td>${esc(a.space_name)}</td><td>${fmtD(a.date)}</td><td>${a.start}</td><td>${a.end}</td><td>${a.joined.length}/${a.seats}</td></tr>`).join('')}</tbody></table></div>`);
  },
  a_spaces() {
    return pageWrap(t('sp_h'), t('sp_s'), `<div class="grid">${D().spaces.filter(s => s.bookable).map(s => `<div class="pc" style="flex-direction:row;align-items:center;gap:14px"><div style="flex:1"><h3>${esc(s.name)}</h3><div class="meta"><span>${ic('users')}${s.capacity}</span><span>${ic('clock')}${rng(s.open, s.close)}</span></div></div><label class="sw"><input type="checkbox" data-sp="${s.id}" ${s.active ? 'checked' : ''}><i></i></label></div>`).join('')}</div>`);
  },
  dev_places() {
    const spaces = D().spaces;
    return pageWrap(t('n_dev_places'), 'أضف مكانًا جديدًا مع صورته وموقعه الجغرافي، وسيظهر مباشرة في خريطة الطلبة والنوادي.',
      `<form class="form" data-form="dev-place" enctype="multipart/form-data">
        <label class="w3">اسم المكان<input class="fld" name="name" required maxlength="100" placeholder="مثال: المكتبة المركزية"></label>
        <label class="w3">نوع المكان<input class="fld" name="type" required maxlength="60" placeholder="مكتبة، ملعب، قاعة…"></label>
        <label>Latitude<input class="fld" name="lat" type="number" step="any" required placeholder="35.697"></label>
        <label>Longitude<input class="fld" name="lng" type="number" step="any" required placeholder="-0.630"></label>
        <label>السعة<input class="fld" name="capacity" type="number" min="0" value="0"></label>
        <label>يفتح<input class="fld" name="open" type="time" value="08:00"></label>
        <label>يغلق<input class="fld" name="close" type="time" value="18:00"></label>
        <label class="w3">صورة المكان (JPG, PNG, WEBP, GIF, HEIC…)<input class="fld" name="image" type="file" accept="${IMG_ACCEPT}"></label>
        <fieldset class="w6 credit-box"><legend>📷 مرجع الصورة (حقوق الملكية) — إلزامي عند رفع صورة</legend>
          <label class="w3">صاحب الصورة / المصدر<input class="fld" name="image_credit" maxlength="200" placeholder="مثال: تصوير محمد — أو: ويكيميديا كومنز / اسم المصوّر"></label>
          <label class="w3">الترخيص<select class="fld" name="image_license"><option value="own">صورتي الخاصة</option><option value="cc-by">CC BY (مع ذكر المصدر)</option><option value="cc-by-sa">CC BY-SA</option><option value="cc0">CC0 / ملك عام</option><option value="permission">بإذن من صاحبها</option></select></label>
          <label class="w6">رابط المصدر (اختياري)<input class="fld" name="image_source_url" type="url" maxlength="300" placeholder="https://…" dir="ltr"></label>
          <small>لا ترفع صورًا من غوغل أو مواقع بلا إذن. الصورة تُحفظ داخل المشروع ويظهر مرجعها تحتها وفي docs/IMAGE_CREDITS.md</small>
        </fieldset>
        <label class="w6">وصف المكان<textarea class="fld" name="description" rows="2" maxlength="500" placeholder="معلومات إضافية عن المكان"></textarea></label>
        <label class="w6 chk"><input type="checkbox" name="bookable"> هذا المكان قابل للحجز</label>
        <div class="w6" style="grid-column:span 6"><button class="btn amber" type="submit">${ic('plus')} إضافة المكان إلى الخريطة</button></div>
      </form>
      <h2 style="font-family:var(--serif);margin:24px 0 12px">الأماكن الحالية (${spaces.length})</h2>
      <div class="grid">${spaces.map(s=>`<div class="pc place-admin-card">${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.name)}" class="place-thumb">${creditLine(s)}` : `<div class="place-thumb place-noimg">${ic('landmark')}</div>`}<h3>${esc(s.name)}</h3><div class="meta"><span>${esc(s.type)}</span><span>${Number(s.lat).toFixed(5)}, ${Number(s.lng).toFixed(5)}</span></div>${s.description ? `<p>${esc(s.description)}</p>` : ''}<div class="row"><button class="btn ghost sm" data-act="loc-place" data-lat="${s.lat}" data-lng="${s.lng}">عرض الإحداثيات</button><button class="btn danger sm" data-act="delete-place" data-id="${s.id}">حذف</button></div></div>`).join('')}</div>`);
  },
  dept_events() {
    const d = D(), mine = (d.events || []).filter(e => e.department === S.role).sort((a,b) => (b.date+b.start).localeCompare(a.date+a.start));
    const places = d.spaces.filter(x => x.active);
    const categoryOptions = [['general','عام'],['sport','رياضي'],['culture','ثقافي'],['academic','أكاديمي'],['health','صحي'],['administrative','خدمات جامعية']];
    return pageWrap(t('ev_add_h'), t('ev_manage_s'), `<form class="form" data-form="dept-event" enctype="multipart/form-data">
      <label class="w6">${t('ev_title')}<input class="fld" name="title" maxlength=120 required placeholder="مثال: يوم إعلامي حول المنحة الجامعية"></label>
      <label>${t('ev_category')}<select class="fld" name="category">${categoryOptions.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>
      <div class="w6 event-location-field"><b>📍 اختر الموقع الدقيق للفعالية</b><p class="sub">اضغط على الخريطة في النقطة التي ستقام فيها الفعالية. يمكنك التكبير والتحريك قبل الاختيار.</p>
        <div id="eventPickerMap" class="event-picker-map"></div>
        <input type="hidden" name="lat" id="eventLat" required><input type="hidden" name="lng" id="eventLng" required>
        <button type="button" class="btn ghost sm" data-act="pick-me" style="align-self:flex-start">📍 استخدم موقعي الحالي</button>
        <div id="eventPickStatus" class="event-pick-status">لم يتم اختيار موقع بعد — اضغط على الخريطة.</div>
        <label>اسم المكان (يمكنك تعديله)<input class="fld" name="location_name" id="eventLocationName" maxlength="120" placeholder="مثال: أمام مدخل كلية الطب"></label>
      </div>
      <label>${t('ev_date')}<input class="fld" name="date" type="date" min="${d.today}" value="${d.today}" required></label>
      <label>${t('ev_start')}<input class="fld" name="start" type="time" value="09:00" required></label>
      <label>${t('ev_end')}<input class="fld" name="end" type="time" value="12:00" required></label>
      <label class="w3">${t('ev_org')}<input class="fld" name="organizer" maxlength="100" value="${esc(t('role_'+S.role))}"></label>
      <label class="w6">${t('ev_desc')}<textarea class="fld" name="description" rows="3" maxlength="1000" required placeholder="ما الذي سيحدث؟ من يمكنه الحضور؟ هل توجد شروط؟"></textarea></label>
      <label>${t('ev_contact')}<input class="fld" name="contact" maxlength="120" placeholder="Email / téléphone"></label>
      <label class="w6">${t('ev_url')}<input class="fld" name="registration_url" type="url" maxlength="500" placeholder="https://..."></label>
      <div class="w6 ev-upload"><b>${t('ev_image')} <small>(حتى 6 صور)</small></b><label class="btn ghost sm ev-pick">📷 إضافة صور<input id="evImages" type="file" accept="${IMG_ACCEPT}" multiple hidden></label><div id="evPreviews" class="ev-previews"></div></div>
      <label class="w3">${t('ev_seats_f')}<input class="fld" name="seats" type="number" min="0" max="100000" value="0"></label>
      <div class="w6 svcform"><b>${t('svc_h')}</b><label class="chk"><input type="checkbox" name="inter_university"> ${t('inter_uni')}</label><label class="chk"><input type="checkbox" name="svc_transport"> ${t('svc_transport')}</label><label class="chk"><input type="checkbox" name="svc_accommodation"> ${t('svc_accommodation')}</label><label class="chk"><input type="checkbox" name="svc_meals"> ${t('svc_meals')}</label></div>
      <label class="w6 chk"><input type="checkbox" name="free_entry" checked> ${t('ev_free')}</label>
      <div class="msg" id="eventMsg" hidden></div><div class="w6" style="grid-column:span 6"><button class="btn amber" type="submit" ${places.length ? '' : 'disabled'}>${ic('plus')}${t('ev_publish')}</button></div>
      
    </form><h2 style="font-family:var(--serif);margin:24px 0 12px">الفعاليات المنشورة (${mine.length})</h2><div class="grid">${mine.map(e=>`${eventCard(e, false).replace('</article>', `${svcForm(e)}<button class="btn danger sm" data-act="delete-event" data-id="${e.id}">${t('ev_delete')}</button></article>`)}`).join('') || `<div class="empty">لا توجد فعاليات منشورة من جهتك بعد.</div>`}</div>${S.role === 'university_services' && (d.events || []).some(e => e.department !== S.role) ? h2(t('svc_all_h')) + `<div class="grid">${d.events.filter(e => e.department !== S.role).map(e => `<div class="pc"><h3>${esc(e.title)}</h3><div class="meta"><span>${ic('calendar')}${fmtD(e.date)}</span><span>${esc(e.organizer)}</span></div>${svcForm(e)}</div>`).join('')}</div>` : ''}`);
  },
  a_demo() { return pageWrap(t('demo_h'), t('demo_s'), `<button class="btn" data-act="reset">${ic('refresh')}${t('reset')}</button>`) },
};
/* ---------- extra features: helpers ---------- */
const getNotes = () => { try { return JSON.parse(LS.get('uv_notes_' + S.name) || '[]') } catch { return [] } };
const setNotes = n => LS.set('uv_notes_' + S.name, JSON.stringify(n.slice(0, 200)));
const h2 = s => `<h2 class="h2">${s}</h2>`;
const pillFor = (cls, txt) => `<span class="pill ${cls}">${txt}</span>`;
const EQ_CLS = { pending: 'amber', approved: '', handed: '', rejected: 'red', returned: 'gray' };
const eqPill = s => pillFor(EQ_CLS[s] || '', t('eq_' + s));
const reasonLine = a => a.status === 'rejected' && a.reason ? `<div class="warn">${ic('alert')}<span>${t('reason_lbl')}: ${esc(a.reason)}</span></div>` : '';
const bizOf = o => (D().businesses || []).find(b => b.id === o.business_id) || { name: '?', logo: '🏪', activity: '', address: '' };
const stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
const dayBox = iso => { const d = new Date(iso + 'T12:00:00'); return `<span class="cal-d"><b>${d.getDate()}</b>${d.toLocaleDateString(LOC[S.lang], { month: 'short' })}</span>` };
const empty = k => `<div class="empty">${t(k)}</div>`;
const svcBadges = e => {
  const s = e.services || {}, on = ['transport', 'accommodation', 'meals'].filter(k => s[k]);
  return (e.inter_university ? pillFor('amber', t('inter_uni')) + ' ' : '') + on.map(k => pillFor('', t('svc_' + k))).join(' ');
};
const regInfo = e => e.seats ? t('ev_seats', { n: (e.registered || []).length, t: e.seats }) : ((e.registered || []).length ? t('ev_count', { n: e.registered.length }) : '');
function regBtn(e) {
  if (S.role !== 'student') return '';
  const mine = (e.registered || []).includes(S.name), full = e.seats && (e.registered || []).length >= e.seats;
  return mine ? `<button class="btn ghost sm" data-act="ev-cancel" data-id="${e.id}">${ic('check')}${t('reg_done')}</button>`
    : `<button class="btn sm" data-act="ev-register" data-id="${e.id}" ${full ? 'disabled' : ''}>${full ? t('full') : t('reg')}</button>`;
}
function svcForm(e) {
  const s = e.services || {}, c = (k, on) => `<label class="chk"><input type="checkbox" name="${k}" ${on ? 'checked' : ''}> ${t(k === 'inter_university' ? 'inter_uni' : 'svc_' + k)}</label>`;
  return `<form class="svcform" data-form="svc" data-id="${e.id}"><b>${t('svc_h')}</b>${c('inter_university', e.inter_university)}${c('transport', s.transport)}${c('accommodation', s.accommodation)}${c('meals', s.meals)}<button class="btn ghost sm" type="submit">${t('svc_save')}</button></form>`;
}
const myReq = a => (a.requests || []).find(r => r.name === S.name);
function joinBtn(a, cls = 'btn amber') {
  const left = a.seats - a.joined.length, r = myReq(a); let txt, dis = true;
  if (a.joined.includes(S.name)) txt = ic('check') + t('joined');
  else if (a.needs_approval && r && r.status === 'pending') txt = t('req_pending');
  else if (a.needs_approval && r && r.status === 'declined') txt = t('req_declined');
  else if (left <= 0) txt = t('full');
  else { txt = a.needs_approval ? t('ask_join') : t('join'); dis = false }
  return `<button class="${cls}" data-act="join" data-id="${a.id}" ${dis ? 'disabled' : ''}>${txt}</button>`;
}
const fld = (label, input, cls = '') => `<label class="${cls}">${label}${input}</label>`;
const subBtn = (txt, icon = 'plus') => `<div class="w6" style="grid-column:span 6"><button class="btn amber" type="submit">${ic(icon)}${txt}</button></div>`;

/* ---------- extra features: pages ---------- */
Object.assign(PAGES, {
  events() {
    const d = D();
    let l = (d.events || []).filter(e => e.date >= d.today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    if (S.evSvc) l = l.filter(e => e.inter_university || Object.values(e.services || {}).some(Boolean));
    return pageWrap(t('ev_h'), t('ev_s'), `<div class="row" style="margin-bottom:14px"><button class="chip ${S.evSvc ? 'on' : ''}" data-act="ev-svc">${t('ev_f_svc')}</button></div>` +
      (l.length ? `<div class="grid">${l.map(eventCard).join('')}</div>` : empty('ev_none')));
  },
  clubs() {
    const d = D(), od = d.open_days || [], cr = d.club_requests || [];
    const odBlock = od.length ? h2(t('od_h')) + `<div class="grid" style="margin-bottom:24px">${od.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).map(o => `<div class="pc"><div class="kindline">${esc(o.club_name)}</div><h3>${esc(o.title)}</h3><div class="meta"><span>${ic('calendar')}${fmtD(o.date)}</span><span>${ic('clock')}${rng(o.start, o.end)}</span>${o.place ? `<span>${ic('pin')}${esc(o.place)}</span>` : ''}</div>${o.desc ? `<p>${esc(o.desc)}</p>` : ''}</div>`).join('')}</div>` : '';
    return pageWrap(t('clubs_h'), '', odBlock + `<div class="grid">${d.clubs.map(c => {
      const mine = acts().filter(a => a.host_raw === c.raw), mr = cr.find(r => r.club_id === c.id && r.student === S.name);
      const st = mr && mr.status === 'accepted' ? pillFor('', t('member')) : mr && mr.status === 'pending' ? pillFor('amber', t('awaiting')) : `<button class="btn sm" data-act="club-join" data-id="${c.id}">${t('join_club')}</button>`;
      return `<div class="pc"><h3>${esc(c.name)}</h3><div class="host">${esc(c.about)}</div><div>${st}</div>${mine.length ? mine.map(a => `<button class="near" data-act="sel-act" data-id="${a.id}"><span class="dot" style="background:var(--navy)">${ic(KICON[a.kind])}</span><span><b>${esc(a.title)}</b><small>${fmtD(a.date)} · ${a.start}${a.free_entry ? ' · ' + t('f_free') : ''}</small></span></button>`).join('') : `<div class="host">${t('no_ev')}</div>`}</div>`;
    }).join('')}</div>`);
  },
  res() {
    const d = D(), offers = (d.offers || []).filter(o => o.live).sort((a, b) => (b.featured | 0) - (a.featured | 0));
    const card = o => { const b = bizOf(o); return `<div class="pc offer ${o.featured ? 'feat' : ''}"><div class="offer-top"><span class="logo">${esc(b.logo)}</span><span><b>${esc(b.name)}</b><small>${esc(b.activity)}${b.address ? ' · ' + esc(b.address) : ''}</small></span>${o.featured ? pillFor('amber', t('sponsored')) : ''}</div><h3>${esc(o.title)}</h3><div class="pct">${t('off', { p: o.percent })}</div><div class="host">${t('valid_until', { d: fmtD(o.end) })}</div><div class="row"><button class="btn amber sm" data-act="qr" data-id="${o.id}">${ic('qr')}${t('get_qr')}</button></div></div>` };
    return pageWrap(t('res_h'), t('res_note2'), h2(t('offers_h')) + (offers.length ? `<div class="grid" style="margin-bottom:24px">${offers.map(card).join('')}</div>` : empty('offers_none')) +
      h2(t('gear_h')) + `<p class="sub" style="margin-top:-6px">${t('gear_s')}</p><div class="grid">${d.gear.map(g => `<div class="pc"><h3>${esc(g.name)}</h3><div class="meta"><span>${ic('pin')}${esc(g.place)}</span><span>${t('avail')}: ${g.qty}</span></div></div>`).join('')}</div>`);
  },
  me() {
    const d = D(), j = d.activities.filter(a => a.joined.includes(S.name)), l = d.activities.filter(a => a.host_type === 'student' && a.host_raw === S.name);
    const asked = d.activities.filter(a => !a.joined.includes(S.name) && (a.requests || []).some(r => r.name === S.name));
    const notes = getNotes();
    const cal = [
      ...j.filter(a => a.status === 'approved' && a.upcoming).map(a => ({ date: a.date, start: a.start, end: a.end, title: a.title, sub: a.space_name, icon: KICON[a.kind] })),
      ...(d.events || []).filter(e => (e.registered || []).includes(S.name) && e.date >= d.today).map(e => ({ date: e.date, start: e.start, end: e.end, title: e.title, sub: e.space_name, icon: 'calendar' })),
      ...notes.filter(n => n.date && n.date >= d.today).map(n => ({ date: n.date, start: '', end: '', title: n.text, sub: '', icon: 'book' })),
    ].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const inbox = l.filter(a => a.status === 'approved').flatMap(a => (a.requests || []).filter(r => r.status === 'pending').map(r => ({ a, r })));
    const mc = (d.club_requests || []).filter(r => r.student === S.name);
    const li = (a, st) => `<div class="pc">${evImgs(a).length ? evGallery(a) : ''}<h3>${esc(a.title)}</h3>${metaLine(a)}${st ? `<div>${statusPill(a.status)}</div>${reasonLine(a)}` : ''}</div>`;
    return pageWrap(t('me_h', { name: esc(S.name) }), '',
      h2(t('cal_h')) + (cal.length ? `<div class="cal">${cal.map(c => `<div class="cal-row">${dayBox(c.date)}${ic(c.icon)}<span><b>${esc(c.title)}</b><small>${c.start ? rng(c.start, c.end) : ''}${c.sub ? ' · ' + esc(c.sub) : ''}</small></span></div>`).join('')}</div>` : empty('cal_none')) +
      h2(t('inbox_h')) + (inbox.length ? `<div class="grid">${inbox.map(({ a, r }) => `<div class="pc"><h3>${esc(r.name)}</h3><div class="host">${esc(a.title)} · ${fmtD(a.date)} ${a.start}</div><div class="row"><button class="btn sm" data-act="resp" data-id="${a.id}" data-student="${esc(r.name)}" data-ok="1">${t('accept')}</button><button class="btn danger sm" data-act="resp" data-id="${a.id}" data-student="${esc(r.name)}" data-ok="0">${t('decline')}</button></div></div>`).join('')}</div>` : empty('inbox_none')) +
      (asked.length ? h2(t('asked_h')) + `<div class="grid">${asked.map(a => `<div class="pc"><h3>${esc(a.title)}</h3>${metaLine(a)}<div>${pillFor(myReq(a).status === 'pending' ? 'amber' : 'red', t(myReq(a).status === 'pending' ? 'req_pending' : 'req_declined'))}</div></div>`).join('')}</div>` : '') +
      (mc.length ? h2(t('my_clubs_h')) + `<div class="grid">${mc.map(r => { const c = d.clubs.find(x => x.id === r.club_id); return `<div class="pc"><h3>${esc(c ? c.name : '?')}</h3><div>${r.status === 'accepted' ? pillFor('', t('member')) : r.status === 'pending' ? pillFor('amber', t('awaiting')) : pillFor('red', t('req_declined'))}</div></div>` }).join('')}</div>` : '') +
      h2(t('me_j')) + (j.length ? `<div class="grid">${j.map(a => li(a)).join('')}</div>` : empty('no_j')) +
      h2(t('me_l')) + (l.length ? `<div class="grid">${l.map(a => li(a, 1)).join('')}</div>` : empty('no_l')) +
      h2(t('notes_h')) + `<form class="notef" data-form="note"><input class="fld" name="text" maxlength="300" placeholder="${esc(t('note_ph'))}" required><input class="fld" type="date" name="date" min="${d.today}" aria-label="${esc(t('f_date'))}"><button class="btn amber" type="submit">${t('note_add')}</button></form><p class="sub">${t('note_local')}</p>` +
      (notes.length ? `<div class="grid">${notes.map(n => `<div class="pc note"><div>${esc(n.text)}</div><div class="row">${n.date ? `<span class="meta"><span>${ic('calendar')}${fmtD(n.date)}</span></span>` : ''}<button class="btn danger sm" data-act="note-del" data-id="${n.id}">${t('del')}</button></div></div>`).join('')}</div>` : empty('notes_none')));
  },
  mine() {
    const m = D().activities.filter(a => a.host_raw === clubObj().raw).sort((a, b) => b.date.localeCompare(a.date));
    return pageWrap(t('n_mine'), '', m.length ? `<div class="grid">${m.map(a => `<div class="pc">${evImgs(a).length ? evGallery(a) : ''}<h3>${esc(a.title)}</h3>${metaLine(a)}<div>${statusPill(a.status)}</div>${reasonLine(a)}</div>`).join('')}</div>` : `<div class="empty">${t('mine_none')}</div>`);
  },
  c_equip() {
    const d = D(), mine = (d.equipment_requests || []).filter(r => r.club_id === S.clubId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return pageWrap(t('eq_h'), t('eq_s'), `<form class="form" data-form="eq">
      ${fld(t('eq_item'), `<select class="fld" name="gear_id">${d.gear.map(g => `<option value="${g.id}">${esc(g.name)} (${g.qty})</option>`).join('')}</select>`, 'w3')}
      ${fld(t('eq_qty'), `<input class="fld" type="number" name="qty" min="1" max="100" value="1" required>`)}
      ${fld(t('f_date'), `<input class="fld" type="date" name="date" min="${d.today}" value="${d.today}" required>`)}
      ${fld(t('eq_note'), `<input class="fld" name="note" maxlength="160">`, 'w6')}${subBtn(t('eq_send'), 'package')}</form>` +
      h2(t('eq_mine')) + (mine.length ? `<div class="grid">${mine.map(r => `<div class="pc"><h3>${esc(r.gear_name)} × ${r.qty}</h3><div class="meta"><span>${ic('calendar')}${fmtD(r.date)}</span></div>${r.note ? `<div class="host">${esc(r.note)}</div>` : ''}<div>${eqPill(r.status)}</div>${r.status === 'rejected' && r.reason ? `<div class="warn">${ic('alert')}<span>${t('reason_lbl')}: ${esc(r.reason)}</span></div>` : ''}</div>`).join('')}</div>` : empty('eq_none')));
  },
  c_days() {
    const d = D(), cid = S.clubId, od = (d.open_days || []).filter(o => o.club_id === cid), cr = (d.club_requests || []).filter(r => r.club_id === cid);
    const pend = cr.filter(r => r.status === 'pending'), mem = cr.filter(r => r.status === 'accepted');
    const regs = d.activities.filter(a => a.host_raw === clubObj().raw && a.status === 'approved');
    return pageWrap(t('n_c_days'), '', h2(t('od_add_h')) + `<form class="form" data-form="openday">
      ${fld(t('od_title'), `<input class="fld" name="title" maxlength="100" required>`, 'w6')}
      ${fld(t('f_date'), `<input class="fld" type="date" name="date" min="${d.today}" value="${d.today}" required>`)}
      ${fld(t('f_from'), `<input class="fld" type="time" name="start" value="10:00" required>`)}${fld(t('f_to'), `<input class="fld" type="time" name="end" value="13:00" required>`)}
      ${fld(t('od_place'), `<input class="fld" name="place" maxlength="100">`, 'w6')}${fld(t('f_desc'), `<textarea class="fld" name="desc" rows="2" maxlength="300"></textarea>`, 'w6')}${subBtn(t('od_publish'), 'calendar')}</form>` +
      h2(t('od_mine')) + (od.length ? `<div class="grid">${od.map(o => `<div class="pc"><h3>${esc(o.title)}</h3><div class="meta"><span>${ic('calendar')}${fmtD(o.date)}</span><span>${ic('clock')}${rng(o.start, o.end)}</span>${o.place ? `<span>${ic('pin')}${esc(o.place)}</span>` : ''}</div><div class="row"><button class="btn danger sm" data-act="od-del" data-id="${o.id}">${t('del')}</button></div></div>`).join('')}</div>` : empty('none_yet')) +
      h2(t('mem_req_h')) + (pend.length ? `<div class="grid">${pend.map(r => `<div class="pc"><h3>${esc(r.student)}</h3><div class="row"><button class="btn sm" data-act="club-resp" data-id="${r.id}" data-ok="1">${t('accept')}</button><button class="btn danger sm" data-act="club-resp" data-id="${r.id}" data-ok="0">${t('decline')}</button></div></div>`).join('')}</div>` : empty('none_yet')) +
      h2(`${t('mem_h')} (${mem.length})`) + (mem.length ? `<div class="chipsrow">${mem.map(r => pillFor('', esc(r.student))).join('')}</div>` : empty('none_yet')) +
      h2(t('regs_h')) + (regs.length ? `<div class="grid">${regs.map(a => `<div class="pc"><h3>${esc(a.title)}</h3>${metaLine(a)}<div class="chipsrow">${a.joined.length ? a.joined.map(n => pillFor('gray', esc(n))).join('') : `<span class="host">${t('none_yet')}</span>`}</div></div>`).join('')}</div>` : empty('none_yet')));
  },
  c_sponsor() {
    const d = D(), mine = (d.sponsor_requests || []).filter(r => r.club_id === S.clubId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const cls = { open: 'amber', matched: '', closed: 'gray' };
    return pageWrap(t('sp_h'), t('sp_s'), `<form class="form" data-form="sponsor">
      ${fld(t('sp_title'), `<input class="fld" name="title" maxlength="100" required>`, 'w4')}${fld(t('sp_amount'), `<input class="fld" type="number" name="amount" min="0" step="1000" value="0">`)}
      ${fld(t('sp_need'), `<textarea class="fld" name="need" rows="2" maxlength="300"></textarea>`, 'w6')}${subBtn(t('sp_send'), 'coin')}</form>` +
      h2(t('sp_mine')) + (mine.length ? `<div class="grid">${mine.map(r => `<div class="pc"><h3>${esc(r.title)}</h3>${r.need ? `<div class="host">${esc(r.need)}</div>` : ''}<div class="meta"><span>${ic('coin')}${r.amount} ${t('cur')}</span></div><div>${pillFor(cls[r.status], t('sps_' + r.status))}</div>${r.status === 'matched' ? `<div class="okline">${ic('check')} ${t('sp_with')}: ${esc(r.business_name)} · ${t('sp_deal')}: ${r.deal_amount} ${t('cur')}</div>` : ''}</div>`).join('')}</div>` : empty('none_yet')));
  },
  a_equip() {
    const d = D(), rs = (d.equipment_requests || []).slice().sort((a, b) => ['pending', 'approved', 'handed', 'rejected', 'returned'].indexOf(a.status) - ['pending', 'approved', 'handed', 'rejected', 'returned'].indexOf(b.status) || a.date.localeCompare(b.date));
    const btns = r => r.status === 'pending' ? `<button class="btn sm" data-act="eq-act" data-a="approve" data-id="${r.id}">${t('approve')}</button><button class="btn danger sm" data-act="eq-act" data-a="reject" data-id="${r.id}">${t('reject')}</button>`
      : r.status === 'approved' ? `<button class="btn sm" data-act="eq-act" data-a="handover" data-id="${r.id}">${t('handover')}</button>` : r.status === 'handed' ? `<button class="btn ghost sm" data-act="eq-act" data-a="return" data-id="${r.id}">${t('mark_ret')}</button>` : '';
    return pageWrap(t('a_eq_h'), '', h2(t('stock')) + `<div class="stats">${d.gear.map(g => stat(g.qty, esc(g.name))).join('')}</div>` +
      (rs.length ? `<div class="grid">${rs.map(r => `<div class="pc"><div class="kindline">${esc(r.club_name)}</div><h3>${esc(r.gear_name)} × ${r.qty}</h3><div class="meta"><span>${ic('calendar')}${fmtD(r.date)}</span></div>${r.note ? `<div class="host">${esc(r.note)}</div>` : ''}<div>${eqPill(r.status)}</div>${r.reason ? `<div class="warn">${ic('alert')}<span>${esc(r.reason)}</span></div>` : ''}<div class="row">${btns(r)}</div></div>`).join('')}</div>` : empty('eq_none')));
  },
  a_stats() {
    const s = D().stats || {}, rooms = (s.rooms || []).map(r => ({ ...r, sp: spById(r.id) })).filter(r => r.sp);
    return pageWrap(t('st_h'), '', `<div class="stats">${stat(s.activities + s.events, t('st_events'))}${stat(s.participants, t('st_part'))}${stat(s.usage_pct + '%', t('st_usage'))}${stat(s.pending, t('st_pending'))}${stat(s.eq_pending, t('st_eq'))}</div>` +
      h2(t('st_usage')) + `<div class="bars">${rooms.map(r => `<div class="bar"><span>${esc(r.sp.name)}</span><i><u style="width:${Math.max(r.pct, 2)}%"></u></i><b>${r.pct}%</b></div>`).join('')}</div>`);
  },
  dev_biz() {
    const d = D(), O = S.dev && S.dev.ok ? S.dev : null, today = d.today, end = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
    const state = o => !o.active ? pillFor('gray', t('paused')) : o.live ? pillFor('', t('live')) : pillFor('red', t('expired'));
    return pageWrap(t('n_dev_biz'), '', `<div class="two">
      <div><h2 class="h2" style="margin-top:0">${t('biz_add_h')}</h2><form class="form" data-form="biz">
        ${fld(t('biz_name'), `<input class="fld" name="name" maxlength="80" required>`, 'w4')}${fld(t('biz_logo'), `<input class="fld" name="logo" maxlength="4" placeholder="🏪">`)}
        ${fld(t('biz_activity'), `<input class="fld" name="activity" maxlength="60">`, 'w3')}${fld(t('biz_address'), `<input class="fld" name="address" maxlength="120">`, 'w3')}${subBtn(t('offer_create'))}</form></div>
      <div><h2 class="h2" style="margin-top:0">${t('offer_add_h')}</h2><form class="form" data-form="offer">
        ${fld(t('offer_biz'), `<select class="fld" name="business_id" required>${(d.businesses || []).map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select>`, 'w4')}${fld(t('offer_pct'), `<input class="fld" type="number" name="percent" min="1" max="90" value="20" required>`)}
        ${fld(t('offer_title'), `<input class="fld" name="title" maxlength="100" required>`, 'w6')}
        ${fld(t('offer_start'), `<input class="fld" type="date" name="start" value="${today}" required>`)}${fld(t('offer_end'), `<input class="fld" type="date" name="end" value="${end}" required>`)}${fld(t('offer_fee'), `<input class="fld" type="number" name="ad_fee" min="0" step="500" value="0">`)}
        <label class="w6 chk"><input type="checkbox" name="featured"> ${t('offer_feat')}</label>${subBtn(t('offer_create'))}</form></div></div>` +
      h2(t('verify_h')) + `<p class="sub" style="margin-top:-6px">${t('verify_s')}</p><form class="notef" data-form="redeem"><input class="fld" name="token" maxlength="30" placeholder="A1B2C3D4E5" required style="text-transform:uppercase"><button class="btn amber" type="submit">${ic('qr')}${t('verify_btn')}</button></form>` +
      h2(t('biz_list_h')) + ((d.businesses || []).length ? `<div class="grid">${d.businesses.map(b => { const os = (d.offers || []).filter(o => o.business_id === b.id); return `<div class="pc"><div class="offer-top"><span class="logo">${esc(b.logo)}</span><span><b>${esc(b.name)}</b><small>${esc(b.activity)}${b.address ? ' · ' + esc(b.address) : ''}</small></span></div>
        ${os.map(o => `<div class="orow"><span><b>${esc(o.title)}</b> · ${o.percent}%${o.featured ? ' · ' + pillFor('amber', t('sponsored')) : ''}<small>${fmtD(o.start)} → ${fmtD(o.end)}</small></span>${state(o)}<button class="btn ghost sm" data-act="offer-toggle" data-id="${o.id}" data-on="${o.active ? 0 : 1}">${o.active ? t('pause') : t('resume')}</button><button class="btn danger sm" data-act="offer-del" data-id="${o.id}">${t('del')}</button></div>`).join('')}
        <div class="row"><button class="btn danger sm" data-act="biz-del" data-id="${b.id}">${t('del')}</button></div></div>` }).join('')}</div>` : empty('biz_none')) +
      h2(t('redeem_h')) + (O ? (O.redemptions.length ? `<div class="tw"><table class="tb"><thead><tr>${['r_student', 'r_offer', 'r_uses', 'r_last'].map(k => `<th>${t(k)}</th>`).join('')}</tr></thead><tbody>${O.redemptions.map(r => `<tr><td>${esc(r.student)}</td><td>${esc(r.business)} · ${esc(r.offer)}</td><td>${r.uses}</td><td>${esc((r.last || '').replace('T', ' '))}</td></tr>`).join('')}</tbody></table></div>` : empty('none_yet')) : empty('dev_need')));
  },
  dev_sponsor() {
    const d = D(), O = S.dev && S.dev.ok ? S.dev : null, biz = d.businesses || [], cls = { open: 'amber', matched: '', closed: 'gray' };
    if (!O) return pageWrap(t('n_dev_sponsor'), '', empty('dev_need'));
    return pageWrap(t('spb_h'), '', O.sponsors.length ? `<div class="grid">${O.sponsors.map(r => `<div class="pc"><div class="kindline">${esc(r.club_name)}</div><h3>${esc(r.title)}</h3>${r.need ? `<div class="host">${esc(r.need)}</div>` : ''}<div class="meta"><span>${ic('coin')}${r.amount} ${t('cur')}</span></div><div>${pillFor(cls[r.status], t('sps_' + r.status))}</div>
      ${r.status === 'matched' ? `<div class="okline">${ic('check')} ${esc(r.business_name)} · ${t('sp_deal')}: ${r.deal_amount} ${t('cur')} · ${t('commission')}: ${r.commission} ${t('cur')} (${r.commission_pct}%)</div>` : ''}
      ${r.status === 'open' ? `<form class="matchf" data-form="match" data-id="${r.id}"><select class="fld" name="business_id" required>${biz.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select><input class="fld" type="number" name="deal_amount" min="0" step="1000" value="${r.amount}" aria-label="${esc(t('sp_deal'))}" required><input class="fld" type="number" name="commission_pct" min="0" max="100" step="0.5" value="${O.commission_default}" aria-label="${esc(t('commission_pct'))}"><button class="btn amber sm" type="submit">${t('match_btn')}</button></form>` : ''}
      ${r.status !== 'closed' ? `<div class="row"><button class="btn ghost sm" data-act="sp-close" data-id="${r.id}">${t('close_btn')}</button></div>` : ''}</div>`).join('')}</div>` : empty('spb_none'));
  },
  dev_mod() {
    const d = D(), acts = d.activities.slice().sort((a, b) => b.date.localeCompare(a.date)), evs = (d.events || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    return pageWrap(t('mod_h'), t('mod_s'), h2(t('list_h')) + `<div class="tw"><table class="tb"><thead><tr><th>${t('th_act')}</th><th>${t('th_host')}</th><th>${t('th_date')}</th><th></th><th></th></tr></thead><tbody>${acts.map(a => `<tr><td><b>${esc(a.title)}</b></td><td>${esc(a.host)}</td><td>${fmtD(a.date)}</td><td>${statusPill(a.status)}</td><td><button class="btn danger sm" data-act="mod-del" data-kind="activity" data-id="${a.id}">${t('del')}</button></td></tr>`).join('')}</tbody></table></div>` +
      h2(t('ev_h')) + (evs.length ? `<div class="tw"><table class="tb"><thead><tr><th>${t('th_act')}</th><th>${t('th_host')}</th><th>${t('th_date')}</th><th></th></tr></thead><tbody>${evs.map(e => `<tr><td><b>${esc(e.title)}</b></td><td>${esc(e.organizer)}</td><td>${fmtD(e.date)}</td><td><button class="btn danger sm" data-act="mod-del" data-kind="event" data-id="${e.id}">${t('del')}</button></td></tr>`).join('')}</tbody></table></div>` : empty('ev_none')));
  },
  dev_stats() {
    const O = S.dev && S.dev.ok ? S.dev : null; if (!O) return pageWrap(t('n_dev_stats'), '', empty('dev_need'));
    const s = O.stats, n = v => Number(v).toLocaleString(LOC[S.lang]);
    return pageWrap(t('n_dev_stats'), '', `<div class="stats">${stat(s.students, t('ps_students'))}${stat(s.businesses, t('ps_biz'))}${stat(s.offers_live, t('ps_offers'))}${stat(s.ads_live, t('ps_ads'))}${stat(s.qr_issued, t('ps_qr'))}${stat(s.redemptions, t('ps_red'))}${stat(s.activities + s.events, t('ps_events'))}${stat(s.sponsor_open, t('ps_sp_open'))}${stat(s.sponsor_matched, t('ps_sp_matched'))}${stat(n(s.commission), t('ps_comm'))}${stat(n(s.ad_revenue), t('ps_ad'))}</div>`);
  },
});
function renderPage() { const el = $('#page'); if (['req', 'launch'].includes(S.view)) evFiles = []; if (isMapView() || !S.role) { el.innerHTML = ''; return } el.innerHTML = PAGES[S.view] ? PAGES[S.view]() : ''; if (S.view === 'dept_events') setTimeout(initEventPicker, 0) }

/* ---------- chat ---------- */
function chatHTML(role) {
  const h = S.chat[role], greet = { who: 'bot', text: t(role === 'student' ? 'greet_s' : 'greet_c') };
  const body = [greet, ...h].map(m => {
    if (m.typing) return `<div class="b bot typing">…</div>`;
    let x = `<div class="b ${m.who}">${esc(m.text)}</div>`;
    (m.event_ids || []).forEach(id => { const e = (D().events || []).find(v => v.id === id); if (e) x += `<div class="mc">${evGallery(e, true)}<b>${esc(e.title)}</b><div class="meta"><span>${ic('pin')}${esc(e.space_name)}</span><span>${ic('calendar')}${fmtD(e.date)}</span><span>${ic('clock')}${e.start}</span></div>${e.description ? `<p>${esc(e.description)}</p>` : ''}<div class="row"><button class="btn ghost sm" data-act="loc-event" data-id="${e.id}">${ic('pin')}${t('show_map')}</button>${dirBtn(e.lat, e.lng)}</div></div>` });
    (m.place_ids || []).forEach(id => { const p = (D().spaces || []).find(v => v.id === id); if (p) x += `<div class="mc"><b>${esc(p.name)}</b><div class="meta"><span>${ic('pin')}${esc(p.type)}</span><span>${ic('clock')}${p.open}–${p.close}</span></div>${p.description ? `<p>${esc(p.description)}</p>` : ''}<div class="row"><button class="btn ghost sm" data-act="loc-space" data-id="${p.id}">${ic('pin')}${t('show_map')}</button>${dirBtn(p.lat, p.lng)}</div></div>` });
    (m.ids || []).forEach(id => { const a = actById(id); if (a) { const left = a.seats - a.joined.length, mine = a.joined.includes(S.name);
      x += `<div class="mc"><b>${esc(a.title)}</b><div class="meta"><span>${ic('pin')}${esc(a.space_name)}</span><span>${ic('clock')}${fmtD(a.date)} ${a.start}</span><span>${ic('coin')}${price(a.price)}</span></div>
      <div class="row"><button class="btn ghost sm" data-act="sel-act" data-id="${a.id}">${ic('pin')}${t('show_map')}</button>${joinBtn(a, 'btn sm')}</div></div>` } });
    if (m.draft) { const d = m.draft;
      x += `<div class="mc"><div class="kindline">${t('draft_h')}</div><b>${esc(d.title)}</b><div class="meta"><span>${ic('pin')}${esc(d.space_name || '—')}</span><span>${ic('calendar')}${fmtD(d.date)}</span><span>${ic('clock')}${rng(d.start, d.end)}</span><span>${ic('users')}${d.expected}</span></div>
      <div class="row"><button class="btn amber sm" data-act="draft-send" data-i="${h.indexOf(m)}" ${d.space_id ? '' : 'disabled'}>${t('send_now')}</button><button class="btn ghost sm" data-act="draft-edit" data-i="${h.indexOf(m)}">${t('edit')}</button></div></div>` }
    return x;
  }).join('');
  return body;
}
function renderChat() {
  const el = $('#chat'), fab = $('#chatfab'), role = S.role;
  const show = role === 'student' || role === 'club';
  el.hidden = !(show && S.chatOpen); $('#app').classList.toggle('chat-on', !el.hidden); fab.hidden = !(show && !S.chatOpen); fab.innerHTML = ic('chat'); fab.setAttribute('aria-label', t('open_chat'));
  if (el.hidden) return;
  const sugs = SUGS[role][LI[S.lang]], keep = $('#chIn') ? $('#chIn').value : '';
  el.innerHTML = `<div class="ch-head"><span class="ch-av">${ic('sparkle')}</span><div><b>${t(role === 'student' ? 'guide' : 'guide_c')}</b><small>${t('guide_sub')} · ${D().ai === 'gemini' ? t('ai_g') : t('ai_f')}</small></div>
    <div class="ib"><button data-act="chat-new" title="${esc(t('ch_new'))}" aria-label="${esc(t('ch_new'))}">${ic('refresh')}</button><button data-act="chat-close" aria-label="${esc(t('close'))}">${ic('x')}</button></div></div>
    <div class="sugs">${sugs.map(s => `<button class="sug" data-act="sug" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <div class="msgs" id="msgs">${chatHTML(role)}</div>
    <form class="ch-in" data-form="chat"><button type="button" class="rb" id="micBtn" data-act="mic" aria-label="${esc(t('mic'))}">${ic('mic')}</button><input id="chIn" autocomplete="off" placeholder="${esc(t('ch_ph'))}" value="${esc(keep)}"><button class="rb go" type="submit" aria-label="send">${ic('send')}</button></form>`;
  const m = $('#msgs'); m.scrollTop = m.scrollHeight;
}
function focusOnMap(kind, id) {
  S.role = 'student'; S.view = 'map'; if (innerWidth <= 900) S.chatOpen = false; renderAll();
  let lat, lng, test;
  if (kind === 'event') { const e = (D().events || []).find(x => x.id === id); if (!e) return; lat = e.lat; lng = e.lng; test = m => m._eventId === id }
  else { const p = (D().spaces || []).find(x => x.id === id); if (!p) return; lat = p.lat; lng = p.lng; test = m => m._spaceId === id }
  flyTo(lat, lng);
  setTimeout(() => { const mk = layer && layer.getLayers().find(test); mk && mk.openPopup() }, 700);
}
async function sendChat(q) {
  q = q.trim(); if (!q || S.busy) return; const role = S.role, h = S.chat[role];
  const history = h.filter(m => m.text && !m.typing).slice(-6).map(m => ({ who: m.who, text: m.text }));
  h.push({ who: 'me', text: q }); h.push({ typing: true }); S.busy = true; if ($('#chIn')) $('#chIn').value = ''; renderChat();
  let r;
  try { r = await api('chat', { role, q, club_id: S.clubId, history }) } catch { r = null }
  h.pop(); S.busy = false;
  if (!r || !r.ok) h.push({ who: 'bot', text: (r && r.message) || t('err_net') });
  else if (role === 'student') {
    h.push({ who: 'bot', text: r.message, ids: r.ids, event_ids: r.event_ids, place_ids: r.place_ids });
    renderChat();
    if (r.event_ids && r.event_ids[0]) focusOnMap('event', r.event_ids[0]);
    else if (r.ids && r.ids[0]) pickAct(r.ids[0], true);
    else if (r.place_ids && r.place_ids[0]) focusOnMap('space', r.place_ids[0]);
    return;
  }
  else h.push({ who: 'bot', text: r.message, draft: r.draft });
  renderChat();
}
let rec;
function mic() {
  const SRc = window.SpeechRecognition || window.webkitSpeechRecognition; const b = $('#micBtn');
  if (!SRc) return toast('Speech input is not supported in this browser.', true);
  if (rec) { rec.stop(); return }
  rec = new SRc(); rec.lang = SR[S.lang]; rec.interimResults = false; b.classList.add('rec');
  rec.onresult = e => { $('#chIn').value = e.results[0][0].transcript };
  rec.onend = () => { rec = null; const b2 = $('#micBtn'); b2 && b2.classList.remove('rec'); const v = $('#chIn') && $('#chIn').value; if (v) sendChat(v) };
  rec.onerror = () => { rec = null }; rec.start();
}

/* ---------- actions ---------- */
function applyView() {
  const mv = isMapView(), admin = S.role === 'admin';
  $('#map').hidden = !mv; $('#mapui').hidden = !mv; $('#page').hidden = mv;
  if (mv && map) setTimeout(() => map.invalidateSize(), 50);
  $('#chat').style.display = ''; renderChat();
}
function renderAll() {
  if (!S.role) { renderLanding(); return }
  if (S.role === 'student' && S.view === 'map') { const l = filtered(); if (!S.sel || !l.some(a => a.id === S.sel)) S.sel = l[0] ? l[0].id : null }
  renderSide(); renderTopbar(); renderCard(); renderPage(); applyView(); renderMarkers(); $('#langsw').innerHTML = langHTML();
}
async function refresh() {
  S.data = await api('state?lang=' + S.lang);
  if (S.role === 'developer') { try { S.dev = await fetch('/api/dev/overview?lang=' + S.lang, { headers: { 'X-Dev-Key': S.devKey } }).then(x => x.json()) } catch { S.dev = null } }
  renderAll();
}
function go(v) { S.view = v; S.chatOpen = S.chatOpen; renderAll(); if (isMapView() && S.role === 'student' && S.sel) { const a = actById(S.sel); a && flyTo(a.lat, a.lng) } const p = $('#page'); if (p) p.scrollTop = 0 }
function pickAct(id, fromChat) {
  const a = actById(id); if (!a) return;
  S.f = { q: '', kinds: new Set(), free: false, today: false }; S.sel = id; S.view = 'map';
  if (innerWidth <= 900 && fromChat !== true) S.chatOpen = false;
  renderAll(); flyTo(a.lat, a.lng);
}
async function doJoin(id) { const r = await api('join', { id, name: S.name }); toast(r.msg, !r.ok); await refresh() }
async function submitRequest(form) {
  const f = new FormData(form), fd = new FormData();
  ['title', 'kind', 'space_id', 'date', 'start', 'end', 'seats', 'desc'].forEach(k => fd.append(k, f.get(k) ?? ''));
  fd.append('price', +f.get('price') || 0);
  if (S.role === 'club') { fd.append('host_type', 'club'); fd.append('club_id', S.clubId) }
  else { fd.append('host_type', 'student'); fd.append('host_name', S.name); fd.append('free_entry', form.elements.free_entry.checked ? 'true' : 'false') }
  evFiles.forEach(x => fd.append('images', x, x.name));
  const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
  let r; const box = $('#formMsg');
  try { r = await fetch('/api/request?lang=' + S.lang, { method: 'POST', body: fd }).then(x => x.json()) } catch { r = { ok: false, msg: t('err_net') } }
  btn.disabled = false;
  if (!r.ok) { box.hidden = false; box.className = 'msg'; box.textContent = r.msg; return }
  S.draft = null; evFiles = []; toast(r.msg); await refresh(); go(S.role === 'club' ? 'mine' : 'me');
}
let eventPicker, eventPickerMarker, evFiles = [];
const distM = (a, b, c, d) => { const R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r * Math.cos((a + c) / 2 * r); return R * Math.hypot(x, y) };
function setEventPoint(lat, lng, fromDrag) {
  $('#eventLat').value = lat.toFixed(7); $('#eventLng').value = lng.toFixed(7);
  const near = D().spaces.filter(x => x.active).map(x => [x, distM(lat, lng, x.lat, x.lng)]).sort((a, b) => a[1] - b[1])[0];
  const nameEl = $('#eventLocationName');
  const auto = near && near[1] <= 35 ? near[0].name : '';
  if (!nameEl.value || nameEl.dataset.auto === '1') { nameEl.value = auto; nameEl.dataset.auto = '1' }
  $('#eventPickStatus').textContent = `✅ تم تحديد الموقع الدقيق (${lat.toFixed(6)}, ${lng.toFixed(6)})${near && near[1] > 35 ? ` · أقرب مكان معروف: ${near[0].name} (~${Math.round(near[1])} م)` : ''}`;
  if (eventPickerMarker) eventPickerMarker.setLatLng([lat, lng]);
  else {
    eventPickerMarker = L.marker([lat, lng], { draggable: true }).addTo(eventPicker);
    eventPickerMarker.on('dragend', () => { const p = eventPickerMarker.getLatLng(); setEventPoint(p.lat, p.lng, true) });
  }
}
function initEventPicker() {
  const el = $('#eventPickerMap'); if (!el || !window.L) return;
  if (eventPicker) { eventPicker.remove(); eventPicker = null; eventPickerMarker = null }
  evFiles = [];
  eventPicker = L.map(el, { zoomControl: true }).setView(D().center, 17);
  addTiles(eventPicker, el);
  D().spaces.filter(x => x.active).forEach(x => L.circleMarker([x.lat, x.lng], { radius: 5, color: '#14283A', fillColor: '#fff', fillOpacity: 1 }).addTo(eventPicker).bindTooltip(x.name));
  eventPicker.on('click', e => setEventPoint(e.latlng.lat, e.latlng.lng));
  $('#eventLocationName').addEventListener('input', ev => { ev.target.dataset.auto = '0' });
  setTimeout(() => eventPicker && eventPicker.invalidateSize(), 150);
}

/* image upload. The browser only pre-shrinks what it can decode (so phone photos stay small);
   anything else (HEIC on Chrome/Firefox, TIFF, AVIF...) is sent untouched and the server validates + converts it. */
const IMG_ACCEPT = 'image/*,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.avif,.bmp,.tif,.tiff';
const IMG_MAX_BYTES = 12 * 1024 * 1024;
const IMG_EXT = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp|tiff?)$/i;
const looksLikeImage = f => !f.type || /^image\//i.test(f.type) || IMG_EXT.test(f.name || '');   // empty MIME (common for HEIC on Windows) is allowed: the server decides
const IMG_BAD = 'الملف ليس صورة صالحة (المسموح: JPG, PNG, WEBP, GIF, HEIC, AVIF, BMP, TIFF).';
/* -> { file, url } | { error } ; `url` is '' when the browser cannot preview the format */
async function prepareImage(file, max = 1600, quality = .85) {
  if (!file || !looksLikeImage(file)) return { error: IMG_BAD };
  if (file.size > IMG_MAX_BYTES) return { error: 'حجم الصورة يتجاوز 12 ميغابايت.' };
  const orig = URL.createObjectURL(file);
  if (/gif$/i.test(file.type)) return { file, url: orig };                    // keep animation, server handles it
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = orig });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    if (k === 1 && file.size <= 1.5 * 1024 * 1024) return { file, url: orig };  // already small: untouched (keeps PNG transparency)
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return { file, url: orig };
    URL.revokeObjectURL(orig);
    const out = new File([blob], (file.name || 'photo').replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
    return { file: out, url: URL.createObjectURL(out) };
  } catch {                                                                      // undecodable here
    URL.revokeObjectURL(orig);
    if (/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) return { error: IMG_BAD };   // claims a web format but is corrupt
    return { file, url: '' }                                                     // HEIC/TIFF/AVIF...: the server converts it
  }
}
function renderEvPreviews() {
  const box = $('#evPreviews'); if (!box) return;
  box.innerHTML = evFiles.map((f, i) => `<div class="ev-prev">${f._url ? `<img src="${f._url}" alt="">` : `<span class="ev-noprev" title="${esc(f.name)}">🖼<small>${esc((f.name.split('.').pop() || '').slice(0, 5).toUpperCase())}</small></span>`}<button type="button" data-act="ev-img-del" data-i="${i}" aria-label="حذف">×</button></div>`).join('');
}
async function addEvImages(files) {
  for (const f of [...files]) {
    if (evFiles.length >= 6) { toast('الحد الأقصى 6 صور.', true); break }
    const r = await prepareImage(f); if (r.error) { toast(`${f.name}: ${r.error}`, true); continue }
    r.file._url = r.url; evFiles.push(r.file);
  }
  renderEvPreviews();
}

async function submitDepartmentEvent(form) {
  const fd = new FormData(form);
  if (!fd.get('lat') || !fd.get('lng')) { toast('اختر موقع الفعالية بالضغط على الخريطة أولاً.', true); $('#eventPickerMap').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (!(fd.get('location_name') || '').trim()) fd.set('location_name', 'موقع محدد');
  fd.delete('image'); fd.delete('images'); evFiles.forEach(f => fd.append('images', f, f.name));
  const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
  try {
    const r = await fetch('/api/department/events', { method: 'POST', credentials: 'same-origin', body: fd }).then(x => x.json());
    toast(r.msg || (r.ok ? 'Published' : 'Could not publish'), !r.ok);
    if (r.ok) { form.reset(); evFiles = []; await refresh(); go('dept_events'); }
  } catch { toast('Network error while publishing event', true); }
  btn.disabled = false;
}

async function submitDevPlace(form) {
  const fd = new FormData(form), f = fd.get('image');
  if (f && f.size) {
    if (((fd.get('image_credit') || '').trim()).length < 3) { toast('اكتب مرجع الصورة (صاحبها أو مصدرها) قبل الإضافة.', true); return }
    const r = await prepareImage(f, 1600); if (r.error) { toast(r.error, true); return } fd.set('image', r.file, r.file.name || 'place');
  } else { fd.delete('image') }
  try {
    const r = await fetch('/api/dev/places', { method:'POST', headers:{'X-Dev-Key':S.devKey}, body:fd }).then(x=>x.json());
    toast(r.msg || (r.ok ? 'Place added' : 'Could not add place'), !r.ok);
    if (r.ok) { form.reset(); await refresh(); go('dev_places'); }
  } catch { toast('Network error while adding place', true); }
}

async function sendDraft(i) {
  const d = S.chat.club[i].draft, r = await api('request', { title: d.title, kind: d.kind, space_id: d.space_id, date: d.date, start: d.start, end: d.end, seats: d.expected, price: d.price, host_type: 'club', club_id: S.clubId });
  toast(r.msg, !r.ok); if (r.ok) { S.chat.club[i].draft = null; S.chat.club[i].text += ' ✓' } await refresh();
}

const ACT = {
  lang: el => setLang(el.dataset.l),
  pick: el => { S.pick = S.pick === el.dataset.r ? null : el.dataset.r; renderLanding(); const i = $('#landing input,#landing select'); if (i) i.focus() },
  leave, go: el => { S.draft = null; go(el.dataset.v) },
  'sel-act': el => pickAct(el.dataset.id),
  join: el => doJoin(el.dataset.id),
  'close-card': () => { S.sel = null; S.selSp = null; renderCard(); renderMarkers() },
  step: el => { const l = filtered(), i = l.findIndex(a => a.id === S.sel) + +el.dataset.d; if (l[i]) { S.sel = l[i].id; renderCard(); renderMarkers(); flyTo(l[i].lat, l[i].lng) } },
  'f-free': () => { S.f.free = !S.f.free; renderAll() }, 'f-today': () => { S.f.today = !S.f.today; renderAll() },
  'f-kind': el => { const k = el.dataset.k; S.f.kinds.has(k) ? S.f.kinds.delete(k) : S.f.kinds.add(k); renderAll() },
  'req-space': el => { S.draft = { space_id: el.dataset.id, date: S.day }; go('req') },
  'loc-place': el => toast(`Lat ${el.dataset.lat}, Lng ${el.dataset.lng}`),
  'loc-event': el => focusOnMap('event', el.dataset.id),
  'loc-space': el => focusOnMap('space', el.dataset.id),
  'pick-me': () => { if (!eventPicker) return; locateMe(eventPicker, pos => { setEventPoint(pos.coords.latitude, pos.coords.longitude); if (pos.coords.accuracy > 50) toast(`دقة GPS ~${Math.round(pos.coords.accuracy)} م. اسحب الدبوس لتعديل المكان.`) }) },
  'ev-img-del': el => { const [x] = evFiles.splice(+el.dataset.i, 1); if (x && x._url) URL.revokeObjectURL(x._url); renderEvPreviews() },
  'delete-event': async el => { if (!confirm('حذف هذه الفعالية؟')) return; const r=await api('department/events/delete',{id:el.dataset.id}); toast(r.msg,!r.ok); await refresh(); },
  'delete-place': async el => { if (!confirm('Delete this place?')) return; const r = await api('dev/places/delete', {id:el.dataset.id}); toast(r.msg, !r.ok); await refresh(); },
  approve: async el => { const r = await api('approve', { id: el.dataset.id }); toast(r.msg, !r.ok); await refresh() },
  reject: async el => { const reason = (prompt(t('reason_prompt')) || '').trim(); if (!reason) return; const r = await api('reject', { id: el.dataset.id, reason }); toast(r.msg, !r.ok); await refresh() },
  reset: async () => { const r = await api('reset', {}); toast(r.msg); S.chat = { student: [], club: [] }; S.sel = null; await refresh() },
  'chat-open': () => { S.chatOpen = true; renderChat() }, 'chat-close': () => { S.chatOpen = false; renderChat() },
  'chat-new': () => { S.chat[S.role] = []; renderChat() },
  sug: el => sendChat(el.dataset.s), mic,
  'draft-send': el => sendDraft(+el.dataset.i),
  'draft-edit': el => { const d = S.chat.club[+el.dataset.i].draft; S.draft = d; if (innerWidth <= 900) S.chatOpen = false; go('req') },
};
/* ---------- extra features: actions ---------- */
const fd2o = f => Object.fromEntries(new FormData(f));
async function post(path, body) { const r = await api(path, body); toast(r.msg, !r.ok); if (r.ok) await refresh(); return r }
function closeModal() { document.querySelectorAll('.modal').forEach(m => m.remove()) }
async function showQr(oid) {
  const o = (D().offers || []).find(x => x.id === oid); if (!o) return; const b = bizOf(o);
  let r; try { r = await fetch(`/api/offers/${oid}/qr?name=${encodeURIComponent(S.name)}&lang=${S.lang}`).then(x => x.json()) } catch { r = { ok: false, msg: t('err_net') } }
  if (!r.ok) { toast(r.msg, true); await refresh(); return }
  closeModal(); const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true"><button class="xbtn" data-act="modal-close" aria-label="${esc(t('close'))}">${ic('x')}</button><div class="logo">${esc(b.logo)}</div><h3>${esc(b.name)}</h3><div class="pct">${t('off', { p: o.percent })}</div><div class="qr" role="img" aria-label="QR">${r.svg}</div><code class="tok">${esc(r.token)}</code><p>${t('qr_hint')}</p><small>${t('valid_until', { d: fmtD(r.valid_until) })}</small></div>`;
  document.body.appendChild(m);
}
const FORMS = {
  eq: f => post('equipment/request', { ...fd2o(f), club_id: S.clubId }),
  openday: f => post('openday', { ...fd2o(f), club_id: S.clubId }),
  sponsor: f => post('sponsor/request', { ...fd2o(f), club_id: S.clubId }),
  note: f => { const o = fd2o(f), txt = (o.text || '').trim(); if (!txt) return; const n = getNotes(); n.unshift({ id: Date.now().toString(36), text: txt.slice(0, 300), date: o.date || '' }); setNotes(n); renderPage() },
  biz: f => post('dev/businesses', fd2o(f)),
  offer: f => post('dev/offers', { ...fd2o(f), featured: !!fd2o(f).featured }),
  redeem: f => post('dev/redeem', fd2o(f)),
  match: f => post('dev/sponsor/match', { ...fd2o(f), id: f.dataset.id }),
  svc: f => { const o = fd2o(f); return post('department/events/services', { id: f.dataset.id, transport: !!o.transport, accommodation: !!o.accommodation, meals: !!o.meals, inter_university: !!o.inter_university }) },
};
Object.assign(ACT, {
  'ev-register': el => post('event/register', { id: el.dataset.id, name: S.name }),
  'ev-cancel': el => post('event/cancel', { id: el.dataset.id, name: S.name }),
  'ev-svc': () => { S.evSvc = !S.evSvc; renderPage() },
  resp: el => post('join/respond', { id: el.dataset.id, name: S.name, student: el.dataset.student, accept: el.dataset.ok === '1' }),
  'club-join': el => post('club/join', { club_id: el.dataset.id, name: S.name }),
  'club-resp': el => post('club/respond', { club_id: S.clubId, id: el.dataset.id, accept: el.dataset.ok === '1' }),
  'od-del': el => post('openday/delete', { id: el.dataset.id, club_id: S.clubId }),
  'eq-act': el => { let reason = ''; if (el.dataset.a === 'reject') { reason = (prompt(t('reason_prompt')) || '').trim(); if (!reason) return } return post('equipment/decide', { id: el.dataset.id, action: el.dataset.a, reason }) },
  'note-del': el => { setNotes(getNotes().filter(n => n.id !== el.dataset.id)); renderPage() },
  qr: el => showQr(el.dataset.id),
  'modal-close': closeModal,
  'offer-toggle': el => post('dev/offers/update', { id: el.dataset.id, active: el.dataset.on === '1' }),
  'offer-del': el => confirm(t('mod_confirm')) && post('dev/offers/delete', { id: el.dataset.id }),
  'biz-del': el => confirm(t('mod_confirm')) && post('dev/businesses/delete', { id: el.dataset.id }),
  'sp-close': el => post('dev/sponsor/close', { id: el.dataset.id }),
  'mod-del': el => confirm(t('mod_confirm')) && post('dev/moderate/delete', { kind: el.dataset.kind, id: el.dataset.id }),
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal() });
document.addEventListener('click', e => { if (e.target.classList && e.target.classList.contains('modal')) closeModal() });
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && ACT[el.dataset.act] && !el.disabled) ACT[el.dataset.act](el) });
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const k = f.dataset.form;
  if (k === 'enter') enter(f.dataset.r, f); else if (k === 'request') submitRequest(f); else if (k === 'chat') sendChat($('#chIn').value); else if (k === 'dev-place') submitDevPlace(f); else if (k === 'dept-event') submitDepartmentEvent(f); else if (FORMS[k]) FORMS[k](f);
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { if (S.role === 'student') { S.f.q = e.target.value; const l = filtered(); if (!l.some(a => a.id === S.sel)) S.sel = l[0] ? l[0].id : null } else S.sq = e.target.value; renderCard(); renderMarkers() }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'evImages') { await addEvImages(e.target.files); e.target.value = ''; return }
  if (e.target.id === 'dayIn') { S.day = e.target.value || D().today; renderCard(); renderMarkers() }
  if (e.target.dataset.sp) { await api('toggle_space', { id: e.target.dataset.sp, active: e.target.checked }); await refresh() }
});

async function setLang(l) {
  S.lang = l; LS.set('uv_lang', l);
  document.documentElement.lang = l; const rtl = l === 'ar'; document.documentElement.dir = rtl ? 'rtl' : 'ltr'; document.documentElement.dataset.dir = rtl ? 'rtl' : 'ltr';
  S.data = await api('state?lang=' + l); renderAll();
}
(async function boot() {
  const l = S.lang; document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.documentElement.dataset.dir = l === 'ar' ? 'rtl' : 'ltr';
  S.data = await api('state?lang=' + l); renderLanding();
})();
})();
