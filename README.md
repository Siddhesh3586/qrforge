# QRForge — QR Code Studio

**Scan karo, kaam ho gaya.** A free, private QR code studio that runs entirely in the browser.

Live: https://siddhesh3586.github.io/qrforge/

## Features

- **6 QR types** — Link/Text, Wi-Fi (guests join without typing the password), UPI payment (optional fixed amount + note), Contact card (vCard), Email (pre-filled subject/body), SMS/Call
- **Live preview** with validation in friendly Hinglish and a payload viewer, so you always see exactly what the QR contains
- **Density meter** — warns when the QR gets too dense to scan reliably at small print sizes
- **7 colour presets** + custom foreground/background colours, poster/card/plain frames, editable caption, optional centre badge
- **PNG export** at 512 / 1024 / 2048 px (poster includes caption), plus a print stylesheet for paper posters
- **Saved list** — keep up to 24 QR codes in localStorage, reload any of them into the builder in one tap
- **Private by design** — Wi-Fi passwords and UPI IDs never leave the device; QR generation happens locally (qrcodejs via CDN), stats/history live in localStorage

Sample presets are clearly labelled as samples — replace them with your own data before use.

## Tech

Vanilla HTML/CSS/JS, mobile-first, GSAP entrance layer (progressive enhancement, no-op if the CDN fails), spring-easing micro-interactions, `prefers-reduced-motion` respected.

Part of Siddhesh Mahadik's 100 live projects series: https://siddhesh3586.github.io/
