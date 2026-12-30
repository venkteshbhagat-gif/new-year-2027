# New Year 2027 Hand-Painted Scrapbook — Handoff Guide

Use this guide to pick up editing the **hand-painted, hand-written Pinterest scrapbook** New Year 2027 website from any device (including a cloud Remote Agent on `https://antigravity.google` or another PC).

> **Important:** The draft has **NOT** been published live yet. The live GitHub Pages site (`https://venkteshbhagat-gif.github.io/new-year-2027/`) still serves the earlier `main` branch files until you are ready to publish.

---

## Project Summary

- **Repository:** `https://github.com/venkteshbhagat-gif/new-year-2027`
- **Draft Branch:** `draft/handpainted` (`https://github.com/venkteshbhagat-gif/new-year-2027/tree/draft/handpainted`)
- **Live Site (unchanged):** `https://venkteshbhagat-gif.github.io/new-year-2027/`
- **Unlock Target:** **1 January 2027 at 12:00:00 AM IST** (`2027-01-01T00:00:00+05:30`, Unix epoch `1798741800000` ms)
- **Tone & Mood:** Romantic, warm, intimate, poetic (for someone special)
- **Approved Aesthetic Direction:** **Hand-painted watercolor & hand-written Pinterest art-journal / scrapbook** on warm cold-press cotton paper (`#faf4e8`):
  - **NO** dark glassmorphism, **NO** neon effects, **NO** rectangular dashboard cards/boxes, **NO** SaaS progress bars.
  - Real handwritten typography via Google Fonts: `Homemade Apple` (fountain-pen cursive), `Caveat` (expressive handwriting), `Reenie Beanie` (pencil notes), and `Cormorant Garamond` italic (tiny stamped dates).
  - Translucent pastel washi tape strips, vintage perforated postage stamp (`IST · 2027 · 12:00 AM · JAN 1`), hand-drawn wobbly ink circles & watercolor wash blotches for the countdown, blooming watercolor sparkle/firework canvas, unfolding lined love letter, taped Polaroid keepsake, and pinned pastel sticky-note wish board (`localStorage`).

*(Previous rejected designs: dark obsidian vault, Aurora Festival, and Pastel Sunset Dreamscape — the user specifically chose the hand-painted, hand-written scrapbook style.)*

---

## Draft Files on Branch `draft/handpainted`

All draft files live inside `handpainted/` on branch **`draft/handpainted`**:

| Path | Description |
| --- | --- |
| `handpainted/preview.html` | Both Countdown and Midnight Unlocked scrapbook views + `preview only` switcher |
| `handpainted/preview.css` | Cold-press cotton paper styling, washi tape, postage stamp, sketchy rings, lined letter, Polaroid & sticky-note grid |
| `handpainted/preview.js` | Interactive watercolor splatter & hand-drawn ink star canvas, live IST countdown, envelope toggle, sticky-note wish board |
| `handpainted/serve_preview.py` | Zero-dependency Python 3 local preview server (`http://127.0.0.1:3001`) |
| `handpainted/assets/watercolor-frame.png` | Alpha-transparent botanical floral & golden crescent moon garland (auto-cropped `1344×466`) |
| `handpainted/assets/watercolor-fireworks.png` | Alpha-transparent pastel floral watercolor fireworks centerpiece (`626×598`) |
| `handpainted/assets/watercolor-envelope.png` | Alpha-transparent deckled cream wax-sealed envelope with pressed lavender & rosebuds (`833×624`) |

---

## Quick Editing Guide (for Tomorrow)

1. **Preview locally on any machine with Python 3:**
   ```bash
   git checkout draft/handpainted
   python3 handpainted/serve_preview.py
   ```
   Open `http://127.0.0.1:3001/?view=countdown` or `http://127.0.0.1:3001/?view=unlocked`.
2. **Customize the countdown message & title:**
   Edit `.hand-title` and `.hand-note` inside `#countdownView` in `handpainted/preview.html`.
3. **Customize the surprise love letter:**
   Find `<!-- === CUSTOMIZE YOUR LETTER BELOW === -->` in `handpainted/preview.html` and replace the greeting, paragraphs, and signature.
4. **Add a real photo inside the Polaroid:**
   Save your photo to `handpainted/assets/our-photo.jpg`, then inside `.polaroid-photo` in `handpainted/preview.html`, replace the placeholder `<img>` and remove `.polaroid-placeholder-tag`.
5. **Continue with Antigravity on another device:**
   Open `https://antigravity.google` (or Antigravity on another PC), attach `venkteshbhagat-gif/new-year-2027`, and say:
   > *"Read HANDOFF.md and switch to the `draft/handpainted` branch so we can finish editing my New Year 2027 page."*

---

## Checklist When Ready to Publish Live

When you're 100% happy with your edits and want the hand-painted scrapbook live at `https://venkteshbhagat-gif.github.io/new-year-2027/`:

1. Remove the `<nav class="preview-switcher">` (`preview only`) bar and its CSS/JS handler.
2. Wrap `#celebrationView` inside a `<template>` (so it stays hidden until midnight) and add the same-origin `HEAD ./time-ping.txt` HTTP `Date` header clock sync from `main`'s `app.js` (so changing a visitor's phone/PC clock cannot skip the countdown).
3. Copy the finalized files to the root of `main`:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `assets/watercolor-frame.png`
   - `assets/watercolor-fireworks.png`
   - `assets/watercolor-envelope.png`
   - *(keep `time-ping.txt` and `.nojekyll` on `main`!)*
4. Commit & push to `main` — GitHub Pages automatically deploys within ~30–60 seconds.
