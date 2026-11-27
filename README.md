# Twenty-Nine (29) Card Game - Forward & Reverse Mode

<div align="center">
  <img src="public/logo.png" alt="29 Reverse Logo" width="160" />
  <h3>Modern 29 Card Game with Forward, Reverse & Joker Trump Modes</h3>
  <p>Play Solo vs AI or 4-Player Local Multiplayer (Bluetooth / Hotspot / Wi-Fi)</p>
</div>

---

## 🃏 Features

- **🎮 Dual Game Modes:**
  - **Forward Mode (3):** Classic 29 card power ($J > 9 > A > 10 > K > Q > 8 > 7$).
  - **Reverse Mode (2):** Inverted hierarchy ($7 > 8 > Q > K > 10 > A > 9 > J$).
  - **Forward & Reverse Jokers:** Dynamic Supreme Trump cards.
  - **7th Card Trump:** Inspect and set Trump with cancel option for 0-point cards.
- **🏆 28 Total Points Target:**
  - Jack = 3 pts, 9 = 2 pts, Ace = 1 pt, 10 = 1 pt (King, Queen, 8, 7 = 0 pts).
  - Total exact round points: **28 points**.
- **🌐 4-Player Local Multiplayer:**
  - Play with 4 friends over Bluetooth, Wi-Fi Hotspot, or Local LAN with WebRTC/PeerJS.
  - Room Code and QR Code sharing.
  - Dedicated player lobby with custom usernames.
- **📱 Clean Modern UI:**
  - Responsive casino felt arena.
  - Dedicated Trump Card tray (hidden before reveal, reveals mode `2`, `3`, or `Joker`).
  - Clean player badges (minimal, zero clutter).
  - Native Android APK support built with Capacitor.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Multiplayer:** PeerJS (WebRTC Local Mesh)
- **Audio:** Web Audio API synth sound engine
- **Mobile:** Capacitor Android

---

## 🚀 Getting Started

```bash
# Clone the repository
git clone https://github.com/Sifat1465/29_CardGame_withReverse.git
cd 29_CardGame_withReverse

# Install dependencies
npm install

# Start local development server
npm run dev

# Run unit tests
npm test -- --run

# Build web production bundle
npm run build
```

---

## 📱 Android Build

```bash
# Sync Capacitor web build to Android project
npx cap sync android

# Build Debug APK
cd android && ./gradlew :app:assembleDebug
```
The APK will be located at `android/app/build/outputs/apk/debug/app-debug.apk`.
