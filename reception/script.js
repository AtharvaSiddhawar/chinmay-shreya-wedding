document.addEventListener('DOMContentLoaded', () => {
  // 1. FLOATING ROSE PETALS, GOLDEN POLLEN & BURST CANVAS
  const petalCanvas = document.getElementById('petal-canvas');
  const pCtx = petalCanvas.getContext('2d');
  let burstParticles = [];

  const ambientPetals = Array.from({ length: 34 }, (_, idx) => ({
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

  function triggerBurst(originX, originY, count = 90) {
    const colors = ['#f3dc9f', '#c99d49', '#7a1824', '#e8b4b8'];
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 1.5;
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

  // 2. WAX SEAL ENVELOPE INTRO WITH LIGHT & PETAL BURST
  const waxIntro = document.getElementById('wax-intro');
  const openSealBtn = document.getElementById('open-seal-btn');

  function openSealIntro() {
    if (waxIntro.classList.contains('is-bursting')) return;
    const rect = openSealBtn.getBoundingClientRect();
    triggerBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 110);
    waxIntro.classList.add('is-bursting');
    setTimeout(() => {
      waxIntro.classList.add('is-opened');
      document.body.classList.add('is-revealed');
    }, 650);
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
    { threshold: 0.08, rootMargin: '0px 0px -10px 0px' }
  );
  scrollEls.forEach((el) => scrollObserver.observe(el));

  // 4. AMBIENT ROMANTIC MUSIC TOGGLE (Web Audio API)
  const musicToggle = document.getElementById('music-toggle');
  let audioCtx = null;
  let musicInterval = null;
  let isPlaying = false;

  function playSoftChord() {
    if (!audioCtx) return;
    const notes = [261.63, 329.63, 392.0, 493.88];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const now = audioCtx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.6 + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.15);
      osc.stop(now + 3.3);
    });
  }

  musicToggle.addEventListener('click', () => {
    isPlaying = !isPlaying;
    musicToggle.classList.toggle('is-playing', isPlaying);
    musicToggle.setAttribute('aria-pressed', String(isPlaying));

    if (isPlaying) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      playSoftChord();
      musicInterval = setInterval(playSoftChord, 3400);
    } else if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
  });

  // 5. LIVE COUNTDOWN TO RECEPTION (20 FEBRUARY 2027, 7:00 PM IST)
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

  // 6. RSVP WAX-SEAL MODAL + BURST
  const openModalBtn = document.getElementById('open-rsvp-modal-btn');
  const closeModalBtn = document.getElementById('close-rsvp-modal-btn');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const rsvpModal = document.getElementById('rsvp-modal');
  const rsvpForm = document.getElementById('reception-rsvp-form');
  const recConfirm = document.getElementById('rec-confirmation');
  const recConfirmMsg = document.getElementById('rec-confirm-msg');

  function openModal() {
    rsvpModal.classList.remove('hidden');
  }

  function closeModal() {
    rsvpModal.classList.add('hidden');
  }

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
      triggerBurst(window.innerWidth / 2, window.innerHeight / 2, 120);
    } else {
      recConfirmMsg.textContent = `Thank you for letting us know, ${name}. You will be missed at the reception, and we are grateful for your warm blessings.`;
    }

    rsvpForm.classList.add('hidden');
    recConfirm.classList.remove('hidden');
  });
});
