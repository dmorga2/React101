# React101 – iPhone GPS Dashboard

**Live:** https://dmorga2.github.io/React101/

A React + TypeScript (Vite) dashboard that shows your live location from the phone's GPS
through the browser Geolocation API, with a Leaflet/OpenStreetMap map.

## Features
- Live position, accuracy circle, speed, altitude (± accuracy), GPS heading, fix age
- Device compass (iOS `webkitCompassHeading`, needs a one-time tap to allow)
- Track recording with jitter filtering, distance, duration, average and max speed, speed chart
- Track kept in `localStorage`; export as GPX
- Metric / imperial toggle, "keep screen on" (Screen Wake Lock API, where the browser supports it)

## Run locally
```bash
npm install
npm run dev        # serves on your LAN too (--host)
```
`http://<your-ip>:5173` on the iPhone **will not get a location**: Safari only allows
geolocation on HTTPS or localhost. Use one of these:
- Deploy to GitHub Pages (below), or
- Tunnel the dev server over HTTPS (for example `cloudflared tunnel --url http://localhost:5173` or ngrok).

## Deploy (GitHub Pages)
`.github/workflows/deploy.yml` builds and publishes on every push to `main`.
One-time setup: repo **Settings → Pages → Source: GitHub Actions**.
Then open `https://<user>.github.io/React101/` in Safari on the iPhone.

## iPhone setup
1. Settings → Privacy & Security → Location Services → **On**
2. … → Safari Websites → **While Using the App**, and **Precise Location** on
3. Open the page, tap **Start GPS**, then allow. Tap **Enable compass** for heading.
4. Optional: Share → **Add to Home Screen** for a full-screen app.

## Limits of the web approach
- Tracking stops when Safari is in the background or the screen locks; "Keep screen on" helps.
- The page has no direct access to the GPS chip. iOS fuses GPS, Wi-Fi and cell data and returns the result; check the accuracy figure.
- Data stays on the phone. Viewing the phone's location on another device (such as a desktop) would need a small backend that the phone posts fixes to.
