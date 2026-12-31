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

  function startMusic() {
    if (!bgMusic || !bgMusic.paused) return;
    bgMusic.play().then(() => {
      musicToggle.classList.add('is-playing');
      musicToggle.setAttribute('aria-pressed', 'true');
    }).catch(() => {});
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
    }, 1250);
  }

  openSealBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openSealIntro();
  });
  waxIntro.addEventListener('click', openSealIntro);

  // 3. SCROLL-TRIGGERED FLOWY REVEALS + SELF-DRAWING TIMELINE
  const scrollEls = document.querySelectorAll('.reveal-float, .reveal-scale, .reveal-tl, .reveal-rose, #rec-schedule');
  const scrollObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -10px 0px' }
  );
  scrollEls.forEach((el) => scrollObserver.observe(el));

  // 4. 3D AUTO-FLIPPING MINI CALENDAR (JAN 2027 -> FEB 2027)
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
  let miniCalFlipped = false;
  const miniCalObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !miniCalFlipped) {
          miniCalFlipped = true;
          setTimeout(() => {
            miniCalPage.classList.add('is-flipping');
            setTimeout(() => {
              renderMiniCal('February', 2027, 1, 28, 20);
              miniCalPage.classList.remove('is-flipping');
            }, 240);
          }, 420);
        }
      });
    },
    { threshold: 0.35 }
  );
  miniCalObserver.observe(miniCalCard);

  // 5. MUSIC TOGGLE BUTTON
  musicToggle.addEventListener('click', () => {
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
    { author: 'Pabshettiwar Family', note: 'Wishing Chinmay & Shreya a lifetime of love, laughter, and togetherness!' },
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
    const raw = localStorage.getItem('cs_reception_wishes');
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
      localStorage.setItem('cs_reception_wishes', JSON.stringify(savedWishes));
    } catch (_) {
      // Ignore storage quota errors
    }
    renderWishes(savedWishes);
    wishForm.reset();
    triggerBurst(window.innerWidth / 2, window.innerHeight * 0.55, 65);
  });

  // 8. RSVP WAX-SEAL MODAL + BURST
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

  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rec-name').value.trim();
    const attending = document.querySelector('input[name="rec_attend"]:checked').value;
    const guests = document.getElementById('rec-guests').value;

    if (attending === 'yes') {
      recConfirmMsg.textContent = `We are delighted to welcome ${name} (${guests} guest${guests === '1' ? '' : 's'}) to Chinmay & Shreya's Reception on Saturday, 20 February 2027 at Seasons 24 Banquet Hall No. 1, Pune.`;
      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, 130);
    } else {
      recConfirmMsg.textContent = `Thank you for letting us know, ${name}. You will be missed at the reception, and we are grateful for your warm blessings.`;
    }

    rsvpForm.classList.add('hidden');
    recConfirm.classList.remove('hidden');
  });
});
