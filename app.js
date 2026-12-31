(() => {
  'use strict';

  // 1 January 2027, 12:00:00 AM IST (UTC+05:30)
  const UNLOCK_AT_MS = 1798741800000;

  // Shared Google Sheet Wish Board endpoint
  const WISH_SHEET_URL =
    'https://script.google.com/macros/s/AKfycby5jtEqZ6u6MqI_ZbhWhaxh9kaUHJSRn0ATIwdaDsDF83u9F8STAhcfXK18kotmYK_oqg/exec';

  const countdownView = document.getElementById('countdownView');
  const celebrationMount = document.getElementById('celebrationMount');
  const celebrationTemplate = document.getElementById('celebrationTemplate');
  const revealOverlay = document.getElementById('revealOverlay');
  const daysEl = document.getElementById('days');
  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const clockReadoutEl = document.getElementById('clockReadout');
  const sparkleBtn = document.getElementById('sparkleBtn');

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const istFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  let clockOffsetMs = 0;
  let serverSynced = false;
  let syncInFlight = false;
  let mode = 'countdown'; // 'countdown' | 'unlocking' | 'celebration'
  let tickTimer = null;
  let syncTimer = null;
  let fireworkInterval = null;

  // --- Organic Watercolor Splatter & Hand-Drawn Ink Star Canvas ---
  const canvas = document.getElementById('paintCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let blotches = [];
  let doodles = [];

  const WASH_PALETTE = [
    [238, 158, 174], // blush rose
    [244, 188, 148], // warm peach
    [214, 182, 232], // soft lavender
    [172, 206, 228], // powder sky
    [186, 214, 178], // sage leaf
    [236, 198, 122], // warm ochre gold
  ];

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawHandStar(x, y, radius, points, color, alpha, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';

    ctx.beginPath();
    for (let i = 0; i < points; i += 1) {
      const a = (Math.PI * 2 * i) / points;
      const r = i % 2 === 0 ? radius : radius * 0.58;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHandHeart(x, y, size, color, alpha, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const s = size * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.65);
    ctx.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.85, -s * 1.15, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.85, -s * 1.15, s * 1.3, -s * 0.1, 0, s * 0.65);
    ctx.fill();
    ctx.restore();
  }

  function paintWatercolorBurst(x, y, isFirework = false) {
    const color = WASH_PALETTE[Math.floor(Math.random() * WASH_PALETTE.length)];
    const [r, g, b] = color;

    blotches.push({
      x,
      y,
      radius: isFirework ? randomRange(16, 26) : randomRange(10, 18),
      maxRadius: isFirework ? randomRange(74, 124) : randomRange(48, 80),
      alpha: isFirework ? 0.46 : 0.4,
      color: `${r}, ${g}, ${b}`,
    });

    const count = prefersReducedMotion ? 10 : isFirework ? 20 : 14;
    for (let i = 0; i < count; i += 1) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = isFirework ? randomRange(1.4, 4.6) : randomRange(1.0, 3.2);
      const c = WASH_PALETTE[(i + Math.floor(Math.random() * WASH_PALETTE.length)) % WASH_PALETTE.length];
      const kind = i % 5 === 0 ? 'heart' : i % 2 === 0 ? 'star' : 'dot';
      doodles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.35,
        size: kind === 'star' ? randomRange(7, 13) : kind === 'heart' ? randomRange(6, 10) : randomRange(2.5, 5.5),
        alpha: randomRange(0.7, 0.98),
        decay: randomRange(0.007, 0.014),
        kind,
        points: Math.random() > 0.45 ? 4 : 6,
        rot: randomRange(-0.5, 0.5),
        color:
          kind === 'star'
            ? '#c28b3c'
            : kind === 'heart'
              ? '#c86076'
              : `rgb(${c[0]}, ${c[1]}, ${c[2]})`,
      });
    }
  }

  function paintSalvo(count, delayMs = 240) {
    for (let i = 0; i < count; i += 1) {
      window.setTimeout(() => {
        const edgeSide = i % 2 === 0;
        const x = edgeSide ? randomRange(width * 0.08, width * 0.3) : randomRange(width * 0.7, width * 0.92);
        const y = randomRange(height * 0.12, height * 0.56);
        paintWatercolorBurst(x, y, true);
      }, i * delayMs);
    }
  }

  function renderPaint() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    for (let i = blotches.length - 1; i >= 0; i -= 1) {
      const bl = blotches[i];
      bl.radius += (bl.maxRadius - bl.radius) * 0.08;
      bl.alpha -= 0.0045;
      if (bl.alpha <= 0.01) {
        blotches.splice(i, 1);
        continue;
      }
      const grad = ctx.createRadialGradient(bl.x, bl.y, 0, bl.x, bl.y, bl.radius);
      grad.addColorStop(0, `rgba(${bl.color}, ${(bl.alpha * 0.6).toFixed(3)})`);
      grad.addColorStop(0.68, `rgba(${bl.color}, ${bl.alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${bl.color}, 0)`);
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bl.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    for (let i = doodles.length - 1; i >= 0; i -= 1) {
      const d = doodles[i];
      d.vx *= 0.96;
      d.vy = d.vy * 0.96 + 0.02;
      d.x += d.vx;
      d.y += d.vy;
      d.alpha -= d.decay;
      if (d.alpha <= 0.02) {
        doodles.splice(i, 1);
        continue;
      }
      if (d.kind === 'star') {
        drawHandStar(d.x, d.y, d.size, d.points, d.color, d.alpha, d.rot);
      } else if (d.kind === 'heart') {
        drawHandHeart(d.x, d.y, d.size, d.color, d.alpha, d.rot);
      } else {
        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    window.requestAnimationFrame(renderPaint);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.requestAnimationFrame(renderPaint);

  // --- Interactive Painting Clicks ---
  if (sparkleBtn) {
    sparkleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = sparkleBtn.getBoundingClientRect();
      paintWatercolorBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, true);
      window.setTimeout(() => {
        paintWatercolorBurst(randomRange(width * 0.16, width * 0.36), randomRange(height * 0.18, height * 0.48), true);
      }, 90);
      window.setTimeout(() => {
        paintWatercolorBurst(randomRange(width * 0.64, width * 0.84), randomRange(height * 0.18, height * 0.48), true);
      }, 180);
    });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('button, input, a, form')) return;
    paintWatercolorBurst(e.clientX, e.clientY, mode === 'celebration');
  });

  // --- Authoritative Server Time Sync (via same-origin HTTP Date header) ---
  async function fetchServerDateMs(targetUrl) {
    const sep = targetUrl.includes('?') ? '&' : '?';
    const response = await fetch(`${targetUrl}${sep}_t=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const dateHeader = response.headers.get('date');
    if (!dateHeader) {
      throw new Error('Missing Date header');
    }
    const parsed = Date.parse(dateHeader);
    if (Number.isNaN(parsed)) {
      throw new Error('Unparseable Date header');
    }
    return parsed + 500;
  }

  function scheduleNextSync(remainingMs) {
    window.clearTimeout(syncTimer);
    if (mode !== 'countdown') return;
    const delay = remainingMs <= 15000 ? 2000 : 30000;
    syncTimer = window.setTimeout(syncServerTime, delay);
  }

  async function syncServerTime() {
    if (syncInFlight || mode !== 'countdown') return false;
    syncInFlight = true;
    try {
      let serverMs;
      try {
        serverMs = await fetchServerDateMs('./time-ping.txt');
      } catch {
        serverMs = await fetchServerDateMs(window.location.href.split('#')[0]);
      }
      clockOffsetMs = serverMs - Date.now();
      serverSynced = true;
      tickCountdown();
      const remaining = UNLOCK_AT_MS - (Date.now() + clockOffsetMs);
      if (remaining <= 0) {
        beginMidnightUnlock();
        return true;
      }
      scheduleNextSync(remaining);
      return false;
    } catch {
      tickCountdown();
      const remaining = UNLOCK_AT_MS - (Date.now() + clockOffsetMs);
      if (remaining <= 0 && !serverSynced) {
        beginMidnightUnlock();
        return true;
      }
      scheduleNextSync(10000);
      return false;
    } finally {
      syncInFlight = false;
    }
  }

  // --- Countdown Timer ---
  function pad(v) {
    return String(v).padStart(2, '0');
  }

  function tickCountdown() {
    if (mode !== 'countdown') return;
    const estimatedNow = Date.now() + clockOffsetMs;
    const rem = Math.max(0, UNLOCK_AT_MS - estimatedNow);
    const totalSec = Math.floor(rem / 1000);
    daysEl.textContent = pad(Math.floor(totalSec / 86400));
    hoursEl.textContent = pad(Math.floor((totalSec % 86400) / 3600));
    minutesEl.textContent = pad(Math.floor((totalSec % 3600) / 60));
    secondsEl.textContent = pad(totalSec % 60);

    if (clockReadoutEl) {
      if (rem <= 0 && !syncInFlight) {
        clockReadoutEl.textContent = 'confirming midnight with real ist time...';
      } else {
        const prefix = serverSynced ? 'synced to real ist time' : 'ist time';
        clockReadoutEl.textContent = `${prefix} · ${istFormatter.format(new Date(estimatedNow))} · opens at 12:00 am`;
      }
    }

    if (rem <= 0 && !syncInFlight) {
      syncServerTime();
    }
  }

  // --- Celebration View Interactions (mounted only after 12:00 AM IST) ---
  function initCelebrationInteractions() {
    const paintFireworksBtn = document.getElementById('paintFireworksBtn');
    if (paintFireworksBtn) {
      paintFireworksBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        paintSalvo(5, 190);
      });
    }

    // Hand-Painted Sealed Envelope Toggle
    const envelopeToggleBtn = document.getElementById('envelopeToggle');
    const envelopeTextBtn = document.getElementById('envelopeTextBtn');
    const letterSheet = document.getElementById('letterSheet');
    let letterOpen = false;

    function setLetterOpen(open) {
      letterOpen = open;
      if (!envelopeToggleBtn || !envelopeTextBtn || !letterSheet) return;
      letterSheet.hidden = !letterOpen;
      const expanded = String(letterOpen);
      envelopeToggleBtn.setAttribute('aria-expanded', expanded);
      envelopeTextBtn.setAttribute('aria-expanded', expanded);
      envelopeTextBtn.textContent = letterOpen ? 'tuck letter away ♡' : 'open my letter ♡';
      if (letterOpen) {
        paintSalvo(4, 210);
        window.setTimeout(() => {
          letterSheet.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
      }
    }

    if (envelopeToggleBtn) envelopeToggleBtn.addEventListener('click', () => setLetterOpen(!letterOpen));
    if (envelopeTextBtn) envelopeTextBtn.addEventListener('click', () => setLetterOpen(!letterOpen));

    // Pinned Pastel Sticky-Note Wish Board (Google Sheet Shared Sync + Local Fallback)
    const WISH_KEY = 'ny2027_journal_notes_v2';
    const NOTE_CLASSES = ['note-blush', 'note-butter', 'note-lavender', 'note-sage', 'note-peach'];
    const NOTE_TILTS = ['-2.2deg', '1.6deg', '-1.1deg', '2.4deg', '-1.8deg', '1.2deg'];

    const STARTER_WISHES = [
      {
        id: 'starter-1',
        text: 'late-night food runs whenever cravings hit, no questions asked',
        author: 'V',
        time: '1 jan 2027',
      },
      {
        id: 'starter-2',
        text: 'at least one spontaneous trip where we barely have a plan',
        author: 'V',
        time: '1 jan 2027',
      },
      {
        id: 'starter-3',
        text: 'never letting you carry everything alone this year ♡',
        author: 'V',
        time: '1 jan 2027',
      },
    ];

    const wishForm = document.getElementById('wishForm');
    const wishInput = document.getElementById('wishInput');
    const pinWishBtn = document.getElementById('pinWishBtn');
    const wishList = document.getElementById('wishList');
    const wishCount = document.getElementById('wishCount');
    const wishSyncStatus = document.getElementById('wishSyncStatus');
    const authorChips = document.querySelectorAll('.author-chip');
    let selectedAuthor = 'Jiggy';

    authorChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedAuthor = chip.dataset.author || 'Jiggy';
        authorChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle('is-selected', active);
          c.setAttribute('aria-pressed', String(active));
        });
      });
    });

    function setSyncStatus(msg, isError = false) {
      if (!wishSyncStatus) return;
      wishSyncStatus.textContent = msg;
      wishSyncStatus.classList.toggle('is-error', isError);
    }

    function loadLocalWishes() {
      try {
        const raw = window.localStorage.getItem(WISH_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((w) => w && typeof w.text === 'string') : [];
      } catch {
        return [];
      }
    }

    function saveLocalWishes(items) {
      try {
        window.localStorage.setItem(WISH_KEY, JSON.stringify(items));
      } catch {
        // Ignore storage errors
      }
    }

    function mergeWithStarters(dynamicItems) {
      return [...dynamicItems, ...STARTER_WISHES];
    }

    function renderWishes(items) {
      if (!wishList || !wishCount) return;
      wishList.textContent = '';
      items.forEach((wish, idx) => {
        const li = document.createElement('li');
        li.className = `sticky-note ${NOTE_CLASSES[idx % NOTE_CLASSES.length]}`;
        li.style.setProperty('--tilt', NOTE_TILTS[idx % NOTE_TILTS.length]);
        li.style.setProperty('--tape-tilt', idx % 2 === 0 ? '3deg' : '-3deg');

        const txt = document.createElement('span');
        txt.className = 'note-text';
        txt.textContent = wish.text;

        const tm = document.createElement('span');
        tm.className = 'note-time';
        const who = wish.author ? `— ${wish.author}` : '';
        const when = wish.time || '2027';
        tm.textContent = who ? `${who} · ${when} ♡` : `${when} ♡`;

        li.appendChild(txt);
        li.appendChild(tm);
        wishList.appendChild(li);
      });

      wishCount.textContent =
        items.length === 1 ? '1 note pinned to our page' : `${items.length} notes pinned to our page`;
    }

    let dynamicWishes = loadLocalWishes();
    renderWishes(mergeWithStarters(dynamicWishes));

    async function syncWishesFromSheet() {
      if (!WISH_SHEET_URL) return;
      setSyncStatus('· syncing our board...');
      try {
        const res = await fetch(WISH_SHEET_URL, { method: 'GET', cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data && Array.isArray(data.notes)) {
          dynamicWishes = data.notes
            .filter((w) => w && typeof w.text === 'string' && w.text.trim())
            .slice(0, 40);
          saveLocalWishes(dynamicWishes);
          renderWishes(mergeWithStarters(dynamicWishes));
        }
        setSyncStatus('· live shared board ♡');
      } catch {
        setSyncStatus('· offline (showing saved notes)', true);
      }
    }

    syncWishesFromSheet();

    if (wishForm && wishInput) {
      wishForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = wishInput.value.trim();
        if (!text) return;

        const newNote = {
          text,
          author: selectedAuthor,
          time: istFormatter.format(new Date()),
        };

        dynamicWishes = [newNote, ...dynamicWishes].slice(0, 40);
        saveLocalWishes(dynamicWishes);
        renderWishes(mergeWithStarters(dynamicWishes));
        paintWatercolorBurst(randomRange(width * 0.25, width * 0.75), randomRange(height * 0.35, height * 0.65), true);
        wishInput.value = '';
        wishInput.focus();

        if (!WISH_SHEET_URL) return;

        if (pinWishBtn) pinWishBtn.disabled = true;
        setSyncStatus('· saving to our shared board...');
        try {
          const res = await fetch(WISH_SHEET_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(newNote),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const resData = await res.json();
          if (!resData || !resData.ok) throw new Error('Save failed');
          setSyncStatus('· saved for both of us ♡');
        } catch {
          setSyncStatus('· saved on this device (sync retry later)', true);
        } finally {
          if (pinWishBtn) pinWishBtn.disabled = false;
        }
      });
    }
  }

  function mountCelebration() {
    mode = 'celebration';
    document.body.setAttribute('data-view', 'unlocked');
    document.title = 'Happy New Year, 2027! ♡';
    if (countdownView) countdownView.hidden = true;
    if (celebrationMount) {
      celebrationMount.textContent = '';
      if (celebrationTemplate) {
        celebrationMount.appendChild(celebrationTemplate.content.cloneNode(true));
      }
      celebrationMount.hidden = false;
    }
    initCelebrationInteractions();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (!prefersReducedMotion) {
      paintSalvo(4, 220);
      window.clearInterval(fireworkInterval);
      fireworkInterval = window.setInterval(() => {
        if (!document.hidden) {
          const x = Math.random() > 0.5 ? randomRange(width * 0.08, width * 0.25) : randomRange(width * 0.75, width * 0.92);
          paintWatercolorBurst(x, randomRange(height * 0.14, height * 0.55), true);
        }
      }, 3800);
    }
  }

  function beginMidnightUnlock() {
    if (mode !== 'countdown') return;
    mode = 'unlocking';
    window.clearInterval(tickTimer);
    window.clearTimeout(syncTimer);
    daysEl.textContent = '00';
    hoursEl.textContent = '00';
    minutesEl.textContent = '00';
    secondsEl.textContent = '00';
    if (clockReadoutEl) {
      clockReadoutEl.textContent = 'happy new year 2027 ♡';
    }

    if (revealOverlay) {
      revealOverlay.classList.remove('fade-out');
      revealOverlay.hidden = false;
    }
    if (!prefersReducedMotion) {
      paintSalvo(4, 180);
    }

    window.setTimeout(() => {
      mountCelebration();
      if (revealOverlay) {
        revealOverlay.classList.add('fade-out');
        window.setTimeout(() => {
          revealOverlay.hidden = true;
        }, 680);
      }
    }, 1150);
  }

  // --- Automatic Background Music ("Jab Mila Tu") ---
  const bgMusic = document.getElementById('bgMusic');
  if (bgMusic) {
    bgMusic.muted = false;
    bgMusic.volume = 0.65;
    let started = false;
    let skippedIntro = false;

    const removeGestureListeners = () => {
      window.removeEventListener('pointerdown', tryPlayMusic, true);
      window.removeEventListener('click', tryPlayMusic, true);
      window.removeEventListener('touchend', tryPlayMusic, true);
      window.removeEventListener('keydown', tryPlayMusic, true);
    };

    const tryPlayMusic = () => {
      if (started && !bgMusic.paused) return;
      bgMusic.muted = false;
      bgMusic.volume = 0.65;
      const promise = bgMusic.play();
      if (promise && typeof promise.then === 'function') {
        promise
          .then(() => {
            started = true;
            removeGestureListeners();
            if (
              !skippedIntro &&
              bgMusic.currentTime < 2 &&
              bgMusic.seekable &&
              bgMusic.seekable.length > 0 &&
              bgMusic.seekable.end(0) > 3
            ) {
              try {
                bgMusic.currentTime = 2.2;
                skippedIntro = true;
              } catch {
                // Keep playing smoothly from current position
              }
            }
          })
          .catch(() => {
            // Browser blocked autoplay before first interaction; capture listeners will start it immediately
          });
      }
    };

    tryPlayMusic();
    bgMusic.addEventListener('canplay', tryPlayMusic, { once: true });
    window.addEventListener('pointerdown', tryPlayMusic, { capture: true, passive: true });
    window.addEventListener('click', tryPlayMusic, { capture: true, passive: true });
    window.addEventListener('touchend', tryPlayMusic, { capture: true, passive: true });
    window.addEventListener('keydown', tryPlayMusic, { capture: true, passive: true });
  }

  // Start authoritative countdown
  tickCountdown();
  syncServerTime();
  tickTimer = window.setInterval(tickCountdown, 250);
})();
