# BUZZER & BYTES: CLOUD ARENA (v2 — Mobile-Hardened & Patched)

Zero-database, mobile-and-laptop responsive quiz & cloud-learning platform for **AWS Student Builder Group · Guru Nanak Dev University (GNDU)**.

## Files Included (7 Files)
- `index.html` — Single entry point (`index.html` for Players; `index.html?mode=admin` for Live Admin). Does **not** load `questions.js`!
- `styles.css` — Light Clean Theme matching your 9×6 cm ID cards, mobile tap optimization, reconnect banners & printable Report Cards.
- `config.js` — Salted SHA-256 Admin hash (`ADMIN_AUTH_HASH`), Room Code, `ALLOW_SOLO_PRACTICE: false`, and STUN + ready-to-fill Metered/OpenRelay TURN block for Jio/Airtel mobile data.
- `glossary.js` — Safe public Pocket Cloud Glossary (zero quiz answers).
- `questions.js` — Admin-only balanced question bank (exact A/B/C/D parity across R1, R2, R4 Specialist & R4 Overview; dynamically injected **only** after Admin login or when Solo Practice is enabled).
- `app.js` — Patched v2 engine with all live-event fixes.
- `README.md` — Setup & mobile-network checklist.

## All Live-Event Fixes Included in v2
1. **Round 4 Teammate Wipe Fixed:** `SUBMIT_R4_TRACK` sends `SUBMISSION_ACK` only to the submitting connection (`conn.send`), and `STATE_SYNC` never resets other teammates' active private workspaces.
2. **Round 4 Role Claim Hardened:** Case-insensitive member matching (`"Aman"` == `"aman"`) + strictly 1 role per teammate.
3. **Mobile Auto-Reconnect & Admin Retry:** Player auto-reconnects with exponential backoff, on screen unlock (`visibilitychange`), and on network recovery (`online`), plus a visible **Reconnect** button everywhere. Admin auto-retries PeerJS `unavailable-id` every 5s and auto-reconnects signaling.
4. **Mobile Data CGNAT / TURN Ready:** `config.js` includes a ready-to-uncomment Metered OpenRelay TURN block (free 50 GB/mo) for Jio/Airtel 4G/5G + cafe Wi-Fi.
5. **Zero Answer Leak to Players:** `index.html` no longer includes `questions.js` — it is dynamically injected only after `?mode=admin` verifies your SHA-256 hash. Round 2 also strips `correctIndex` from payloads and grades each locked case authoritatively on the Admin node.
6. **Balanced A/B/C/D Options:**
   - R1 (12 Qs): 3 A · 3 B · 3 C · 3 D
   - R2 (8 Cases): 2 A · 2 B · 2 C · 2 D
   - R4 Specialist (12 Qs): 3 A · 3 B · 3 C · 3 D
   - R4 Overview (12 Qs): 3 A · 3 B · 3 C · 3 D
   - Correct answers are never trivially the longest option.
7. **Zero Input / Keyboard Wipes:** Option taps toggle `.selected` in-place (no scroll jump). Round 3 textarea never loses focus or closes mobile keyboards during timer/leaderboard broadcasts. Admin dashboard defers background re-renders while you type in settings/grading or have a modal open, updating top counters in-place instead.
8. **Round 2 Timeout Modal Fix:** Auto-submit calls `closeModal()` first and the confirm button null-guards `roundCache`.
9. **Dynamic Lobby Next-Round Brief:** Automatically advances past completed rounds instead of getting stuck on Round 1.
10. **WhatsApp In-App Browser Clipboard Fallback:** `copyTextToClipboard()` falls back cleanly to `execCommand("copy")` if `navigator.clipboard` fails.
11. **Duplicate Submission Guard:** Prevents overwriting scores or duplicating takeaways on accidental double-submits or re-imported `CA-SYNC:` codes (Admin gets an explicit overwrite confirmation prompt).

## Before Going Live (2-Minute Checklist)
1. **Set your personal Admin Hash:** Open `index.html?mode=admin` → click **Generate Encrypted Hash** → paste into `config.js` as `ADMIN_AUTH_HASH`.
2. **Mobile Data Reliability:** Either paste free TURN credentials from `https://www.metered.ca/tools/openrelay/` into `config.js`, OR put all <10 teams + your Host laptop on one mobile hotspot/Wi-Fi router.
3. **Test on real Jio/Airtel phone:** Open Admin on laptop + Player on phone over mobile data, lock phone for 15 seconds, unlock, and verify auto-reconnect + Round 4 dual-phone submit!
