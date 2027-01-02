document.addEventListener('DOMContentLoaded', () => {
  // 1. FLOATING ROSE PETALS, GOLDEN POLLEN & BURST CANVAS
  const petalCanvas = document.getElementById('petal-canvas');
  const pCtx = petalCanvas.getContext('2d');
  let burstParticles = [];

  const ambientPetals = Array.from({ length: 38 }, (_, idx) => ({
    x: Math.random(),
    y: Math.random(),
    size: idx % 3 === 0 ? Math.random() * 4.5 + 3.5 : Math.random() * 2 + 1,
    speedY: idx % 3 === 0 ? Math.random() * 0.0008 + 0.0004 : Math.random() * 0.0004 + 0.00015,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: Math.random() * 0.025 + 0.01,
    isPetal: idx % 3 === 0,
    color: idx % 6 === 0 ? '#9c2333' : '#e8b4b8',
    alpha: Math.random() * 0.45 + 0.25,
  }));

  function resizePetalCanvas() {
    petalCanvas.width = window.innerWidth;
    petalCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizePetalCanvas);
  resizePetalCanvas();

  function triggerBurst(originX, originY, count = 100) {
    const colors = ['#f3dc9f', '#c99d49', '#7a1824', '#e8b4b8'];
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6.5 + 1.5;
      burstParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: Math.random() * 4 + 2,
        alpha: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  function animatePetals() {
    pCtx.clearRect(0, 0, petalCanvas.width, petalCanvas.height);

    ambientPetals.forEach((p) => {
      p.y += p.speedY;
      p.sway += p.swaySpeed;
      if (p.y > 1.02) {
        p.y = -0.02;
        p.x = Math.random();
      }
      const px = p.x * petalCanvas.width + Math.sin(p.sway) * (p.isPetal ? 22 : 8);
      const py = p.y * petalCanvas.height;

      pCtx.save();
      pCtx.globalAlpha = p.alpha;
      if (p.isPetal) {
        pCtx.translate(px, py);
        pCtx.rotate(Math.sin(p.sway) * 0.9);
        pCtx.fillStyle = p.color;
        pCtx.beginPath();
        pCtx.ellipse(0, 0, p.size * 1.4, p.size * 0.78, 0, 0, Math.PI * 2);
        pCtx.fill();
      } else {
        pCtx.fillStyle = '#f3dc9f';
        pCtx.beginPath();
        pCtx.arc(px, py, p.size, 0, Math.PI * 2);
        pCtx.fill();
      }
      pCtx.restore();
    });

    burstParticles.forEach((b) => {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.1;
      b.alpha -= 0.015;
      if (b.alpha > 0) {
        pCtx.globalAlpha = b.alpha;
        pCtx.fillStyle = b.color;
        pCtx.beginPath();
        pCtx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        pCtx.fill();
      }
    });
    burstParticles = burstParticles.filter((b) => b.alpha > 0);
    pCtx.globalAlpha = 1;
    requestAnimationFrame(animatePetals);
  }
  requestAnimationFrame(animatePetals);

  // 2. REAL 3D HINGED-FLAP ENVELOPE & WAX SEAL REVEAL + MUSIC
  const waxIntro = document.getElementById('wax-intro');
  const openSealBtn = document.getElementById('open-seal-btn');
  const bgMusic = document.getElementById('bg-music');
  const musicToggle = document.getElementById('music-toggle');
  let userMuted = false;

  function syncMusicUI() {
    if (!bgMusic || !musicToggle) return;
    const playingUnmuted = !bgMusic.paused && !bgMusic.muted && bgMusic.volume > 0;
    musicToggle.classList.toggle('is-playing', playingUnmuted);
    musicToggle.setAttribute('aria-pressed', playingUnmuted ? 'true' : 'false');
    musicToggle.classList.toggle('needs-tap', !playingUnmuted && !userMuted);
  }

  if (bgMusic) {
    bgMusic.volume = 0.75;
    bgMusic.addEventListener('play', syncMusicUI);
    bgMusic.addEventListener('pause', syncMusicUI);
    bgMusic.addEventListener('volumechange', syncMusicUI);
  }

  function startMusic() {
    if (!bgMusic || userMuted) return;
    bgMusic.muted = false;
    if (!bgMusic.paused) {
      syncMusicUI();
      return;
    }
    const p = bgMusic.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        syncMusicUI();
      }).catch(() => {
        bgMusic.muted = true;
        bgMusic.play().catch(() => {});
        syncMusicUI();
      });
    }
  }

  startMusic();
  window.addEventListener('load', startMusic, { once: true });

  ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
    document.addEventListener(evt, (e) => {
      if (e.target && e.target.closest && e.target.closest('#music-toggle')) return;
      if (!userMuted && bgMusic) {
        if (bgMusic.muted || bgMusic.paused) {
          bgMusic.muted = false;
          bgMusic.play().then(syncMusicUI).catch(() => {});
          syncMusicUI();
        }
      }
    }, { passive: true });
  });

  const stopMusicOnLeave = () => {
    if (bgMusic && !bgMusic.paused) {
      bgMusic.pause();
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMusicOnLeave();
  });
  window.addEventListener('pagehide', stopMusicOnLeave);
  window.addEventListener('beforeunload', stopMusicOnLeave);

  const scrollOverlay = document.getElementById('scroll-overlay');
  let scrollOverlayTimer = null;

  function showScrollOverlay() {
    if (!scrollOverlay) return;
    clearTimeout(scrollOverlayTimer);
    scrollOverlay.classList.add('is-active');
    scrollOverlayTimer = setTimeout(() => {
      scrollOverlay.classList.remove('is-active');
    }, 1000);
  }

  function hideScrollOverlay() {
    if (!scrollOverlay) return;
    clearTimeout(scrollOverlayTimer);
    scrollOverlay.classList.remove('is-active');
  }

  if (scrollOverlay) {
    scrollOverlay.addEventListener('click', hideScrollOverlay);
    window.addEventListener('scroll', hideScrollOverlay, { passive: true });
    window.addEventListener('touchmove', hideScrollOverlay, { passive: true });
  }

  function openSealIntro() {
    startMusic();
    if (waxIntro.classList.contains('is-bursting')) return;
    const rect = openSealBtn.getBoundingClientRect();
    triggerBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 120);
    waxIntro.classList.add('is-bursting');
    setTimeout(() => {
      waxIntro.classList.add('is-opened');
      document.body.classList.add('is-revealed');
      setTimeout(showScrollOverlay, 250);
    }, 1250);
  }

  // Auto-open reception flap after 1s even if user doesn't tap
  const autoSealTimer = setTimeout(openSealIntro, 1000);

  openSealBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimeout(autoSealTimer);
    openSealIntro();
  });
  waxIntro.addEventListener('click', () => {
    clearTimeout(autoSealTimer);
    openSealIntro();
  });

  // 3. SCROLL-TRIGGERED FLOWY REVEALS + SELF-DRAWING TIMELINE (RE-TRIGGERS ON RESCROLL)
  const scrollEls = document.querySelectorAll('.reveal-float, .reveal-scale, .reveal-tl, .reveal-rose, #rec-schedule');
  const scrollObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else {
          entry.target.classList.remove('is-visible');
        }
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -10px 0px' }
  );
  scrollEls.forEach((el) => scrollObserver.observe(el));

  // 4. 3D AUTO-FLIPPING MINI CALENDAR (JAN 2027 -> FEB 2027, RE-TRIGGERS ON RESCROLL)
  const miniCalPage = document.getElementById('mini-cal-page');
  const miniCalMonth = document.getElementById('mini-cal-month');
  const miniCalYear = document.getElementById('mini-cal-year');
  const miniCalGrid = document.getElementById('mini-cal-grid');
  const miniCalCard = document.getElementById('rec-cal-card');

  function renderMiniCal(monthName, year, startDay, days, targetDay) {
    miniCalMonth.textContent = monthName;
    miniCalYear.textContent = String(year);
    miniCalGrid.textContent = '';
    for (let i = 0; i < startDay; i += 1) {
      const empty = document.createElement('div');
      empty.className = 'mini-cal-cell';
      miniCalGrid.appendChild(empty);
    }
    for (let d = 1; d <= days; d += 1) {
      const cell = document.createElement('div');
      cell.className = 'mini-cal-cell';
      if (d === targetDay) cell.classList.add('is-target');
      cell.textContent = String(d);
      miniCalGrid.appendChild(cell);
    }
  }

  renderMiniCal('January', 2027, 5, 31, null);
  let miniCalTimer = null;
  const miniCalObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          clearTimeout(miniCalTimer);
          renderMiniCal('January', 2027, 5, 31, null);
          miniCalTimer = setTimeout(() => {
            miniCalPage.classList.add('is-flipping');
            setTimeout(() => {
              renderMiniCal('February', 2027, 1, 28, 20);
              miniCalPage.classList.remove('is-flipping');
            }, 240);
          }, 380);
        } else {
          clearTimeout(miniCalTimer);
          renderMiniCal('January', 2027, 5, 31, null);
        }
      });
    },
    { threshold: 0.3 }
  );
  miniCalObserver.observe(miniCalCard);

  // 5. MUSIC TOGGLE BUTTON
  musicToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgMusic.paused || bgMusic.muted) {
      userMuted = false;
      bgMusic.muted = false;
      bgMusic.play().then(syncMusicUI).catch(() => {});
    } else {
      userMuted = true;
      bgMusic.pause();
    }
    syncMusicUI();
  });

  // 5b. LANGUAGE TOGGLE (MR <-> EN)
  let currentLang = 'mr';
  const i18n = {
    mr: {
      heroKicker: 'स्वागत समारंभ',
      scrollCue: 'खाली स्क्रोल करा ↓',
      eyebrow: 'स्वागत समारंभ',
      verse: '“सप्तपदीचे सात वचन, सुरु झाला नवा प्रवास, नवदाम्पत्याच्या स्वागतासाठी जमूया आज खास!”',
      formalInvite: 'समस्त पबशेट्टीवार परिवारातर्फे आपणास स्वागत समारंभास सहकुटुंब उपस्थित राहण्याचे स्नेहपूर्ण निमंत्रण.',
      calTitle: 'तारीख नोंदवून ठेवा',
      calSub: 'शनिवार, २० फेब्रुवारी २०२७ · सायं. ७:०० पासून पुढे',
      addCalBtn: '+ Google Calendar मध्ये जोडा',
      schedTitle: 'समारंभाचे वेळापत्रक',
      schedSub: 'सायंकाळच्या आनंदसोहळ्याची रूपरेषा',
      t1: 'सायं. ७:००',
      t1Title: 'स्वागत व अल्पोपहार',
      t1Sub: 'स्नेहभेट व छायाचित्रण',
      t2: 'सायं. ७:३०',
      t2Title: 'भव्य आगमन',
      t2Sub: 'Chinmay & Shreya यांचे स्वागत',
      t3: 'रात्री ८:००',
      t3Title: 'शुभाशीर्वाद व सदिच्छा',
      t3Sub: 'मंचावर स्नेहीजन व परिवारासमवेत भेट',
      t4: 'रात्री ८:३०',
      t4Title: 'स्नेहभोजन व संगीत',
      t4Sub: 'रात्री १०:३० पर्यंत',
      locTitle: 'कार्यक्रम स्थळ',
      locDate: 'शनिवार, २० फेब्रुवारी २०२७ · सायं. ७:०० ते रात्री १०:३०',
      locName: 'सिझन्स् २४ बँक्वेट हॉल नं. १',
      locAddr: 'वाघेश्वर मंदिरासमोर, पुणे-नगर रोड, वाघोली, पुणे – ४१२ २०७',
      openMaps: 'Google Maps वर पहा ↗',
      dressTitle: 'पोशाख',
      dressCopy: 'या आनंददायी सायंकाळसाठी रोझ गोल्ड, बरगंडी आणि आयव्हरी रंगाच्या पोशाखात यावे ही नम्र विनंती.',
      pal1: 'रोझ गोल्ड',
      pal2: 'बरगंडी',
      pal3: 'आयव्हरी',
      wishTitle: 'शुभेच्छा पाठवा',
      wishSub: 'नवदाम्पत्यासाठी आपल्या शुभाशीर्वादाचा संदेश लिहा',
      wishBtn: 'शुभेच्छा पाठवा ✨',
      rsvpTitle: 'उपस्थिती कळवा',
      rsvpSub: 'स्वागत समारंभाच्या उत्तम नियोजनासाठी कृपया आपली उपस्थिती कळवा.',
      sealSub: 'उत्तर देण्यासाठी क्लिक करा',
      blessingsNote: 'कृपया आहेर व भेटवस्तू स्वीकारले जाणार नाहीत — आपली उपस्थिती व शुभाशीर्वाद हीच आमची अमूल्य भेट!',
      signoff: 'आपल्या आगमनाची प्रतीक्षा आहे!',
      lblName: 'आपले पूर्ण नाव',
      lblAttend: 'आपण उपस्थित राहणार का?',
      optYes: 'होय, आनंदाने उपस्थित राहू',
      optNo: 'क्षमा असावी, उपस्थित राहू शकत नाही',
      lblGuests: 'पाहुण्यांची संख्या',
      rsvpSubmit: 'निमंत्रणाला उत्तर पाठवा',
      confirmThanks: 'धन्यवाद!',
      nimantrakTitle: '✽ निमंत्रक ✽',
      nimantrak1: 'श्री. संजय विजय पबशेट्टीवार',
      nimantrak2: 'श्री. अभय विजय पबशेट्टीवार',
      nimantrak3: 'श्री. अजय विजय पबशेट्टीवार',
    },
    en: {
      heroKicker: 'Reception Celebration',
      scrollCue: 'Scroll to explore ↓',
      eyebrow: 'Swagat Samarambh',
      verse: '“Seven sacred vows of Saptapadi have begun a brand new journey — tonight we gather in joy to welcome the newlyweds!”',
      formalInvite: 'Together with The Pabshettiwar Family, we warmly invite you to grace our Wedding Reception with your presence and blessings.',
      calTitle: 'Save the Evening',
      calSub: 'Saturday, 20 February 2027 · 7:00 PM onwards',
      addCalBtn: '+ Add to Google Calendar',
      schedTitle: 'Evening Timeline',
      schedSub: 'How our celebration unfolds',
      t1: '7:00 PM',
      t1Title: 'Warm Welcome & Mocktails',
      t1Sub: 'Floral foyer greeting & photo moments',
      t2: '7:30 PM',
      t2Title: 'Grand Entrance',
      t2Sub: 'Welcoming Chinmay & Shreya',
      t3: '8:00 PM',
      t3Title: 'Blessings & Portraits',
      t3Sub: 'Stage greetings with family & friends',
      t4: '8:30 PM',
      t4Title: 'Royal Dinner & Music',
      t4Sub: 'Festive feast till 10:30 PM',
      locTitle: 'The Venue',
      locDate: 'Saturday, February 20, 2027 · 7:00 PM – 10:30 PM',
      locName: 'Seasons 24 Banquet Hall No. 1',
      locAddr: 'Opp. Wagheshwar Temple, Pune-Nagar Road, Wagholi, Pune – 412 207',
      openMaps: 'Open in Google Maps ↗',
      dressTitle: 'Dress Code',
      dressCopy: 'We kindly invite guests to adorn Rose Gold, Burgundy, and Warm Ivory tones for the evening.',
      pal1: 'Rose Gold',
      pal2: 'Burgundy',
      pal3: 'Warm Ivory',
      wishTitle: 'Send Your Wishes',
      wishSub: 'Leave a warm blessing for the newlyweds',
      wishBtn: 'Post Blessing ✨',
      rsvpTitle: 'Confirm Your Attendance',
      rsvpSub: 'To help us prepare for a joyful evening, kindly confirm your attendance.',
      sealSub: 'Click to reply',
      blessingsNote: 'Kindly note that no gifts or cash envelopes (Aher) will be accepted — your presence and blessings are all we ask for.',
      signoff: 'Hope to see you there!',
      lblName: 'Your name',
      lblAttend: 'Will you be attending?',
      optYes: 'Accepts with pleasure',
      optNo: 'Declines with regret',
      lblGuests: 'Number of Guests Attending',
      rsvpSubmit: 'Send Confirmation',
      confirmThanks: 'Thank You!',
      nimantrakTitle: '✽ Hosts (Nimantrak) ✽',
      nimantrak1: 'Mr. Sanjay Vijay Pabshettiwar',
      nimantrak2: 'Mr. Abhay Vijay Pabshettiwar',
      nimantrak3: 'Mr. Ajay Vijay Pabshettiwar',
    },
  };

  const langToggleBtn = document.getElementById('lang-toggle');
  langToggleBtn.addEventListener('click', () => {
    currentLang = currentLang === 'mr' ? 'en' : 'mr';
    const dict = i18n[currentLang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    document.getElementById('wish-author').placeholder = currentLang === 'en' ? 'Your name' : 'आपले नाव';
    document.getElementById('wish-note').placeholder = currentLang === 'en'
      ? 'Write a short blessing for Chinmay & Shreya...'
      : 'Chinmay & Shreya साठी शुभेच्छा संदेश लिहा...';
    document.getElementById('rec-name').placeholder = currentLang === 'en' ? 'Enter your full name' : 'आपले पूर्ण नाव लिहा';
    langToggleBtn.querySelector('span').textContent = currentLang === 'en' ? 'मराठी' : 'English';
  });

  // 6. LIVE COUNTDOWN TO RECEPTION (20 FEBRUARY 2027, 7:00 PM IST)
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const receptionTimestamp = new Date('2027-02-20T19:00:00+05:30').getTime();

  function updateCountdown() {
    const diff = Math.max(0, receptionTimestamp - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    cdDays.textContent = String(days).padStart(2, '0');
    cdHours.textContent = String(hours).padStart(2, '0');
    cdMins.textContent = String(mins).padStart(2, '0');
    cdSecs.textContent = String(secs).padStart(2, '0');

    cdSecs.classList.remove('tick-pop');
    void cdSecs.offsetWidth;
    cdSecs.classList.add('tick-pop');
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // 7. INTERACTIVE GUESTBOOK & WISHES WALL
  const wishForm = document.getElementById('wish-form');
  const wishesList = document.getElementById('wishes-list');
  const defaultWishes = [
    { author: 'पबशेट्टीवार परिवार', note: 'Chinmay & Shreya यांना सुख, समृद्धी आणि आनंदी सहजीवनाच्या मनःपूर्वक शुभेच्छा!' },
  ];

  function renderWishes(items) {
    wishesList.textContent = '';
    items.forEach((w) => {
      const card = document.createElement('div');
      card.className = 'wish-card';
      const p = document.createElement('p');
      p.textContent = `“${w.note}”`;
      const span = document.createElement('span');
      span.textContent = `— ${w.author}`;
      card.appendChild(p);
      card.appendChild(span);
      wishesList.appendChild(card);
    });
  }

  let savedWishes = defaultWishes;
  try {
    const raw = localStorage.getItem('cs_reception_wishes_mr');
    if (raw) savedWishes = JSON.parse(raw);
  } catch (_) {
    savedWishes = defaultWishes;
  }
  renderWishes(savedWishes);

  wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const author = document.getElementById('wish-author').value.trim();
    const note = document.getElementById('wish-note').value.trim();
    if (!author || !note) return;

    savedWishes = [{ author, note }, ...savedWishes].slice(0, 6);
    try {
      localStorage.setItem('cs_reception_wishes_mr', JSON.stringify(savedWishes));
    } catch (_) {
      // Ignore storage quota errors
    }
    renderWishes(savedWishes);
    wishForm.reset();
    triggerBurst(window.innerWidth / 2, window.innerHeight * 0.55, 65);
  });

  // 8. RSVP WAX-SEAL MODAL + SHARED STORAGE FOR /admin + BURST
  const openModalBtn = document.getElementById('open-rsvp-modal-btn');
  const closeModalBtn = document.getElementById('close-rsvp-modal-btn');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const rsvpModal = document.getElementById('rsvp-modal');
  const rsvpForm = document.getElementById('reception-rsvp-form');
  const recConfirm = document.getElementById('rec-confirmation');
  const recConfirmMsg = document.getElementById('rec-confirm-msg');

  function openModal() { rsvpModal.classList.remove('hidden'); }
  function closeModal() { rsvpModal.classList.add('hidden'); }

  openModalBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);

  function saveSharedRsvp(entry) {
    try {
      const existing = JSON.parse(localStorage.getItem('cs_all_rsvps') || '[]');
      existing.unshift(entry);
      localStorage.setItem('cs_all_rsvps', JSON.stringify(existing));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rec-name').value.trim();
    const attending = document.querySelector('input[name="rec_attend"]:checked').value;
    const guests = Math.max(1, parseInt(document.getElementById('rec-guests').value, 10) || 1);

    saveSharedRsvp({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      attending,
      eventScope: attending === 'yes' ? 'pune' : 'none',
      guests: attending === 'yes' ? guests : 0,
      source: 'Reception Site (/reception)',
      createdAt: new Date().toISOString(),
    });

    if (attending === 'yes') {
      recConfirmMsg.textContent = currentLang === 'en'
        ? `We are delighted to welcome ${name} (${guests} guest${guests === 1 ? '' : 's'}) to Chinmay & Shreya's Reception on Saturday, 20 February 2027 at Seasons 24 Banquet Hall No. 1, Pune.`
        : `${name} (${guests} पाहुणे) — शनिवार, २० फेब्रुवारी २०२७ रोजी सिझन्स् २४ बँक्वेट हॉल नं. १, पुणे येथे स्वागत समारंभास आपले मनःपूर्वक स्वागत आहे!`;
      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, 130);
    } else {
      recConfirmMsg.textContent = currentLang === 'en'
        ? `Thank you for letting us know, ${name}. You will be missed at the reception, and we are grateful for your warm blessings.`
        : `कळविल्याबद्दल धन्यवाद, ${name}. आपल्या शुभाशीर्वादाबद्दल आम्ही आभारी आहोत.`;
    }

    rsvpForm.classList.add('hidden');
    recConfirm.classList.remove('hidden');
  });

  // 9. 120FPS BUTTER-SMOOTH AUTO-SCROLL WITH 1S FINGER-INTERRUPT RESUME
  let autoScrollEnabled = false;
  let userInteracting = false;
  let resumeTimer = null;
  let lastFrameTs = 0;
  let scrollStartTs = 0;
  let virtualScrollY = 0;
  const SCROLL_SPEED_PX_PER_SEC = 105;

  function pauseAutoScroll(resumeDelay = 1000) {
    userInteracting = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const modalOpen = !rsvpModal.classList.contains('hidden');
      if (!modalOpen && !['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) {
        virtualScrollY = window.scrollY;
        userInteracting = false;
        lastFrameTs = performance.now();
        scrollStartTs = lastFrameTs;
      }
    }, resumeDelay);
  }

  ['touchstart', 'wheel', 'mousedown'].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (autoScrollEnabled) pauseAutoScroll(1000);
    }, { passive: true });
  });

  window.addEventListener('touchend', () => {
    if (autoScrollEnabled) pauseAutoScroll(1000);
  }, { passive: true });

  document.addEventListener('focusin', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
      userInteracting = true;
      clearTimeout(resumeTimer);
    }
  });

  document.addEventListener('focusout', () => {
    if (autoScrollEnabled) pauseAutoScroll(1000);
  });

  function autoScrollStep(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    const dt = Math.min(0.032, (ts - lastFrameTs) / 1000);
    lastFrameTs = ts;

    const modalOpen = !rsvpModal.classList.contains('hidden');
    if (autoScrollEnabled && !userInteracting && !modalOpen && document.body.classList.contains('is-revealed')) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (virtualScrollY < maxScroll - 2) {
        const ramp = Math.min(1, (ts - scrollStartTs) / 600);
        const speed = SCROLL_SPEED_PX_PER_SEC * (0.25 + 0.75 * ramp);
        virtualScrollY = Math.min(maxScroll, virtualScrollY + speed * dt);
        window.scrollTo({ top: virtualScrollY, behavior: 'instant' });
      }
    }
    requestAnimationFrame(autoScrollStep);
  }

  // Start auto-scroll 1s after wax seal opens
  const revealObserver = new MutationObserver(() => {
    if (document.body.classList.contains('is-revealed') && !autoScrollEnabled) {
      setTimeout(() => {
        virtualScrollY = window.scrollY;
        autoScrollEnabled = true;
        lastFrameTs = performance.now();
        scrollStartTs = lastFrameTs;
      }, 1000);
    }
  });
  revealObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  requestAnimationFrame(autoScrollStep);
});
