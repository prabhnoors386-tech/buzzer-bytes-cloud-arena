# BUZZER & BYTES: CLOUD ARENA (Static Web Platform)

Zero-database, mobile-and-laptop responsive quiz & cloud-learning platform built for **AWS Student Builder Group · Guru Nanak Dev University (GNDU)**.

## Files Included
- `index.html` — Single entry point (Player Portal by default; `?mode=admin` for Live Admin Command Center).
- `styles.css` — Light Clean Theme matching your printed 9×6 cm ID cards (white grid canvas, charcoal badges, AWS geometric accents, print-friendly Report Cards).
- `config.js` — Encrypted SHA-256 Admin credential hash, default Room Code, and `ALLOW_SOLO_PRACTICE` future switch (`false` during event).
- `questions.js` — Complete editable question bank (12 R1 MCQs, 8 R2 Case Studies, 5 R3 Short-Answer Cases with Model Answers & Keywords, and all R4 Specialist + Overview Crisis Tracks + Pocket Cloud Glossary).
- `app.js` — Host-as-Backend PeerJS WebRTC node, `localStorage` caching + auto-purge of raw questions, offline Score-Code safety fallback, R3 fast grading, and printable Report Cards.

## 1. Lock Admin Access to Your Real Email + Passcode (Encrypted in Code)
Your personal email and passcode are **never** stored in plain text in the repository:
1. Open `index.html?mode=admin` in your browser.
2. Click **"Generate Encrypted Hash"** at the bottom of the login box.
3. Enter your personal email and a secret passcode/PIN.
4. Copy the generated `ADMIN_AUTH_HASH: "...",` line and paste it into `config.js` replacing the default hash.
*(Default starter login for quick local testing before you swap the hash: `admin@awssbggndu.dpdns.org` / PIN `2026`.)*

## 2. Deploy in 60 Seconds
Upload the 5 files (`index.html`, `styles.css`, `config.js`, `questions.js`, `app.js`) to **GitHub Pages**, **Vercel**, **Cloudflare Pages**, or a folder like `awssbggndu.dpdns.org/arena/`.

## 3. Running the Live Event (No Screen Share Needed)
1. Open `yoursite.com/?mode=admin` on your laptop and unlock with your email + passcode.
2. Copy the **Player Join Link** (`yoursite.com/?room=CLOUD31`) and drop it in the event WhatsApp group or QR code.
3. **One person per team** requests a Team ID (or you create one manually under *Teams & Approvals*). Hit **Approve** to issue their `CA-01` ID + 4-digit PIN.
4. Customize **Rounds, Time & Points** anytime:
   - **R1:** 12 MCQs · 20 or 25 min general timer · 0 negative marking.
   - **R2:** 6 or 8 Case Studies · General timer · Mandatory confirm popup · 1st wrong = VOID, 2nd+ wrong = -50% marks.
   - **R3:** 5 Short-Answer Cases · Dedicated timer per prompt · Best 4 of 5 count · Official Model Answer + green keyword highlighting in *R3 Grading*.
   - **R4:** Silent Crisis Finale ("CampusKart") · 4-member teams take 4 Specialist Tracks; 3-member teams choose on screen between **Mode 3B** (Pick 3 of 4, auto-normalized to 100 pts) or **Mode 3C** (3 Overview Tracks) · Optional Elimination Cutoff converts low scores smoothly into **Observer / Learning Mode**.
5. Between rounds, use **Break Mode**, **Teaching Debrief**, or toggle **Live Leaderboard on Player Phones**.
6. At the end, click **Release Report Cards** so every team gets their final rank, personalized cloud takeaways, Print/Save button, and **Sign Out & Clear Device Cache** (plus you have **Export CSV**, **Backup JSON**, and **Force Clear All Devices**).

## 4. Future Self-Practice Mode
When the event is over, open `config.js` and change `ALLOW_SOLO_PRACTICE: false` to `true` so anyone visiting later can test themselves solo and learn cloud concepts.
