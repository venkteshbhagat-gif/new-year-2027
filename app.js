(() => {
  'use strict';

  // 1 January 2027, 12:00:00 AM IST (UTC+05:30)
  const UNLOCK_AT_MS = 1798741800000;
  const FINAL_STRETCH_MS = 48 * 60 * 60 * 1000;

  const countdownView = document.getElementById('countdownView');
  const vaultCardEl = document.getElementById('vaultCard');
  const countdownGridEl = document.getElementById('countdownGrid');
  const daysEl = document.getElementById('days');
  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const progressFillEl = document.getElementById('progressFill');
  const progressPercentEl = document.getElementById('progressPercent');
  const statusTextEl = document.getElementById('statusText');
  const serverTimeEl = document.getElementById('serverTimeDisplay');
  const sparkleBtn = document.getElementById('sparkleBtn');
  const revealOverlay = document.getElementById('revealOverlay');
  const celebrationMount = document.getElementById('celebrationMount');
  const celebrationTemplate = document.getElementById('celebrationTemplate');

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const istFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  let clockOffsetMs = 0;
  let serverSynced = false;
  let mode = 'countdown'; // 'countdown' | 'unlocking' | 'celebration'
  let syncInFlight = false;
  let tickTimer = null;
  let syncTimer = null;
  let fireworkInterval = null;

  // --- Shared Fullscreen Sky Canvas (Stars + Bokeh + Sparkles -> Fireworks) ---
  const canvas = document.getElementById('skyCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const palettes = [
    ['#fff6d1', '#f5d080', '#d49a3a'],
    ['#ffe8ef', '#f2a6b8', '#e07a9c'],
    ['#e6f0ff', '#a8c8ff', '#6c98f0'],
    ['#fff9e2', '#ffd166', '#ff9f43'],
    ['#e6fff5', '#8ff5c4', '#4ecdc4'],
  ];

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let stars = [];
  let bokeh = [];
  let rockets = [];
  let particles = [];

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function resizeSky() {
    if (!canvas || !ctx) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewWidth = window.innerWidth;
    viewHeight = window.innerHeight;
    canvas.width = Math.floor(viewWidth * dpr);
    canvas.height = Math.floor(viewHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const starCount = Math.min(130, Math.max(48, Math.floor((viewWidth * viewHeight) / 11500)));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * viewWidth,
      y: Math.random() * viewHeight,
      r: randomRange(0.4, 1.5),
      alpha: randomRange(0.2, 0.78),
      speed: randomRange(0.002, 0.006),
      phase: Math.random() * Math.PI * 2,
      warm: Math.random() > 0.58,
    }));

    const bokehCount = Math.min(18, Math.max(8, Math.floor(viewWidth / 90)));
    bokeh = Array.from({ length: bokehCount }, () => ({
      x: Math.random() * viewWidth,
      y: Math.random() * viewHeight,
      r: randomRange(10, 28),
      vy: randomRange(-0.18, -0.05),
      vx: randomRange(-0.08, 0.08),
      alpha: randomRange(0.035, 0.095),
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function spawnSparkleBurst(x, y) {
    const colors = ['#fffdf0', '#fde8b0', '#f5d080', '#f7b96b'];
    const count = prefersReducedMotion ? 16 : 34;
    for (let i = 0; i < count; i += 1) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = randomRange(0.9, 3.8);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomRange(0.2, 0.9),
        alpha: 1,
        decay: randomRange(0.016, 0.032),
        size: randomRange(1.2, 2.8),
        color: colors[i % colors.length],
        gravity: randomRange(0.02, 0.045),
      });
    }
  }

  function explodeFirework(x, y, palette) {
    const colors = palette || palettes[Math.floor(Math.random() * palettes.length)];
    const count = prefersReducedMotion ? 26 : 58;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + randomRange(-0.08, 0.08);
      const speed = randomRange(1.4, 5.2);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: randomRange(0.011, 0.022),
        size: randomRange(1.4, 3.1),
        color: colors[i % colors.length],
        gravity: randomRange(0.035, 0.065),
      });
    }
  }

  function launchRocket(targetX, targetY) {
    const tx = typeof targetX === 'number' ? targetX : randomRange(viewWidth * 0.14, viewWidth * 0.86);
    const ty = typeof targetY === 'number' ? targetY : randomRange(viewHeight * 0.12, viewHeight * 0.44);
    const startX = tx + randomRange(-60, 60);
    const startY = viewHeight + 12;
    const distance = Math.hypot(tx - startX, ty - startY);
    const speed = randomRange(8.5, 11.5);
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    rockets.push({
      x: startX,
      y: startY,
      tx,
      ty,
      vx: ((tx - startX) / distance) * speed,
      vy: ((ty - startY) / distance) * speed,
      color: palette[0],
      palette,
    });
  }

  function launchSalvo(count, spreadDelayMs = 210) {
    for (let i = 0; i < count; i += 1) {
      window.setTimeout(() => {
        const x = randomRange(viewWidth * 0.12, viewWidth * 0.88);
        const y = randomRange(viewHeight * 0.12, viewHeight * 0.42);
        if (prefersReducedMotion) {
          explodeFirework(x, y);
        } else {
          launchRocket(x, y);
        }
      }, i * spreadDelayMs);
    }
  }

  function renderSky(now) {
    if (!ctx) {
      return;
    }
    ctx.clearRect(0, 0, viewWidth, viewHeight);

    // Stars
    for (const s of stars) {
      const twinkle = prefersReducedMotion ? 1 : 0.52 + 0.48 * Math.sin(now * s.speed + s.phase);
      const alpha = s.alpha * twinkle;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.warm
        ? `rgba(253, 232, 176, ${alpha.toFixed(3)})`
        : `rgba(218, 228, 255, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Soft drifting golden bokeh lights
    for (const b of bokeh) {
      if (!prefersReducedMotion) {
        b.y += b.vy;
        b.x += b.vx;
        if (b.y < -b.r * 2) {
          b.y = viewHeight + b.r * 2;
          b.x = Math.random() * viewWidth;
        }
        if (b.x < -b.r * 2) b.x = viewWidth + b.r * 2;
        if (b.x > viewWidth + b.r * 2) b.x = -b.r * 2;
      }
      const pulse = prefersReducedMotion ? 1 : 0.72 + 0.28 * Math.sin(now * 0.0012 + b.phase);
      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      grad.addColorStop(0, `rgba(253, 232, 176, ${(b.alpha * pulse).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(253, 232, 176, 0)');
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Active rockets
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = r.color;
      ctx.fill();

      if (r.y <= r.ty || Math.hypot(r.tx - r.x, r.ty - r.y) < 12) {
        explodeFirework(r.tx, r.ty, r.palette);
        rockets.splice(i, 1);
      }
    }

    // Sparkles & firework particles
    ctx.globalCompositeOperation = 'lighter';
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      if (p.alpha <= 0.02) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (!prefersReducedMotion || rockets.length > 0 || particles.length > 0) {
      window.requestAnimationFrame(renderSky);
    }
  }

  resizeSky();
  window.addEventListener('resize', resizeSky);
  window.requestAnimationFrame(renderSky);

  if (sparkleBtn) {
    sparkleBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const rect = sparkleBtn.getBoundingClientRect();
      spawnSparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      spawnSparkleBurst(randomRange(viewWidth * 0.2, viewWidth * 0.8), randomRange(viewHeight * 0.16, viewHeight * 0.42));
      if (prefersReducedMotion) {
        window.requestAnimationFrame(renderSky);
      }
    });
  }

  document.addEventListener('click', (event) => {
    const interactive = event.target.closest('button, input, textarea, a, .vault-card, .card, form');
    if (interactive) {
      return;
    }
    if (mode === 'celebration') {
      if (prefersReducedMotion) {
        explodeFirework(event.clientX, event.clientY);
        window.requestAnimationFrame(renderSky);
      } else {
        launchRocket(event.clientX, event.clientY);
      }
    } else {
      spawnSparkleBurst(event.clientX, event.clientY);
      if (prefersReducedMotion) {
        window.requestAnimationFrame(renderSky);
      }
    }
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

  async function syncServerTime() {
    if (syncInFlight || mode !== 'countdown') {
      return false;
    }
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
      statusTextEl.textContent = 'Server clock verified · IST';
      renderCountdown();
      const remaining = UNLOCK_AT_MS - (Date.now() + clockOffsetMs);
      if (remaining <= 0) {
        beginMidnightUnlock();
        return true;
      }
      scheduleNextSync(remaining);
      return false;
    } catch {
      if (!serverSynced) {
        statusTextEl.textContent = 'Local clock (offline)';
      }
      renderCountdown();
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

  function scheduleNextSync(remainingMs) {
    window.clearTimeout(syncTimer);
    if (mode !== 'countdown') {
      return;
    }
    const delay = remainingMs <= 15000 ? 2000 : 30000;
    syncTimer = window.setTimeout(syncServerTime, delay);
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function renderCountdown() {
    if (mode !== 'countdown') {
      return;
    }
    const estimatedNow = Date.now() + clockOffsetMs;
    const remaining = Math.max(0, UNLOCK_AT_MS - estimatedNow);
    const totalSeconds = Math.floor(remaining / 1000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    daysEl.textContent = pad(days);
    hoursEl.textContent = pad(hours);
    minutesEl.textContent = pad(minutes);
    secondsEl.textContent = pad(seconds);

    if (remaining <= 10000 && remaining > 0) {
      countdownGridEl.classList.add('final-countdown');
    } else {
      countdownGridEl.classList.remove('final-countdown');
    }

    const elapsedInWindow = Math.min(FINAL_STRETCH_MS, Math.max(0, FINAL_STRETCH_MS - remaining));
    const pct = (elapsedInWindow / FINAL_STRETCH_MS) * 100;
    if (progressFillEl && progressPercentEl) {
      progressFillEl.style.width = `${pct.toFixed(1)}%`;
      progressPercentEl.textContent = `${pct.toFixed(1)}%`;
    }

    const clockLabel = serverSynced ? 'Server time' : 'Local time';
    serverTimeEl.textContent = `${clockLabel}: ${istFormatter.format(new Date(estimatedNow))} IST`;

    if (remaining <= 0 && !syncInFlight) {
      statusTextEl.textContent = 'Confirming midnight with server…';
      syncServerTime();
    }
  }

  // --- Midnight Reveal & Celebration Init ---
  function initCelebrationInteractions() {
    const launchBtn = document.getElementById('launchFireworksBtn');
    if (launchBtn) {
      launchBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        launchSalvo(5, 160);
        if (prefersReducedMotion) {
          window.requestAnimationFrame(renderSky);
        }
      });
    }

    // Sealed Surprise Envelope
    const envelopeEl = document.getElementById('envelope');
    const envelopeToggleBtn = document.getElementById('envelopeToggle');
    const envelopeCtaBtn = document.getElementById('envelopeCtaBtn');
    const letterEl = document.getElementById('surpriseLetter');
    let envelopeOpen = false;

    function setEnvelopeState(open) {
      envelopeOpen = open;
      if (!envelopeEl || !envelopeToggleBtn || !envelopeCtaBtn || !letterEl) {
        return;
      }
      envelopeEl.classList.toggle('is-open', envelopeOpen);
      const expanded = String(envelopeOpen);
      envelopeToggleBtn.setAttribute('aria-expanded', expanded);
      envelopeCtaBtn.setAttribute('aria-expanded', expanded);
      letterEl.setAttribute('aria-hidden', String(!envelopeOpen));
      envelopeCtaBtn.textContent = envelopeOpen ? 'Fold Back Into Envelope' : 'Open Your 2027 Surprise';
      if (envelopeOpen) {
        launchSalvo(6, 150);
      }
    }

    if (envelopeToggleBtn) {
      envelopeToggleBtn.addEventListener('click', () => setEnvelopeState(!envelopeOpen));
    }
    if (envelopeCtaBtn) {
      envelopeCtaBtn.addEventListener('click', () => setEnvelopeState(!envelopeOpen));
    }

    // Release a 2027 Wish
    const WISH_STORAGE_KEY = 'ny2027_wishes_v1';
    const wishForm = document.getElementById('wishForm');
    const wishInput = document.getElementById('wishInput');
    const wishList = document.getElementById('wishList');
    const wishCount = document.getElementById('wishCount');
    const clearWishesBtn = document.getElementById('clearWishesBtn');
    const lanternLayer = document.getElementById('lanternLayer');

    function loadWishes() {
      try {
        const raw = window.localStorage.getItem(WISH_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((w) => w && typeof w.text === 'string') : [];
      } catch {
        return [];
      }
    }

    function saveWishes(items) {
      try {
        window.localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(items));
      } catch {
        // Ignore privacy-mode or storage errors
      }
    }

    function renderWishes(items) {
      if (!wishList || !wishCount || !clearWishesBtn) return;
      wishList.textContent = '';
      for (const wish of items) {
        const li = document.createElement('li');
        li.className = 'wish-item';
        const textSpan = document.createElement('span');
        textSpan.className = 'wish-item-text';
        textSpan.textContent = wish.text;
        const timeSpan = document.createElement('span');
        timeSpan.className = 'wish-item-time';
        timeSpan.textContent = wish.time || '2027';
        li.appendChild(textSpan);
        li.appendChild(timeSpan);
        wishList.appendChild(li);
      }
      if (items.length === 0) {
        wishCount.textContent = 'No wishes released yet';
        clearWishesBtn.hidden = true;
      } else {
        wishCount.textContent = items.length === 1 ? '1 wish released into 2027' : `${items.length} wishes released into 2027`;
        clearWishesBtn.hidden = false;
      }
    }

    function spawnLantern(text) {
      if (!lanternLayer || prefersReducedMotion) return;
      const lantern = document.createElement('div');
      lantern.className = 'wish-lantern';
      lantern.textContent = text;
      lantern.style.left = `${randomRange(18, 82).toFixed(1)}%`;
      lantern.style.setProperty('--drift', `${randomRange(-42, 42).toFixed(0)}px`);
      lantern.style.setProperty('--duration', `${randomRange(6.5, 8.8).toFixed(1)}s`);
      lanternLayer.appendChild(lantern);
      lantern.addEventListener('animationend', () => lantern.remove());
      window.setTimeout(() => lantern.remove(), 9500);
    }

    let wishes = loadWishes();
    renderWishes(wishes);

    if (wishForm && wishInput) {
      wishForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const text = wishInput.value.trim();
        if (!text) return;
        const timeLabel = new Intl.DateTimeFormat('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(new Date());
        wishes = [{ text, time: timeLabel }, ...wishes].slice(0, 30);
        saveWishes(wishes);
        renderWishes(wishes);
        spawnLantern(text);
        launchSalvo(2, 180);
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
  }

  function mountCelebration() {
    mode = 'celebration';
    document.title = 'Happy New Year 2027!';
    countdownView.hidden = true;
    celebrationMount.textContent = '';
    if (celebrationTemplate) {
      celebrationMount.appendChild(celebrationTemplate.content.cloneNode(true));
    }
    celebrationMount.hidden = false;
    initCelebrationInteractions();

    if (!prefersReducedMotion) {
      launchSalvo(5, 220);
      fireworkInterval = window.setInterval(() => {
        if (!document.hidden && rockets.length < 3 && particles.length < 220) {
          launchRocket();
        }
      }, 3400);
    } else {
      explodeFirework(viewWidth * 0.25, viewHeight * 0.25);
      explodeFirework(viewWidth * 0.75, viewHeight * 0.22);
      window.requestAnimationFrame(renderSky);
    }
  }

  function beginMidnightUnlock() {
    if (mode !== 'countdown') {
      return;
    }
    mode = 'unlocking';
    window.clearInterval(tickTimer);
    window.clearTimeout(syncTimer);
    daysEl.textContent = '00';
    hoursEl.textContent = '00';
    minutesEl.textContent = '00';
    secondsEl.textContent = '00';
    if (progressFillEl && progressPercentEl) {
      progressFillEl.style.width = '100%';
      progressPercentEl.textContent = '100.0%';
    }
    vaultCardEl.classList.add('unlocking');
    statusTextEl.textContent = 'Unlocking 2027…';

    if (revealOverlay) {
      revealOverlay.hidden = false;
    }

    window.setTimeout(() => {
      mountCelebration();
      if (revealOverlay) {
        revealOverlay.classList.add('fade-out');
        window.setTimeout(() => {
          revealOverlay.hidden = true;
        }, 620);
      }
    }, 1050);
  }

  // Start countdown
  renderCountdown();
  syncServerTime();
  tickTimer = window.setInterval(renderCountdown, 200);
})();
