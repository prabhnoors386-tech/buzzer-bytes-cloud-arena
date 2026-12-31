/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Security & Backend Configuration (v3)
 * ============================================================================
 *
 * 1. SUPABASE BACKEND (RECOMMENDED FOR JIO / AIRTEL MOBILE DATA):
 *    - Create a free project at https://supabase.com
 *    - Open SQL Editor -> paste and run `supabase.sql` once.
 *    - Go to Project Settings -> API -> copy Project URL & anon public key below.
 *    - With BACKEND_MODE: "auto", the site automatically uses Supabase HTTPS
 *      as soon as SUPABASE_URL and SUPABASE_ANON_KEY are filled in!
 *    - If left blank, it automatically runs in PeerJS P2P mode.
 *
 * 2. LOCK ADMIN ACCESS TO YOUR PERSONAL EMAIL + PASSCODE (ENCRYPTED):
 *    - Open index.html?mode=admin -> click "Generate Encrypted Hash"
 *    - Replace ADMIN_AUTH_HASH below before deploying live.
 *    (Starter test login: admin@awssbggndu.dpdns.org / PIN 2026)
 * ============================================================================ */

window.CLOUD_ARENA_CONFIG = {
  // "auto" (Supabase if configured, else PeerJS) | "supabase" | "peerjs"
  BACKEND_MODE: "auto",

  // Paste your Supabase Project URL & anon public key here (from Project Settings -> API)
  SUPABASE_URL: "https://satxrnlolktskdaatimy.supabase.co",
SUPABASE_ANON_KEY: "sb_publishable_-EoyeXuqnEdrVlTyBQ1rAA_bep18RHP",

  // Supabase polling interval in milliseconds (2500ms = fast & light on Free Tier)
  SUPABASE_POLL_MS: 2500,

  // Salt used before SHA-256 hashing (keep identical when generating your hash)
  AUTH_SALT: "CA_GNDU_SBG_2026_v1::",

  // Salted SHA-256 hash of: AUTH_SALT + email.trim().toLowerCase() + "::" + passcode.trim()
 ADMIN_AUTH_HASH: "5014d007fbd23bcbcb9c0e857450f224aefaee9bebc1b830a8fcc3a1b5bc3e04",

  // Default Room Code (Admin can customize live per session)
  DEFAULT_ROOM_CODE: "CLOUD31",

  // Future Self-Practice Mode — KEEP false DURING LIVE EVENT!
  ALLOW_SOLO_PRACTICE: false,

  // PeerJS WebRTC fallback config (used only if Supabase keys are blank or BACKEND_MODE === "peerjs")
  PEER_CONFIG: {
    debug: 1,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun.relay.metered.ca:80" }
        /*
         * Optional Free Metered OpenRelay TURN (for PeerJS mode on mobile data):
         * ,{
         *   urls: "turn:global.relay.metered.ca:80",
         *   username: "YOUR_METERED_USERNAME",
         *   credential: "YOUR_METERED_CREDENTIAL"
         * }
         */
      ]
    }
  }
};
