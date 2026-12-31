/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Security & Network Configuration (v2)
 * ============================================================================
 *
 * 1. LOCK ADMIN ACCESS TO YOUR PERSONAL EMAIL + PASSCODE (ENCRYPTED):
 *    - Open index.html?mode=admin -> click "Generate Encrypted Hash"
 *    - Enter your email & passcode -> paste ADMIN_AUTH_HASH below.
 *    (Starter login for testing ONLY — change before event:
 *     admin@awssbggndu.dpdns.org / PIN 2026)
 *
 * 2. MOBILE DATA (JIO/AIRTEL CGNAT) + CAFE WI-FI RELIABILITY:
 *    - STUN alone fails on ~20-40% of symmetric mobile NATs.
 *    - For 100% reliability on mobile data, grab a FREE TURN server from
 *      https://www.metered.ca/tools/openrelay/ (50 GB/mo free) and paste
 *      your iceServers array into PEER_CONFIG.config.iceServers below,
 *      OR connect all phones + Host laptop to one mobile hotspot/router.
 * ============================================================================ */

window.CLOUD_ARENA_CONFIG = {
  // Salt used before SHA-256 hashing (keep identical when generating hash)
  AUTH_SALT: "CA_GNDU_SBG_2026_v1::",

  // Salted SHA-256 hash of: AUTH_SALT + email.trim().toLowerCase() + "::" + passcode.trim()
  ADMIN_AUTH_HASH: "5014d007fbd23bcbcb9c0e857450f224aefaee9bebc1b830a8fcc3a1b5bc3e04",

  // Default Room Code (Admin can customize live per session)
  DEFAULT_ROOM_CODE: "CLOUD31",

  // Future Self-Practice Mode — KEEP false DURING LIVE EVENT!
  // When false, players NEVER download questions.js.
  ALLOW_SOLO_PRACTICE: false,

  // PeerJS WebRTC Configuration (STUN + optional TURN relay for Jio/Airtel mobile data)
  PEER_CONFIG: {
    debug: 1,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun.relay.metered.ca:80" }
        /*
         * RECOMMENDED FOR MOBILE DATA (Jio/Airtel 4G/5G):
         * Uncomment and paste your free Metered OpenRelay TURN credentials:
         * ,{
         *   urls: "turn:global.relay.metered.ca:80",
         *   username: "YOUR_METERED_USERNAME",
         *   credential: "YOUR_METERED_CREDENTIAL"
         * },
         * {
         *   urls: "turn:global.relay.metered.ca:443?transport=tcp",
         *   username: "YOUR_METERED_USERNAME",
         *   credential: "YOUR_METERED_CREDENTIAL"
         * },
         * {
         *   urls: "turns:global.relay.metered.ca:443?transport=tcp",
         *   username: "YOUR_METERED_USERNAME",
         *   credential: "YOUR_METERED_CREDENTIAL"
         * }
         */
      ]
    }
  }
};
