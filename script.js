document.addEventListener('DOMContentLoaded', () => {
  // 1. FLOWY INTERACTIVE VELVET CURTAIN PHYSICS + MUSIC
  const heroStage = document.getElementById('hero-stage');
  const curtainCanvas = document.getElementById('curtain-canvas');
  const curtainCtx = curtainCanvas.getContext('2d');
  const replayCurtainsBtn = document.getElementById('replay-curtains-btn');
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
        // Fallback: start muted if browser blocks unmuted autoplay, then unmute on first gesture
        bgMusic.muted = true;
        bgMusic.play().catch(() => {});
        syncMusicUI();
      });
    }
  }

  // Attempt immediate autoplay on link open (works where browser policy permits)
  startMusic();
  window.addEventListener('load', startMusic, { once: true });

  // Unlock/unmute on ANY first gesture anywhere on the page (except #music-toggle)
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

  // Pause music immediately when leaving, minimizing, or closing the tab/app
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

  let curtainOpenProgress = 0; // 0 = closed, 1 = fully parted
  let targetOpenProgress = 0;
  let curtainVelocity = 0;
  let curtainTime = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartProgress = 0;
  let dragMoved = false;
  let pointerX = -1;
  let pointerY = -1;
  let pointerRipple = 0;

  function resizeCurtainCanvas() {
    const rect = heroStage.getBoundingClientRect();
    curtainCanvas.width = Math.max(rect.width, 320);
    curtainCanvas.height = Math.max(rect.height, 560);
  }
  window.addEventListener('resize', resizeCurtainCanvas);
  resizeCurtainCanvas();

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

  function openCurtains() {
    const wasOpen = heroStage.classList.contains('is-open');
    targetOpenProgress = 1;
    heroStage.classList.add('is-open');
    if (!wasOpen) {
      setTimeout(showScrollOverlay, 450);
    }
  }

  function closeCurtains() {
    targetOpenProgress = 0;
    heroStage.classList.remove('is-open');
    hideScrollOverlay();
  }

  // Auto-part after 1s if not opened manually
  let autoOpenTimer = setTimeout(() => openCurtains(), 1000);

  replayCurtainsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimeout(autoOpenTimer);
    closeCurtains();
    autoOpenTimer = setTimeout(() => openCurtains(), 1000);
  });

  function getClientX(e) {
    return e.touches ? e.touches[0].clientX : e.clientX;
  }

  function getClientY(e) {
    return e.touches ? e.touches[0].clientY : e.clientY;
  }

  function onPointerDown(e) {
    startMusic();
    if (heroStage.classList.contains('is-open')) return;
    clearTimeout(autoOpenTimer);
    isDragging = true;
    dragMoved = false;
    dragStartX = getClientX(e);
    dragStartProgress = curtainOpenProgress;
  }

  function onPointerMove(e) {
    const rect = curtainCanvas.getBoundingClientRect();
    pointerX = getClientX(e) - rect.left;
    pointerY = getClientY(e) - rect.top;
    pointerRipple = Math.min(1, pointerRipple + 0.35);

    if (!isDragging) return;
    const dx = getClientX(e) - dragStartX;
    if (Math.abs(dx) > 6) dragMoved = true;

    const halfW = rect.width * 0.5;
    // Dragging outward from center (or left/right) opens curtains
    const delta = Math.abs(dx) / (halfW * 0.85);
    targetOpenProgress = Math.max(0, Math.min(1, dragStartProgress + delta));
    curtainOpenProgress = targetOpenProgress;
    if (targetOpenProgress > 0.35) {
      heroStage.classList.add('is-open');
    }
  }

  function onPointerUp() {
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved || targetOpenProgress > 0.28) {
      openCurtains();
    } else {
      closeCurtains();
    }
  }

  curtainCanvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  curtainCanvas.addEventListener('touchstart', onPointerDown, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('touchend', onPointerUp);

  function drawVelvetPanel(side, openAmt) {
    const w = curtainCanvas.width;
    const h = curtainCanvas.height;
    // Generous 56% width per panel when closed so nothing ever peeks out during breeze sway
    const halfW = w * 0.56;
    const panelWidth = halfW * (1 - openAmt * 0.84);
    const pleats = 12;
    const rows = 30;

    for (let p = 0; p < pleats; p += 1) {
      const t0 = p / pleats;
      const t1 = (p + 1) / pleats;

      const leftPoints = [];
      const rightPoints = [];

      for (let row = 0; row <= rows; row += 1) {
        const yNorm = row / rows;
        const y = yNorm * h;
        // Realistic weighted silk drape: anchored at top (yNorm=0), fluid wave toward hem
        const weight = Math.pow(yNorm, 1.25);
        const breezeL =
          Math.sin(yNorm * 4.5 - curtainTime * 1.8 + p * 0.85) * (1.5 + weight * 11) +
          Math.cos(yNorm * 2.2 + curtainTime * 1.15 + p * 0.3) * (1 + weight * 5);
        const breezeR =
          Math.sin(yNorm * 4.5 - curtainTime * 1.8 + (p + 1) * 0.85) * (1.5 + weight * 11) +
          Math.cos(yNorm * 2.2 + curtainTime * 1.15 + (p + 1) * 0.3) * (1 + weight * 5);

        let touchPush = 0;
        if (pointerRipple > 0.02 && pointerY >= 0) {
          const distY = Math.abs(y - pointerY) / h;
          if (distY < 0.3) {
            touchPush = (1 - distY / 0.3) * pointerRipple * 12 * Math.sin(curtainTime * 5 + p);
          }
        }

        const dampen = 0.4 + 0.6 * (1 - openAmt * 0.35);
        const swayL = (breezeL + touchPush) * dampen;
        const swayR = (breezeR + touchPush) * dampen;

        const xBaseL = side === 'left' ? t0 * panelWidth : w - t0 * panelWidth;
        const xBaseR = side === 'left' ? t1 * panelWidth : w - t1 * panelWidth;

        leftPoints.push({ x: xBaseL + swayL, y });
        rightPoints.push({ x: xBaseR + swayR, y });
      }

      // Compute lustrous silk gradient across this pleat
      const xStart = leftPoints[Math.floor(rows / 2)].x;
      const xEnd = rightPoints[Math.floor(rows / 2)].x;
      const grad = curtainCtx.createLinearGradient(xStart, 0, xEnd, 0);
      const shimmer = 0.5 + 0.5 * Math.sin(curtainTime * 1.4 + p * 1.1);
      const midR = Math.round(122 + shimmer * 32);
      const midG = Math.round(10 + shimmer * 8);
      const midB = Math.round(22 + shimmer * 12);

      grad.addColorStop(0, '#220105');
      grad.addColorStop(0.28, `rgb(${midR}, ${midG}, ${midB})`);
      grad.addColorStop(0.5, `rgb(${Math.min(185, midR + 28)}, ${midG + 12}, ${midB + 16})`);
      grad.addColorStop(0.75, `rgb(${midR}, ${midG}, ${midB})`);
      grad.addColorStop(1, '#1a0104');

      curtainCtx.beginPath();
      curtainCtx.moveTo(leftPoints[0].x, leftPoints[0].y);
      for (let i = 1; i < leftPoints.length; i += 1) {
        curtainCtx.lineTo(leftPoints[i].x, leftPoints[i].y);
      }
      for (let i = rightPoints.length - 1; i >= 0; i -= 1) {
        curtainCtx.lineTo(rightPoints[i].x, rightPoints[i].y);
      }
      curtainCtx.closePath();
      curtainCtx.fillStyle = grad;
      curtainCtx.fill();
    }

    // Flowing golden inner trim along the parting edge
    curtainCtx.beginPath();
    for (let row = 0; row <= rows; row += 1) {
      const yNorm = row / rows;
      const y = yNorm * h;
      const weight = Math.pow(yNorm, 1.25);
      const breeze =
        Math.sin(yNorm * 4.5 - curtainTime * 1.8 + pleats * 0.85) * (1.5 + weight * 11) +
        Math.cos(yNorm * 2.2 + curtainTime * 1.15 + pleats * 0.3) * (1 + weight * 5);
      const xBase = side === 'left' ? panelWidth : w - panelWidth;
      const x = xBase + breeze * (0.4 + 0.6 * (1 - openAmt * 0.35));
      if (row === 0) curtainCtx.moveTo(x, y);
      else curtainCtx.lineTo(x, y);
    }
    curtainCtx.strokeStyle = 'rgba(249, 231, 178, 0.78)';
    curtainCtx.lineWidth = 2.5;
    curtainCtx.stroke();

    // Soft top valance shadow so curtains hang naturally from above
    const topShadow = curtainCtx.createLinearGradient(0, 0, 0, 70);
    topShadow.addColorStop(0, 'rgba(10, 0, 2, 0.65)');
    topShadow.addColorStop(1, 'rgba(10, 0, 2, 0)');
    curtainCtx.fillStyle = topShadow;
    curtainCtx.fillRect(0, 0, w, 70);
  }

  let heroVisible = true;
  const heroVisObserver = new IntersectionObserver((entries) => {
    heroVisible = entries[0].isIntersecting;
  }, { threshold: 0.01 });
  heroVisObserver.observe(heroStage);

  function animateCurtains() {
    if (heroVisible) {
      curtainTime += 0.024;
      pointerRipple *= 0.94;

      if (!isDragging) {
        const force = (targetOpenProgress - curtainOpenProgress) * 0.065;
        curtainVelocity = (curtainVelocity + force) * 0.78;
        curtainOpenProgress = Math.max(0, Math.min(1, curtainOpenProgress + curtainVelocity));
      }

      curtainCtx.clearRect(0, 0, curtainCanvas.width, curtainCanvas.height);
      drawVelvetPanel('left', curtainOpenProgress);
      drawVelvetPanel('right', curtainOpenProgress);
    }

    requestAnimationFrame(animateCurtains);
  }
  requestAnimationFrame(animateCurtains);

  // LIVE COUNTDOWN TO 15 FEBRUARY 2027, 10:52 AM IST
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');
  const weddingTimestamp = new Date('2027-02-15T10:52:00+05:30').getTime();

  function updateCountdown() {
    const diff = Math.max(0, weddingTimestamp - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    cdDays.textContent = String(days).padStart(2, '0');
    cdHours.textContent = String(hours).padStart(2, '0');
    cdMins.textContent = String(mins).padStart(2, '0');
    cdSecs.textContent = String(secs).padStart(2, '0');
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // 2. REAL-TIME ANIMATED LIQUID SILK CANVAS (pauses when off-screen)
  const silkCanvas = document.getElementById('silk-canvas');
  const silkCtx = silkCanvas.getContext('2d');
  let silkTime = 0;
  let silkVisible = false;
  const silkVisObserver = new IntersectionObserver((entries) => {
    silkVisible = entries[0].isIntersecting;
  }, { threshold: 0.01 });
  silkVisObserver.observe(silkCanvas.parentElement);

  function resizeSilk() {
    const rect = silkCanvas.parentElement.getBoundingClientRect();
    silkCanvas.width = Math.max(rect.width, 320);
    silkCanvas.height = Math.max(rect.height, 420);
  }
  window.addEventListener('resize', resizeSilk);
  resizeSilk();

  function drawSilk() {
    if (silkVisible) {
      const w = silkCanvas.width;
      const h = silkCanvas.height;
      silkTime += 0.015;

      const grad = silkCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#220105');
      grad.addColorStop(0.45, '#59060f');
      grad.addColorStop(0.8, '#380208');
      grad.addColorStop(1, '#1b0104');
      silkCtx.fillStyle = grad;
      silkCtx.fillRect(0, 0, w, h);

      for (let i = 0; i < 6; i += 1) {
        silkCtx.beginPath();
        const baseY = (h / 6) * i + 25;
        silkCtx.moveTo(0, baseY);
        for (let x = 0; x <= w; x += 22) {
          const wave =
            Math.sin(x * 0.012 + silkTime + i * 0.9) * 24 +
            Math.cos(x * 0.02 - silkTime * 0.7 + i) * 12;
          silkCtx.lineTo(x, baseY + wave);
        }
        silkCtx.lineTo(w, h);
        silkCtx.lineTo(0, h);
        silkCtx.closePath();

        const ribbonGrad = silkCtx.createLinearGradient(0, baseY - 30, 0, baseY + 70);
        ribbonGrad.addColorStop(0, i % 2 === 0 ? 'rgba(175, 24, 38, 0.24)' : 'rgba(120, 10, 22, 0.28)');
        ribbonGrad.addColorStop(0.5, 'rgba(255, 160, 140, 0.06)');
        ribbonGrad.addColorStop(1, 'rgba(30, 2, 6, 0.02)');
        silkCtx.fillStyle = ribbonGrad;
        silkCtx.fill();
      }
    }

    requestAnimationFrame(drawSilk);
  }
  requestAnimationFrame(drawSilk);

  // 3. ENVELOPE & LETTER INTERACTION
  const envelope = document.getElementById('envelope');
  const toggleEnvelopeBtn = document.getElementById('toggle-envelope-btn');

  const setEnvelopeOpen = (open) => {
    envelope.classList.toggle('is-open', open);
    envelope.setAttribute('aria-expanded', String(open));
    toggleEnvelopeBtn.textContent = open ? 'पत्रिका बंद करा' : 'निमंत्रण पत्रिका उघडा';
  };

  const toggleEnvelope = () => {
    setEnvelopeOpen(!envelope.classList.contains('is-open'));
  };

  envelope.addEventListener('click', toggleEnvelope);
  envelope.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleEnvelope();
    }
  });
  toggleEnvelopeBtn.addEventListener('click', toggleEnvelope);

  // 4. SAVE THE DATE — 3D PAGE-FLIPPING CALENDAR (Kept in English)
  const months = [
    { name: 'December', year: 2026, days: 31, startDay: 2, highlights: {} },
    { name: 'January', year: 2027, days: 31, startDay: 5, highlights: {} },
    {
      name: 'February',
      year: 2027,
      days: 28,
      startDay: 1,
      highlights: {
        14: 'is-pre',
        15: 'is-wedding',
        20: 'is-reception',
      },
    },
  ];

  let currentMonthIdx = 0;
  let calendarAutoFlipped = false;
  const calPage = document.getElementById('calendar-page');
  const calTitle = document.getElementById('cal-month-title');
  const calYear = document.getElementById('cal-year-label');
  const calGrid = document.getElementById('cal-grid');
  const calPrev = document.getElementById('cal-prev');
  const calNext = document.getElementById('cal-next');

  function renderCalendar(animate = false) {
    const update = () => {
      const m = months[currentMonthIdx];
      calTitle.textContent = m.name;
      calYear.textContent = String(m.year);
      calGrid.innerHTML = '';

      for (let i = 0; i < m.startDay; i += 1) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'cal-cell is-empty';
        calGrid.appendChild(emptyCell);
      }

      for (let d = 1; d <= m.days; d += 1) {
        const cell = document.createElement('div');
        cell.className = 'cal-cell';
        if (m.highlights[d]) {
          cell.classList.add(m.highlights[d]);
        }
        cell.textContent = String(d);
        calGrid.appendChild(cell);
      }
    };

    if (!animate) {
      update();
      return;
    }

    calPage.classList.add('is-flipping');
    setTimeout(() => {
      update();
      calPage.classList.remove('is-flipping');
    }, 240);
  }

  calPrev.addEventListener('click', () => {
    currentMonthIdx = (currentMonthIdx - 1 + months.length) % months.length;
    renderCalendar(true);
  });

  calNext.addEventListener('click', () => {
    currentMonthIdx = (currentMonthIdx + 1) % months.length;
    renderCalendar(true);
  });

  renderCalendar(false);

  // 5. SCROLL-TRIGGERED REVEALS (RE-TRIGGERS ON RESCROLL) + AUTO CALENDAR FLIP
  const revealEls = document.querySelectorAll('.reveal-up');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else {
          entry.target.classList.remove('is-visible');
        }
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
  );
  revealEls.forEach((el) => observer.observe(el));

  const calendarSection = document.getElementById('calendar-section');
  let calTimers = [];
  const calObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          calTimers.forEach(clearTimeout);
          currentMonthIdx = 0;
          renderCalendar(false);
          calTimers = [
            setTimeout(() => { currentMonthIdx = 1; renderCalendar(true); }, 380),
            setTimeout(() => { currentMonthIdx = 2; renderCalendar(true); }, 920),
          ];
        } else {
          calTimers.forEach(clearTimeout);
          currentMonthIdx = 0;
          renderCalendar(false);
        }
      });
    },
    { threshold: 0.25 }
  );
  calObserver.observe(calendarSection);

  // 6. VENUE SWITCHER + LANGUAGE TOGGLE (MR <-> EN)
  let currentLang = 'mr';
  let currentVenueKey = 'yavatmal';

  const i18n = {
    mr: {
      heroKicker: 'सहकुटुंब सहपरिवार निमंत्रण',
      heroSubtitle: 'यांच्या शुभविवाहास आपली स्नेहपूर्ण उपस्थिती प्रार्थनीय आहे',
      heroVenue: 'मायरा हॉल, वेनेशियन हॉटेल, यवतमाळ',
      curtainHint: 'पडदे उघडण्यासाठी ओढा किंवा टॅप करा',
      replayBtn: 'पुन्हा पहा',
      letterSalutation: 'सप्रेम नमस्कार,',
      letterBody1: 'विवाह एक बंधन, बंधनातच जीवन खरे, जीवनात हवे प्रेम, प्रेमात वात्सल्य हवे... एकवटण्यास तुमच्या आशीर्वादाची साक्ष हवी आणि त्यासाठी आपली स्नेहपूर्ण उपस्थिती अवश्य असावी ही विनंती.',
      groomParents: 'सौ. प्रतिभा व श्री. अजय विजय पबशेट्टीवार यांचे सुपुत्र',
      groomGrand: '(कै. विजय बाबुराव पबशेट्टीवार यांचा नातू · चंदननगर, खराडी, पुणे – १४)',
      brideParents: 'सौ. विशाखा व श्री. लक्ष्मीकांत पांडुरंग उत्तरवार यांची द्वितीय कन्या',
      brideGrand: '(कै. पांडुरंग सा. उत्तरवार यांची नात · यवतमाळ)',
      letterBody2: 'यांच्या शुभमंगल सोहळ्यास सहकुटुंब उपस्थित राहून वधू-वरास शुभाशीर्वाद द्यावेत, ही नम्र विनंती.',
      letterSignoff: 'आपले स्नेहांकित, समस्त पबशेट्टीवार व उत्तरवार परिवार',
      calSub: 'शुभ दिवसाची नोंद ठेवा',
      leg14: '14 · सिमंत पूजन व संगीत',
      leg15: '15 · शुभविवाह',
      leg20: '20 · स्वागत समारंभ',
      bannerDate: 'सोमवार, १५ फेब्रुवारी २०२७',
      bannerSub: 'शुभमुहूर्त: सकाळी १० वा. ५२ मि.',
      schedTitle: 'शुभ सोहळा',
      schedSub: 'विवाह कार्यक्रमाचे वेळापत्रक',
      ev1Day: 'रविवार, १४ फेब्रु.',
      ev1Time: 'सायं. ५:००',
      ev1Name: 'सिमंत पूजन',
      ev2Day: 'रविवार, १४ फेब्रु.',
      ev2Time: 'सायं. ७:००',
      ev2Name: 'संगीत',
      ev3Day: 'सोमवार, १५ फेब्रु.',
      ev3Time: 'सकाळी १०:५२',
      ev3Name: 'शुभविवाह (मुहूर्त)',
      ev4Day: 'सोमवार, १५ फेब्रु.',
      ev4Time: 'दुपारी २:००',
      ev4Name: 'सप्तपदी',
      evYavatmalPlace: 'मायरा हॉल, वेनेशियन हॉटेल, यवतमाळ',
      ev5Day: 'शनिवार, २० फेब्रु.',
      ev5Time: 'सायं. ७:००',
      ev5Name: 'स्वागत समारंभ (रिसेप्शन)',
      ev5Place: 'सिझन्स् २४ बँक्वेट हॉल नं. १, वाघोली, पुणे · रात्री १०:३० पर्यंत',
      whereTitle: 'स्थळ',
      tabYavatmal: 'विवाह · यवतमाळ',
      tabPune: 'स्वागत समारंभ · पुणे',
      dirBtn: 'दिशा पहा (Google Maps)',
      infoCeremony: 'सोहळा',
      infoContact: 'संपर्क',
      replyBtn: 'निमंत्रणाला उत्तर द्या',
      attireLine1: 'पोशाख: पारंपारिक भारतीय किंवा उत्सवी पोशाख (रुबी, वेल्वेट, शॅम्पेन किंवा सोनेरी रंग).',
      attireLine2: 'सप्रेम विनंती: कृपया आहेर व भेटवस्तू स्वीकारले जाणार नाहीत — आपली उपस्थिती व शुभाशीर्वाद हीच आमची अमूल्य भेट!',
      note1Title: 'शुभाशीर्वाद व उपस्थिती',
      note1Body: 'आपले प्रेम, स्नेह आणि आशीर्वाद हीच आमच्यासाठी सर्वात मोठी भेट आहे. कृपया आहेर व भेटवस्तू आणू नयेत.',
      note2Title: 'आगमन सूचना',
      note2Body: 'सोमवार, १५ फेब्रुवारी २०२७ रोजी सकाळी १०:५२ च्या शुभमुहूर्तापूर्वी १५ मिनिटे अगोदर उपस्थित राहण्याची विनंती.',
      rsvpHeading: 'आपण येणार का?',
      lblName: 'पूर्ण नाव',
      lblAttend: 'आपण उपस्थित राहणार का?',
      optYes: 'होय, आनंदाने उपस्थित राहू',
      optNo: 'क्षमा असावी, उपस्थित राहू शकत नाही',
      lblEvents: 'कोणत्या सोहळ्यास येणार?',
      optBoth: 'यवतमाळ विवाह व पुणे स्वागत समारंभ (दोन्ही)',
      optWed: 'यवतमाळ विवाह सोहळा (१४–१५ फेब्रुवारी)',
      optRec: 'पुणे स्वागत समारंभ (२० फेब्रुवारी)',
      lblGuests: 'पाहुण्यांची संख्या',
      rsvpSubmit: 'निमंत्रणाला उत्तर पाठवा',
      confirmThanks: 'धन्यवाद!',
      rsvpReset: 'माहिती बदला',
      footerFamilies: 'समस्त पबशेट्टीवार व उत्तरवार परिवार',
      nimantrakTitle: '✽ निमंत्रक ✽',
      nimantrak1: 'श्री. संजय विजय पबशेट्टीवार',
      nimantrak2: 'श्री. अभय विजय पबशेट्टीवार',
      nimantrak3: 'श्री. अजय विजय पबशेट्टीवार',
    },
    en: {
      heroKicker: 'Together with their families',
      heroSubtitle: 'invite you to celebrate their wedding',
      heroVenue: 'Mayra Hall, Venetian Hotel, Yavatmal',
      curtainHint: 'Drag or tap to part the curtains',
      replayBtn: 'Replay curtains',
      letterSalutation: 'Dear family and friends,',
      letterBody1: 'Marriage is a sacred bond where two lives unite in love, warmth, and lifelong companionship. With the blessings of our elders and loved ones,',
      groomParents: 'Son of Mrs. Pratibha & Mr. Ajay Vijay Pabshettiwar',
      groomGrand: 'Grandson of Late Vijay Baburao Pabshettiwar · Kharadi, Pune',
      brideParents: 'Daughter of Mrs. Vishakha & Mr. Laxmikant Pandurang Uttarwar',
      brideGrand: 'Granddaughter of Late Pandurang Sa. Uttarwar · Yavatmal',
      letterBody2: 'warmly invite you to grace their wedding celebrations with your presence and blessings.',
      letterSignoff: 'With love, The Pabshettiwar & Uttarwar Families',
      calSub: 'Turn the pages to our day',
      leg14: '14 · Simant Pujan & Sangeet',
      leg15: '15 · Shubh Vivah',
      leg20: '20 · Pune Reception',
      bannerDate: 'Monday, 15 February 2027',
      bannerSub: 'Shubh Vivah Muhurat at 10:52 AM',
      schedTitle: 'The Celebrations',
      schedSub: 'How our wedding festivities will unfold',
      ev1Day: 'Sun, Feb 14',
      ev1Time: '5:00 PM',
      ev1Name: 'Simant Pujan',
      ev2Day: 'Sun, Feb 14',
      ev2Time: '7:00 PM',
      ev2Name: 'Sangeet',
      ev3Day: 'Mon, Feb 15',
      ev3Time: '10:52 AM',
      ev3Name: 'Shubh Vivah (Muhurat)',
      ev4Day: 'Mon, Feb 15',
      ev4Time: '2:00 PM',
      ev4Name: 'Saptapadi',
      evYavatmalPlace: 'Mayra Hall, Venetian Hotel, Yavatmal',
      ev5Day: 'Sat, Feb 20',
      ev5Time: '7:00 PM',
      ev5Name: 'Reception (Swagat Samarambh)',
      ev5Place: 'Seasons 24 Banquet Hall No. 1, Wagholi, Pune · Till 10:30 PM',
      whereTitle: 'Where',
      tabYavatmal: 'Wedding · Yavatmal',
      tabPune: 'Reception · Pune',
      dirBtn: 'Get directions',
      infoCeremony: 'Ceremony',
      infoContact: 'Contact',
      replyBtn: 'Reply to the invitation',
      attireLine1: 'For Guests: Traditional Indian Festive or Formal Attire in rich tones of ruby, velvet, champagne, or gold.',
      attireLine2: 'Blessings Only: Kindly note that no gifts or cash envelopes (Aher) will be accepted.',
      note1Title: 'Blessings & Presence',
      note1Body: 'Your love, warmth, and blessings are the greatest gifts we could ask for. Kindly note that no Aher or gifts will be accepted.',
      note2Title: 'Arrival Note',
      note2Body: 'We warmly encourage arriving 15 minutes prior to the Shubh Vivah Muhurat at 10:52 AM on Monday, 15 February 2027.',
      rsvpHeading: 'Will you join us?',
      lblName: 'Full Name',
      lblAttend: 'Will you be attending?',
      optYes: 'Joyfully accepts',
      optNo: 'Regretfully declines',
      lblEvents: 'Celebrations Attending',
      optBoth: 'Both Yavatmal Wedding & Pune Reception',
      optWed: 'Yavatmal Wedding (Feb 14–15)',
      optRec: 'Pune Reception (Feb 20)',
      lblGuests: 'Number of Guests',
      rsvpSubmit: 'Reply to the invitation',
      confirmThanks: 'Thank You!',
      rsvpReset: 'Update response',
      footerFamilies: 'Pabshettiwar & Uttarwar Families',
      nimantrakTitle: '✽ Hosts (Nimantrak) ✽',
      nimantrak1: 'Mr. Sanjay Vijay Pabshettiwar',
      nimantrak2: 'Mr. Abhay Vijay Pabshettiwar',
      nimantrak3: 'Mr. Ajay Vijay Pabshettiwar',
    },
  };

  const venuesByLang = {
    mr: {
      yavatmal: {
        name: 'मायरा हॉल, वेनेशियन हॉटेल',
        address: 'जांब चौफुली, वडगाव रोड, यवतमाळ – ४४२३०१',
        maps: 'https://www.google.com/maps/search/?api=1&query=Venetian+Hotel+Wadgaon+Road+Yavatmal',
        leftInfo: '१४ फेब्रु. (सायं. ५ व ७) व १५ फेब्रु. (सकाळी १०:५२ व दुपारी २)',
        phones: ['+91 9881500073', '+91 9561124496'],
        pinLabel: 'मायरा हॉल, वेनेशियन हॉटेल',
        watermark: 'YAVATMAL',
      },
      pune: {
        name: 'सिझन्स् २४ बँक्वेट हॉल नं. १',
        address: 'वाघेश्वर मंदिरासमोर, पुणे-नगर रोड, वाघोली, पुणे – ४१२ २०७',
        maps: 'https://www.google.com/maps/search/?api=1&query=Seasons+24+Banquet+Hall+Wagholi+Pune',
        leftInfo: 'शनिवार, २० फेब्रुवारी २०२७ · सायं. ७:०० ते रात्री १०:३०',
        phones: ['+91 9881500073', '+91 9561124496'],
        pinLabel: 'सिझन्स् २४ बँक्वेट हॉल नं. १',
        watermark: 'PUNE',
      },
    },
    en: {
      yavatmal: {
        name: 'Mayra Hall, Venetian Hotel',
        address: 'Jamb Chouphuli, Wadgaon Road, Yavatmal – 442301',
        maps: 'https://www.google.com/maps/search/?api=1&query=Venetian+Hotel+Wadgaon+Road+Yavatmal',
        leftInfo: 'Feb 14 (5 PM & 7 PM) & Feb 15 (10:52 AM & 2 PM)',
        phones: ['+91 9881500073', '+91 9561124496'],
        pinLabel: 'Mayra Hall, Venetian Hotel',
        watermark: 'YAVATMAL',
      },
      pune: {
        name: 'Seasons 24 Banquet Hall No. 1',
        address: 'Opp. Wagheshwar Temple, Pune-Nagar Road, Wagholi, Pune – 412207',
        maps: 'https://www.google.com/maps/search/?api=1&query=Seasons+24+Banquet+Hall+Wagholi+Pune',
        leftInfo: 'Saturday, Feb 20, 2027 · 7:00 PM – 10:30 PM',
        phones: ['+91 9881500073', '+91 9561124496'],
        pinLabel: 'Seasons 24 Banquet Hall No. 1',
        watermark: 'PUNE',
      },
    },
  };

  const tabYavatmal = document.getElementById('tab-yavatmal');
  const tabPune = document.getElementById('tab-pune');
  const venueNameEl = document.getElementById('venue-name');
  const venueAddrEl = document.getElementById('venue-address');
  const venueDirEl = document.getElementById('venue-directions');
  const infoLeftEl = document.getElementById('info-left');
  const infoRightEl = document.getElementById('info-right');
  const mapPinLabelEl = document.getElementById('map-pin-label');
  const mapWatermarkEl = document.getElementById('map-city-watermark');

  const venueArchImgEl = document.getElementById('venue-arch-img');

  function selectVenue(key) {
    currentVenueKey = key;
    const v = venuesByLang[currentLang][key];
    tabYavatmal.classList.toggle('active', key === 'yavatmal');
    tabPune.classList.toggle('active', key === 'pune');
    tabYavatmal.setAttribute('aria-selected', String(key === 'yavatmal'));
    tabPune.setAttribute('aria-selected', String(key === 'pune'));

    if (venueArchImgEl) {
      venueArchImgEl.src = key === 'pune' ? 'assets/venue-seasons24.jpg' : 'assets/venue-venetian.jpg';
      venueArchImgEl.alt = v.name;
    }

    venueNameEl.textContent = v.name;
    venueAddrEl.textContent = v.address;
    venueDirEl.href = v.maps;
    infoLeftEl.textContent = v.leftInfo;
    infoRightEl.textContent = '';
    v.phones.forEach((phone, idx) => {
      if (idx > 0) infoRightEl.appendChild(document.createElement('br'));
      infoRightEl.appendChild(document.createTextNode(phone));
    });
    mapPinLabelEl.textContent = v.pinLabel;
    mapWatermarkEl.textContent = v.watermark;
  }

  let userClickedVenue = false;
  tabYavatmal.addEventListener('click', () => { userClickedVenue = true; selectVenue('yavatmal'); });
  tabPune.addEventListener('click', () => { userClickedVenue = true; selectVenue('pune'); });

  const whereSection = document.getElementById('where-section');
  let venueAutoTimer = null;
  if (whereSection) {
    const whereObserver = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !userClickedVenue) {
        clearTimeout(venueAutoTimer);
        venueAutoTimer = setTimeout(() => {
          if (!userClickedVenue) {
            selectVenue(currentVenueKey === 'yavatmal' ? 'pune' : 'yavatmal');
          }
        }, 2800);
      } else {
        clearTimeout(venueAutoTimer);
      }
    }, { threshold: 0.35 });
    whereObserver.observe(whereSection);
  }

  const langToggleBtn = document.getElementById('lang-toggle');
  function applyLanguage(lang) {
    currentLang = lang;
    const dict = i18n[lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    const isOpen = envelope.classList.contains('is-open');
    toggleEnvelopeBtn.textContent = lang === 'en'
      ? (isOpen ? 'Close the letter' : 'Open the letter')
      : (isOpen ? 'पत्रिका बंद करा' : 'निमंत्रण पत्रिका उघडा');
    document.getElementById('guest-name').placeholder = lang === 'en' ? 'Enter your full name' : 'आपले पूर्ण नाव लिहा';
    langToggleBtn.querySelector('span').textContent = lang === 'en' ? 'मराठी' : 'English';
    selectVenue(currentVenueKey);
  }

  langToggleBtn.addEventListener('click', () => {
    applyLanguage(currentLang === 'mr' ? 'en' : 'mr');
    window.scrollTo({ top: 0, behavior: 'instant' });
    clearTimeout(autoOpenTimer);
    closeCurtains();
    autoOpenTimer = setTimeout(() => openCurtains(), 1000);
  });

  // 7. RSVP FORM (SHARED STORAGE FOR /admin) & RUBY STARDUST SPARKLE FINALE
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpConfirm = document.getElementById('rsvp-confirmation');
  const confirmMessage = document.getElementById('confirm-message');
  const rsvpResetBtn = document.getElementById('rsvp-reset-btn');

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
    const name = document.getElementById('guest-name').value.trim();
    const attendance = document.getElementById('attendance').value;
    const eventsSelect = document.getElementById('events');
    const eventScope = eventsSelect.value; // 'both' | 'yavatmal' | 'pune'
    const eventText = eventsSelect.options[eventsSelect.selectedIndex].text;
    const guests = Math.max(1, parseInt(document.getElementById('guests-count').value, 10) || 1);

    saveSharedRsvp({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      attending: attendance,
      eventScope: attendance === 'yes' ? eventScope : 'none',
      guests: attendance === 'yes' ? guests : 0,
      source: 'Wedding Site (/)',
      createdAt: new Date().toISOString(),
    });

    if (attendance === 'yes') {
      confirmMessage.textContent = currentLang === 'en'
        ? `We are delighted to welcome ${name} (${guests} guest${guests === 1 ? '' : 's'}) for ${eventText}.`
        : `${name} (${guests} पाहुणे) — ${eventText} साठी आपले मनःपूर्वक स्वागत आहे!`;
      triggerSparkleBurst(140);
    } else {
      confirmMessage.textContent = currentLang === 'en'
        ? `Thank you for letting us know, ${name}. You will be missed, and we are grateful for your warm wishes.`
        : `कळविल्याबद्दल धन्यवाद, ${name}. आपल्या शुभाशीर्वादाबद्दल आम्ही आभारी आहोत.`;
    }

    rsvpForm.classList.add('hidden');
    rsvpConfirm.classList.remove('hidden');
  });

  rsvpResetBtn.addEventListener('click', () => {
    rsvpConfirm.classList.add('hidden');
    rsvpForm.classList.remove('hidden');
  });

  // 8. AMBIENT GOLDEN DUST MOTES + RUBY STARDUST BURST
  const canvas = document.getElementById('sparkle-canvas');
  const ctx = canvas.getContext('2d');
  let burstParticles = [];
  const ambientMotes = Array.from({ length: 42 }, (_, idx) => ({
    x: Math.random(),
    y: Math.random(),
    r: idx % 3 === 0 ? Math.random() * 3.2 + 2.2 : Math.random() * 1.8 + 0.6,
    speedY: idx % 3 === 0 ? Math.random() * 0.0007 + 0.0004 : -(Math.random() * 0.0005 + 0.0002),
    sway: Math.random() * Math.PI * 2,
    isPetal: idx % 3 === 0,
    alpha: Math.random() * 0.5 + 0.18,
  }));

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function triggerSparkleBurst(count = 110) {
    const colors = ['#fae9b8', '#d6ac54', '#b31828', '#ff4d63'];
    for (let i = 0; i < count; i += 1) {
      burstParticles.push({
        x: Math.random() * canvas.width,
        y: canvas.height * 0.65 + (Math.random() - 0.5) * 160,
        vx: (Math.random() - 0.5) * 4.5,
        vy: -Math.random() * 6.5 - 2,
        size: Math.random() * 3.5 + 1.5,
        alpha: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  function animateSparkles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle floating gold dust motes & drifting ruby petals
    ambientMotes.forEach((m) => {
      m.y += m.speedY;
      m.sway += 0.02;
      if (m.y < 0) m.y = 1;
      if (m.y > 1) m.y = 0;

      const px = m.x * canvas.width + Math.sin(m.sway) * (m.isPetal ? 18 : 6);
      const py = m.y * canvas.height;
      ctx.save();
      ctx.globalAlpha = m.alpha;
      if (m.isPetal) {
        ctx.translate(px, py);
        ctx.rotate(Math.sin(m.sway) * 0.8);
        ctx.fillStyle = '#9e1322';
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r * 1.4, m.r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fae9b8';
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Celebration burst particles
    burstParticles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.alpha -= 0.011;
      if (p.alpha > 0) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    burstParticles = burstParticles.filter((p) => p.alpha > 0);
    ctx.globalAlpha = 1;
    requestAnimationFrame(animateSparkles);
  }
  requestAnimationFrame(animateSparkles);

  // 9. 120FPS BUTTER-SMOOTH AUTO-SCROLL WITH 1S FINGER-INTERRUPT RESUME
  let autoScrollEnabled = false;
  let userInteracting = false;
  let resumeTimer = null;
  let lastFrameTs = 0;
  let scrollStartTs = 0;
  let virtualScrollY = 0;
  let autoOpenedLetter = false;
  const SCROLL_SPEED_PX_PER_SEC = 105;

  function pauseAutoScroll(resumeDelay = 1000) {
    userInteracting = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) {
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

    if (autoScrollEnabled && !userInteracting && heroStage.classList.contains('is-open')) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (virtualScrollY < maxScroll - 2) {
        // Smooth 0.6s ease-in ramp so scrolling never jerks on start
        const ramp = Math.min(1, (ts - scrollStartTs) / 600);
        const speed = SCROLL_SPEED_PX_PER_SEC * (0.25 + 0.75 * ramp);
        virtualScrollY = Math.min(maxScroll, virtualScrollY + speed * dt);
        window.scrollTo({ top: virtualScrollY, behavior: 'instant' });

        // Auto-open the envelope letter when scrolled into view
        if (!autoOpenedLetter) {
          const envRect = envelope.getBoundingClientRect();
          if (envRect.top < window.innerHeight * 0.72) {
            autoOpenedLetter = true;
            setEnvelopeOpen(true);
          }
        }
      }
    }
    requestAnimationFrame(autoScrollStep);
  }

  // Start auto-scroll 1s after curtains open
  const originalOpenCurtains = openCurtains;
  openCurtains = function patchedOpenCurtains() {
    originalOpenCurtains();
    setTimeout(() => {
      virtualScrollY = window.scrollY;
      autoScrollEnabled = true;
      lastFrameTs = performance.now();
      scrollStartTs = lastFrameTs;
    }, 1000);
  };
  requestAnimationFrame(autoScrollStep);
});
