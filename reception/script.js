document.addEventListener('DOMContentLoaded', () => {
  // 1. WAX SEAL ENVELOPE INTRO WITH LIGHT BURST
  const waxIntro = document.getElementById('wax-intro');
  const openSealBtn = document.getElementById('open-seal-btn');

  function openSealIntro() {
    if (waxIntro.classList.contains('is-bursting')) return;
    waxIntro.classList.add('is-bursting');
    setTimeout(() => {
      waxIntro.classList.add('is-opened');
    }, 650);
  }

  openSealBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openSealIntro();
  });

  waxIntro.addEventListener('click', openSealIntro);
  waxIntro.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openSealIntro();
    }
  });

  // 2. AMBIENT ROMANTIC MUSIC TOGGLE (Web Audio API)
  const musicToggle = document.getElementById('music-toggle');
  let audioCtx = null;
  let musicInterval = null;
  let isPlaying = false;

  function playSoftChord() {
    if (!audioCtx) return;
    const notes = [261.63, 329.63, 392.0, 493.88]; // Cmaj7 warm pad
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

  // 3. LIVE COUNTDOWN TO RECEPTION (20 FEBRUARY 2027, 7:00 PM IST)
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
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // 4. RSVP WAX-SEAL MODAL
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
    } else {
      recConfirmMsg.textContent = `Thank you for letting us know, ${name}. You will be missed at the reception, and we are grateful for your warm blessings.`;
    }

    rsvpForm.classList.add('hidden');
    recConfirm.classList.remove('hidden');
  });
});
