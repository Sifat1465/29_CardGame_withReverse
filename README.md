# Twenty-Nine (29) Card Game — Forward, Reverse, Joker & Single Hand

<div align="center">
  <img src="public/logo.png" alt="29 Card Game Logo" width="150" />
  <h3>Classic South Asian 29 Card Game with Forward, Reverse, Joker, 7th Card & Single Hand Modes</h3>
  <p>Play Solo vs Smart Bots or Live 4-Player Online Multiplayer with Friends Anywhere</p>
</div>

---

## 📥 Download & Install (Android APK)

You can download and install the ready-to-play Android app directly from this repository:

1. **Download the APK:**  
   👉 **[Download 29-Card-Game.apk](https://github.com/Sifat1465/29_CardGame_withReverse_Final/raw/main/29-Card-Game.apk)** *(or click `29-Card-Game.apk` in the file list above and press **Download raw file**)*
2. **Allow Unknown Apps (if asked):**  
   On your Android phone, open **Settings → Security / Apps → Install unknown apps**, and allow your Browser or File Manager.
3. **Install & Play:**  
   Tap the downloaded `29-Card-Game.apk` file, press **Install**, and open **Twenty-Nine**!

---

## 🌐 Play on Browser (Run Locally)

If you want to run or host the web version on your PC/Mac:

```bash
# 1. Clone this repository
git clone https://github.com/Sifat1465/29_CardGame_withReverse_Final.git
cd 29_CardGame_withReverse_Final

# 2. Install packages
npm install

# 3. Start the game
npm run dev
```

Open the local URL shown in your terminal (usually `http://localhost:5173`).

---

## 🎮 How to Play

### 1. Choose Game Mode
- **Play vs Bot:** Play immediately with 1 AI teammate (North) against 2 AI opponents (East & West).
- **4-Player Online Room (Play with Friends):**
  1. One player taps **4-Player Room → Host a Room → Create Room & Generate Code**.
  2. Share the **4-letter Room Code**, **Invite Link**, or **QR Code** with up to 3 friends (works worldwide over Wi-Fi or 4G/5G mobile data).
  3. Friends tap **4-Player Room → Join a Room**, enter the Room Code + their name, pick an open seat (**East**, **North**, or **West**), and tap **Connect & Join Table**.
  4. The Host taps **Start Match** (any unfilled seat automatically uses a Bot).

---

### 2. Teams, Cards & Points
- **4 Players in 2 Teams:**
  - **Team 1:** South & North (seated opposite each other)
  - **Team 2:** East & West (seated opposite each other)
- **32 Cards Total:** `J, 9, A, 10, K, Q, 8, 7` in all 4 suits (`♠ ♥ ♦ ♣`).
- **Card Point Values (Total = 28 Points per round):**
  - **Jack (`J`):** `3` points
  - **Nine (`9`):** `2` points
  - **Ace (`A`):** `1` point
  - **Ten (`10`):** `1` point
  - **King (`K`), Queen (`Q`), `8`, `7`:** `0` points

---

### 3. Bidding (Calling) Phase
- Each player gets their **first 4 cards**.
- Players bid from **16 to 28 points** (or **Pass**).
- While bidding, the table highlights who is calling (`CALL`), who holds the current high bid, and whether your **Teammate** or **Opponent** holds it.
- If everyone passes, the Dealer must take the minimum call of **16**.
- Whoever makes the highest bid wins the call and secretly sets the **Trump & Mode**.

---

### 4. The 5 Trump Modes (Chosen Secretly by the Highest Bidder)

1. **Forward Mode (Indicator Card `'3'`):**
   - Selected suit is Trump.
   - Card power (highest to lowest): **`J > 9 > A > 10 > K > Q > 8 > 7`**.
2. **Reverse Mode (Indicator Card `'2'`):**
   - Selected suit is Trump.
   - Card power is completely inverted: **`7 > 8 > Q > K > 10 > A > 9 > J`** (`7` is strongest, `J` is weakest!).
   - *Note:* Card point values stay the same (`J` is still 3 pts), and your hand cards stay sorted in standard order so opponents cannot tell Reverse is active until Trump is revealed.
   - *Note:* Before Trump is revealed, tricks follow Forward ranking (`J > 9...`). Reverse power applies once Trump is revealed.
3. **Forward Joker Mode (No-Trump):**
   - Shown with a Joker (`🃏`) symbol labeled **Forward**.
   - **No trump suit** exists. Only the lead suit of the pit can win, using Forward ranking (`J > 9 > A > 10 > K > Q > 8 > 7`).
4. **Reverse Joker Mode (No-Trump):**
   - Shown with a Joker (`🃏`) symbol labeled **Rev**.
   - **No trump suit** exists. Only the lead suit of the pit can win. Once revealed, cards follow Reverse ranking (`7 > 8 > Q > K > 10 > A > 9 > J`).
5. **7th Card Mode (Mystery Trump):**
   - Before receiving the rest of the cards, the bidder picks **1 hidden card** from their second batch of 4 cards. That card's suit becomes Trump, and the bidder picks **Forward** or **Reverse**.
   - **Zero-Point Cancel Rule:** If the remaining **7 cards** (excluding the chosen 7th card) have **no point cards in the Trump suit** (`J, 9, 10, A` of Trump), the bidder can choose to **Cancel Round** with zero penalty (or continue playing). If any Trump point card exists in the other 7 cards, the round must continue.

---

### 5. Single Hand Challenge (8-Card Decision)
- After all **8 cards** are dealt to every player, everyone sees their full 8 cards clearly and can choose **Play Single Hand (+3 / -3)** or **Pass**.
- If a player clicks **Yes, Play Single Hand**:
  - Their **teammate sits out** (`OUT`) for the entire round and does not play any cards (only 3 players play each pit).
  - The round is played strictly in **Forward Mode** (`J > 9 > A > 10 > K > Q > 8 > 7`).
  - **Win (`+3` Game Points):** The Single Hand player must win **all 8 pits** alone (opponents get 0 pits).
  - **Lose (`-3` Game Points):** If opponents win **even 1 pit**, the round ends immediately and the Single Hand player's team loses `-3` Game Points.

---

### 6. Trick (Pit) Play & Trump Reveal Rules
- You must **follow the lead suit** if you have a card of that suit.
- **Revealing Trump:** If you do **not** have the lead suit and Trump is still hidden, you can tap **Reveal Trump & Mode!** (or the hidden Trump card tray):
  - **Mandatory Trump on Reveal Turn:** The player who reveals Trump **must play a Trump card on that exact turn** (if they hold one).
  - **Optional Later:** On all future turns after reveal (including for the revealer), playing Trump when void in the lead suit is **optional** — you can play any card.
- **Marriage (K + Q of Trump):** Once Trump is revealed (not in Joker Mode or Single Hand), holding both **King & Queen of Trump** adjusts the target by **4 points** (`-4` if Bidding Team holds it, min 16; `+4` if Opponents hold it, max 28).
- **Concede (Target Impossible):** After Trump is revealed, if opponents win so many points that `28 - Opponent Points < Target`, the round can be ended early with a **Concede** button (Trump-setting team takes minus points).

---

### 7. Scoring & Winning the Match
- **Normal Win:** Bidding team reaches or beats its target → **`+1` Game Point**.
- **All 8 Tricks Bonus:** Bidding team wins all 8 pits in normal mode → **`+2` Game Points** (instead of `+1`).
- **Failed Bid:** Bidding team falls short of its target → **`-1` Game Point**.
- **Single Hand:** Win all 8 pits alone → **`+3`**, miss even 1 pit → **`-3`**.
- **Match Winner:** First team to reach **`+6` Game Points** wins the match (or if a team drops to **`-6` Game Points**, the opposing team wins!).

---

## 🛠️ Tech Stack & Building From Source

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Multiplayer:** PeerJS (WebRTC with STUN + OpenRelay TURN)
- **Mobile Wrapper:** Capacitor Android

```bash
# Run unit & multiplayer flow tests
npm test -- --run

# Build production web assets
npm run build

# Sync web assets & build Android Debug APK
npx cap sync android
cd android && ./gradlew :app:assembleDebug
```
