(() => {
  'use strict';

  // 1 January 2027, 12:00:00 AM IST (UTC+05:30)
  const UNLOCK_AT_MS = 1798741800000;

  const params = new URLSearchParams(window.location.search);
  let currentView = params.get('view') === 'unlocked' ? 'unlocked' : 'countdown';

  const countdownView = document.getElementById('countdownView');
  const celebrationView = document.getElementById('celebrationView');
  const revealOverlay = document.getElementById('revealOverlay');
  const daysEl = document.getElementById('days');
  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const clockReadoutEl = document.getElementById('clockReadout');
  const sparkleBtn = document.getElementById('sparkleBtn');
  const paintFireworksBtn = document.getElementById('paintFireworksBtn');
  const replayMidnightBtn = document.getElementById('replayMidnightBtn');

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const istFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  // --- Organic Watercolor Splatter & Hand-Drawn Ink Star Canvas ---
  const canvas = document.getElementById('paintCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let blotches = [];
  let doodles = [];
  let fireworkInterval = null;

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

    // Delicate 4-point or 6-point ink star sparkle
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

  function paintWatercolorBurst(x, y, isFirework = false) {
    const color = WASH_PALETTE[Math.floor(Math.random() * WASH_PALETTE.length)];
    const [r, g, b] = color;

    // Soft blooming pigment wash
    blotches.push({
      x,
      y,
      radius: isFirework ? randomRange(14, 24) : randomRange(8, 14),
      maxRadius: isFirework ? randomRange(68, 118) : randomRange(38, 66),
      alpha: isFirework ? 0.34 : 0.28,
      color: `${r}, ${g}, ${b}`,
    });

    // Tiny loose paint splatters & hand-drawn ink stars
    const count = prefersReducedMotion ? 5 : isFirework ? 16 : 9;
    for (let i = 0; i < count; i += 1) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = isFirework ? randomRange(1.2, 4.2) : randomRange(0.7, 2.5);
      const c = WASH_PALETTE[(i + Math.floor(Math.random() * WASH_PALETTE.length)) % WASH_PALETTE.length];
      const isStar = i % 3 === 0;
      doodles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: isStar ? randomRange(6, 12) : randomRange(2, 5.2),
        alpha: randomRange(0.55, 0.92),
        decay: randomRange(0.008, 0.017),
        isStar,
        points: Math.random() > 0.45 ? 4 : 6,
        rot: randomRange(0, Math.PI),
        color: isStar ? '#c28b3c' : `rgb(${c[0]}, ${c[1]}, ${c[2]})`,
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

    // Expanding watercolor blooms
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

    // Drifting ink stars & paint droplets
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
      if (d.isStar) {
        drawHandStar(d.x, d.y, d.size, d.points, d.color, d.alpha, d.rot);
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

  // --- View Switcher ---
  function syncUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('view', currentView);
    window.history.replaceState({}, '', url.toString());
  }

  function applyView(view, withBloom = false) {
    currentView = view === 'unlocked' ? 'unlocked' : 'countdown';
    document.body.setAttribute('data-view', currentView);
    countdownView.hidden = currentView !== 'countdown';
    celebrationView.hidden = currentView !== 'unlocked';
    document.title =
      currentView === 'unlocked'
        ? 'Happy New Year, 2027! · hand-painted journal'
        : 'counting down to our 2027... · hand-painted journal';

    document.querySelectorAll('[data-set-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.setView === currentView);
    });

    window.clearInterval(fireworkInterval);
    if (currentView === 'unlocked') {
      if (withBloom && !prefersReducedMotion) {
        paintSalvo(4, 220);
      }
      if (!prefersReducedMotion) {
        fireworkInterval = window.setInterval(() => {
          if (!document.hidden) {
            const x = Math.random() > 0.5 ? randomRange(width * 0.08, width * 0.25) : randomRange(width * 0.75, width * 0.92);
            paintWatercolorBurst(x, randomRange(height * 0.14, height * 0.55), true);
          }
        }, 3800);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    syncUrl();
  }

  document.querySelectorAll('[data-set-view]').forEach((btn) => {
    btn.addEventListener('click', () => applyView(btn.dataset.setView, true));
  });

  if (replayMidnightBtn) {
    replayMidnightBtn.addEventListener('click', () => {
      if (!revealOverlay) return;
      revealOverlay.classList.remove('fade-out');
      revealOverlay.hidden = false;
      paintSalvo(4, 180);
      window.setTimeout(() => {
        applyView('unlocked', true);
        revealOverlay.classList.add('fade-out');
        window.setTimeout(() => {
          revealOverlay.hidden = true;
        }, 680);
      }, 1150);
    });
  }

  // --- Countdown Timer ---
  function pad(v) {
    return String(v).padStart(2, '0');
  }

  function tickCountdown() {
    const now = Date.now();
    const rem = Math.max(0, UNLOCK_AT_MS - now);
    const totalSec = Math.floor(rem / 1000);
    daysEl.textContent = pad(Math.floor(totalSec / 86400));
    hoursEl.textContent = pad(Math.floor((totalSec % 86400) / 3600));
    minutesEl.textContent = pad(Math.floor((totalSec % 3600) / 60));
    secondsEl.textContent = pad(totalSec % 60);
    if (clockReadoutEl) {
      clockReadoutEl.textContent = `synced to real ist time · ${istFormatter.format(new Date(now))} · opens at 12:00 am`;
    }
  }

  tickCountdown();
  window.setInterval(tickCountdown, 250);

  // --- Interactive Painting Clicks ---
  if (sparkleBtn) {
    sparkleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = sparkleBtn.getBoundingClientRect();
      paintWatercolorBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, false);
      paintWatercolorBurst(randomRange(width * 0.14, width * 0.34), randomRange(height * 0.18, height * 0.45), true);
      paintWatercolorBurst(randomRange(width * 0.66, width * 0.86), randomRange(height * 0.18, height * 0.45), true);
    });
  }

  if (paintFireworksBtn) {
    paintFireworksBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      paintSalvo(5, 190);
    });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('button, input, a, .preview-switcher, form')) return;
    paintWatercolorBurst(e.clientX, e.clientY, currentView === 'unlocked');
  });

  // --- Hand-Painted Sealed Envelope Toggle ---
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

  // --- Pinned Pastel Sticky-Note Wish Board ---
  const WISH_KEY = 'ny2027_journal_notes_v1';
  const NOTE_CLASSES = ['note-blush', 'note-butter', 'note-lavender', 'note-sage', 'note-peach'];
  const NOTE_TILTS = ['-2.2deg', '1.6deg', '-1.1deg', '2.4deg', '-1.8deg', '1.2deg'];

  const wishForm = document.getElementById('wishForm');
  const wishInput = document.getElementById('wishInput');
  const wishList = document.getElementById('wishList');
  const wishCount = document.getElementById('wishCount');
  const clearWishesBtn = document.getElementById('clearWishesBtn');

  function loadWishes() {
    try {
      const raw = window.localStorage.getItem(WISH_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((w) => w && typeof w.text === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveWishes(items) {
    try {
      window.localStorage.setItem(WISH_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }

  function renderWishes(items) {
    if (!wishList || !wishCount || !clearWishesBtn) return;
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
      tm.textContent = wish.time || '2027 ♡';

      li.appendChild(txt);
      li.appendChild(tm);
      wishList.appendChild(li);
    });

    if (items.length === 0) {
      wishCount.textContent = 'no notes pinned yet';
      clearWishesBtn.hidden = true;
    } else {
      wishCount.textContent = items.length === 1 ? '1 note pinned to our page' : `${items.length} notes pinned to our page`;
      clearWishesBtn.hidden = false;
    }
  }

  let wishes = loadWishes();
  renderWishes(wishes);

  if (wishForm && wishInput) {
    wishForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = wishInput.value.trim();
      if (!text) return;
      const timeLabel = `${istFormatter.format(new Date())} ♡`;
      wishes = [{ text, time: timeLabel }, ...wishes].slice(0, 24);
      saveWishes(wishes);
      renderWishes(wishes);
      paintWatercolorBurst(randomRange(width * 0.25, width * 0.75), randomRange(height * 0.35, height * 0.65), true);
      wishInput.value = '';
      wishInput.focus();
    });
  }

  if (clearWishesBtn) {
    clearWishesBtn.addEventListener('click', () => {
      wishes = [];
      saveWishes(wishes);
      renderWishes(wishes);
    });
  }

  applyView(currentView, currentView === 'unlocked');
})();
