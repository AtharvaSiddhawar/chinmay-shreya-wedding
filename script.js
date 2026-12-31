document.addEventListener('DOMContentLoaded', () => {
  // 1. FLOWY INTERACTIVE VELVET CURTAIN PHYSICS + MUSIC
  const heroStage = document.getElementById('hero-stage');
  const curtainCanvas = document.getElementById('curtain-canvas');
  const curtainCtx = curtainCanvas.getContext('2d');
  const replayCurtainsBtn = document.getElementById('replay-curtains-btn');
  const bgMusic = document.getElementById('bg-music');
  const musicToggle = document.getElementById('music-toggle');

  function startMusic() {
    if (!bgMusic || !bgMusic.paused) return;
    bgMusic.play().then(() => {
      musicToggle.classList.add('is-playing');
      musicToggle.setAttribute('aria-pressed', 'true');
    }).catch(() => {});
  }

  musicToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgMusic.paused) {
      bgMusic.play().then(() => {
        musicToggle.classList.add('is-playing');
        musicToggle.setAttribute('aria-pressed', 'true');
      }).catch(() => {});
    } else {
      bgMusic.pause();
      musicToggle.classList.remove('is-playing');
      musicToggle.setAttribute('aria-pressed', 'false');
    }
  });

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

  function openCurtains() {
    targetOpenProgress = 1;
    heroStage.classList.add('is-open');
  }

  function closeCurtains() {
    targetOpenProgress = 0;
    heroStage.classList.remove('is-open');
  }

  // Auto-part after a brief dramatic pause, or user can drag/tap immediately
  let autoOpenTimer = setTimeout(openCurtains, 1100);

  replayCurtainsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimeout(autoOpenTimer);
    closeCurtains();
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

  function animateCurtains() {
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

  // 2. REAL-TIME ANIMATED LIQUID SILK CANVAS
  const silkCanvas = document.getElementById('silk-canvas');
  const silkCtx = silkCanvas.getContext('2d');
  let silkTime = 0;

  function resizeSilk() {
    const rect = silkCanvas.parentElement.getBoundingClientRect();
    silkCanvas.width = Math.max(rect.width, 320);
    silkCanvas.height = Math.max(rect.height, 420);
  }
  window.addEventListener('resize', resizeSilk);
  resizeSilk();

  function drawSilk() {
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

    // Draw flowing specular crimson silk ribbons
    for (let i = 0; i < 6; i += 1) {
      silkCtx.beginPath();
      const baseY = (h / 6) * i + 25;
      silkCtx.moveTo(0, baseY);
      for (let x = 0; x <= w; x += 18) {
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

    requestAnimationFrame(drawSilk);
  }
  requestAnimationFrame(drawSilk);

  // 3. ENVELOPE & LETTER INTERACTION
  const envelope = document.getElementById('envelope');
  const toggleEnvelopeBtn = document.getElementById('toggle-envelope-btn');

  const setEnvelopeOpen = (open) => {
    envelope.classList.toggle('is-open', open);
    envelope.setAttribute('aria-expanded', String(open));
    toggleEnvelopeBtn.textContent = open ? 'Close the letter' : 'Open the letter';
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

  // 4. SAVE THE DATE — 3D PAGE-FLIPPING CALENDAR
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

  let currentMonthIdx = 0; // Start on Dec 2026 and auto-flip to Feb 2027 when scrolled into view!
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

  // 5. SCROLL-TRIGGERED REVEALS + AUTO CALENDAR FLIP
  const revealEls = document.querySelectorAll('.reveal-up');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
  );
  revealEls.forEach((el) => observer.observe(el));

  const calendarSection = document.getElementById('calendar-section');
  const calObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !calendarAutoFlipped) {
          calendarAutoFlipped = true;
          setTimeout(() => {
            currentMonthIdx = 1;
            renderCalendar(true);
          }, 450);
          setTimeout(() => {
            currentMonthIdx = 2;
            renderCalendar(true);
          }, 1050);
        }
      });
    },
    { threshold: 0.25 }
  );
  calObserver.observe(calendarSection);

  // 6. VENUE SWITCHER (YAVATMAL WEDDING / PUNE RECEPTION)
  const venues = {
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

  function selectVenue(key) {
    const v = venues[key];
    tabYavatmal.classList.toggle('active', key === 'yavatmal');
    tabPune.classList.toggle('active', key === 'pune');
    tabYavatmal.setAttribute('aria-selected', String(key === 'yavatmal'));
    tabPune.setAttribute('aria-selected', String(key === 'pune'));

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

  tabYavatmal.addEventListener('click', () => selectVenue('yavatmal'));
  tabPune.addEventListener('click', () => selectVenue('pune'));

  // 7. RSVP FORM & RUBY STARDUST SPARKLE FINALE
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpConfirm = document.getElementById('rsvp-confirmation');
  const confirmMessage = document.getElementById('confirm-message');
  const rsvpResetBtn = document.getElementById('rsvp-reset-btn');

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('guest-name').value.trim();
    const attendance = document.getElementById('attendance').value;
    const eventsSelect = document.getElementById('events');
    const eventText = eventsSelect.options[eventsSelect.selectedIndex].text;
    const guests = document.getElementById('guests-count').value;

    if (attendance === 'yes') {
      confirmMessage.textContent = `We are delighted to welcome ${name} (${guests} guest${guests === '1' ? '' : 's'}) for ${eventText}.`;
      triggerSparkleBurst(140);
    } else {
      confirmMessage.textContent = `Thank you for letting us know, ${name}. You will be missed, and we are grateful for your warm wishes.`;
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
});
