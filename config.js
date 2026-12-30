/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Security & Feature Configuration
 * ============================================================================
 *
 * HOW TO LOCK ADMIN ACCESS TO YOUR PERSONAL EMAIL + SECRET PIN (ENCRYPTED):
 * 1. Open index.html?mode=admin
 * 2. Click "Generate Encrypted Admin Hash" at the bottom of the login box.
 * 3. Type your personal email + secret passcode/PIN.
 * 4. Copy the generated SHA-256 hash string and replace ADMIN_AUTH_HASH below.
 *    (Your real email & passcode NEVER appear in plain text anywhere in the code!)
 *
 * Default starter credentials for immediate testing (CHANGE BEFORE EVENT):
 *   Email: admin@awssbggndu.dpdns.org
 *   PIN:   2026
 * ============================================================================ */

window.CLOUD_ARENA_CONFIG = {
  // Salt used before SHA-256 hashing (must stay identical when generating your hash)
  AUTH_SALT: "CA_GNDU_SBG_2026_v1::",

  // Salted SHA-256 hash of: AUTH_SALT + email.trim().toLowerCase() + "::" + passcode.trim()
  // Replace this hash using the built-in Hash Generator on ?mode=admin before deploying live!
  ADMIN_AUTH_HASH: "5014d007fbd23bcbcb9c0e857450f224aefaee9bebc1b830a8fcc3a1b5bc3e04",

  // Default Room Code prefix (Admin can customize live per session)
  DEFAULT_ROOM_CODE: "CLOUD31",

  // Future Self-Practice / Solo Testing Mode (kept OFF during live event!)
  // Flip to true after the event if you want anyone to visit and test themselves solo.
  ALLOW_SOLO_PRACTICE: false,

  // Optional PeerJS ICE servers for reliable mobile-data + Wi-Fi WebRTC connections
  PEER_CONFIG: {
    debug: 1,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
      ]
    }
  }
};
