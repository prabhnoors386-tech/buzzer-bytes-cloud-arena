# BUZZER & BYTES: CLOUD ARENA (v5 — Warm Beige Textured UI, Paginated Rounds, 2-Min Review & Timer Fix)

Mobile-data-hardened, zero-lag quiz & cloud-learning platform for **AWS Student Builder Group · Guru Nanak Dev University (GNDU)**.

## What's New in v5
1. **General Timer Reset Bug Fixed Globally:** Added `getLiveRemainingSec(timer)` derived from `endsAt - Date.now()` so switching questions or receiving Supabase 2.5s sync polls NEVER resets the countdown clock.
2. **Warm Beige Textured & Colorful UI:** Warm cream-beige paper background (`#f5efe4`) with subtle dot + linen texture, warm ivory cards (`#fffdf8`), colorful AWS SBG top accent bar, and matching beige 1080×1350 PNG Report Card — zero `backdrop-filter` lag on budget Android phones.
3. **One Question / Case at a Time (Next / Prev Pagination):** Rounds 1, 2, and 4 private tracks now show 1 question/case per screen with numbered status pills and `← Previous` / `Next →` buttons (zero endless scrolling!).
4. **Round 2 Per-Case Timer Option:** Admin → *Rounds, Time & Points* now lets you toggle Round 2 between **General Total Timer** and **Dedicated Timer (One Per Case Study)**.
5. **2-Minute Post-Submit Answer Review + Download:** After submitting Round 1, Round 2, or a Round 4 track, teams get a 2-minute countdown review showing which answers they got Right ✓ vs Wrong ✗ (with takeaways and a **Download Review** button), without leaking answers beforehand.
6. **Leader + Team Entry Code + Custom 4–6 Digit PIN + "Choose Who You Are" Login:**
   - First person registering a team is automatically tagged **👑 Team Leader** and can optionally set a custom 4–6 digit PIN (or let Host/system auto-issue one; Admin can also generate 6-digit PINs).
   - Teammates log in with `Room Code + Team Entry Code (CA-XX) + PIN` and simply **tap their name** from the team roster ("Who are you?") with an optional custom name fallback.
7. **Report Card Polish:** Keeps Release Report Cards, cleanly hides skipped/ungraded Round 3 instead of showing empty rows, and always renders cleanly even while Supabase finishes syncing.

## 3-Minute Setup
1. Run `supabase.sql` once in your Supabase SQL Editor (no changes needed if you already ran v3/v4 `supabase.sql`!).
2. Fill `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and your personal `ADMIN_AUTH_HASH` in `config.js`.
3. Upload all 9 files to **Vercel**, **Cloudflare Pages**, or **GitHub Pages**.
