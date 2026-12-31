/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Application Engine v5 (Beige UI, Step-by-Step, 2-Min Review & Timer Fix)
 * Dual-Engine: Supabase HTTPS (Mobile-Data Bulletproof) + PeerJS P2P Fallback
 * Offline-First Local Cache + Auto-Sync Queue + Full v2/v3 Audit Fixes
 * ============================================================================ */

(function () {
  "use strict";

  const CFG = window.CLOUD_ARENA_CONFIG;
  const SB = window.CLOUD_ARENA_SB;
  const BACKEND = SB ? SB.getActiveBackend() : "peerjs"; // "supabase" | "peerjs"

  const ADMIN_STORAGE_KEY = "ca_admin_ledger_v3";
  const ADMIN_SYNC_QUEUE_KEY = "ca_admin_sync_queue_v3";
  const PLAYER_STORAGE_KEY = "ca_player_session_v3";
  const PLAYER_PENDING_KEY = "ca_player_pending_v3";
  const PLAYER_CACHE_KEY = "ca_player_round_cache_v3";
  const PLAYER_QUEUE_KEY = "ca_player_submit_queue_v3";
  const ADMIN_AUTH_SESSION_KEY = "ca_admin_authed_hash_v3";

  const $app = document.getElementById("app");
  const $modalRoot = document.getElementById("modal-root");
  const $toastRoot = document.getElementById("toast-root");
  const $connDot = document.getElementById("conn-dot");
  const $connText = document.getElementById("conn-text");
  const $syncQueueBtn = document.getElementById("sync-queue-btn");
  const $reconnectBtn = document.getElementById("reconnect-btn");
  const $glossaryBtn = document.getElementById("glossary-btn");
  const $identityPill = document.getElementById("identity-pill");

  const params = new URLSearchParams(window.location.search);
  const IS_ADMIN_MODE = params.get("mode") === "admin";
  const URL_ROOM = (params.get("room") || "").trim().toUpperCase();

  let DATA = null; // Dynamically injected ONLY after Admin auth or Solo Practice!
  let questionsLoadPromise = null;

  /* ==========================================================================
   * UTILITIES, DYNAMIC LOADER, CLIPBOARD FALLBACK & SHA-256 AUTH
   * ========================================================================== */

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeName(str) {
    return String(str || "").trim().toLowerCase();
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  // Always derive live remaining seconds from endsAt so re-renders & polls NEVER reset the clock!
  function getLiveRemainingSec(timer) {
    if (!timer) return 0;
    if (timer.running && !timer.paused && timer.endsAt) {
      return Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
    }
    return Math.max(0, Number(timer.remainingSec) || 0);
  }

  function nowTimeStr() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function showToast(msg, duration = 3200) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    $toastRoot.innerHTML = "";
    $toastRoot.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, duration);
  }

  function setConnStatus(state, text) {
    $connDot.className = "dot " + (state === "online" ? "online" : state === "warn" ? "warn" : "offline");
    $connText.textContent = text;
  }

  function copyTextToClipboard(text, successMsg = "Copied!") {
    const fallbackCopy = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) showToast(successMsg);
        else showToast("Could not auto-copy. Please select and copy manually.");
      } catch (e) {
        showToast("Could not auto-copy. Please select and copy manually.");
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function hapticTick(ms = 12) {
    if (navigator && typeof navigator.vibrate === "function") {
      try { navigator.vibrate(ms); } catch (e) {}
    }
  }

  const BADGE_SVG = {
    trophy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4M6 4h12v6a6 6 0 0 1-12 0V4zM12 16v4M8 20h8"/></svg>',
    shield: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2l7 4v6c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z"/><path d="M9 12l2 2 4-4"/></svg>',
    bolt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    brain: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M9 10a3 3 0 0 1 6 0c0 2-3 2-3 4M12 17h.01"/></svg>',
    squad: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    cloud: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>'
  };

  function mapTopicToPillar(topic) {
    const t = String(topic || "").toLowerCase();
    if (/(scal|load|elastic|comput|server|queue|async|speed|ci\/cd|container)/.test(t)) return "compute";
    if (/(storag|cdn|cache|data|db|media|backup|reliab|avail|az)/.test(t)) return "data";
    if (/(secur|iam|privac|shared|network|waf)/.test(t)) return "security";
    return "cost";
  }

  function ensureQuestionsLoaded() {
    if (window.CLOUD_ARENA_DATA) {
      DATA = window.CLOUD_ARENA_DATA;
      return Promise.resolve(DATA);
    }
    if (questionsLoadPromise) return questionsLoadPromise;
    questionsLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "questions.js";
      s.onload = () => {
        DATA = window.CLOUD_ARENA_DATA;
        if (DATA) resolve(DATA);
        else reject(new Error("questions.js loaded without CLOUD_ARENA_DATA"));
      };
      s.onerror = () => {
        questionsLoadPromise = null;
        reject(new Error("Failed to load questions.js"));
      };
      document.body.appendChild(s);
    });
    return questionsLoadPromise;
  }

  function encodeSyncCode(obj) {
    try {
      const json = JSON.stringify(obj);
      const b64 = btoa(unescape(encodeURIComponent(json)));
      return "CA-SYNC:" + b64;
    } catch (e) {
      return "";
    }
  }

  function decodeSyncCode(str) {
    const clean = (str || "").trim();
    if (!clean.startsWith("CA-SYNC:")) throw new Error("Invalid code prefix (expected CA-SYNC:)");
    const json = decodeURIComponent(escape(atob(clean.slice(8))));
    return JSON.parse(json);
  }

  function sha256PureJS(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const maxWord = Math.pow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = sha256PureJS.h || [];
    const k = sha256PureJS.k || [];
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    sha256PureJS.h = hash.slice(0, 8);
    sha256PureJS.k = k;
    hash = hash.slice(0, 8);

    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return "";
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] = i < 16 ? w[i] : (
            w[i - 16] +
            (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            w[i - 7] +
            (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  async function hashCredentials(email, passcode) {
    const raw = CFG.AUTH_SALT + String(email || "").trim().toLowerCase() + "::" + String(passcode || "").trim();
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(raw);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    const utf8 = unescape(encodeURIComponent(raw));
    return sha256PureJS(utf8);
  }

  /* ==========================================================================
   * SHARED MODALS
   * ========================================================================== */

  function closeModal() {
    $modalRoot.innerHTML = "";
  }

  function isModalOpen() {
    return $modalRoot.innerHTML.trim().length > 0;
  }

  function openModal(html) {
    $modalRoot.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true">${html}</div>
      </div>
    `;
    document.getElementById("modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") closeModal();
    });
  }

  function openGlossaryModal() {
    const list = window.CLOUD_ARENA_GLOSSARY || [];
    const items = list.map((g) => `
      <div style="padding:10px 0; border-bottom:1px solid #e5e7eb;">
        <div style="font-weight:800; font-size:0.9rem;">${escapeHtml(g.term)}</div>
        <div style="font-size:0.84rem; color:#475569; margin-top:2px;">${escapeHtml(g.analogy)}</div>
      </div>
    `).join("");
    openModal(`
      <div class="card-header">
        <div>
          <h3 class="card-title">Cloud in 5 Words · Pocket Glossary</h3>
          <p class="card-subtitle">Simple campus analogies to understand Cloud Computing.</p>
        </div>
        <button class="btn btn-sm" id="close-glossary-btn" type="button">Close</button>
      </div>
      <div>${items}</div>
    `);
    document.getElementById("close-glossary-btn").onclick = closeModal;
  }

  $glossaryBtn.addEventListener("click", openGlossaryModal);

  function openHashGeneratorModal() {
    openModal(`
      <div class="card-header">
        <div>
          <h3 class="card-title">Generate Encrypted Admin Hash</h3>
          <p class="card-subtitle">Your email &amp; PIN are converted into a one-way SHA-256 hash. Even if someone reads your GitHub code, they cannot see your email or PIN.</p>
        </div>
        <button class="btn btn-sm" id="close-hash-modal" type="button">Close</button>
      </div>
      <div class="field">
        <label>Your Admin Email</label>
        <input type="email" id="hg-email" placeholder="you@example.com" />
      </div>
      <div class="field">
        <label>Your Secret Admin Passcode / PIN</label>
        <input type="password" id="hg-pin" placeholder="Choose a strong passcode" />
      </div>
      <button class="btn btn-primary btn-block" id="hg-run" type="button">Generate SHA-256 Hash</button>
      <div id="hg-result" class="hidden" style="margin-top:14px;">
        <div class="alert alert-success">
          <strong>Paste this into <code>config.js</code> as <code>ADMIN_AUTH_HASH</code>:</strong>
          <div class="mono" id="hg-hash-out" style="word-break:break-all; margin-top:6px; font-size:0.78rem; background:#fff; padding:8px; border-radius:6px; border:1px solid #86efac;"></div>
        </div>
        <button class="btn btn-sm btn-green" id="hg-copy" type="button">Copy Hash Line</button>
      </div>
    `);
    document.getElementById("close-hash-modal").onclick = closeModal;
    document.getElementById("hg-run").onclick = async () => {
      const em = document.getElementById("hg-email").value.trim();
      const pn = document.getElementById("hg-pin").value.trim();
      if (!em || !pn) return showToast("Enter both email and passcode.");
      const h = await hashCredentials(em, pn);
      const line = `ADMIN_AUTH_HASH: "${h}",`;
      document.getElementById("hg-hash-out").textContent = line;
      document.getElementById("hg-result").classList.remove("hidden");
      document.getElementById("hg-copy").onclick = () => copyTextToClipboard(line, "Hash copied! Paste into config.js");
    };
  }

  /* ==========================================================================
   * PART 1: ADMIN NODE (?mode=admin)
   * ========================================================================== */

  function defaultAdminLedger() {
    return {
      roomCode: CFG.DEFAULT_ROOM_CODE || "CLOUD31",
      phase: "lobby",
      breakMessage: "Short 5-minute break! Grab water, check the Pocket Cloud Glossary, and get ready for the next round.",
      breakEndsAt: null,
      debriefTitle: "Live Cloud Debrief",
      debriefNotes: "Listen in! We are walking through the real-world cloud fixes from the round we just finished.",
      showLeaderboardToPlayers: false,
      forceClearToken: 0,
      roundOrder: ["round1", "round2", "round3", "round4"],
      completedRounds: [],
      roundSettings: {
        round1: { enabled: true, minutes: 20, pointsPerQ: 10 },
        round2: { enabled: true, minutes: 20, pointsPerQ: 20, caseCount: 8, timerMode: "general", minutesPerCase: 3 },
        round3: { enabled: true, minutesPerQ: 3, pointsPerQ: 20, bestOf: 4 },
        round4: {
          enabled: true,
          minutesPerTrack: 8,
          maxPoints: 100,
          eliminationEnabled: false,
          cutoffMode: "points",
          minPoints: 80,
          topN: 5
        }
      },
      activeRoundId: null,
      activeQuestionIdx: 0,
      timer: { running: false, paused: false, endsAt: null, remainingSec: 0 },
      nextTeamNumber: 1,
      pendingRequests: [],
      teams: {},
      logs: []
    };
  }

  const Admin = {
    ledger: null,
    syncQueue: [],
    peer: null,
    conns: {},
    peerToTeam: {},
    activeTab: "live",
    selectedR3PromptIdx: 0,
    tickHandle: null,
    pollHandle: null,
    polling: false,
    retryHandle: null,
    retryCount: 0,
    dirtyRounds: false,
    pendingRender: false,

    init() {
      $app.classList.add("container-wide");
      document.getElementById("admin-footer-link").classList.add("hidden");
      $identityPill.textContent = BACKEND === "supabase" ? "ADMIN · SUPABASE" : "ADMIN · PEERJS";
      $identityPill.classList.remove("hidden");

      $syncQueueBtn.onclick = () => this.flushSyncQueue(true);
      $reconnectBtn.textContent = BACKEND === "supabase" ? "Sync Now" : "Retry Node";
      $reconnectBtn.onclick = () => {
        if (BACKEND === "supabase") {
          this.flushSyncQueue(true).then(() => this.pollSupabase());
        } else {
          this.retryCount = 0;
          this.startPeerNode();
        }
      };

      const authed = sessionStorage.getItem(ADMIN_AUTH_SESSION_KEY) === CFG.ADMIN_AUTH_HASH;
      if (!authed) {
        setConnStatus("warn", "Locked");
        this.renderLogin();
        return;
      }

      this.startAuthenticatedSession();
    },

    async startAuthenticatedSession() {
      setConnStatus("warn", "Loading Bank...");
      try {
        await ensureQuestionsLoaded();
      } catch (err) {
        $app.innerHTML = `<div class="card card-strong"><h2 class="card-title">Could not load questions.js</h2><p class="card-subtitle">${escapeHtml(err.message)}</p></div>`;
        return;
      }
      $app.classList.add("container-wide");
      this.loadLedger();
      this.loadSyncQueue();

      if (BACKEND === "supabase") {
        this.startSupabaseEngine();
      } else {
        this.startPeerNode();
      }
      this.startTicker();
      this.render();
    },

    renderLogin() {
      $app.classList.remove("container-wide");
      $app.innerHTML = `
        <div class="card card-strong" style="max-width:480px; margin:28px auto;">
          <span class="event-badge">Encrypted Admin Access · ${BACKEND === "supabase" ? "Supabase HTTPS" : "PeerJS P2P"}</span>
          <h2 class="card-title">Cloud Arena Command Center</h2>
          <p class="card-subtitle">Enter your Admin Email &amp; Secret Passcode. Question bank loads ONLY after authentication succeeds.</p>

          <form id="admin-login-form" style="margin-top:16px;">
            <div class="field">
              <label>Admin Email</label>
              <input type="email" id="admin-email" required placeholder="admin@awssbggndu.dpdns.org" autocomplete="username" />
            </div>
            <div class="field">
              <label>Secret Passcode / PIN</label>
              <input type="password" id="admin-pin" required placeholder="Enter passcode" autocomplete="current-password" />
            </div>
            <div id="admin-login-err" class="alert alert-danger hidden"></div>
            <button class="btn btn-primary btn-block" type="submit">Unlock Live Admin Panel</button>
          </form>

          <div style="margin-top:16px; padding-top:14px; border-top:1px solid #e5e7eb; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-size:0.78rem; color:#64748b;">Setting up your own email &amp; PIN?</span>
            <button class="btn btn-sm" id="open-hash-gen" type="button">Generate Encrypted Hash</button>
          </div>
        </div>
      `;

      document.getElementById("open-hash-gen").onclick = openHashGeneratorModal;
      document.getElementById("admin-login-form").onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById("admin-email").value;
        const pin = document.getElementById("admin-pin").value;
        const h = await hashCredentials(email, pin);
        if (h === CFG.ADMIN_AUTH_HASH) {
          sessionStorage.setItem(ADMIN_AUTH_SESSION_KEY, h);
          showToast("Admin Command Center unlocked!");
          this.startAuthenticatedSession();
        } else {
          const err = document.getElementById("admin-login-err");
          err.textContent = "Invalid Admin Email or Passcode (hash mismatch).";
          err.classList.remove("hidden");
        }
      };
    },

    loadLedger() {
      try {
        const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.ledger = Object.assign(defaultAdminLedger(), parsed);
          const defRS = defaultAdminLedger().roundSettings;
          const pRS = parsed.roundSettings || {};
          this.ledger.roundSettings = {
            round1: Object.assign({}, defRS.round1, pRS.round1 || {}),
            round2: Object.assign({}, defRS.round2, pRS.round2 || {}),
            round3: Object.assign({}, defRS.round3, pRS.round3 || {}),
            round4: Object.assign({}, defRS.round4, pRS.round4 || {})
          };
          if (!Array.isArray(this.ledger.completedRounds)) this.ledger.completedRounds = [];
          return;
        }
      } catch (e) {}
      this.ledger = defaultAdminLedger();
      this.saveLedger();
    },

    saveLedger() {
      try {
        localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(this.ledger));
      } catch (e) {
        console.error("Failed to save ledger", e);
      }
    },

    loadSyncQueue() {
      try {
        const raw = localStorage.getItem(ADMIN_SYNC_QUEUE_KEY);
        this.syncQueue = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(this.syncQueue)) this.syncQueue = [];
      } catch (e) {
        this.syncQueue = [];
      }
      this.updateSyncQueueUI();
    },

    saveSyncQueue() {
      try {
        localStorage.setItem(ADMIN_SYNC_QUEUE_KEY, JSON.stringify(this.syncQueue));
      } catch (e) {}
      this.updateSyncQueueUI();
    },

    updateSyncQueueUI() {
      if (BACKEND !== "supabase") {
        $syncQueueBtn.classList.add("hidden");
        return;
      }
      const n = this.syncQueue.length;
      $syncQueueBtn.classList.toggle("hidden", n === 0);
      if (n > 0) {
        $syncQueueBtn.textContent = `⚠ ${n} Pending Sync — Push Now`;
      }
    },

    enqueueSync(op) {
      if (BACKEND !== "supabase") return;
      if (op.kind === "UPSERT_ROOM") {
        this.syncQueue = this.syncQueue.filter((x) => x.kind !== "UPSERT_ROOM");
      }
      this.syncQueue.push(op);
      this.saveSyncQueue();
    },

    async executeSyncOp(op) {
      const rc = this.ledger.roomCode;
      if (op.kind === "UPSERT_ROOM") {
        await SB.upsertRoom(rc, this.buildPublicRoomState());
      } else if (op.kind === "PATCH_TEAM_ROW") {
        await SB.patchTeamByRowId(op.rowId, op.patch);
      } else if (op.kind === "PATCH_TEAM_TID") {
        await SB.patchTeamByTeamId(rc, op.teamId, op.patch);
      } else if (op.kind === "CREATE_TEAM") {
        const t = this.ledger.teams[op.teamId];
        if (t) {
          const row = await SB.createApprovedTeam(rc, t);
          if (row && row.id) {
            t.dbRowId = row.id;
            this.saveLedger();
          }
        }
      } else if (op.kind === "DELETE_TEAM") {
        await SB.deleteTeam(rc, op.teamId);
      } else if (op.kind === "GRADE_SUB") {
        await SB.gradeSubmission(op.subId, op.gradedResult);
      } else if (op.kind === "RESET_ROOM") {
        await SB.resetRoom(op.roomCode || rc);
      }
    },

    async runOrQueue(op) {
      if (BACKEND !== "supabase") return;
      try {
        await this.executeSyncOp(op);
      } catch (err) {
        console.warn("Supabase op queued offline:", op.kind, err);
        this.enqueueSync(op);
        setConnStatus("offline", `Offline (Saved Locally · ${this.syncQueue.length} queued)`);
      }
    },

    async flushSyncQueue(showFeedback = false) {
      if (BACKEND !== "supabase" || !this.syncQueue.length) return true;
      const remaining = [];
      let failed = false;
      for (const op of this.syncQueue) {
        if (failed) {
          remaining.push(op);
          continue;
        }
        try {
          await this.executeSyncOp(op);
        } catch (err) {
          failed = true;
          remaining.push(op);
        }
      }
      this.syncQueue = remaining;
      this.saveSyncQueue();
      if (!failed) {
        setConnStatus("online", "Supabase · " + this.ledger.roomCode);
        if (showFeedback) showToast("All local changes synced to Supabase!");
        return true;
      } else {
        setConnStatus("offline", `Offline · ${remaining.length} pending`);
        if (showFeedback) showToast("Still offline — changes remain safely cached locally.");
        return false;
      }
    },

    /* ---------- Supabase Admin Sync Loop (Zero-Overwrite 3-Table Model) ---------- */
    buildPublicRoomState() {
      const L = this.ledger;
      return {
        roomCode: L.roomCode,
        phase: L.phase,
        breakMessage: L.breakMessage,
        breakEndsAt: L.breakEndsAt,
        debriefTitle: L.debriefTitle,
        debriefNotes: L.debriefNotes,
        showLeaderboardToPlayers: L.showLeaderboardToPlayers,
        forceClearToken: L.forceClearToken || 0,
        activeRoundId: L.activeRoundId,
        activeQuestionIdx: L.activeQuestionIdx,
        completedRounds: L.completedRounds || [],
        roundOrder: L.roundOrder,
        roundSettings: L.roundSettings,
        timer: {
          running: L.timer.running,
          paused: L.timer.paused,
          remainingSec: L.timer.remainingSec,
          endsAt: L.timer.endsAt
        },
        roundPayload: L.phase === "round" ? this.buildRoundPayloadForPlayers() : null,
        nextBrief: this.buildNextRoundBrief(null),
        r4EligibleIds: Object.values(L.teams)
          .filter((t) => this.isTeamR4Eligible(t))
          .map((t) => t.teamId),
        leaderboard: L.showLeaderboardToPlayers ? this.getLeaderboard() : null
      };
    },

    startSupabaseEngine() {
      setConnStatus("warn", "Connecting Supabase...");
      window.addEventListener("online", () => {
        this.flushSyncQueue(false).then(() => this.pollSupabase());
      });

      // Push initial room state & begin polling
      this.runOrQueue({ kind: "UPSERT_ROOM" }).then(() => this.pollSupabase());
      if (this.pollHandle) clearInterval(this.pollHandle);
      const ms = Math.max(1500, Number(CFG.SUPABASE_POLL_MS) || 2500);
      this.pollHandle = setInterval(() => this.pollSupabase(), ms);
    },

    async pollSupabase() {
      if (BACKEND !== "supabase" || this.polling) return;
      this.polling = true;
      try {
        if (this.syncQueue.length) {
          const ok = await this.flushSyncQueue(false);
          if (!ok) {
            this.polling = false;
            return;
          }
        }

        const rc = this.ledger.roomCode;
        const [teamRows, subRows] = await Promise.all([
          SB.listTeams(rc),
          SB.listSubmissions(rc)
        ]);

        setConnStatus("online", "Supabase · " + rc);
        $reconnectBtn.classList.add("hidden");

        let changed = false;
        let leaderboardDirty = false;

        // 1. Reconcile Pending Requests
        const pendingFromDb = teamRows
          .filter((r) => r.status === "pending")
          .map((r) => ({
            reqId: r.id,
            dbRowId: r.id,
            peerId: null,
            teamName: r.team_name,
            size: Number(r.size) === 3 ? 3 : 4,
            members: Array.isArray(r.members) ? r.members : [],
            customPin: r.pin || "",
            requestedAt: r.created_at ? new Date(r.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""
          }));

        if (JSON.stringify(pendingFromDb.map((x) => x.reqId)) !== JSON.stringify(this.ledger.pendingRequests.map((x) => x.reqId))) {
          const prevLen = this.ledger.pendingRequests.length;
          this.ledger.pendingRequests = pendingFromDb;
          if (pendingFromDb.length > prevLen) {
            showToast(`New team request: ${pendingFromDb[pendingFromDb.length - 1].teamName}`);
          }
          changed = true;
        }

        // 2. Reconcile Approved Teams (player-owned fields: ready, r4Mode, r4Claims, online)
        const nowMs = Date.now();
        teamRows.filter((r) => r.status === "approved" && r.team_id).forEach((r) => {
          const tid = r.team_id;
          let t = this.ledger.teams[tid];
          if (!t) {
            // Rehydrate team if Admin switched laptops or cleared browser!
            t = {
              teamId: tid,
              dbRowId: r.id,
              pin: r.pin || "0000",
              teamName: r.team_name,
              size: Number(r.size) === 3 ? 3 : 4,
              members: Array.isArray(r.members) ? r.members : [],
              online: false,
              ready: !!r.ready,
              r4Override: r.r4_override || "auto",
              r4Mode: r.r4_mode || (Number(r.size) === 4 ? "4S" : null),
              r4Claims: r.r4_claims || {},
              r4Submissions: {},
              r2LiveDecisions: {},
              scores: Object.assign({ round1: null, round2: null, round3: null, round4: null, bonus: Number(r.bonus) || 0 }, r.scores || {}),
              submissions: { round1: null, round2: null, round3: {}, round4: null },
              missedTakeaways: []
            };
            this.ledger.teams[tid] = t;
            const numMatch = /^CA-(\d+)$/.exec(tid);
            if (numMatch) {
              this.ledger.nextTeamNumber = Math.max(this.ledger.nextTeamNumber, Number(numMatch[1]) + 1);
            }
            changed = true;
          }
          t.dbRowId = r.id;
          const isOnline = r.last_seen ? (nowMs - Date.parse(r.last_seen) < 20000) : false;
          if (t.online !== isOnline) { t.online = isOnline; changed = true; }
          if (t.ready !== !!r.ready) { t.ready = !!r.ready; changed = true; }
          if (r.r4_mode && t.r4Mode !== r.r4_mode) { t.r4Mode = r.r4_mode; changed = true; }
          if (r.r4_claims && JSON.stringify(t.r4Claims) !== JSON.stringify(r.r4_claims)) {
            t.r4Claims = r.r4_claims;
            changed = true;
          }
        });

        // 3. Reconcile & Authoritatively Grade Incoming Submissions
        for (const sub of subRows) {
          const team = this.ledger.teams[sub.team_id];
          if (!team) continue;

          if (sub.round_id === "round2_lock") {
            team.r2LiveDecisions = team.r2LiveDecisions || {};
            if (sub.graded_result && !team.r2LiveDecisions[sub.sub_key]) {
              team.r2LiveDecisions[sub.sub_key] = sub.graded_result;
              changed = true;
            } else if (!sub.graded_result) {
              const cid = sub.sub_key;
              const c = DATA.round2.questions.find((x) => x.id === cid);
              if (c) {
                const priorMistakes = Object.values(team.r2LiveDecisions).filter((d) => d.outcome === "void" || d.outcome === "penalty").length;
                let outcome = "skipped";
                const p = sub.payload || {};
                if (!p.skipped && p.selectedIndex != null) {
                  outcome = Number(p.selectedIndex) === c.correctIndex ? "correct" : (priorMistakes === 0 ? "void" : "penalty");
                }
                const resObj = {
                  skipped: !!p.skipped,
                  selectedIndex: p.skipped ? null : Number(p.selectedIndex),
                  outcome,
                  takeaway: c.takeaway
                };
                team.r2LiveDecisions[cid] = resObj;
                await this.runOrQueue({ kind: "GRADE_SUB", subId: sub.id, gradedResult: resObj });
                changed = true;
              }
            }
          } else if (sub.round_id === "round1" && !team.submissions.round1) {
            const r1Res = this.processR1Submission(team, (sub.payload && sub.payload.answers) || {}, false);
            await this.runOrQueue({ kind: "GRADE_SUB", subId: sub.id, gradedResult: { score: team.scores.round1, review: r1Res.review || [] } });
            await this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: team.teamId, patch: { scores: team.scores } });
            changed = true;
            leaderboardDirty = true;
          } else if (sub.round_id === "round2" && !team.submissions.round2) {
            const r2Res = this.processR2Submission(team, (sub.payload && sub.payload.decisions) || {}, false);
            await this.runOrQueue({ kind: "GRADE_SUB", subId: sub.id, gradedResult: { score: team.scores.round2, review: r2Res.review || [] } });
            await this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: team.teamId, patch: { scores: team.scores } });
            changed = true;
            leaderboardDirty = true;
          } else if (sub.round_id === "round3") {
            team.submissions.round3 = team.submissions.round3 || {};
            if (!team.submissions.round3[sub.sub_key] || team.submissions.round3[sub.sub_key].submittedAt === "Host Graded") {
              this.processR3Submission(team, sub.sub_key, (sub.payload && sub.payload.text) || "", true);
              if (sub.graded_result && typeof sub.graded_result.marks === "number") {
                team.submissions.round3[sub.sub_key].marks = sub.graded_result.marks;
                team.scores.round3 = this.computeR3Score(team);
              }
              team.submissions.round3[sub.sub_key].dbSubId = sub.id;
              changed = true;
            } else if (!team.submissions.round3[sub.sub_key].dbSubId) {
              team.submissions.round3[sub.sub_key].dbSubId = sub.id;
            }
          } else if (sub.round_id === "round4" && !(team.r4Submissions && team.r4Submissions[sub.sub_key])) {
            const r4Res = this.processR4TrackSubmission(team, sub.sub_key, sub.member_name, (sub.payload && sub.payload.answers) || {}, false);
            await this.runOrQueue({ kind: "GRADE_SUB", subId: sub.id, gradedResult: { score: team.scores.round4, review: r4Res.review || [] } });
            await this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: team.teamId, patch: { scores: team.scores } });
            changed = true;
            leaderboardDirty = true;
          }
        }

        if (changed) {
          this.saveLedger();
          if (leaderboardDirty && this.ledger.showLeaderboardToPlayers) {
            await this.runOrQueue({ kind: "UPSERT_ROOM" });
          }
          this.scheduleRender();
        }
      } catch (err) {
        console.warn("Admin Supabase poll err:", err);
        setConnStatus("offline", "Supabase Offline (Local Cache Active)");
        $reconnectBtn.classList.remove("hidden");
      } finally {
        this.polling = false;
      }
    },

    addLog(type, teamId, msg) {
      this.ledger.logs.unshift({
        ts: nowTimeStr(),
        type,
        teamId: teamId || "HOST",
        msg
      });
      if (this.ledger.logs.length > 300) this.ledger.logs.length = 300;
      this.saveLedger();
    },

    addMissedTakeaway(team, keyId, topic, takeaway) {
      team.missedTakeaways = team.missedTakeaways || [];
      const exists = team.missedTakeaways.some((x) => (keyId && x.id === keyId) || x.takeaway === takeaway);
      if (!exists) {
        team.missedTakeaways.push({ id: keyId || "", topic, takeaway });
      }
    },

    isEditing() {
      if (isModalOpen()) return true;
      if (this.activeTab === "rounds" && this.dirtyRounds) return true;
      const ae = document.activeElement;
      if (ae && $app.contains(ae)) {
        const tag = (ae.tagName || "").toUpperCase();
        if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && !ae.readOnly) {
          return true;
        }
      }
      return false;
    },

    updateHeaderStatsInPlace() {
      const L = this.ledger;
      if (!L) return;
      const teamsArr = Object.values(L.teams);
      const onlineCount = teamsArr.filter((t) => t.online).length;
      const readyCount = teamsArr.filter((t) => t.ready).length;
      const pendingCount = L.pendingRequests.length;

      const elAppr = document.getElementById("stat-approved");
      if (elAppr) elAppr.innerHTML = `${teamsArr.length} <span style="font-size:0.8rem; color:#16a34a;">(${onlineCount} online · ${readyCount} ready)</span>`;

      const elPend = document.getElementById("stat-pending");
      if (elPend) {
        elPend.textContent = String(pendingCount);
        elPend.style.color = pendingCount ? "#d97706" : "#111";
      }

      const elTabTeams = document.getElementById("tab-teams-btn");
      if (elTabTeams) elTabTeams.textContent = `Teams & Approvals${pendingCount ? ` (${pendingCount})` : ""}`;

      const elProg = document.getElementById("admin-sub-progress");
      if (elProg && L.phase === "round") {
        const prog = this.getActiveRoundSubmissionProgress();
        if (prog) {
          elProg.textContent = prog.label;
          elProg.className = "pill " + (prog.allDone ? "pill-green" : "pill-blue");
        }
      }
    },

    scheduleRender() {
      this.updateHeaderStatsInPlace();
      if (this.isEditing()) {
        this.pendingRender = true;
        const ban = document.getElementById("admin-deferred-banner");
        if (ban) ban.classList.remove("hidden");
        return;
      }
      this.pendingRender = false;
      this.render();
    },

    /* ---------- PeerJS Node (Fallback when Supabase keys are blank) ---------- */
    startPeerNode() {
      if (this.retryHandle) {
        clearTimeout(this.retryHandle);
        this.retryHandle = null;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch (e) {}
        this.peer = null;
      }
      if (typeof window.Peer === "undefined") {
        setConnStatus("offline", "PeerJS Offline (Score-Code Mode)");
        $reconnectBtn.classList.remove("hidden");
        return;
      }

      const hostPeerId = "cloud-arena-host-" + this.ledger.roomCode.toUpperCase();
      setConnStatus("warn", "Starting Node...");
      $reconnectBtn.classList.add("hidden");

      const peer = new window.Peer(hostPeerId, CFG.PEER_CONFIG || {});
      this.peer = peer;

      peer.on("open", () => {
        this.retryCount = 0;
        $reconnectBtn.classList.add("hidden");
        setConnStatus("online", "PeerJS · " + this.ledger.roomCode);
        this.addLog("SYSTEM", "HOST", "Admin Node live on Room " + this.ledger.roomCode);
        this.scheduleRender();
      });

      peer.on("connection", (conn) => {
        this.conns[conn.peer] = conn;
        conn.on("data", (msg) => this.handlePeerMessage(conn, msg));
        conn.on("close", () => {
          const tid = this.peerToTeam[conn.peer];
          delete this.conns[conn.peer];
          delete this.peerToTeam[conn.peer];
          if (tid && this.ledger.teams[tid]) {
            const stillConnected = Object.values(this.peerToTeam).includes(tid);
            this.ledger.teams[tid].online = stillConnected;
            this.scheduleRender();
          }
        });
      });

      peer.on("disconnected", () => {
        setConnStatus("warn", "Reconnecting Signaling...");
        $reconnectBtn.classList.remove("hidden");
        try { if (!peer.destroyed) peer.reconnect(); } catch (e) {}
      });

      peer.on("error", (err) => {
        console.warn("PeerJS host error:", err);
        const type = (err && err.type) || "network";
        $reconnectBtn.classList.remove("hidden");
        if (type === "unavailable-id" || type === "network" || type === "server-error" || type === "socket-error") {
          this.retryCount++;
          const delaySec = type === "unavailable-id" ? 5 : Math.min(10, 2 * this.retryCount);
          setConnStatus("offline", type === "unavailable-id" ? `ID held — retrying in ${delaySec}s` : `Node Error (${type}) — retry ${delaySec}s`);
          if (this.retryCount <= 18) {
            this.retryHandle = setTimeout(() => this.startPeerNode(), delaySec * 1000);
          } else {
            showToast("PeerJS still holding Room ID. Click 'Change Room Code' or 'Retry Node'.", 5000);
          }
        } else {
          setConnStatus("offline", "Node Error (" + type + ")");
        }
      });
    },

    startTicker() {
      if (this.tickHandle) clearInterval(this.tickHandle);
      this.tickHandle = setInterval(() => {
        let changed = false;
        if (this.ledger.phase === "round" && this.ledger.timer.running && !this.ledger.timer.paused && this.ledger.timer.endsAt) {
          const rem = Math.max(0, Math.ceil((this.ledger.timer.endsAt - Date.now()) / 1000));
          if (rem !== this.ledger.timer.remainingSec) {
            this.ledger.timer.remainingSec = rem;
            changed = true;
          }
          if (rem <= 0) {
            this.ledger.timer.running = false;
            this.ledger.timer.endsAt = null;
            this.addLog("TIMER", "HOST", `Timer ended for ${this.ledger.activeRoundId}`);
            this.broadcastState();
            this.scheduleRender();
            return;
          }
        }
        if (this.ledger.phase === "break" && this.ledger.breakEndsAt) changed = true;
        if (changed) {
          const clockEl = document.getElementById("admin-live-clock");
          if (clockEl) {
            clockEl.textContent = formatTime(this.ledger.timer.remainingSec);
            clockEl.classList.toggle("urgent", this.ledger.timer.remainingSec <= 60 && this.ledger.timer.running);
          }
          const breakClockEl = document.getElementById("admin-break-clock");
          if (breakClockEl && this.ledger.breakEndsAt) {
            const bRem = Math.max(0, Math.ceil((this.ledger.breakEndsAt - Date.now()) / 1000));
            breakClockEl.textContent = formatTime(bRem);
          }
        }
      }, 500);
    },

    /* ---------- Scoring Helpers ---------- */
    computeR3Score(team) {
      const s = this.ledger.roundSettings.round3;
      const subs = (team.submissions && team.submissions.round3) || {};
      const marks = DATA.round3.questions.map((q) => {
        const entry = subs[q.id];
        return entry && typeof entry.marks === "number" ? entry.marks : null;
      }).filter((v) => v !== null);
      if (!marks.length) return null;
      const sorted = marks.slice().sort((a, b) => b - a);
      const topK = sorted.slice(0, s.bestOf || 4);
      return topK.reduce((sum, x) => sum + x, 0);
    },

    computeR4Score(team) {
      const subs = team.r4Submissions || {};
      const keys = Object.keys(subs);
      if (!keys.length) return null;
      const maxPts = this.ledger.roundSettings.round4.maxPoints || 100;
      const mode = team.r4Mode || (team.size === 4 ? "4S" : "3B");
      const totalPossible = mode === "3B" ? 9 : 12;
      let totalCorrect = 0;
      keys.forEach((tid) => { totalCorrect += subs[tid].correctCount || 0; });
      return Math.round((totalCorrect / totalPossible) * maxPts);
    },

    getR4ProgressSummary() {
      const teams = Object.values(this.ledger.teams);
      let doneTracks = 0, totalTracks = 0, unfinishedTeams = 0;
      teams.forEach((t) => {
        const expected = t.size === 4 ? 4 : 3;
        const done = Object.keys(t.r4Submissions || {}).length;
        totalTracks += expected;
        doneTracks += Math.min(expected, done);
        if (done < expected) unfinishedTeams++;
      });
      return { doneTracks, totalTracks, unfinishedTeams };
    },

    getTeamPreR4Total(team) {
      const sc = team.scores || {};
      return (Number(sc.round1) || 0) + (Number(sc.round2) || 0) + (Number(sc.round3) || 0) + (Number(sc.bonus) || 0);
    },

    isTeamR4Eligible(team) {
      const cfg4 = this.ledger.roundSettings.round4;
      if (!cfg4.eliminationEnabled) return true;
      if (team.r4Override === "in") return true;
      if (team.r4Override === "out") return false;
      if (cfg4.cutoffMode === "points") {
        return this.getTeamPreR4Total(team) >= (Number(cfg4.minPoints) || 0);
      }
      const ranked = Object.values(this.ledger.teams)
        .map((t) => ({ id: t.teamId, pre: this.getTeamPreR4Total(t) }))
        .sort((a, b) => b.pre - a.pre);
      const topIds = new Set(ranked.slice(0, Number(cfg4.topN) || 5).map((x) => x.id));
      return topIds.has(team.teamId);
    },

    getTeamTotal(team) {
      const sc = team.scores || {};
      const eligible = this.isTeamR4Eligible(team);
      const r4 = eligible ? (Number(sc.round4) || 0) : 0;
      return (Number(sc.round1) || 0) + (Number(sc.round2) || 0) + (Number(sc.round3) || 0) + r4 + (Number(sc.bonus) || 0);
    },

    getLeaderboard() {
      const sorted = Object.values(this.ledger.teams)
        .map((t) => ({
          teamId: t.teamId,
          teamName: t.teamName,
          size: t.size,
          r1: t.scores.round1,
          r2: t.scores.round2,
          r3: t.scores.round3,
          r4: t.scores.round4,
          bonus: t.scores.bonus || 0,
          eligibleR4: this.isTeamR4Eligible(t),
          total: this.getTeamTotal(t)
        }))
        .sort((a, b) => b.total - a.total || a.teamId.localeCompare(b.teamId));
      sorted.forEach((entry, idx) => {
        const team = this.ledger.teams[entry.teamId];
        entry.badges = team ? this.computeTeamBadges(team, idx + 1) : [];
      });
      return sorted;
    },

    getR4TrackMeta(team) {
      if (!DATA || !DATA.round4) return [];
      const mode = team && (team.r4Mode || (team.size === 4 ? "4S" : "3B"));
      const list = mode === "3C" ? DATA.round4.overviewTracks : DATA.round4.specialistTracks;
      return list.map((tr) => ({ id: tr.id, name: tr.name, pillar: tr.pillar, color: tr.color }));
    },

    getActiveRoundSubmissionProgress() {
      const L = this.ledger;
      const teams = Object.values(L.teams);
      const total = teams.length;
      const rId = L.activeRoundId;
      if (!rId) return null;
      if (rId === "round1") {
        const done = teams.filter((t) => t.submissions && t.submissions.round1).length;
        return { label: `Submitted: ${done}/${total} teams`, allDone: total > 0 && done >= total };
      }
      if (rId === "round2") {
        const done = teams.filter((t) => t.submissions && t.submissions.round2).length;
        return { label: `Submitted: ${done}/${total} teams`, allDone: total > 0 && done >= total };
      }
      if (rId === "round3") {
        const q = DATA.round3.questions[L.activeQuestionIdx || 0];
        const done = q ? teams.filter((t) => t.submissions && t.submissions.round3 && t.submissions.round3[q.id]).length : 0;
        return { label: `P${(L.activeQuestionIdx || 0) + 1} Submitted: ${done}/${total} teams`, allDone: total > 0 && done >= total };
      }
      if (rId === "round4") {
        const p = this.getR4ProgressSummary();
        return { label: `Tracks Done: ${p.doneTracks}/${p.totalTracks}`, allDone: p.totalTracks > 0 && p.unfinishedTeams === 0 };
      }
      return null;
    },

    computeTeamBadges(team, rankNumber) {
      const rs = this.ledger.roundSettings;
      const badges = [];
      const total = this.getTeamTotal(team);

      if (rankNumber === 1 && total > 0) {
        badges.push({ id: "champ", title: "Cloud Champion", reason: "Finished #1 Overall", color: "#d97706", icon: "trophy" });
      } else if (rankNumber === 2 && total > 0) {
        badges.push({ id: "silver", title: "Silver Architect", reason: "Finished #2 Overall", color: "#475569", icon: "trophy" });
      } else if (rankNumber === 3 && total > 0) {
        badges.push({ id: "bronze", title: "Bronze Builder", reason: "Finished #3 Overall", color: "#b45309", icon: "trophy" });
      }

      const r1Max = DATA.round1.questions.length * (Number(rs.round1.pointsPerQ) || 10);
      if (team.scores.round1 !== null && r1Max > 0 && team.scores.round1 / r1Max >= 0.9) {
        badges.push({ id: "r1ace", title: "Foundation Ace", reason: "Scored ≥ 90% in Round 1", color: "#0077ff", icon: "bolt" });
      }

      const r2Sub = team.submissions && team.submissions.round2;
      if (r2Sub && r2Sub.correct > 0 && r2Sub.voided === 0 && r2Sub.penalized === 0) {
        badges.push({ id: "shield", title: "Untouched Shield", reason: "Zero wrong answers in Round 2", color: "#16a34a", icon: "shield" });
      }

      const r3Max = (Number(rs.round3.bestOf) || 4) * (Number(rs.round3.pointsPerQ) || 20);
      if (team.scores.round3 !== null && r3Max > 0 && team.scores.round3 / r3Max >= 0.8) {
        badges.push({ id: "arch", title: "Architect's Mind", reason: "Scored ≥ 80% in Round 3", color: "#9b51e0", icon: "brain" });
      }

      const expectedTracks = team.size === 4 ? 4 : 3;
      const r4Subs = Object.values(team.r4Submissions || {});
      const r4Max = Number(rs.round4.maxPoints) || 100;
      if (r4Subs.length >= expectedTracks && team.scores.round4 !== null && team.scores.round4 / r4Max >= 0.75) {
        badges.push({ id: "squad", title: "Crisis Squad", reason: "All R4 tracks done at ≥ 75%", color: "#ff3b8b", icon: "squad" });
      }

      badges.push({ id: "builder", title: "Cloud Builder", reason: "AWS SBG GNDU Cloud Arena Finisher", color: "#111111", icon: "cloud" });
      return badges;
    },

    computeTeamPillars(team) {
      const stats = {
        compute: { key: "compute", label: "Compute & Scaling", color: "#0077ff", correct: 0, total: 0 },
        data: { key: "data", label: "Storage & Data", color: "#9b51e0", correct: 0, total: 0 },
        security: { key: "security", label: "Security & IAM", color: "#ff3b8b", correct: 0, total: 0 },
        cost: { key: "cost", label: "Cost & Reliability", color: "#ff6b00", correct: 0, total: 0 }
      };

      const r1Ans = team.submissions && team.submissions.round1 && team.submissions.round1.answers;
      if (r1Ans) {
        DATA.round1.questions.forEach((q) => {
          const p = stats[mapTopicToPillar(q.topic)];
          p.total++;
          if (Number(r1Ans[q.id]) === q.correctIndex) p.correct++;
        });
      }

      const r2Decs = team.submissions && team.submissions.round2 && team.submissions.round2.decisions;
      if (r2Decs) {
        const cnt = Math.min(DATA.round2.questions.length, Number(this.ledger.roundSettings.round2.caseCount) || 8);
        DATA.round2.questions.slice(0, cnt).forEach((c) => {
          const p = stats[mapTopicToPillar(c.topic)];
          p.total++;
          const d = r2Decs[c.id];
          if (d && !d.skipped && Number(d.selectedIndex) === c.correctIndex) p.correct++;
        });
      }

      const mode = team.r4Mode || (team.size === 4 ? "4S" : "3B");
      const tracks = mode === "3C" ? DATA.round4.overviewTracks : DATA.round4.specialistTracks;
      Object.entries(team.r4Submissions || {}).forEach(([tid, sub]) => {
        const tr = tracks.find((x) => x.id === tid);
        if (!tr) return;
        const p = stats[mapTopicToPillar(tr.pillar)];
        p.total += sub.totalQ || tr.questions.length;
        p.correct += sub.correctCount || 0;
      });

      return Object.values(stats).map((s) => ({
        label: s.label,
        color: s.color,
        pct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
        detail: s.total > 0 ? `${s.correct}/${s.total}` : "—"
      }));
    },

    openJoinQRModal(joinUrl) {
      openModal(`
        <div class="card-header">
          <div>
            <h3 class="card-title">Scan to Join Cloud Arena</h3>
            <p class="card-subtitle">Point any phone camera at this QR code or enter the Room Code below.</p>
          </div>
          <button class="btn btn-sm" id="close-qr-modal" type="button">Close</button>
        </div>
        <div class="qr-box">
          <div style="font-size:0.75rem; font-weight:800; text-transform:uppercase; color:#525866;">Room Code</div>
          <div class="qr-room-big mono">${escapeHtml(this.ledger.roomCode)}</div>
          <div id="qr-render-slot" style="margin:8px 0;"></div>
          <div class="mono" style="font-size:0.74rem; color:#475569; word-break:break-all; text-align:center;">${escapeHtml(joinUrl)}</div>
        </div>
        <button class="btn btn-primary btn-block" id="qr-copy-link" type="button">Copy Join Link</button>
      `);
      document.getElementById("close-qr-modal").onclick = closeModal;
      document.getElementById("qr-copy-link").onclick = () => copyTextToClipboard(joinUrl, "Player Join Link copied!");

      const slot = document.getElementById("qr-render-slot");
      if (typeof window.qrcode === "function") {
        try {
          const qr = window.qrcode(0, "M");
          qr.addData(joinUrl);
          qr.make();
          slot.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
          const svg = slot.querySelector("svg");
          if (svg) { svg.style.width = "210px"; svg.style.height = "210px"; }
        } catch (e) {
          slot.innerHTML = `<div class="alert alert-info">Share the Room Code above or copy the Join Link below.</div>`;
        }
      } else {
        slot.innerHTML = `<div class="alert alert-info">QR library offline — share Room Code <strong>${escapeHtml(this.ledger.roomCode)}</strong> or copy the Join Link below.</div>`;
      }
    },

    buildRoundPayloadForPlayers() {
      const rId = this.ledger.activeRoundId;
      if (!rId) return null;
      const set = this.ledger.roundSettings[rId];
      if (rId === "round1") {
        return {
          roundId: "round1",
          title: DATA.round1.title,
          type: DATA.round1.type,
          rules: DATA.round1.rules,
          pointsPerQ: set.pointsPerQ,
          questions: DATA.round1.questions.map((q) => ({
            id: q.id, topic: q.topic, question: q.question, options: q.options
          }))
        };
      }
      if (rId === "round2") {
        const count = Math.min(DATA.round2.questions.length, Number(set.caseCount) || 8);
        return {
          roundId: "round2",
          title: DATA.round2.title,
          type: DATA.round2.type,
          rules: DATA.round2.rules,
          pointsPerQ: set.pointsPerQ,
          timerMode: set.timerMode || "general",
          minutesPerCase: Number(set.minutesPerCase) || 3,
          questions: DATA.round2.questions.slice(0, count).map((c) => ({
            id: c.id, title: c.title, topic: c.topic, scenario: c.scenario, question: c.question, options: c.options
          }))
        };
      }
      if (rId === "round3") {
        const idx = Math.min(DATA.round3.questions.length - 1, Math.max(0, this.ledger.activeQuestionIdx || 0));
        const q = DATA.round3.questions[idx];
        return {
          roundId: "round3",
          title: DATA.round3.title,
          type: DATA.round3.type,
          rules: DATA.round3.rules,
          pointsPerQ: set.pointsPerQ,
          bestOf: set.bestOf,
          promptIndex: idx,
          totalPrompts: DATA.round3.questions.length,
          question: {
            id: q.id, title: q.title, topic: q.topic, scenario: q.scenario, prompt: q.prompt
          }
        };
      }
      if (rId === "round4") {
        return {
          roundId: "round4",
          title: DATA.round4.title,
          type: DATA.round4.type,
          storyTitle: DATA.round4.storyTitle,
          storyBrief: DATA.round4.storyBrief,
          rules: DATA.round4.rules,
          maxPoints: set.maxPoints,
          minutesPerTrack: set.minutesPerTrack,
          specialistTracks: DATA.round4.specialistTracks.map((tr) => ({
            id: tr.id, name: tr.name, pillar: tr.pillar, color: tr.color, primer: tr.primer,
            questions: tr.questions.map((q) => ({ id: q.id, question: q.question, options: q.options }))
          })),
          overviewTracks: DATA.round4.overviewTracks.map((tr) => ({
            id: tr.id, name: tr.name, pillar: tr.pillar, color: tr.color, primer: tr.primer,
            questions: tr.questions.map((q) => ({ id: q.id, question: q.question, options: q.options }))
          }))
        };
      }
      return null;
    },

    buildNextRoundBrief(team) {
      const doneSet = new Set(this.ledger.completedRounds || []);
      for (const rId of this.ledger.roundOrder) {
        if (!this.ledger.roundSettings[rId].enabled) continue;
        if (doneSet.has(rId)) continue;
        if (team) {
          if (rId === "round1" && team.scores.round1 !== null) continue;
          if (rId === "round2" && team.scores.round2 !== null) continue;
          if (rId === "round3" && Object.keys((team.submissions && team.submissions.round3) || {}).length >= DATA.round3.questions.length) continue;
          if (rId === "round4") {
            const needed = team.size === 4 ? 4 : 3;
            if (Object.keys(team.r4Submissions || {}).length >= needed) continue;
          }
        }
        const meta = DATA[rId];
        const s = this.ledger.roundSettings[rId];
        let timing = "";
        if (rId === "round1") timing = `${s.minutes} min total · ${s.pointsPerQ} pts/Q · Zero negative`;
        if (rId === "round2") timing = s.timerMode === "per_case" ? `${s.minutesPerCase || 3} min per case · ${s.caseCount} cases · 1st wrong VOID, 2nd+ -50%` : `${s.minutes} min total · ${s.caseCount} cases · 1st wrong VOID, 2nd+ -50%`;
        if (rId === "round3") timing = `${s.minutesPerQ} min per prompt · Best ${s.bestOf} of 5`;
        if (rId === "round4") timing = `${s.minutesPerTrack} min per role · Max ${s.maxPoints} pts`;
        return { roundId: rId, title: meta.title, description: meta.description, rules: meta.rules, timing };
      }
      return {
        roundId: "done",
        title: "All Rounds Completed!",
        description: "Awesome work! Hang tight while the Host finalizes Round 3 grading and releases your Official Cloud Arena Report Cards.",
        rules: [
          "Review the Pocket Cloud Glossary while waiting.",
          "Final scores & personalized takeaways arrive on your Report Card soon."
        ],
        timing: "Awaiting Report Card Release"
      };
    },

    buildReportForTeam(team) {
      const lb = this.getLeaderboard();
      const rs = this.ledger.roundSettings;
      const myRankIdx = lb.findIndex((x) => x.teamId === team.teamId);
      const rank = myRankIdx >= 0 ? myRankIdx + 1 : "-";
      return {
        rank,
        totalTeams: lb.length,
        scores: team.scores,
        maxScores: {
          round1: DATA.round1.questions.length * (Number(rs.round1.pointsPerQ) || 10),
          round2: Math.min(DATA.round2.questions.length, Number(rs.round2.caseCount) || 8) * (Number(rs.round2.pointsPerQ) || 20),
          round3: (Number(rs.round3.bestOf) || 4) * (Number(rs.round3.pointsPerQ) || 20),
          round4: Number(rs.round4.maxPoints) || 100
        },
        enabledRounds: {
          round1: !!rs.round1.enabled,
          round2: !!rs.round2.enabled,
          round3: !!rs.round3.enabled,
          round4: !!rs.round4.enabled
        },
        eligibleR4: this.isTeamR4Eligible(team),
        total: this.getTeamTotal(team),
        badges: this.computeTeamBadges(team, typeof rank === "number" ? rank : 99),
        pillars: this.computeTeamPillars(team),
        takeaways: this.getTopTakeawaysForTeam(team)
      };
    },

    buildStateForTeam(teamId) {
      const team = this.ledger.teams[teamId];
      if (!team) return null;
      const lb = this.getLeaderboard();
      const reportData = this.ledger.phase === "report" ? this.buildReportForTeam(team) : null;

      return {
        type: "STATE_SYNC",
        phase: this.ledger.phase,
        breakMessage: this.ledger.breakMessage,
        breakEndsAt: this.ledger.breakEndsAt,
        debriefTitle: this.ledger.debriefTitle,
        debriefNotes: this.ledger.debriefNotes,
        activeRoundId: this.ledger.activeRoundId,
        activeQuestionIdx: this.ledger.activeQuestionIdx,
        timer: {
          running: this.ledger.timer.running,
          paused: this.ledger.timer.paused,
          remainingSec: this.ledger.timer.remainingSec,
          endsAt: this.ledger.timer.endsAt
        },
        roundOrder: this.ledger.roundOrder,
        completedRounds: this.ledger.completedRounds || [],
        roundSettings: this.ledger.roundSettings,
        r4TrackMeta: this.getR4TrackMeta(team),
        roundPayload: this.ledger.phase === "round" ? this.buildRoundPayloadForPlayers() : null,
        nextBrief: this.buildNextRoundBrief(team),
        leaderboard: this.ledger.showLeaderboardToPlayers ? lb : null,
        team: {
          teamId: team.teamId,
          teamName: team.teamName,
          size: team.size,
          members: team.members,
          ready: team.ready,
          scores: team.scores,
          eligibleR4: this.isTeamR4Eligible(team),
          r4Mode: team.r4Mode,
          r4Claims: team.r4Claims || {},
          r4CompletedTracks: Object.keys(team.r4Submissions || {}),
          r2LiveDecisions: team.r2LiveDecisions || {},
          submittedR1: team.scores.round1 !== null,
          submittedR2: team.scores.round2 !== null,
          submittedR3Prompts: Object.keys((team.submissions && team.submissions.round3) || {})
        },
        report: reportData
      };
    },

    getTopTakeawaysForTeam(team) {
      const unique = [];
      const seen = new Set();
      (team.missedTakeaways || []).forEach((item) => {
        if (!seen.has(item.takeaway)) {
          seen.add(item.takeaway);
          unique.push(item);
        }
      });
      if (unique.length < 3) {
        const defaults = [
          { topic: "Elasticity", takeaway: "Auto Scaling + Load Balancers absorb sudden traffic surges without manual reboots." },
          { topic: "Security", takeaway: "Keep databases in Private Subnets, never commit cloud keys to Git, and enforce IAM Least Privilege." },
          { topic: "Cost Efficiency", takeaway: "Match spending to real demand with Serverless functions, Lifecycle archiving, and Budget Alarms." }
        ];
        defaults.forEach((d) => {
          if (unique.length < 4 && !seen.has(d.takeaway)) {
            seen.add(d.takeaway);
            unique.push(d);
          }
        });
      }
      return unique.slice(0, 5);
    },

    sendToTeam(teamId, payload) {
      if (BACKEND === "supabase") return;
      Object.entries(this.peerToTeam).forEach(([peerId, tId]) => {
        if (tId === teamId && this.conns[peerId] && this.conns[peerId].open) {
          try { this.conns[peerId].send(payload); } catch (e) {}
        }
      });
    },

    broadcastState() {
      if (BACKEND === "supabase") {
        this.runOrQueue({ kind: "UPSERT_ROOM" });
        return;
      }
      Object.entries(this.peerToTeam).forEach(([peerId, tId]) => {
        const conn = this.conns[peerId];
        if (conn && conn.open && this.ledger.teams[tId]) {
          try { conn.send(this.buildStateForTeam(tId)); } catch (e) {}
        }
      });
    },

    /* ---------- Handle Incoming PeerJS Messages ---------- */
    handlePeerMessage(conn, msg) {
      if (!msg || !msg.type) return;

      if (msg.type === "REQ_REGISTER") {
        const teamName = String(msg.teamName || "").trim().slice(0, 40);
        const size = Number(msg.size) === 3 ? 3 : 4;
        const members = Array.isArray(msg.members) ? msg.members.map((m) => String(m).trim()).filter(Boolean).slice(0, 4) : [];
        if (!teamName) {
          conn.send({ type: "REQ_ERROR", message: "Team name is required." });
          return;
        }
        this.ledger.pendingRequests = this.ledger.pendingRequests.filter((r) => r.peerId !== conn.peer);
        const reqId = "REQ-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        const customPin = String(msg.customPin || "").replace(/[^0-9]/g, "").slice(0, 6);
        this.ledger.pendingRequests.push({
          reqId,
          peerId: conn.peer,
          teamName,
          size,
          members: members.length ? members : Array.from({ length: size }, (_, i) => `Member ${i + 1}`),
          customPin: customPin.length >= 4 ? customPin : "",
          requestedAt: nowTimeStr()
        });
        this.addLog("REGISTER", "PENDING", `Registration request from "${teamName}" (${size} members)`);
        conn.send({ type: "REQ_RECEIVED", reqId, teamName });
        showToast(`New team request: ${teamName}`);
        this.scheduleRender();
        return;
      }

      if (msg.type === "LOOKUP_TEAM") {
        const teamId = String(msg.teamId || "").trim().toUpperCase();
        const pin = String(msg.pin || "").trim();
        const team = this.ledger.teams[teamId];
        if (!team || team.pin !== pin) {
          conn.send({ type: "LOOKUP_ERROR", message: "Invalid Team Entry Code or PIN." });
          return;
        }
        conn.send({
          type: "LOOKUP_OK",
          teamId: team.teamId,
          pin: team.pin,
          teamName: team.teamName,
          members: team.members || []
        });
        return;
      }

      if (msg.type === "LOGIN_TEAM") {
        const teamId = String(msg.teamId || "").trim().toUpperCase();
        const pin = String(msg.pin || "").trim();
        const team = this.ledger.teams[teamId];
        if (!team || team.pin !== pin) {
          conn.send({ type: "LOGIN_ERROR", message: "Invalid Team Entry Code or PIN." });
          return;
        }
        this.peerToTeam[conn.peer] = teamId;
        team.online = true;
        const cleanMember = String(msg.memberName || team.members[0] || "Leader").trim();
        this.addLog("LOGIN", teamId, `${team.teamName} connected (${cleanMember})`);
        conn.send({ type: "LOGIN_OK", teamId, pin, teamName: team.teamName, memberName: cleanMember });
        conn.send(this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      const teamId = this.peerToTeam[conn.peer];
      const team = teamId ? this.ledger.teams[teamId] : null;
      if (!team) {
        conn.send({ type: "LOGIN_ERROR", message: "Session expired. Please login again." });
        return;
      }

      if (msg.type === "SET_READY") {
        team.ready = !!msg.ready;
        this.saveLedger();
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "SUBMIT_R1") {
        const res = this.processR1Submission(team, msg.answers || {}, false);
        this.sendToTeam(teamId, { type: "SUBMISSION_ACK", roundId: "round1", score: team.scores.round1, review: res.review || [], duplicate: !!res.duplicate, purgeCache: true });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "LOCK_R2_CASE") {
        const cid = msg.caseId;
        const c = DATA.round2.questions.find((x) => x.id === cid);
        if (!c) return;
        team.r2LiveDecisions = team.r2LiveDecisions || {};
        if (!team.r2LiveDecisions[cid]) {
          const priorMistakes = Object.values(team.r2LiveDecisions).filter((d) => d.outcome === "void" || d.outcome === "penalty").length;
          let outcome = "skipped";
          if (!msg.skipped && msg.selectedIndex != null) {
            outcome = Number(msg.selectedIndex) === c.correctIndex ? "correct" : (priorMistakes === 0 ? "void" : "penalty");
          }
          team.r2LiveDecisions[cid] = {
            skipped: !!msg.skipped,
            selectedIndex: msg.skipped ? null : Number(msg.selectedIndex),
            outcome,
            takeaway: c.takeaway
          };
          this.saveLedger();
        }
        const saved = team.r2LiveDecisions[cid];
        conn.send({
          type: "R2_CASE_RESULT",
          caseId: cid,
          skipped: saved.skipped,
          selectedIndex: saved.selectedIndex,
          outcome: saved.outcome,
          takeaway: saved.takeaway
        });
        return;
      }

      if (msg.type === "SUBMIT_R2") {
        const res = this.processR2Submission(team, msg.decisions || {}, false);
        this.sendToTeam(teamId, { type: "SUBMISSION_ACK", roundId: "round2", score: team.scores.round2, review: res.review || [], duplicate: !!res.duplicate, purgeCache: true });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "SUBMIT_R3_Q") {
        const res = this.processR3Submission(team, msg.qId, msg.text || "", false);
        this.sendToTeam(teamId, { type: "SUBMISSION_ACK", roundId: "round3", qId: msg.qId, duplicate: !!res.duplicate, purgeCache: true });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "SET_R4_MODE") {
        if (team.size === 3 && (msg.mode === "3B" || msg.mode === "3C") && !team.r4Mode) {
          team.r4Mode = msg.mode;
          this.addLog("R4_MODE", teamId, `${team.teamName} chose Round 4 Mode ${msg.mode}`);
          this.saveLedger();
        }
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "CLAIM_R4_TRACK") {
        const trackId = msg.trackId;
        const memberName = String(msg.memberName || "Member").trim();
        const myNorm = normalizeName(memberName);
        team.r4Claims = team.r4Claims || {};
        team.r4Submissions = team.r4Submissions || {};

        if (team.r4Submissions[trackId]) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: "This role has already been submitted!" });
          return;
        }
        if (team.r4Claims[trackId] && normalizeName(team.r4Claims[trackId]) !== myNorm) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: `Already claimed by ${team.r4Claims[trackId]}. Pick another role!` });
          return;
        }
        const myOtherTrack = Object.entries(team.r4Claims).find(([tid, owner]) => tid !== trackId && normalizeName(owner) === myNorm);
        if (myOtherTrack) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: `You already locked another role ("${myOtherTrack[0]}"). Each teammate takes only 1 role!` });
          return;
        }
        const mode = team.r4Mode || (team.size === 4 ? "4S" : "3B");
        if (mode === "3B" && !team.r4Claims[trackId] && Object.keys(team.r4Claims).length >= 3) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: "Mode 3B allows picking 3 of the 4 tracks." });
          return;
        }
        if (!team.r4Claims[trackId]) {
          team.r4Claims[trackId] = memberName;
          this.addLog("R4_CLAIM", teamId, `${memberName} locked role "${trackId}"`);
          this.saveLedger();
        }
        conn.send({ type: "TRACK_CLAIM_OK", trackId });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "SUBMIT_R4_TRACK") {
        const res = this.processR4TrackSubmission(team, msg.trackId, msg.memberName, msg.answers || {}, false);
        conn.send({ type: "SUBMISSION_ACK", roundId: "round4", trackId: msg.trackId, score: team.scores.round4, review: res.review || [], duplicate: !!res.duplicate, purgeCache: true });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }
    },

    /* ---------- Submission Processors (With Duplicate Guards) ---------- */
    processR1Submission(team, answers, force = false) {
      if (!force && team.submissions.round1) {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate Round 1 submission for ${team.teamName}`);
        return { duplicate: true, review: team.submissions.round1.review || [] };
      }
      const pts = Number(this.ledger.roundSettings.round1.pointsPerQ) || 10;
      let correct = 0;
      const review = [];
      DATA.round1.questions.forEach((q, idx) => {
        const picked = answers[q.id] != null ? Number(answers[q.id]) : null;
        const ok = picked === q.correctIndex;
        if (ok) correct++;
        else this.addMissedTakeaway(team, q.id, q.topic, q.takeaway);
        review.push({
          num: `Q${idx + 1}`,
          topic: q.topic,
          question: q.question,
          yourOption: picked != null && q.options[picked] ? `${String.fromCharCode(65 + picked)}. ${q.options[picked]}` : "Not Answered",
          correctOption: `${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`,
          isCorrect: ok,
          skipped: picked == null,
          outcome: ok ? "correct" : (picked == null ? "skipped" : "wrong"),
          takeaway: q.takeaway
        });
      });
      team.scores.round1 = correct * pts;
      team.submissions.round1 = { answers, correct, total: DATA.round1.questions.length, review, submittedAt: nowTimeStr() };
      this.addLog("SUBMIT_R1", team.teamId, `${team.teamName} scored ${team.scores.round1} pts (${correct}/${DATA.round1.questions.length})`);
      this.saveLedger();
      return { duplicate: false, review };
    },

    processR2Submission(team, decisions, force = false) {
      if (!force && team.submissions.round2) {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate Round 2 submission for ${team.teamName}`);
        return { duplicate: true, review: team.submissions.round2.review || [] };
      }
      const s = this.ledger.roundSettings.round2;
      const pts = Number(s.pointsPerQ) || 20;
      const halfCut = Math.round(pts / 2);
      const count = Math.min(DATA.round2.questions.length, Number(s.caseCount) || 8);
      const cases = DATA.round2.questions.slice(0, count);
      const merged = Object.assign({}, decisions || {}, team.r2LiveDecisions || {});

      let score = 0, mistakes = 0, correct = 0, voided = 0, penalized = 0, skipped = 0;
      const review = [];
      cases.forEach((c, idx) => {
        const dec = merged[c.id];
        if (!dec || dec.skipped || dec.selectedIndex == null) {
          skipped++;
          this.addMissedTakeaway(team, c.id, c.topic, c.takeaway);
          review.push({
            num: `Case ${idx + 1}`,
            topic: c.topic,
            question: c.title,
            yourOption: "Skipped (0 pts)",
            correctOption: `${String.fromCharCode(65 + c.correctIndex)}. ${c.options[c.correctIndex]}`,
            isCorrect: false,
            skipped: true,
            outcome: "skipped",
            takeaway: c.takeaway
          });
          return;
        }
        const sel = Number(dec.selectedIndex);
        if (sel === c.correctIndex) {
          correct++;
          score += pts;
          review.push({
            num: `Case ${idx + 1}`,
            topic: c.topic,
            question: c.title,
            yourOption: `${String.fromCharCode(65 + sel)}. ${c.options[sel]}`,
            correctOption: `${String.fromCharCode(65 + c.correctIndex)}. ${c.options[c.correctIndex]}`,
            isCorrect: true,
            skipped: false,
            outcome: "correct",
            takeaway: c.takeaway
          });
        } else {
          mistakes++;
          this.addMissedTakeaway(team, c.id, c.topic, c.takeaway);
          const isVoid = mistakes === 1;
          if (isVoid) voided++;
          else { penalized++; score -= halfCut; }
          review.push({
            num: `Case ${idx + 1}`,
            topic: c.topic,
            question: c.title,
            yourOption: c.options[sel] ? `${String.fromCharCode(65 + sel)}. ${c.options[sel]}` : "Invalid",
            correctOption: `${String.fromCharCode(65 + c.correctIndex)}. ${c.options[c.correctIndex]}`,
            isCorrect: false,
            skipped: false,
            outcome: isVoid ? "void" : "penalty",
            takeaway: c.takeaway
          });
        }
      });

      team.scores.round2 = score;
      team.submissions.round2 = { decisions: merged, correct, voided, penalized, skipped, review, submittedAt: nowTimeStr() };
      this.addLog("SUBMIT_R2", team.teamId, `${team.teamName} scored ${score} pts (${correct}✓, ${voided} void, ${penalized} half-cut, ${skipped} skip)`);
      this.saveLedger();
      return { duplicate: false, review };
    },

    processR3Submission(team, qId, text, force = false) {
      team.submissions.round3 = team.submissions.round3 || {};
      const existing = team.submissions.round3[qId];
      if (!force && existing && existing.submittedAt && existing.submittedAt !== "Host Graded") {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate R3 (${qId}) submission for ${team.teamName}`);
        return { duplicate: true };
      }
      team.submissions.round3[qId] = {
        text: String(text || "").trim(),
        submittedAt: nowTimeStr(),
        marks: existing && typeof existing.marks === "number" ? existing.marks : null,
        dbSubId: existing && existing.dbSubId ? existing.dbSubId : null
      };
      this.addLog("SUBMIT_R3", team.teamId, `${team.teamName} submitted ${qId}`);
      this.saveLedger();
      return { duplicate: false };
    },

    processR4TrackSubmission(team, trackId, memberName, answers, force = false) {
      team.r4Submissions = team.r4Submissions || {};
      if (!force && team.r4Submissions[trackId]) {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate R4 (${trackId}) submission for ${team.teamName}`);
        return { duplicate: true, review: team.r4Submissions[trackId].review || [] };
      }
      const mode = team.r4Mode || (team.size === 4 ? "4S" : "3B");
      const tracks = mode === "3C" ? DATA.round4.overviewTracks : DATA.round4.specialistTracks;
      const track = tracks.find((t) => t.id === trackId);
      if (!track) return { duplicate: false, review: [] };

      let correctCount = 0;
      const review = [];
      track.questions.forEach((q, idx) => {
        const picked = answers[q.id] != null ? Number(answers[q.id]) : null;
        const ok = picked === q.correctIndex;
        if (ok) correctCount++;
        else this.addMissedTakeaway(team, q.id, track.pillar, q.takeaway);
        review.push({
          num: `Task ${idx + 1}`,
          topic: track.name,
          question: q.question,
          yourOption: picked != null && q.options[picked] ? `${String.fromCharCode(65 + picked)}. ${q.options[picked]}` : "Not Answered",
          correctOption: `${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`,
          isCorrect: ok,
          skipped: picked == null,
          outcome: ok ? "correct" : (picked == null ? "skipped" : "wrong"),
          takeaway: q.takeaway
        });
      });

      team.r4Submissions[trackId] = {
        memberName: memberName || "Member",
        answers,
        correctCount,
        totalQ: track.questions.length,
        review,
        submittedAt: nowTimeStr()
      };
      team.scores.round4 = this.computeR4Score(team);
      const tag = this.isTeamR4Eligible(team) ? "" : " [OBSERVER]";
      this.addLog("SUBMIT_R4", team.teamId, `${team.teamName} (${memberName} · ${track.name}): ${correctCount}/${track.questions.length} → R4 Total ${team.scores.round4}${tag}`);
      this.saveLedger();
      return { duplicate: false, review };
    },

    /* ---------- Admin Team Actions ---------- */
    approveRequest(reqId) {
      const idx = this.ledger.pendingRequests.findIndex((r) => r.reqId === reqId);
      if (idx < 0) return;
      const req = this.ledger.pendingRequests.splice(idx, 1)[0];
      const team = this.createTeamRecord(req.teamName, req.size, req.members, false, req.customPin);
      if (BACKEND === "supabase" && req.dbRowId) {
        team.dbRowId = req.dbRowId;
        this.saveLedger();
        this.runOrQueue({
          kind: "PATCH_TEAM_ROW",
          rowId: req.dbRowId,
          patch: {
            status: "approved",
            team_id: team.teamId,
            pin: team.pin,
            r4_mode: team.r4Mode,
            scores: team.scores
          }
        });
      } else {
        const conn = this.conns[req.peerId];
        if (conn && conn.open) {
          this.peerToTeam[req.peerId] = team.teamId;
          team.online = true;
          conn.send({
            type: "REQ_APPROVED",
            teamId: team.teamId,
            pin: team.pin,
            teamName: team.teamName,
            memberName: team.members[0] || "Leader"
          });
          conn.send(this.buildStateForTeam(team.teamId));
        }
      }
      this.saveLedger();
      showToast(`Approved ${team.teamName} → ${team.teamId} (PIN ${team.pin})`);
      this.render();
    },

    rejectRequest(reqId) {
      const idx = this.ledger.pendingRequests.findIndex((r) => r.reqId === reqId);
      if (idx < 0) return;
      const req = this.ledger.pendingRequests.splice(idx, 1)[0];
      if (BACKEND === "supabase" && req.dbRowId) {
        this.runOrQueue({ kind: "PATCH_TEAM_ROW", rowId: req.dbRowId, patch: { status: "rejected" } });
      } else {
        const conn = this.conns[req.peerId];
        if (conn && conn.open) {
          conn.send({ type: "REQ_REJECTED", message: "Your team request was declined by the Host. Check with the organizer." });
        }
      }
      this.addLog("REJECT", "PENDING", `Rejected request "${req.teamName}"`);
      this.saveLedger();
      this.render();
    },

    createTeamRecord(teamName, size, members, pushToDb = true, customPin = "") {
      const num = this.ledger.nextTeamNumber++;
      const teamId = "CA-" + String(num).padStart(2, "0");
      const cleanCustom = String(customPin || "").replace(/[^0-9]/g, "").slice(0, 6);
      const pin = cleanCustom.length >= 4 ? cleanCustom : String(Math.floor(1000 + Math.random() * 9000));
      const cleanMembers = (members && members.length) ? members : Array.from({ length: size }, (_, i) => `Member ${i + 1}`);
      const team = {
        teamId,
        dbRowId: null,
        pin,
        teamName,
        size: Number(size) === 3 ? 3 : 4,
        members: cleanMembers,
        online: false,
        ready: false,
        r4Override: "auto",
        r4Mode: Number(size) === 4 ? "4S" : null,
        r4Claims: {},
        r4Submissions: {},
        r2LiveDecisions: {},
        scores: { round1: null, round2: null, round3: null, round4: null, bonus: 0 },
        submissions: { round1: null, round2: null, round3: {}, round4: null },
        missedTakeaways: []
      };
      this.ledger.teams[teamId] = team;
      this.addLog("CREATE_TEAM", teamId, `Created ${teamName} (${team.size} members) · PIN ${pin}`);
      this.saveLedger();
      if (pushToDb && BACKEND === "supabase") {
        this.runOrQueue({ kind: "CREATE_TEAM", teamId });
      }
      return team;
    },

    /* ---------- Admin Phase & Round Controls ---------- */
    startRound(roundId) {
      const set = this.ledger.roundSettings[roundId];
      if (!set || !set.enabled) {
        showToast("Enable this round in Rounds & Weights first.");
        return;
      }
      this.ledger.completedRounds = (this.ledger.completedRounds || []).filter((id) => id !== roundId);
      this.ledger.phase = "round";
      this.ledger.activeRoundId = roundId;
      this.ledger.activeQuestionIdx = 0;

      let durMin = 20;
      if (roundId === "round1") durMin = Number(set.minutes) || 20;
      if (roundId === "round2") {
        if (set.timerMode === "per_case") {
          durMin = (Number(set.caseCount) || 8) * (Number(set.minutesPerCase) || 3) + 1;
        } else {
          durMin = Number(set.minutes) || 20;
        }
      }
      if (roundId === "round3") durMin = Number(set.minutesPerQ) || 3;
      // FIX: Add a +2 min Host buffer to Round 4 so teams have time to pick Mode 3B/3C & lock roles!
      if (roundId === "round4") durMin = (Number(set.minutesPerTrack) || 8) + 2;

      const sec = Math.max(30, Math.round(durMin * 60));
      this.ledger.timer = {
        running: true,
        paused: false,
        remainingSec: sec,
        endsAt: Date.now() + sec * 1000
      };
      Object.values(this.ledger.teams).forEach((t) => {
        t.ready = false;
        if (BACKEND === "supabase") {
          this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: t.teamId, patch: { ready: false } });
        }
      });
      this.addLog("START_ROUND", "HOST", `Started ${DATA[roundId].title} (${durMin} min${roundId === "round4" ? " incl. +2m role-claim buffer" : ""})`);
      this.saveLedger();
      this.broadcastState();
      this.render();
      showToast(`Pushed ${DATA[roundId].shortTitle} to all devices!`);
    },

    setR3Prompt(idx) {
      const total = DATA.round3.questions.length;
      if (idx < 0 || idx >= total) return;
      this.ledger.activeQuestionIdx = idx;
      const durMin = Number(this.ledger.roundSettings.round3.minutesPerQ) || 3;
      const sec = Math.max(30, Math.round(durMin * 60));
      this.ledger.timer = {
        running: true,
        paused: false,
        remainingSec: sec,
        endsAt: Date.now() + sec * 1000
      };
      this.addLog("R3_PROMPT", "HOST", `Pushed Round 3 Prompt ${idx + 1}/${total} (${durMin} min)`);
      this.saveLedger();
      this.broadcastState();
      this.render();
      showToast(`Prompt ${idx + 1} live!`);
    },

    togglePauseTimer() {
      const t = this.ledger.timer;
      if (!t.running) return;
      if (!t.paused) {
        t.remainingSec = Math.max(0, Math.ceil((t.endsAt - Date.now()) / 1000));
        t.paused = true;
        t.endsAt = null;
        this.addLog("TIMER", "HOST", "Paused round timer");
      } else {
        t.paused = false;
        t.endsAt = Date.now() + t.remainingSec * 1000;
        this.addLog("TIMER", "HOST", "Resumed round timer");
      }
      this.saveLedger();
      this.broadcastState();
      this.render();
    },

    addTimerSeconds(deltaSec) {
      const t = this.ledger.timer;
      t.remainingSec = Math.max(0, (t.remainingSec || 0) + deltaSec);
      if (t.running && !t.paused) {
        t.endsAt = Date.now() + t.remainingSec * 1000;
      }
      this.addLog("TIMER", "HOST", `Adjusted timer by ${deltaSec > 0 ? "+" : ""}${Math.round(deltaSec / 60)} min`);
      this.saveLedger();
      this.broadcastState();
      this.render();
    },

    setPhase(phase, extra = {}) {
      // FIX: Warn Host before ending Round 4 if any teams still have unfinished tracks!
      if (this.ledger.phase === "round" && this.ledger.activeRoundId === "round4" && phase !== "round") {
        const prog = this.getR4ProgressSummary();
        if (prog.unfinishedTeams > 0) {
          const ok = confirm(
            `${prog.unfinishedTeams} team(s) still have unfinished Round 4 tracks (${prog.doneTracks}/${prog.totalTracks} tracks submitted). Ending Round 4 now will wipe unsubmitted progress on their phones. End anyway?`
          );
          if (!ok) return;
        }
      }

      if (this.ledger.phase === "round" && phase !== "round" && this.ledger.activeRoundId) {
        this.ledger.completedRounds = this.ledger.completedRounds || [];
        if (!this.ledger.completedRounds.includes(this.ledger.activeRoundId)) {
          this.ledger.completedRounds.push(this.ledger.activeRoundId);
        }
      }
      this.ledger.phase = phase;
      if (phase !== "round") {
        this.ledger.timer.running = false;
        this.ledger.timer.paused = false;
        this.ledger.timer.endsAt = null;
      }
      if (phase === "break") {
        const mins = Number(extra.minutes) || 5;
        this.ledger.breakMessage = extra.message || this.ledger.breakMessage;
        this.ledger.breakEndsAt = Date.now() + mins * 60 * 1000;
      }
      if (phase === "debrief") {
        this.ledger.debriefTitle = extra.title || this.ledger.debriefTitle;
        this.ledger.debriefNotes = extra.notes || this.ledger.debriefNotes;
      }
      if (phase === "report" && BACKEND === "supabase") {
        // Push personalized Report Card JSON to each approved team row!
        Object.values(this.ledger.teams).forEach((t) => {
          this.runOrQueue({
            kind: "PATCH_TEAM_TID",
            teamId: t.teamId,
            patch: { scores: t.scores, report: this.buildReportForTeam(t) }
          });
        });
      }
      this.addLog("PHASE", "HOST", `Switched arena to ${phase.toUpperCase()}`);
      this.saveLedger();
      this.broadcastState();
      this.render();
    },

    forceClearAllDevices() {
      if (!confirm("Force sign-out and wipe local cache on ALL currently connected player devices?")) return;
      if (BACKEND === "supabase") {
        this.ledger.forceClearToken = (this.ledger.forceClearToken || 0) + 1;
        this.saveLedger();
        this.broadcastState();
      } else {
        Object.values(this.conns).forEach((conn) => {
          if (conn && conn.open) {
            try { conn.send({ type: "FORCE_CLEAR_CACHE" }); } catch (e) {}
          }
        });
      }
      this.addLog("WIPE", "HOST", "Sent Force Clear Cache command to all connected devices");
      showToast("Cache wipe sent to all connected devices!");
    },

    openImportCodeModal() {
      openModal(`
        <div class="card-header">
          <div>
            <h3 class="card-title">Import Offline Score Code</h3>
            <p class="card-subtitle">If a team lost signal during submit, paste their <code>CA-SYNC:...</code> code here to record their exact answers &amp; score.</p>
          </div>
          <button class="btn btn-sm" id="close-imp" type="button">Close</button>
        </div>
        <div class="field">
          <label>Score Sync Code</label>
          <textarea id="imp-code-input" class="mono" placeholder="CA-SYNC:eyJ..."></textarea>
        </div>
        <button class="btn btn-primary btn-block" id="imp-code-btn" type="button">Import &amp; Sync Score</button>
      `);
      document.getElementById("close-imp").onclick = closeModal;
      document.getElementById("imp-code-btn").onclick = () => {
        try {
          const payload = decodeSyncCode(document.getElementById("imp-code-input").value);
          const team = this.ledger.teams[String(payload.teamId || "").toUpperCase()];
          if (!team) return showToast("Team ID not found in Admin ledger: " + payload.teamId);

          let alreadyExists = false;
          if (payload.roundId === "round1" && team.submissions.round1) alreadyExists = true;
          if (payload.roundId === "round2" && team.submissions.round2) alreadyExists = true;
          if (payload.roundId === "round3" && team.submissions.round3 && team.submissions.round3[payload.qId]) alreadyExists = true;
          if (payload.roundId === "round4" && team.r4Submissions && team.r4Submissions[payload.trackId]) alreadyExists = true;

          if (alreadyExists && !confirm(`${team.teamName} already has a submission for ${payload.roundId.toUpperCase()}. Overwrite it?`)) {
            return;
          }

          if (payload.roundId === "round1") this.processR1Submission(team, payload.answers || {}, true);
          else if (payload.roundId === "round2") this.processR2Submission(team, payload.decisions || {}, true);
          else if (payload.roundId === "round3") this.processR3Submission(team, payload.qId, payload.text || "", true);
          else if (payload.roundId === "round4") this.processR4TrackSubmission(team, payload.trackId, payload.memberName, payload.answers || {}, true);
          else return showToast("Unknown round in sync code.");

          if (BACKEND === "supabase") {
            this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: team.teamId, patch: { scores: team.scores } });
          }

          closeModal();
          this.broadcastState();
          this.render();
          showToast(`Imported ${payload.roundId.toUpperCase()} for ${team.teamName}!`);
        } catch (err) {
          showToast("Could not decode: " + err.message);
        }
      };
    },

    exportCSV() {
      const lb = this.getLeaderboard();
      const header = ["Rank", "TeamID", "TeamName", "Size", "R1", "R2", "R3", "R4", "Bonus", "R4_Eligible", "Total"];
      const rows = lb.map((t, i) => [
        i + 1, t.teamId, `"${String(t.teamName).replace(/"/g, '""')}"`, t.size,
        t.r1 ?? "", t.r2 ?? "", t.r3 ?? "", t.r4 ?? "", t.bonus, t.eligibleR4 ? "YES" : "OBSERVER", t.total
      ]);
      const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `cloud-arena-results-${this.ledger.roomCode}.csv`;
      a.click();
    },

    exportJSON() {
      const blob = new Blob([JSON.stringify(this.ledger, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `cloud-arena-backup-${this.ledger.roomCode}.json`;
      a.click();
    },

    /* ---------- Render Admin Dashboard ---------- */
    render() {
      const L = this.ledger;
      const teamsArr = Object.values(L.teams);
      const onlineCount = teamsArr.filter((t) => t.online).length;
      const readyCount = teamsArr.filter((t) => t.ready).length;
      const pendingCount = L.pendingRequests.length;
      this.pendingRender = false;
      this.updateSyncQueueUI();

      $app.innerHTML = `
        <div class="sync-banner hidden" id="admin-deferred-banner">
          <span>Live student updates arrived while you were typing (your inputs were protected).</span>
          <button class="btn btn-sm btn-orange" id="adm-refresh-now" type="button">Refresh View</button>
        </div>

        <div class="grid-4" style="margin-bottom:14px;">
          <div class="stat-box">
            <div class="stat-label">Room Code · ${BACKEND === "supabase" ? "Supabase" : "PeerJS"}</div>
            <div class="stat-value mono">${escapeHtml(L.roomCode)}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Live Phase</div>
            <div class="stat-value" id="stat-phase" style="font-size:1.05rem;">${escapeHtml(L.phase.toUpperCase())}${L.phase === "round" && L.activeRoundId ? " · " + escapeHtml(DATA[L.activeRoundId].shortTitle) : ""}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Approved Teams</div>
            <div class="stat-value" id="stat-approved">${teamsArr.length} <span style="font-size:0.8rem; color:#16a34a;">(${onlineCount} online · ${readyCount} ready)</span></div>
          </div>
          <div class="stat-box">
            <div class="stat-label">Pending Requests</div>
            <div class="stat-value" id="stat-pending" style="color:${pendingCount ? "#d97706" : "#111"};">${pendingCount}</div>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${this.activeTab === "live" ? "active" : ""}" data-tab="live">Live Control</button>
          <button class="tab-btn ${this.activeTab === "teams" ? "active" : ""}" id="tab-teams-btn" data-tab="teams">Teams &amp; Approvals${pendingCount ? ` (${pendingCount})` : ""}</button>
          <button class="tab-btn ${this.activeTab === "rounds" ? "active" : ""}" data-tab="rounds">Rounds, Time &amp; Points</button>
          <button class="tab-btn ${this.activeTab === "r3" ? "active" : ""}" data-tab="r3">R3 Grading</button>
          <button class="tab-btn ${this.activeTab === "lb" ? "active" : ""}" data-tab="lb">Leaderboard &amp; Logs</button>
        </div>

        <div id="admin-tab-body"></div>
      `;

      document.getElementById("adm-refresh-now").onclick = () => {
        this.dirtyRounds = false;
        this.render();
      };

      document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.onclick = () => {
          this.activeTab = btn.dataset.tab;
          this.dirtyRounds = false;
          this.render();
        };
      });

      const $body = document.getElementById("admin-tab-body");
      if (this.activeTab === "live") this.renderLiveTab($body);
      if (this.activeTab === "teams") this.renderTeamsTab($body);
      if (this.activeTab === "rounds") this.renderRoundsTab($body);
      if (this.activeTab === "r3") this.renderR3GradingTab($body);
      if (this.activeTab === "lb") this.renderLeaderboardTab($body);
    },

    renderLiveTab($el) {
      const L = this.ledger;
      const baseJoinUrl = window.location.href.split("?")[0] + "?room=" + encodeURIComponent(L.roomCode);
      const doneSet = new Set(L.completedRounds || []);
      const subProg = L.phase === "round" ? this.getActiveRoundSubmissionProgress() : null;

      const roundButtons = L.roundOrder.map((rId) => {
        const set = L.roundSettings[rId];
        const isLive = L.phase === "round" && L.activeRoundId === rId;
        const isDone = doneSet.has(rId);
        return `
          <div class="stat-box" style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; ${isLive ? "border:2px solid #111; background:#eff6ff;" : ""}">
            <div>
              <div style="font-weight:800; font-size:0.92rem;">
                ${escapeHtml(DATA[rId].title)}
                ${!set.enabled ? '<span class="pill pill-orange">SKIPPED</span>' : isDone ? '<span class="pill pill-green">DONE</span>' : ""}
              </div>
              <div style="font-size:0.78rem; color:#525866;">
                ${rId === "round1" ? `12 MCQs · ${set.minutes}m total · ${set.pointsPerQ} pts/Q · No negative` : ""}
                ${rId === "round2" ? `${set.caseCount} Cases · ${set.minutes}m total · ${set.pointsPerQ} pts/Q · 1st wrong VOID, 2nd+ -50%` : ""}
                ${rId === "round3" ? `5 Prompts · ${set.minutesPerQ}m/prompt · Best ${set.bestOf}/5 · ${set.pointsPerQ} pts/Q` : ""}
                ${rId === "round4" ? `Role Split · ${set.minutesPerTrack}m/role (+2m Host buffer) · Max ${set.maxPoints} pts · Cutoff: ${set.eliminationEnabled ? (set.cutoffMode === "points" ? "≥" + set.minPoints + " pts" : "Top " + set.topN) : "All Teams"}` : ""}
              </div>
            </div>
            <button class="btn btn-sm ${isLive ? "btn-blue" : "btn-primary"}" data-start-round="${rId}" ${!set.enabled ? "disabled" : ""}>
              ${isLive ? "Restart Round" : isDone ? "Re-Run" : "Push & Start"}
            </button>
          </div>
        `;
      }).join("");

      const activeTimerCard = L.phase === "round" && L.activeRoundId ? `
        <div class="timer-banner">
          <div>
            <div style="font-size:0.76rem; font-weight:800; text-transform:uppercase; color:#525866;">Live Active Round</div>
            <div style="font-weight:900; font-size:1.05rem;">
              ${escapeHtml(DATA[L.activeRoundId].title)}
              ${L.activeRoundId === "round3" ? `· Prompt ${L.activeQuestionIdx + 1}/${DATA.round3.questions.length}` : ""}
              ${subProg ? `<span class="pill ${subProg.allDone ? "pill-green" : "pill-blue"}" id="admin-sub-progress" style="margin-left:6px;">${escapeHtml(subProg.label)}</span>` : ""}
            </div>
          </div>
          <div class="btn-row">
            <span class="timer-clock mono ${L.timer.remainingSec <= 60 && L.timer.running ? "urgent" : ""}" id="admin-live-clock">${formatTime(L.timer.remainingSec)}</span>
            <button class="btn btn-sm" id="adm-pause">${L.timer.paused ? "Resume" : "Pause"}</button>
            <button class="btn btn-sm" id="adm-plus1">+1m</button>
            <button class="btn btn-sm" id="adm-plus5">+5m</button>
            ${L.activeRoundId === "round3" ? `
              <button class="btn btn-sm btn-blue" id="adm-next-q" ${L.activeQuestionIdx >= DATA.round3.questions.length - 1 ? "disabled" : ""}>Next / Skip Prompt →</button>
              <select id="adm-jump-q" style="width:auto; padding:5px 8px; font-size:0.78rem;">
                ${DATA.round3.questions.map((q, i) => `<option value="${i}" ${i === L.activeQuestionIdx ? "selected" : ""}>Jump: P${i + 1}</option>`).join("")}
              </select>
            ` : ""}
            <button class="btn btn-sm btn-danger" id="adm-end-round">End Round → Lobby</button>
          </div>
        </div>
      ` : "";

      $el.innerHTML = `
        ${activeTimerCard}

        <div class="grid-2">
          <div class="card">
            <h3 class="card-title">1. Launch &amp; Control Rounds</h3>
            <p class="card-subtitle">Hitting "Push &amp; Start" sends sanitized questions (zero answers!) to all phones &amp; caches them locally.</p>
            <div style="display:flex; flex-direction:column; gap:10px; margin-top:12px;">
              ${roundButtons}
            </div>
          </div>

          <div class="card">
            <h3 class="card-title">2. Room, Break, Debrief &amp; Report Cards</h3>
            <div class="field" style="margin-top:10px;">
              <label>Player Join Link (share on WhatsApp / QR — no screen share needed!)</label>
              <div class="btn-row">
                <input type="text" readonly class="mono" value="${escapeHtml(baseJoinUrl)}" style="flex:1; font-size:0.8rem;" />
                <button class="btn btn-sm btn-primary" id="copy-join-link">Copy Link</button>
                <button class="btn btn-sm btn-blue" id="show-join-qr" type="button">Show Join QR</button>
              </div>
            </div>

            <div class="btn-row" style="margin-bottom:14px;">
              <button class="btn btn-sm ${L.phase === "lobby" ? "btn-primary" : ""}" id="phase-lobby">Waiting Lobby</button>
              <button class="btn btn-sm ${L.phase === "break" ? "btn-orange" : ""}" id="phase-break">Break Mode</button>
              <button class="btn btn-sm ${L.phase === "debrief" ? "btn-blue" : ""}" id="phase-debrief">Teaching Debrief</button>
              <button class="btn btn-sm ${L.phase === "report" ? "btn-green" : ""}" id="phase-report">Release Report Cards</button>
            </div>

            <div class="stat-box" style="margin-bottom:12px;">
              <div class="btn-row" style="justify-content:space-between;">
                <div>
                  <div style="font-weight:800; font-size:0.88rem;">Show Live Leaderboard on Player Phones</div>
                  <div style="font-size:0.76rem; color:#525866;">Turn ON between rounds, turn OFF before Finale for suspense.</div>
                </div>
                <button class="btn btn-sm ${L.showLeaderboardToPlayers ? "btn-green" : ""}" id="toggle-lb-players">
                  ${L.showLeaderboardToPlayers ? "VISIBLE ON" : "HIDDEN OFF"}
                </button>
              </div>
            </div>

            <div class="btn-row" style="padding-top:8px; border-top:1px solid #e5e7eb;">
              <button class="btn btn-sm" id="adm-change-room">Change Room Code</button>
              <button class="btn btn-sm" id="adm-hash-gen">Encrypt My Email/PIN</button>
              <button class="btn btn-sm btn-danger" id="adm-force-wipe">Force Clear All Devices</button>
              <button class="btn btn-sm" id="adm-logout">Lock Admin</button>
            </div>
          </div>
        </div>
      `;

      document.querySelectorAll("[data-start-round]").forEach((btn) => {
        btn.onclick = () => this.startRound(btn.dataset.startRound);
      });

      if (document.getElementById("adm-pause")) {
        document.getElementById("adm-pause").onclick = () => this.togglePauseTimer();
        document.getElementById("adm-plus1").onclick = () => this.addTimerSeconds(60);
        document.getElementById("adm-plus5").onclick = () => this.addTimerSeconds(300);
        document.getElementById("adm-end-round").onclick = () => this.setPhase("lobby");
        const nextQ = document.getElementById("adm-next-q");
        if (nextQ) nextQ.onclick = () => this.setR3Prompt(L.activeQuestionIdx + 1);
        const jumpQ = document.getElementById("adm-jump-q");
        if (jumpQ) jumpQ.onchange = () => this.setR3Prompt(Number(jumpQ.value));
      }

      document.getElementById("copy-join-link").onclick = () => copyTextToClipboard(baseJoinUrl, "Player Join Link copied!");
      document.getElementById("show-join-qr").onclick = () => this.openJoinQRModal(baseJoinUrl);
      document.getElementById("phase-lobby").onclick = () => this.setPhase("lobby");
      document.getElementById("phase-report").onclick = () => {
        if (confirm("Release final Cloud Arena Report Cards to all connected players?")) {
          this.setPhase("report");
          showToast("Report Cards released to all phones!");
        }
      };

      document.getElementById("phase-break").onclick = () => {
        openModal(`
          <h3 class="card-title">Start Break Mode</h3>
          <div class="field" style="margin-top:12px;">
            <label>Break Duration (minutes)</label>
            <input type="number" id="brk-min" value="5" min="1" max="60" />
          </div>
          <div class="field">
            <label>Message shown on Player Phones</label>
            <textarea id="brk-msg">${escapeHtml(L.breakMessage)}</textarea>
          </div>
          <div class="btn-row">
            <button class="btn btn-orange" id="brk-go">Push Break Screen</button>
            <button class="btn" id="brk-cancel">Cancel</button>
          </div>
        `);
        document.getElementById("brk-cancel").onclick = closeModal;
        document.getElementById("brk-go").onclick = () => {
          this.setPhase("break", {
            minutes: document.getElementById("brk-min").value,
            message: document.getElementById("brk-msg").value
          });
          closeModal();
        };
      };

      document.getElementById("phase-debrief").onclick = () => {
        openModal(`
          <h3 class="card-title">Push Teaching Debrief Screen</h3>
          <div class="field" style="margin-top:12px;">
            <label>Debrief Title</label>
            <input type="text" id="db-title" value="${escapeHtml(L.debriefTitle)}" />
          </div>
          <div class="field">
            <label>Key Cloud Takeaway / Note for Players</label>
            <textarea id="db-notes">${escapeHtml(L.debriefNotes)}</textarea>
          </div>
          <div class="btn-row">
            <button class="btn btn-blue" id="db-go">Push Debrief</button>
            <button class="btn" id="db-cancel">Cancel</button>
          </div>
        `);
        document.getElementById("db-cancel").onclick = closeModal;
        document.getElementById("db-go").onclick = () => {
          this.setPhase("debrief", {
            title: document.getElementById("db-title").value,
            notes: document.getElementById("db-notes").value
          });
          closeModal();
        };
      };

      document.getElementById("toggle-lb-players").onclick = () => {
        L.showLeaderboardToPlayers = !L.showLeaderboardToPlayers;
        this.saveLedger();
        this.broadcastState();
        this.render();
      };

      document.getElementById("adm-change-room").onclick = () => {
        const next = prompt("Enter new short Room Code (e.g. CLOUD31 or GNDU01):", L.roomCode);
        if (!next) return;
        L.roomCode = next.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 14) || "CLOUD31";
        this.retryCount = 0;
        this.saveLedger();
        if (BACKEND === "supabase") {
          this.runOrQueue({ kind: "UPSERT_ROOM" }).then(() => this.pollSupabase());
        } else {
          this.startPeerNode();
        }
        this.render();
      };

      document.getElementById("adm-hash-gen").onclick = openHashGeneratorModal;
      document.getElementById("adm-force-wipe").onclick = () => this.forceClearAllDevices();
      document.getElementById("adm-logout").onclick = () => {
        sessionStorage.removeItem(ADMIN_AUTH_SESSION_KEY);
        window.location.reload();
      };
    },

    renderTeamsTab($el) {
      const L = this.ledger;
      const pendingHtml = L.pendingRequests.length
        ? L.pendingRequests.map((r) => `
          <div class="stat-box" style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; border-color:#f59e0b; background:#fffbeb; margin-bottom:8px;">
            <div>
              <div style="font-weight:800;">${escapeHtml(r.teamName)} <span class="pill">${r.size} Members</span></div>
              <div style="font-size:0.78rem; color:#525866;">👑 Leader: <strong>${escapeHtml(r.members[0] || "Member 1")}</strong>${r.members.length > 1 ? ` · Team: ${escapeHtml(r.members.slice(1).join(", "))}` : ""}${r.customPin ? ` · Custom PIN: <strong class="mono">${escapeHtml(r.customPin)}</strong>` : ""} · Requested ${escapeHtml(r.requestedAt)}</div>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm btn-green" data-approve="${r.reqId}">Approve &amp; Issue ID</button>
              <button class="btn btn-sm btn-danger" data-reject="${r.reqId}">Reject</button>
            </div>
          </div>
        `).join("")
        : `<p class="card-subtitle">No pending registration requests right now.</p>`;

      const teamsArr = Object.values(L.teams);
      const rowsHtml = teamsArr.length
        ? teamsArr.map((t) => {
          const elig = this.isTeamR4Eligible(t);
          return `
            <tr>
              <td class="mono"><strong>${escapeHtml(t.teamId)}</strong><br><span style="font-size:0.74rem; color:#64748b;">PIN: ${escapeHtml(t.pin)}</span></td>
              <td>
                <strong>${escapeHtml(t.teamName)}</strong> (${t.size}p)<br>
                <span style="font-size:0.74rem; color:#64748b;">👑 ${escapeHtml(t.members[0] || "Leader")}${t.members.length > 1 ? ", " + escapeHtml(t.members.slice(1).join(", ")) : ""}</span>
              </td>
              <td>
                <span class="pill ${t.online ? "pill-green" : ""}">${t.online ? "Online" : "Offline"}</span>
                ${t.ready ? '<span class="pill pill-blue">Ready ✓</span>' : ""}
              </td>
              <td>
                <select class="r4-override-sel" data-tid="${t.teamId}" style="padding:5px 8px; font-size:0.78rem;">
                  <option value="auto" ${t.r4Override === "auto" ? "selected" : ""}>Auto (${elig ? "Qualified" : "Observer"})</option>
                  <option value="in" ${t.r4Override === "in" ? "selected" : ""}>Force Qualified</option>
                  <option value="out" ${t.r4Override === "out" ? "selected" : ""}>Force Observer</option>
                </select>
              </td>
              <td>
                <strong>${this.getTeamTotal(t)}</strong>
                ${t.scores.bonus ? `<span style="font-size:0.74rem; color:#2563eb;"> (${t.scores.bonus > 0 ? "+" : ""}${t.scores.bonus})</span>` : ""}
              </td>
              <td>
                <div class="btn-row">
                  <button class="btn btn-sm" data-bonus="${t.teamId}">±Bonus</button>
                  <button class="btn btn-sm btn-danger" data-del-team="${t.teamId}">Del</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")
        : `<tr><td colspan="6" style="text-align:center; color:#64748b; padding:18px;">No approved teams yet. Approve incoming requests above or create a team manually.</td></tr>`;

      $el.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Pending Self-Registration Queue</h3>
              <p class="card-subtitle">Only 1 person per team requests a Team ID at the start. Approve to auto-assign their ID + PIN.</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm btn-primary" id="btn-manual-create">+ Create Team Manually</button>
              <button class="btn btn-sm" id="btn-import-code">Import Offline Score Code</button>
            </div>
          </div>
          ${pendingHtml}
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:12px;">Approved Teams (${teamsArr.length})</h3>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID &amp; PIN</th>
                  <th>Team &amp; Members</th>
                  <th>Status</th>
                  <th>R4 Gate</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;

      document.querySelectorAll("[data-approve]").forEach((b) => { b.onclick = () => this.approveRequest(b.dataset.approve); });
      document.querySelectorAll("[data-reject]").forEach((b) => { b.onclick = () => this.rejectRequest(b.dataset.reject); });
      document.getElementById("btn-import-code").onclick = () => this.openImportCodeModal();

      document.getElementById("btn-manual-create").onclick = () => {
        openModal(`
          <h3 class="card-title">Create Team Manually</h3>
          <p class="card-subtitle">Generate an approved Team ID &amp; 4-digit PIN right away.</p>
          <div class="field" style="margin-top:12px;">
            <label>Team Name</label>
            <input type="text" id="mc-name" placeholder="e.g. Cloud Ninjas" />
          </div>
          <div class="field">
            <label>Team Size</label>
            <select id="mc-size"><option value="4">4 Members</option><option value="3">3 Members</option></select>
          </div>
          <div class="field">
            <label>Team Leader Name (Member #1)</label>
            <input type="text" id="mc-leader" placeholder="e.g. Aman" />
          </div>
          <div class="field">
            <label>Other Teammates (comma separated, optional)</label>
            <input type="text" id="mc-members" placeholder="Simran, Kabir, Neha" />
          </div>
          <div class="field">
            <label>Custom Team PIN (4 to 6 digits — leave blank to auto-generate)</label>
            <div class="btn-row">
              <input type="text" id="mc-pin" class="mono" placeholder="e.g. 2468 or 482910" maxlength="6" style="flex:1;" />
              <button class="btn btn-sm" id="mc-gen6" type="button">Gen 6-Digit</button>
            </div>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary" id="mc-save">Create &amp; Issue Entry Code</button>
            <button class="btn" id="mc-cancel">Cancel</button>
          </div>
        `);
        document.getElementById("mc-cancel").onclick = closeModal;
        document.getElementById("mc-gen6").onclick = () => {
          document.getElementById("mc-pin").value = String(Math.floor(100000 + Math.random() * 900000));
        };
        document.getElementById("mc-save").onclick = () => {
          const name = document.getElementById("mc-name").value.trim();
          if (!name) return showToast("Enter a team name.");
          const size = Number(document.getElementById("mc-size").value);
          const leader = document.getElementById("mc-leader").value.trim();
          const others = document.getElementById("mc-members").value.split(",").map((s) => s.trim()).filter(Boolean);
          const mems = leader ? [leader, ...others.filter((x) => normalizeName(x) !== normalizeName(leader))] : others;
          const customPin = document.getElementById("mc-pin").value.trim();
          const t = this.createTeamRecord(name, size, mems, true, customPin);
          closeModal();
          this.render();
          showToast(`Created ${t.teamId} · PIN: ${t.pin}`);
        };
      };

      document.querySelectorAll(".r4-override-sel").forEach((sel) => {
        sel.onchange = () => {
          const t = L.teams[sel.dataset.tid];
          if (t) {
            t.r4Override = sel.value;
            this.saveLedger();
            if (BACKEND === "supabase") {
              this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: t.teamId, patch: { r4_override: t.r4Override } });
            }
            this.broadcastState();
            this.render();
          }
        };
      });

      document.querySelectorAll("[data-bonus]").forEach((b) => {
        b.onclick = () => {
          const t = L.teams[b.dataset.bonus];
          if (!t) return;
          const val = prompt(`Enter manual bonus/penalty points for ${t.teamName} (current: ${t.scores.bonus || 0}):`, t.scores.bonus || 0);
          if (val === null) return;
          const num = Number(val);
          if (isNaN(num)) return showToast("Enter a valid number.");
          t.scores.bonus = num;
          this.addLog("BONUS", t.teamId, `Manual adjustment set to ${num} pts`);
          this.saveLedger();
          if (BACKEND === "supabase") {
            this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: t.teamId, patch: { bonus: num, scores: t.scores } });
          }
          this.broadcastState();
          this.render();
        };
      });

      document.querySelectorAll("[data-del-team]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.delTeam;
          if (!confirm(`Delete team ${tid} permanently?`)) return;
          delete L.teams[tid];
          this.addLog("DELETE", tid, `Deleted team ${tid}`);
          this.saveLedger();
          if (BACKEND === "supabase") {
            this.runOrQueue({ kind: "DELETE_TEAM", teamId: tid });
          }
          this.render();
        };
      });
    },

    renderRoundsTab($el) {
      const L = this.ledger;
      const rs = L.roundSettings;

      const orderRows = L.roundOrder.map((rId, idx) => {
        const s = rs[rId];
        return `
          <div class="stat-box" style="margin-bottom:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
              <div>
                <strong>${idx + 1}. ${escapeHtml(DATA[rId].title)}</strong>
                <span class="pill ${s.enabled ? "pill-green" : "pill-orange"}" style="margin-left:6px;">${s.enabled ? "ACTIVE" : "SKIPPED"}</span>
              </div>
              <div class="btn-row">
                <button class="btn btn-sm" data-move-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
                <button class="btn btn-sm" data-move-down="${idx}" ${idx === L.roundOrder.length - 1 ? "disabled" : ""}>↓</button>
                <button class="btn btn-sm ${s.enabled ? "btn-orange" : "btn-green"}" data-toggle-round="${rId}">
                  ${s.enabled ? "Skip Round" : "Enable Round"}
                </button>
              </div>
            </div>

            ${rId === "round1" ? `
              <div class="grid-2">
                <div class="field" style="margin-bottom:0;">
                  <label>General Total Time (minutes — e.g. 20 or 25)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r1-min" value="${s.minutes}" min="2" max="90" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Points per Question (12 MCQs · 0 negative)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r1-pts" value="${s.pointsPerQ}" min="1" max="100" />
                </div>
              </div>
            ` : ""}

            ${rId === "round2" ? `
              <div class="grid-2" style="margin-bottom:10px;">
                <div class="field" style="margin-bottom:0;">
                  <label>Case Study Timer Mode</label>
                  <select class="round-cfg-input" id="cfg-r2-tmode">
                    <option value="general" ${(s.timerMode || "general") === "general" ? "selected" : ""}>General Total Timer (Shared Across Cases)</option>
                    <option value="per_case" ${s.timerMode === "per_case" ? "selected" : ""}>Dedicated Timer — One Per Case Study</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Number of Case Studies (6 or 8)</label>
                  <select class="round-cfg-input" id="cfg-r2-count">
                    <option value="6" ${Number(s.caseCount) === 6 ? "selected" : ""}>6 Cases</option>
                    <option value="8" ${Number(s.caseCount) === 8 ? "selected" : ""}>8 Cases (Full Set)</option>
                  </select>
                </div>
              </div>
              <div class="grid-3">
                <div class="field" style="margin-bottom:0;">
                  <label>General Total Time (min)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r2-min" value="${s.minutes}" min="4" max="90" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Minutes Per Case (if Per-Case mode)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r2-pcase" value="${s.minutesPerCase || 3}" min="1" max="15" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Points per Case (2nd+ wrong -50%)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r2-pts" value="${s.pointsPerQ}" min="2" max="100" />
                </div>
              </div>
            ` : ""}

            ${rId === "round3" ? `
              <div class="grid-3">
                <div class="field" style="margin-bottom:0;">
                  <label>Dedicated Time per Prompt (minutes)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r3-min" value="${s.minutesPerQ}" min="1" max="20" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Max Points per Prompt</label>
                  <input type="number" class="round-cfg-input" id="cfg-r3-pts" value="${s.pointsPerQ}" min="5" max="100" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Best N of 5 Count</label>
                  <input type="number" class="round-cfg-input" id="cfg-r3-best" value="${s.bestOf}" min="1" max="5" />
                </div>
              </div>
            ` : ""}

            ${rId === "round4" ? `
              <div class="grid-2" style="margin-bottom:10px;">
                <div class="field" style="margin-bottom:0;">
                  <label>Dedicated Time per Role Track (minutes)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r4-min" value="${s.minutesPerTrack}" min="2" max="30" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Max Team Points (Normalized for 3B/3C/4S)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r4-pts" value="${s.maxPoints}" min="20" max="300" />
                </div>
              </div>
              <div class="grid-3" style="padding-top:10px; border-top:1px dashed #cbd5e1;">
                <div class="field" style="margin-bottom:0;">
                  <label>Elimination / Cutoff Gate</label>
                  <select class="round-cfg-input" id="cfg-r4-elim">
                    <option value="off" ${!s.eliminationEnabled ? "selected" : ""}>OFF — Everyone Competes</option>
                    <option value="on" ${s.eliminationEnabled ? "selected" : ""}>ON — Low Scores Become Observers</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Cutoff Rule</label>
                  <select class="round-cfg-input" id="cfg-r4-mode">
                    <option value="points" ${s.cutoffMode === "points" ? "selected" : ""}>Minimum Points Required</option>
                    <option value="topN" ${s.cutoffMode === "topN" ? "selected" : ""}>Top N Teams Only</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label id="cfg-r4-val-label">${s.cutoffMode === "points" ? "Min Points Cutoff" : "Top N Count"}</label>
                  <input type="number" class="round-cfg-input" id="cfg-r4-val" value="${s.cutoffMode === "points" ? s.minPoints : s.topN}" min="1" max="500" />
                </div>
              </div>
            ` : ""}
          </div>
        `;
      }).join("");

      $el.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Full Control: Rounds, Timers, Points &amp; Cutoff</h3>
              <p class="card-subtitle">Edits stay safely in local draft until you click "Save All Settings &amp; Push Live".</p>
            </div>
            <button class="btn btn-primary" id="save-round-cfg">Save All Settings &amp; Push Live</button>
          </div>
          ${orderRows}
        </div>
      `;

      document.querySelectorAll(".round-cfg-input").forEach((inp) => {
        inp.addEventListener("input", () => { this.dirtyRounds = true; });
        inp.addEventListener("change", () => {
          this.dirtyRounds = true;
          // FIX: Automatically swap #cfg-r4-val between saved minPoints and topN when toggling cutoff rule!
          if (inp.id === "cfg-r4-mode") {
            const lbl = document.getElementById("cfg-r4-val-label");
            const valEl = document.getElementById("cfg-r4-val");
            if (lbl) lbl.textContent = inp.value === "points" ? "Min Points Cutoff" : "Top N Count";
            if (valEl) valEl.value = inp.value === "points" ? rs.round4.minPoints : rs.round4.topN;
          }
        });
      });

      document.querySelectorAll("[data-move-up]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.moveUp);
          [L.roundOrder[i - 1], L.roundOrder[i]] = [L.roundOrder[i], L.roundOrder[i - 1]];
          this.dirtyRounds = false;
          this.saveLedger();
          this.broadcastState();
          this.render();
        };
      });

      document.querySelectorAll("[data-move-down]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.moveDown);
          [L.roundOrder[i + 1], L.roundOrder[i]] = [L.roundOrder[i], L.roundOrder[i + 1]];
          this.dirtyRounds = false;
          this.saveLedger();
          this.broadcastState();
          this.render();
        };
      });

      document.querySelectorAll("[data-toggle-round]").forEach((b) => {
        b.onclick = () => {
          const rId = b.dataset.toggleRound;
          L.roundSettings[rId].enabled = !L.roundSettings[rId].enabled;
          this.dirtyRounds = false;
          this.saveLedger();
          this.broadcastState();
          this.render();
        };
      });

      document.getElementById("save-round-cfg").onclick = () => {
        rs.round1.minutes = Number(document.getElementById("cfg-r1-min").value) || 20;
        rs.round1.pointsPerQ = Number(document.getElementById("cfg-r1-pts").value) || 10;

        rs.round2.timerMode = document.getElementById("cfg-r2-tmode").value || "general";
        rs.round2.caseCount = Number(document.getElementById("cfg-r2-count").value) || 8;
        rs.round2.minutes = Number(document.getElementById("cfg-r2-min").value) || 20;
        rs.round2.minutesPerCase = Number(document.getElementById("cfg-r2-pcase").value) || 3;
        rs.round2.pointsPerQ = Number(document.getElementById("cfg-r2-pts").value) || 20;

        rs.round3.minutesPerQ = Number(document.getElementById("cfg-r3-min").value) || 3;
        rs.round3.pointsPerQ = Number(document.getElementById("cfg-r3-pts").value) || 20;
        rs.round3.bestOf = Math.min(5, Math.max(1, Number(document.getElementById("cfg-r3-best").value) || 4));

        rs.round4.minutesPerTrack = Number(document.getElementById("cfg-r4-min").value) || 8;
        rs.round4.maxPoints = Number(document.getElementById("cfg-r4-pts").value) || 100;
        rs.round4.eliminationEnabled = document.getElementById("cfg-r4-elim").value === "on";
        rs.round4.cutoffMode = document.getElementById("cfg-r4-mode").value;
        const cutVal = Number(document.getElementById("cfg-r4-val").value) || 0;
        if (rs.round4.cutoffMode === "points") rs.round4.minPoints = cutVal;
        else rs.round4.topN = cutVal;

        Object.values(L.teams).forEach((t) => {
          const r3 = this.computeR3Score(t);
          if (r3 !== null) {
            t.scores.round3 = r3;
            if (BACKEND === "supabase") {
              this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: t.teamId, patch: { scores: t.scores } });
            }
          }
        });

        this.dirtyRounds = false;
        this.saveLedger();
        this.broadcastState();
        showToast("Round settings & weights saved!");
        this.render();
      };
    },

    highlightKeywords(text, keywords) {
      let safe = escapeHtml(text || "");
      (keywords || []).forEach((kw) => {
        const re = new RegExp("(" + kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
        safe = safe.replace(re, '<span class="kw-hit">$1</span>');
      });
      return safe;
    },

    renderR3GradingTab($el) {
      const L = this.ledger;
      const maxPts = Number(L.roundSettings.round3.pointsPerQ) || 20;
      const q = DATA.round3.questions[this.selectedR3PromptIdx] || DATA.round3.questions[0];
      const teamsArr = Object.values(L.teams);

      const promptTabs = DATA.round3.questions.map((item, idx) => `
        <button class="btn btn-sm ${idx === this.selectedR3PromptIdx ? "btn-primary" : ""}" data-r3-idx="${idx}">
          Prompt ${idx + 1}
        </button>
      `).join("");

      const quickSteps = [0, Math.round(maxPts * 0.25), Math.round(maxPts * 0.5), Math.round(maxPts * 0.75), maxPts];

      const teamCards = teamsArr.length
        ? teamsArr.map((t) => {
          const sub = (t.submissions && t.submissions.round3 && t.submissions.round3[q.id]) || null;
          const curMark = sub && typeof sub.marks === "number" ? sub.marks : null;
          return `
            <div class="stat-box" style="margin-bottom:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                <div>
                  <strong>${escapeHtml(t.teamName)}</strong> <span class="mono" style="font-size:0.78rem; color:#64748b;">(${t.teamId})</span>
                  · <span class="pill pill-blue">R3 Best ${L.roundSettings.round3.bestOf}/5: ${t.scores.round3 ?? "—"} pts</span>
                </div>
                <div style="font-size:0.78rem; color:#64748b;">
                  ${sub ? `Submitted ${sub.submittedAt}` : "No submission yet"}
                </div>
              </div>
              <div style="padding:10px 12px; background:#f8fafc; border-radius:8px; border:1px solid #e2e8f0; font-size:0.9rem; line-height:1.5; margin-bottom:10px;">
                ${sub && sub.text ? this.highlightKeywords(sub.text, q.keywords) : '<em style="color:#94a3b8;">(Waiting for answer...)</em>'}
              </div>
              <div class="btn-row">
                <span style="font-size:0.78rem; font-weight:700;">Mark (/${maxPts}):</span>
                ${quickSteps.map((v) => `
                  <button class="btn btn-sm ${curMark === v ? "btn-green" : ""}" data-grade-team="${t.teamId}" data-grade-val="${v}">${v}</button>
                `).join("")}
                <input type="number" class="r3-custom-mark" data-custom-team="${t.teamId}" value="${curMark !== null ? curMark : ""}" placeholder="Custom" min="0" max="${maxPts}" style="width:82px; padding:5px 8px; font-size:0.8rem;" />
              </div>
            </div>
          `;
        }).join("")
        : `<p class="card-subtitle">No approved teams yet.</p>`;

      $el.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Round 3 Fast Grading Desk (Best ${L.roundSettings.round3.bestOf} of 5 Auto-Calculated)</h3>
              <p class="card-subtitle">Official Model Answer shown below; matching cloud keywords are highlighted in green in each team's response.</p>
            </div>
            <div class="btn-row">${promptTabs}</div>
          </div>

          <div class="alert alert-info">
            <div style="font-weight:800; margin-bottom:4px;">${escapeHtml(q.title)} · ${escapeHtml(q.topic)}</div>
            <div style="margin-bottom:6px;"><strong>Scenario:</strong> ${escapeHtml(q.scenario)}</div>
            <div><strong>Question:</strong> ${escapeHtml(q.prompt)}</div>
          </div>

          <div class="alert alert-success">
            <div style="font-weight:800; margin-bottom:4px;">✓ Official Model Answer (Admin View Only)</div>
            <div>${escapeHtml(q.modelAnswer)}</div>
            <div style="margin-top:6px; font-size:0.78rem;"><strong>Keywords Highlighted:</strong> ${escapeHtml(q.keywords.join(", "))}</div>
          </div>

          ${teamCards}
        </div>
      `;

      document.querySelectorAll("[data-r3-idx]").forEach((b) => {
        b.onclick = () => {
          this.selectedR3PromptIdx = Number(b.dataset.r3Idx);
          this.render();
        };
      });

      const applyMark = (tid, val) => {
        const t = L.teams[tid];
        if (!t) return;
        t.submissions.round3 = t.submissions.round3 || {};
        t.submissions.round3[q.id] = t.submissions.round3[q.id] || { text: "", submittedAt: "Host Graded", marks: 0 };
        const clamped = Math.max(0, Math.min(maxPts, Number(val) || 0));
        t.submissions.round3[q.id].marks = clamped;
        t.scores.round3 = this.computeR3Score(t);
        this.saveLedger();
        if (BACKEND === "supabase") {
          if (t.submissions.round3[q.id].dbSubId) {
            this.runOrQueue({ kind: "GRADE_SUB", subId: t.submissions.round3[q.id].dbSubId, gradedResult: { marks: clamped } });
          }
          this.runOrQueue({ kind: "PATCH_TEAM_TID", teamId: t.teamId, patch: { scores: t.scores } });
        }
        this.broadcastState();
        this.render();
      };

      document.querySelectorAll("[data-grade-team]").forEach((b) => {
        b.onclick = () => applyMark(b.dataset.gradeTeam, b.dataset.gradeVal);
      });

      document.querySelectorAll(".r3-custom-mark").forEach((inp) => {
        inp.onchange = () => applyMark(inp.dataset.customTeam, inp.value);
      });
    },

    renderLeaderboardTab($el) {
      const L = this.ledger;
      const lb = this.getLeaderboard();

      const rows = lb.length
        ? lb.map((t, i) => `
          <tr>
            <td><strong>#${i + 1}</strong></td>
            <td class="mono">${escapeHtml(t.teamId)}</td>
            <td><strong>${escapeHtml(t.teamName)}</strong> (${t.size}p)${(t.badges || []).slice(0, 2).filter((b) => b.id !== "builder").map((b) => `<span class="badge-mini" style="background:${b.color};">${escapeHtml(b.title)}</span>`).join("")}</td>
            <td>${t.r1 ?? "—"}</td>
            <td>${t.r2 ?? "—"}</td>
            <td>${t.r3 ?? "—"}</td>
            <td>${t.eligibleR4 ? (t.r4 ?? "—") : `<span class="pill pill-orange">Observer (${t.r4 ?? 0})</span>`}</td>
            <td>${t.bonus || 0}</td>
            <td><strong style="font-size:1rem;">${t.total}</strong></td>
          </tr>
        `).join("")
        : `<tr><td colspan="9" style="text-align:center; padding:18px; color:#64748b;">No teams yet.</td></tr>`;

      const logsHtml = L.logs.slice(0, 60).map((lg) => `
        <div style="font-size:0.78rem; padding:5px 0; border-bottom:1px solid #f1f5f9;">
          <span class="mono" style="color:#64748b;">[${escapeHtml(lg.ts)}]</span>
          <strong>${escapeHtml(lg.teamId)}</strong> · ${escapeHtml(lg.msg)}
        </div>
      `).join("");

      $el.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Live Standings &amp; Admin Cache Backup</h3>
              <p class="card-subtitle">All records auto-save locally in your Admin browser cache${BACKEND === "supabase" ? " and sync to Supabase" : ""}. Export CSV/JSON anytime.</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm btn-primary" id="btn-export-csv">Export CSV</button>
              <button class="btn btn-sm" id="btn-export-json">Backup JSON</button>
              <button class="btn btn-sm" id="btn-restore-json">Restore JSON</button>
              <button class="btn btn-sm btn-danger" id="btn-reset-all">Reset Event</button>
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>ID</th>
                  <th>Team</th>
                  <th>R1</th>
                  <th>R2</th>
                  <th>R3</th>
                  <th>R4</th>
                  <th>Bonus</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:8px;">Event Audit Log (Latest 60)</h3>
          <div style="max-height:260px; overflow-y:auto;">${logsHtml || '<p class="card-subtitle">No logs yet.</p>'}</div>
        </div>
      `;

      document.getElementById("btn-export-csv").onclick = () => this.exportCSV();
      document.getElementById("btn-export-json").onclick = () => this.exportJSON();
      document.getElementById("btn-restore-json").onclick = () => {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = ".json";
        inp.onchange = (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const parsed = JSON.parse(reader.result);
              this.ledger = Object.assign(defaultAdminLedger(), parsed);
              this.saveLedger();
              this.broadcastState();
              this.render();
              showToast("Admin ledger restored!");
            } catch (err) {
              showToast("Invalid JSON backup file.");
            }
          };
          reader.readAsText(file);
        };
        inp.click();
      };
      document.getElementById("btn-reset-all").onclick = () => {
        if (!confirm("Erase ALL teams, scores, and logs from this Admin cache" + (BACKEND === "supabase" ? " AND Supabase room?" : "?"))) return;
        const oldRoom = this.ledger.roomCode;
        this.ledger = defaultAdminLedger();
        this.ledger.roomCode = oldRoom;
        this.syncQueue = [];
        this.saveSyncQueue();
        this.saveLedger();
        if (BACKEND === "supabase") {
          this.runOrQueue({ kind: "RESET_ROOM", roomCode: oldRoom }).then(() => this.broadcastState());
        }
        this.render();
        showToast("Event reset cleanly.");
      };
    }
  };

  /* ==========================================================================
   * PART 2: PLAYER PORTAL (Default Mobile & Laptop Website)
   * ========================================================================== */

  const Player = {
    session: null,
    pendingReq: null,
    state: null,
    roundCache: null,
    submitQueue: [],
    offlineCode: null,
    peer: null,
    conn: null,
    connected: false,
    reconnectHandle: null,
    reconnectAttempts: 0,
    pollHandle: null,
    polling: false,
    lastHeartbeatMs: 0,
    r3SaveTimer: null,
    joinTab: "request",
    loginCandidate: null, // { roomCode, teamId, pin, teamName, members }
    activeReview: null, // { roundId, title, score, items, expiresAt }
    tickHandle: null,

    init() {
      document.getElementById("player-footer-link").classList.add("hidden");
      this.loadLocal();
      this.startTicker();

      $reconnectBtn.textContent = BACKEND === "supabase" ? "Sync Now" : "Reconnect";
      $reconnectBtn.onclick = () => this.manualReconnect(false);
      $syncQueueBtn.onclick = () => this.flushPlayerQueue(true);

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && (this.session || this.pendingReq)) {
          if (BACKEND === "supabase") this.pollSupabase();
          else if (!this.conn || !this.conn.open) this.manualReconnect(true);
        }
      });
      window.addEventListener("online", () => {
        if (this.session || this.pendingReq) {
          if (BACKEND === "supabase") this.flushPlayerQueue(false).then(() => this.pollSupabase());
          else if (!this.conn || !this.conn.open) this.manualReconnect(true);
        }
      });

      if (BACKEND === "supabase") {
        this.startSupabasePolling();
        if (!this.session && !this.pendingReq) setConnStatus("warn", "Ready · Supabase");
      } else {
        if (this.session && this.session.roomCode && this.session.teamId) {
          this.connectToHost(this.session.roomCode, () => this.sendLoginPayload());
        } else {
          setConnStatus("warn", "Not Joined");
        }
      }
      this.render();
    },

    /* ---------- Supabase Player Polling + Auto-Retry Submit Queue ---------- */
    startSupabasePolling() {
      if (this.pollHandle) clearInterval(this.pollHandle);
      const ms = Math.max(1500, Number(CFG.SUPABASE_POLL_MS) || 2500);
      this.pollHandle = setInterval(() => this.pollSupabase(), ms);
      if (this.session || this.pendingReq) this.pollSupabase();
    },

    async flushPlayerQueue(showFeedback = false) {
      if (BACKEND !== "supabase" || !this.submitQueue.length) return true;
      const remaining = [];
      let failed = false;
      for (const item of this.submitQueue) {
        if (failed) {
          remaining.push(item);
          continue;
        }
        try {
          await SB.insertSubmission(item.roomCode, item.teamId, item.roundId, item.subKey, item.memberName, item.payload, false);
        } catch (err) {
          failed = true;
          remaining.push(item);
        }
      }
      this.submitQueue = remaining;
      this.saveSubmitQueue();
      if (!failed) {
        if (this.offlineCode) {
          this.offlineCode = null;
          this.render();
        }
        if (showFeedback) showToast("Queued submission synced to Supabase!");
        return true;
      } else {
        if (showFeedback) showToast("Still offline — retrying automatically.");
        return false;
      }
    },

    async pollSupabase() {
      if (BACKEND !== "supabase" || this.polling) return;
      if (!this.session && !this.pendingReq) return;
      this.polling = true;
      try {
        if (this.submitQueue.length) {
          await this.flushPlayerQueue(false);
        }

        // Case A: Waiting for Host Approval on pending registration
        if (this.pendingReq && this.pendingReq.dbRowId) {
          const row = await SB.getTeamByRowId(this.pendingReq.dbRowId);
          this.connected = true;
          setConnStatus("online", "Supabase · " + this.pendingReq.roomCode);
          this.updateReconnectUI();
          if (row && row.status === "approved" && row.team_id) {
            const roomCode = this.pendingReq.roomCode;
            this.pendingReq = null;
            this.savePending();
            this.session = {
              roomCode,
              teamId: row.team_id,
              pin: row.pin,
              teamName: row.team_name,
              memberName: (Array.isArray(row.members) && row.members[0]) || "Leader",
              seenForceClearToken: null
            };
            this.saveSession();
            showToast(`Approved! Logged in as ${row.team_id}`);
            this.polling = false;
            return this.pollSupabase();
          } else if (row && row.status === "rejected") {
            this.pendingReq = null;
            this.savePending();
            showToast("Your team request was declined by the Host.");
            this.render();
          }
          return;
        }

        // Case B: Logged-in Team Sync
        if (!this.session) return;
        const rc = this.session.roomCode;
        const tid = this.session.teamId;

        const [roomRow, teamRow, subs] = await Promise.all([
          SB.getRoom(rc),
          SB.getTeamByTeamId(rc, tid),
          SB.listSubmissions(rc, tid)
        ]);

        this.connected = true;
        setConnStatus("online", "Supabase · " + rc);
        this.updateReconnectUI();

        if (!teamRow || teamRow.pin !== this.session.pin) {
          showToast("Session ended by Host. Please join again.");
          this.fullSignOutAndWipe();
          return;
        }

        // Heartbeat last_seen every ~10s so Admin sees accurate Online indicator
        if (Date.now() - this.lastHeartbeatMs > 10000) {
          this.lastHeartbeatMs = Date.now();
          SB.patchTeamByTeamId(rc, tid, { last_seen: new Date().toISOString() }).catch(() => {});
        }

        const rs = (roomRow && roomRow.state) || {
          phase: "lobby",
          timer: { running: false, paused: false, remainingSec: 0, endsAt: null },
          roundPayload: null,
          nextBrief: null,
          leaderboard: null,
          forceClearToken: 0
        };

        // Check Force Clear All Devices kill-switch
        const token = Number(rs.forceClearToken) || 0;
        if (this.session.seenForceClearToken == null) {
          this.session.seenForceClearToken = token;
          this.saveSession();
        } else if (token > this.session.seenForceClearToken) {
          this.fullSignOutAndWipe();
          return;
        }

        // Assemble live R2 decisions & completion status from arena_submissions
        const r2LiveDecisions = {};
        const submittedR3Prompts = [];
        const r4CompletedTracks = [];
        let submittedR1 = false, submittedR2 = false;

        const myNormName = normalizeName(this.session && this.session.memberName);
        subs.forEach((s) => {
          if (s.round_id === "round1") {
            submittedR1 = true;
            if (s.graded_result && Array.isArray(s.graded_result.review)) {
              this.maybeOpenReviewWindow("round1", "Round 1: Cloud Foundations", s.graded_result.score, s.graded_result.review, s.created_at);
            }
          }
          if (s.round_id === "round2") {
            submittedR2 = true;
            if (s.graded_result && Array.isArray(s.graded_result.review)) {
              this.maybeOpenReviewWindow("round2", "Round 2: Case Diagnosis", s.graded_result.score, s.graded_result.review, s.created_at);
            }
          }
          if (s.round_id === "round3") submittedR3Prompts.push(s.sub_key);
          if (s.round_id === "round4") {
            r4CompletedTracks.push(s.sub_key);
            if (normalizeName(s.member_name) === myNormName && s.graded_result && Array.isArray(s.graded_result.review)) {
              this.maybeOpenReviewWindow("round4_" + s.sub_key, "Round 4 Role Track", s.graded_result.score, s.graded_result.review, s.created_at);
            }
          }
          if (s.round_id === "round2_lock") {
            if (s.graded_result) {
              r2LiveDecisions[s.sub_key] = s.graded_result;
            } else {
              const p = s.payload || {};
              r2LiveDecisions[s.sub_key] = { skipped: !!p.skipped, selectedIndex: p.selectedIndex, outcome: "pending" };
            }
          }
        });

        // Compute R4 eligibility accurately even when leaderboard is hidden (uses rs.r4EligibleIds)
        let eligibleR4 = true;
        if (rs.roundSettings && rs.roundSettings.round4 && rs.roundSettings.round4.eliminationEnabled) {
          if (teamRow.r4_override === "in") eligibleR4 = true;
          else if (teamRow.r4_override === "out") eligibleR4 = false;
          else if (Array.isArray(rs.r4EligibleIds)) {
            eligibleR4 = rs.r4EligibleIds.includes(tid);
          } else if (rs.roundSettings.round4.cutoffMode === "points") {
            const sc = teamRow.scores || {};
            const pre = (Number(sc.round1) || 0) + (Number(sc.round2) || 0) + (Number(sc.round3) || 0) + (Number(sc.bonus) || 0);
            eligibleR4 = pre >= (Number(rs.roundSettings.round4.minPoints) || 0);
          } else if (Array.isArray(rs.leaderboard)) {
            const entry = rs.leaderboard.find((x) => x.teamId === tid);
            if (entry) eligibleR4 = !!entry.eligibleR4;
          }
        }

        const synthesizedSync = {
          type: "STATE_SYNC",
          phase: rs.phase || "lobby",
          breakMessage: rs.breakMessage || "",
          breakEndsAt: rs.breakEndsAt || null,
          debriefTitle: rs.debriefTitle || "",
          debriefNotes: rs.debriefNotes || "",
          activeRoundId: rs.activeRoundId || null,
          activeQuestionIdx: rs.activeQuestionIdx || 0,
          timer: rs.timer || { running: false, paused: false, remainingSec: 0, endsAt: null },
          roundOrder: rs.roundOrder || ["round1", "round2", "round3", "round4"],
          completedRounds: rs.completedRounds || [],
          roundSettings: rs.roundSettings || null,
          roundPayload: rs.phase === "round" ? rs.roundPayload : null,
          nextBrief: rs.nextBrief || null,
          leaderboard: rs.showLeaderboardToPlayers ? rs.leaderboard : null,
          team: {
            teamId: teamRow.team_id,
            teamName: teamRow.team_name,
            size: Number(teamRow.size) === 3 ? 3 : 4,
            members: Array.isArray(teamRow.members) ? teamRow.members : [],
            ready: !!teamRow.ready,
            scores: teamRow.scores || { round1: null, round2: null, round3: null, round4: null, bonus: 0 },
            eligibleR4,
            r4Mode: teamRow.r4_mode || null,
            r4Claims: teamRow.r4_claims || {},
            r4CompletedTracks,
            r2LiveDecisions,
            submittedR1,
            submittedR2,
            submittedR3Prompts
          },
          report: rs.phase === "report" ? (teamRow.report || null) : null
        };

        // Update any newly graded R2 cases in-place before full STATE_SYNC handling!
        if (this.roundCache && this.roundCache.roundId === "round2") {
          Object.entries(r2LiveDecisions).forEach(([cid, dec]) => {
            const prev = this.roundCache.r2Decisions[cid];
            if (!prev || prev.outcome !== dec.outcome) {
              this.roundCache.r2Decisions[cid] = dec;
              this.saveRoundCache();
              this.updateR2CaseInPlace(cid);
            }
          });
        }

        this.handleHostMessage(synthesizedSync);
      } catch (err) {
        console.warn("Player Supabase poll err:", err);
        this.connected = false;
        setConnStatus("offline", "Offline (Cached)");
        this.updateReconnectUI();
      } finally {
        this.polling = false;
      }
    },

    sendLoginPayload() {
      if (!this.session) return;
      this.send({
        type: "LOGIN_TEAM",
        teamId: this.session.teamId,
        pin: this.session.pin,
        memberName: this.session.memberName
      });
    },

    manualReconnect(silent = false) {
      if (BACKEND === "supabase") {
        if (!silent) showToast("Syncing with Supabase...");
        this.flushPlayerQueue(false).then(() => this.pollSupabase());
        return;
      }
      if (this.reconnectHandle) { clearTimeout(this.reconnectHandle); this.reconnectHandle = null; }
      this.reconnectAttempts = 0;
      if (this.session && this.session.roomCode) {
        if (!silent) showToast("Reconnecting to Room " + this.session.roomCode + "...");
        this.connectToHost(this.session.roomCode, () => this.sendLoginPayload());
      } else if (this.pendingReq && this.pendingReq.roomCode) {
        if (!silent) showToast("Reconnecting request...");
        this.connectToHost(this.pendingReq.roomCode, () => {
          this.send({
            type: "REQ_REGISTER",
            teamName: this.pendingReq.teamName,
            size: this.pendingReq.size,
            members: this.pendingReq.members
          });
        });
      }
    },

    scheduleReconnect() {
      if (BACKEND === "supabase") return;
      if (!this.session && !this.pendingReq) return;
      if (this.reconnectHandle) return;
      this.reconnectAttempts++;
      const delaySec = Math.min(10, 2 * this.reconnectAttempts);
      setConnStatus("offline", `Offline (Cached) · retry ${delaySec}s`);
      this.updateReconnectUI();
      this.reconnectHandle = setTimeout(() => {
        this.reconnectHandle = null;
        if (!this.conn || !this.conn.open) {
          if (this.session) {
            this.connectToHost(this.session.roomCode, () => this.sendLoginPayload());
          } else if (this.pendingReq) {
            this.connectToHost(this.pendingReq.roomCode, () => {
              this.send({
                type: "REQ_REGISTER",
                teamName: this.pendingReq.teamName,
                size: this.pendingReq.size,
                members: this.pendingReq.members
              });
            });
          }
        }
      }, delaySec * 1000);
    },

    updateReconnectUI() {
      const hasTarget = !!(this.session || this.pendingReq);
      $reconnectBtn.classList.toggle("hidden", !hasTarget || this.connected);
      const banner = document.getElementById("pl-disconnect-banner");
      if (banner) banner.classList.toggle("hidden", this.connected || !hasTarget);
      if (BACKEND === "supabase") {
        const qn = this.submitQueue.length;
        $syncQueueBtn.classList.toggle("hidden", qn === 0);
        if (qn > 0) $syncQueueBtn.textContent = `⚠ ${qn} Unsynced — Retry`;
      }
    },

    loadLocal() {
      try {
        const s = localStorage.getItem(PLAYER_STORAGE_KEY);
        if (s) this.session = JSON.parse(s);
        const p = localStorage.getItem(PLAYER_PENDING_KEY);
        if (p) this.pendingReq = JSON.parse(p);
        const c = localStorage.getItem(PLAYER_CACHE_KEY);
        if (c) this.roundCache = JSON.parse(c);
        const q = localStorage.getItem(PLAYER_QUEUE_KEY);
        if (q) this.submitQueue = JSON.parse(q);
        if (!Array.isArray(this.submitQueue)) this.submitQueue = [];
      } catch (e) {}
    },

    saveSession() {
      try {
        if (this.session) localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(this.session));
        else localStorage.removeItem(PLAYER_STORAGE_KEY);
      } catch (e) {}
    },

    savePending() {
      try {
        if (this.pendingReq) localStorage.setItem(PLAYER_PENDING_KEY, JSON.stringify(this.pendingReq));
        else localStorage.removeItem(PLAYER_PENDING_KEY);
      } catch (e) {}
    },

    saveRoundCache() {
      try {
        if (this.roundCache) localStorage.setItem(PLAYER_CACHE_KEY, JSON.stringify(this.roundCache));
        else localStorage.removeItem(PLAYER_CACHE_KEY);
      } catch (e) {}
    },

    saveSubmitQueue() {
      try {
        localStorage.setItem(PLAYER_QUEUE_KEY, JSON.stringify(this.submitQueue));
      } catch (e) {}
      this.updateReconnectUI();
    },

    purgeRawQuestionsCache() {
      if (this.r3SaveTimer) { clearTimeout(this.r3SaveTimer); this.r3SaveTimer = null; }
      this.roundCache = null;
      localStorage.removeItem(PLAYER_CACHE_KEY);
    },

    fullSignOutAndWipe() {
      closeModal();
      if (this.reconnectHandle) { clearTimeout(this.reconnectHandle); this.reconnectHandle = null; }
      this.purgeRawQuestionsCache();
      this.session = null;
      this.pendingReq = null;
      this.state = null;
      this.offlineCode = null;
      this.loginCandidate = null;
      this.activeReview = null;
      this.submitQueue = [];
      this.connected = false;
      localStorage.removeItem(PLAYER_STORAGE_KEY);
      localStorage.removeItem(PLAYER_PENDING_KEY);
      localStorage.removeItem(PLAYER_CACHE_KEY);
      localStorage.removeItem(PLAYER_QUEUE_KEY);
      if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
      this.conn = null;
      $identityPill.classList.add("hidden");
      $glossaryBtn.classList.add("hidden");
      $reconnectBtn.classList.add("hidden");
      $syncQueueBtn.classList.add("hidden");
      setConnStatus("warn", "Signed Out");
      showToast("Signed out & device cache cleared!");
      this.render();
    },

    connectToHost(roomCode, onOpenCb) {
      if (BACKEND === "supabase") return;
      const cleanRoom = String(roomCode || "").trim().toUpperCase();
      if (!cleanRoom) return;
      if (typeof window.Peer === "undefined") {
        this.connected = false;
        setConnStatus("offline", "Offline Mode");
        this.updateReconnectUI();
        return;
      }
      if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
      this.conn = null;
      this.connected = false;
      setConnStatus("warn", "Connecting...");
      this.updateReconnectUI();

      const peer = new window.Peer(undefined, CFG.PEER_CONFIG || {});
      this.peer = peer;

      peer.on("open", () => {
        const hostId = "cloud-arena-host-" + cleanRoom;
        const conn = peer.connect(hostId, { reliable: true });
        this.conn = conn;

        const handshakeGuard = setTimeout(() => {
          if (!conn.open && this.conn === conn) {
            setConnStatus("offline", "NAT Timeout — retrying...");
            this.scheduleReconnect();
          }
        }, 12000);

        conn.on("open", () => {
          clearTimeout(handshakeGuard);
          this.connected = true;
          this.reconnectAttempts = 0;
          if (this.reconnectHandle) { clearTimeout(this.reconnectHandle); this.reconnectHandle = null; }
          setConnStatus("online", "PeerJS · " + cleanRoom);
          this.updateReconnectUI();
          if (onOpenCb) onOpenCb();
        });

        conn.on("data", (msg) => this.handleHostMessage(msg));

        conn.on("close", () => {
          clearTimeout(handshakeGuard);
          this.connected = false;
          this.scheduleReconnect();
        });

        conn.on("error", () => {
          clearTimeout(handshakeGuard);
          this.connected = false;
          this.scheduleReconnect();
        });
      });

      // CRITICAL FIX: Do NOT show false "Connection dropped" banner if DataConnection is still open!
      peer.on("disconnected", () => {
        if (this.conn && this.conn.open) {
          try { if (!peer.destroyed) peer.reconnect(); } catch (e) {}
          return;
        }
        this.connected = false;
        this.scheduleReconnect();
      });

      peer.on("error", (err) => {
        console.warn("Player PeerJS err:", err);
        if (this.conn && this.conn.open) return;
        this.connected = false;
        this.scheduleReconnect();
      });
    },

    send(msg) {
      if (this.conn && this.conn.open) {
        try { this.conn.send(msg); return true; } catch (e) {}
      }
      return false;
    },

    syncActiveRoundUIInPlace() {
      const rem = getLiveRemainingSec(this.state && this.state.timer);
      const el = document.getElementById("player-clock");
      if (el) {
        el.textContent = formatTime(rem);
        el.classList.toggle("urgent", rem <= 60 && !!(this.state && this.state.timer && this.state.timer.running));
      }
      const pauseEl = document.getElementById("player-pause-pill");
      if (pauseEl && this.state && this.state.timer) {
        pauseEl.classList.toggle("hidden", !this.state.timer.paused);
      }
      this.updateReconnectUI();
    },

    handleHostMessage(msg) {
      if (!msg || !msg.type) return;

      if (msg.type === "REQ_RECEIVED") {
        showToast("Request sent! Waiting for Host approval...");
        this.render();
        return;
      }

      if (msg.type === "REQ_ERROR" || msg.type === "REQ_REJECTED") {
        this.pendingReq = null;
        this.savePending();
        showToast(msg.message || "Request declined.");
        this.render();
        return;
      }

      if (msg.type === "REQ_APPROVED" || msg.type === "LOGIN_OK") {
        const room = (this.pendingReq && this.pendingReq.roomCode) || (this.session && this.session.roomCode) || URL_ROOM || CFG.DEFAULT_ROOM_CODE;
        this.pendingReq = null;
        this.savePending();
        this.session = {
          roomCode: room,
          teamId: msg.teamId,
          pin: msg.pin,
          teamName: msg.teamName || (this.session && this.session.teamName) || msg.teamId,
          memberName: msg.memberName || (this.session && this.session.memberName) || "Leader"
        };
        this.saveSession();
        if (!this.state) {
          showToast(`Logged in as ${msg.teamId}!`);
          this.render();
        }
        return;
      }

      if (msg.type === "LOOKUP_ERROR") {
        showToast(msg.message || "Invalid Team Entry Code or PIN.");
        this.loginCandidate = null;
        this.render();
        return;
      }

      if (msg.type === "LOOKUP_OK") {
        const room = (this.loginCandidate && this.loginCandidate.roomCode) || URL_ROOM || CFG.DEFAULT_ROOM_CODE;
        this.loginCandidate = {
          roomCode: room,
          teamId: msg.teamId,
          pin: msg.pin,
          teamName: msg.teamName,
          members: Array.isArray(msg.members) ? msg.members : [],
          verified: true
        };
        this.render();
        return;
      }

      if (msg.type === "LOGIN_ERROR") {
        showToast(msg.message || "Login failed.");
        this.session = null;
        this.loginCandidate = null;
        this.saveSession();
        this.render();
        return;
      }

      if (msg.type === "R2_CASE_RESULT") {
        if (this.roundCache && this.roundCache.roundId === "round2") {
          this.roundCache.r2Decisions[msg.caseId] = {
            skipped: !!msg.skipped,
            selectedIndex: msg.selectedIndex,
            outcome: msg.outcome,
            takeaway: msg.takeaway
          };
          this.saveRoundCache();
          this.updateR2CaseInPlace(msg.caseId);
        }
        return;
      }

      if (msg.type === "TRACK_CLAIM_ERR") {
        showToast(msg.message || "Role unavailable.");
        return;
      }

      if (msg.type === "TRACK_CLAIM_OK") {
        if (this.roundCache && this.roundCache.roundId === "round4") {
          const isSame = this.roundCache.r4ActiveTrackId === msg.trackId && this.roundCache.r4TrackEndsAt;
          this.roundCache.r4ActiveTrackId = msg.trackId;
          if (!isSame) {
            const mins = (this.roundCache.payload && this.roundCache.payload.minutesPerTrack) || 8;
            this.roundCache.r4TrackEndsAt = Date.now() + mins * 60 * 1000;
          }
          this.saveRoundCache();
          this.render();
        }
        return;
      }

      if (msg.type === "SUBMISSION_ACK") {
        closeModal();
        if (msg.purgeCache) this.purgeRawQuestionsCache();
        this.offlineCode = null;
        if (Array.isArray(msg.review) && msg.review.length) {
          const rKey = msg.roundId === "round4" ? "round4_" + (msg.trackId || "track") : msg.roundId;
          const rTitle = msg.roundId === "round1" ? "Round 1: Cloud Foundations" : msg.roundId === "round2" ? "Round 2: Case Diagnosis" : "Round 4 Role Track";
          this.maybeOpenReviewWindow(rKey, rTitle, msg.score, msg.review, new Date().toISOString());
        }
        showToast(msg.duplicate ? "Already recorded on Host!" : "Submitted! 2-minute Answer Review ready.");
        this.render();
        return;
      }

      if (msg.type === "FORCE_CLEAR_CACHE") {
        this.fullSignOutAndWipe();
        return;
      }

      if (msg.type === "STATE_SYNC") {
        const prevPhase = this.state ? this.state.phase : null;
        const prevCacheKey = this.roundCache ? this.roundCache.cacheKey : null;
        const prevStateSig = this.state ? JSON.stringify({
          phase: this.state.phase,
          ready: this.state.team && this.state.team.ready,
          r4Mode: this.state.team && this.state.team.r4Mode,
          r4Claims: this.state.team && this.state.team.r4Claims,
          r4Done: this.state.team && this.state.team.r4CompletedTracks,
          scores: this.state.team && this.state.team.scores,
          lb: this.state.leaderboard,
          next: this.state.nextBrief && this.state.nextBrief.roundId,
          debrief: this.state.debriefNotes,
          brk: this.state.breakMessage,
          rep: !!this.state.report
        }) : "";

        this.state = msg;

        if (this.session && msg.team) {
          this.session.teamName = msg.team.teamName;
          this.saveSession();
        }

        if (msg.phase === "round" && msg.roundPayload) {
          const p = msg.roundPayload;
          const cacheKey = p.roundId === "round3" ? `${p.roundId}_p${p.promptIndex}` : p.roundId;

          let alreadyDone = false;
          if (p.roundId === "round1" && msg.team.submittedR1) alreadyDone = true;
          if (p.roundId === "round2" && msg.team.submittedR2) alreadyDone = true;
          if (p.roundId === "round3" && msg.team.submittedR3Prompts.includes(p.question.id)) alreadyDone = true;
          if (p.roundId === "round4") {
            const myNorm = normalizeName(this.session && this.session.memberName);
            const myClaimedEntry = Object.entries(msg.team.r4Claims || {}).find(([, owner]) => normalizeName(owner) === myNorm);
            if (myClaimedEntry && msg.team.r4CompletedTracks.includes(myClaimedEntry[0])) {
              alreadyDone = true;
            }
          }

          if (alreadyDone) {
            const hadCache = !!this.roundCache;
            closeModal();
            this.purgeRawQuestionsCache();
            const waitSig = JSON.stringify({
              phase: msg.phase,
              ready: msg.team && msg.team.ready,
              r4Mode: msg.team && msg.team.r4Mode,
              r4Claims: msg.team && msg.team.r4Claims,
              r4Done: msg.team && msg.team.r4CompletedTracks,
              scores: msg.team && msg.team.scores,
              lb: msg.leaderboard,
              next: msg.nextBrief && msg.nextBrief.roundId,
              debrief: msg.debriefNotes,
              brk: msg.breakMessage,
              rep: !!msg.report
            });
            if (hadCache || prevPhase !== "round" || !document.getElementById("submitted-wait-card") || waitSig !== prevStateSig) {
              this.render();
            }
            return;
          }

          const sameRoundAndPrompt = this.roundCache && this.roundCache.cacheKey === cacheKey;
          if (!sameRoundAndPrompt) {
            closeModal();
            this.roundCache = {
              cacheKey,
              roundId: p.roundId,
              payload: p,
              qIdx: 0,
              r2CaseEndsAt: {},
              r4QIdx: 0,
              answers: {},
              r2Decisions: Object.assign({}, msg.team.r2LiveDecisions || {}),
              r3Text: "",
              r4ActiveTrackId: null,
              r4TrackEndsAt: null
            };
            this.saveRoundCache();
            this.render();
            return;
          }

          if (p.roundId === "round2") {
            if (msg.team.r2LiveDecisions) {
              Object.assign(this.roundCache.r2Decisions, msg.team.r2LiveDecisions);
              this.saveRoundCache();
            }
            if (BACKEND === "peerjs") {
              Object.entries(this.roundCache.r2Decisions || {}).forEach(([cid, dec]) => {
                if (dec && dec.outcome === "pending") {
                  this.send({ type: "LOCK_R2_CASE", caseId: cid, selectedIndex: dec.selectedIndex, skipped: !!dec.skipped });
                }
              });
            }
          }

          const r3Active = p.roundId === "round3" && !!document.getElementById("r3-answer-input");
          const r1Active = p.roundId === "round1" && !!document.getElementById("r1-workspace");
          const r2Active = p.roundId === "round2" && !!document.getElementById("r2-workspace");
          const r4WorkspaceActive = p.roundId === "round4" && !!document.getElementById("r4-workspace-active");

          if (prevPhase === "round" && prevCacheKey === cacheKey && (r1Active || r2Active || r3Active || r4WorkspaceActive)) {
            this.syncActiveRoundUIInPlace();
            return;
          }

          // For R4 claim board, only re-render if claims/mode actually changed
          const newSig = JSON.stringify({
            phase: msg.phase,
            ready: msg.team && msg.team.ready,
            r4Mode: msg.team && msg.team.r4Mode,
            r4Claims: msg.team && msg.team.r4Claims,
            r4Done: msg.team && msg.team.r4CompletedTracks,
            scores: msg.team && msg.team.scores,
            lb: msg.leaderboard,
            next: msg.nextBrief && msg.nextBrief.roundId,
            debrief: msg.debriefNotes,
            brk: msg.breakMessage,
            rep: !!msg.report
          });
          if (newSig !== prevStateSig || prevCacheKey !== cacheKey) {
            this.render();
          }
          return;
        } else if (msg.phase !== "round") {
          const hadCache = !!this.roundCache;
          if (hadCache) {
            closeModal();
            this.purgeRawQuestionsCache();
          }
          if (this.activeReview) this.activeReview = null;
          const newSig = JSON.stringify({
            phase: msg.phase,
            ready: msg.team && msg.team.ready,
            r4Mode: msg.team && msg.team.r4Mode,
            r4Claims: msg.team && msg.team.r4Claims,
            r4Done: msg.team && msg.team.r4CompletedTracks,
            scores: msg.team && msg.team.scores,
            lb: msg.leaderboard,
            next: msg.nextBrief && msg.nextBrief.roundId,
            debrief: msg.debriefNotes,
            brk: msg.breakMessage,
            rep: !!msg.report
          });
          if (hadCache || prevPhase !== msg.phase || newSig !== prevStateSig) {
            this.render();
          }
        }
      }
    },

    maybeOpenReviewWindow(reviewKey, title, score, items, createdAtIso) {
      if (!Array.isArray(items) || !items.length) return;
      const seenKey = "ca_rev_seen_" + (this.session ? this.session.teamId : "x") + "_" + reviewKey;
      const startMs = createdAtIso ? Date.parse(createdAtIso) : Date.now();
      const expiresAt = (isNaN(startMs) ? Date.now() : startMs) + 120 * 1000;
      if (Date.now() >= expiresAt) return;
      if (this.activeReview && this.activeReview.reviewKey === reviewKey) return;
      if (sessionStorage.getItem(seenKey) === "closed") return;
      this.activeReview = { reviewKey, seenKey, title, score, items, expiresAt };
      if (!this.roundCache && this.state && this.state.phase === "round") {
        this.render();
      }
    },

    downloadReviewTxt() {
      const rev = this.activeReview;
      if (!rev) return;
      const lines = [
        `BUZZER & BYTES: CLOUD ARENA — Answer Review`,
        `Team: ${this.session ? this.session.teamName + " (" + this.session.teamId + ")" : ""}`,
        `Round: ${rev.title}`,
        `Score: ${rev.score != null ? rev.score + " pts" : "Recorded"}`,
        `------------------------------------------------------------`
      ];
      rev.items.forEach((it) => {
        lines.push(`${it.num} [${it.topic}] — ${it.isCorrect ? "RIGHT" : it.skipped ? "SKIPPED" : it.outcome === "void" ? "WRONG (VOID SHIELD)" : "WRONG"}`);
        lines.push(`  Q: ${it.question}`);
        lines.push(`  Your Answer:    ${it.yourOption}`);
        lines.push(`  Correct Answer: ${it.correctOption}`);
        lines.push(`  Takeaway:       ${it.takeaway}`);
        lines.push("");
      });
      const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `cloud-arena-review-${rev.reviewKey}.txt`;
      a.click();
      showToast("Answer Review downloaded!");
    },

    startTicker() {
      if (this.tickHandle) clearInterval(this.tickHandle);
      this.tickHandle = setInterval(() => {
        if (!this.state) return;

        if (this.state.phase === "round" && this.state.timer) {
          const t = this.state.timer;
          const rem = getLiveRemainingSec(t);
          const el = document.getElementById("player-clock");
          if (el) {
            el.textContent = formatTime(rem);
            el.classList.toggle("urgent", rem <= 60 && t.running);
          }
          if (rem <= 0 && t.running && !t.paused && this.roundCache) {
            t.running = false;
            if (this.roundCache.roundId === "round1") this.submitRound1(true);
            else if (this.roundCache.roundId === "round2") this.submitRound2(true);
            else if (this.roundCache.roundId === "round3") this.submitRound3Prompt(true);
          }
        }

        // Round 2 Dedicated Per-Case Timer (when Host selects "One Per Case Study")
        if (this.roundCache && this.roundCache.roundId === "round2" && this.roundCache.payload.timerMode === "per_case") {
          const p = this.roundCache.payload;
          const curIdx = Math.min(p.questions.length - 1, Math.max(0, this.roundCache.qIdx || 0));
          const c = p.questions[curIdx];
          if (c && !this.roundCache.r2Decisions[c.id]) {
            this.roundCache.r2CaseEndsAt = this.roundCache.r2CaseEndsAt || {};
            const endAt = this.roundCache.r2CaseEndsAt[c.id];
            if (endAt) {
              const remC = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
              const cEl = document.getElementById("r2-case-clock");
              if (cEl) {
                cEl.textContent = formatTime(remC);
                cEl.classList.toggle("urgent", remC <= 30);
              }
              if (remC <= 0) {
                closeModal();
                this.lockR2CaseAction(c.id, null, true);
                showToast(`Time up on Case ${curIdx + 1} — skipped cleanly (shield kept).`);
                if (curIdx < p.questions.length - 1) {
                  this.roundCache.qIdx = curIdx + 1;
                  this.saveRoundCache();
                  this.renderRound2();
                }
              }
            }
          }
        }

        if (this.roundCache && this.roundCache.roundId === "round4" && this.roundCache.r4ActiveTrackId && this.roundCache.r4TrackEndsAt) {
          const rem4 = Math.max(0, Math.ceil((this.roundCache.r4TrackEndsAt - Date.now()) / 1000));
          const el4 = document.getElementById("r4-track-clock");
          if (el4) {
            el4.textContent = formatTime(rem4);
            el4.classList.toggle("urgent", rem4 <= 60);
          }
          if (rem4 <= 0) {
            this.roundCache.r4TrackEndsAt = null;
            this.submitRound4Track(true);
          }
        }

        // 2-Minute Post-Submit Answer Review auto-close timer
        if (this.activeReview) {
          const revRem = Math.max(0, Math.ceil((this.activeReview.expiresAt - Date.now()) / 1000));
          const revClock = document.getElementById("review-window-clock");
          if (revClock) revClock.textContent = formatTime(revRem);
          if (revRem <= 0) {
            sessionStorage.setItem(this.activeReview.seenKey, "closed");
            this.activeReview = null;
            if (!this.roundCache && this.state.phase === "round") this.render();
          }
        }

        if (this.state.phase === "break" && this.state.breakEndsAt) {
          const bRem = Math.max(0, Math.ceil((this.state.breakEndsAt - Date.now()) / 1000));
          const bel = document.getElementById("player-break-clock");
          if (bel) bel.textContent = formatTime(bRem);
        }
      }, 500);
    },

    /* ---------- Unified Submit Helper (Supabase HTTPS + Offline Queue + CA-SYNC Backup) ---------- */
    async dispatchSubmission(roundId, subKey, payloadObj, syncCodeObj, peerMsg) {
      hapticTick(15);
      closeModal();
      if (BACKEND === "supabase") {
        const rc = this.session.roomCode;
        const tid = this.session.teamId;
        const memberName = this.session.memberName;
        try {
          const res = await SB.insertSubmission(rc, tid, roundId, subKey, memberName, payloadObj, false);
          this.purgeRawQuestionsCache();
          this.offlineCode = null;
          showToast(res.duplicate ? "Already recorded on server!" : "Submitted & raw questions cleared from device cache!");
          this.render();
          this.pollSupabase();
        } catch (err) {
          // Offline safety net: save in auto-retry queue AND display CA-SYNC backup code!
          this.submitQueue.push({ roomCode: rc, teamId: tid, roundId, subKey, memberName, payload: payloadObj });
          this.saveSubmitQueue();
          this.purgeRawQuestionsCache();
          this.offlineCode = encodeSyncCode(syncCodeObj);
          showToast("Signal dropped! Auto-retrying in background + backup Sync Code ready.");
          this.render();
        }
        return;
      }

      const sent = this.send(peerMsg);
      this.purgeRawQuestionsCache();
      if (!sent) {
        this.offlineCode = encodeSyncCode(syncCodeObj);
        showToast("Offline detected! Share your backup Sync Code with Host.");
      }
      this.render();
    },

    submitRound1(isAuto = false) {
      if (!this.roundCache) return;
      if (!isAuto && !confirm("Submit Round 1 answers now? You cannot edit after submitting.")) return;
      const answers = this.roundCache.answers || {};
      const peerMsg = { type: "SUBMIT_R1", roundId: "round1", teamId: this.session.teamId, answers };
      this.dispatchSubmission("round1", "main", { answers }, peerMsg, peerMsg);
    },

    submitRound2(isAuto = false) {
      if (!this.roundCache) return;
      if (!isAuto && !confirm("Finish & Submit Round 2? Any unlocked cases will count as skipped (0 pts).")) return;
      const decisions = this.roundCache.r2Decisions || {};
      const peerMsg = { type: "SUBMIT_R2", roundId: "round2", teamId: this.session.teamId, decisions };
      this.dispatchSubmission("round2", "main", { decisions }, peerMsg, peerMsg);
    },

    submitRound3Prompt(isAuto = false) {
      if (!this.roundCache) return;
      const q = this.roundCache.payload.question;
      const text = (this.roundCache.r3Text || "").trim();
      if (!isAuto && !confirm("Lock and submit your answer for this prompt?")) return;
      const peerMsg = { type: "SUBMIT_R3_Q", roundId: "round3", teamId: this.session.teamId, qId: q.id, text };
      this.dispatchSubmission("round3", q.id, { text }, peerMsg, peerMsg);
    },

    submitRound4Track(isAuto = false) {
      if (!this.roundCache || !this.roundCache.r4ActiveTrackId) return;
      if (!isAuto && !confirm("Lock & Submit your role track? Raw questions will clear immediately.")) return;
      const trackId = this.roundCache.r4ActiveTrackId;
      const answers = this.roundCache.answers || {};
      const peerMsg = { type: "SUBMIT_R4_TRACK", roundId: "round4", teamId: this.session.teamId, trackId, memberName: this.session.memberName, answers };
      this.dispatchSubmission("round4", trackId, { answers }, peerMsg, peerMsg);
    },

    disconnectBannerHtml() {
      const show = !this.connected && !!(this.session || this.pendingReq);
      return `
        <div class="conn-banner ${show ? "" : "hidden"}" id="pl-disconnect-banner">
          <span>Connection dropped — your progress is safely cached on this phone.</span>
          <button class="btn btn-sm btn-danger" id="pl-banner-reconnect" type="button">${BACKEND === "supabase" ? "Retry Sync" : "Reconnect Now"}</button>
        </div>
      `;
    },

    bindDisconnectBanner() {
      const btn = document.getElementById("pl-banner-reconnect");
      if (btn) btn.onclick = () => this.manualReconnect(false);
    },

    /* ---------- Render Player UI ---------- */
    render() {
      if (this.session) {
        $identityPill.textContent = `${this.session.teamId} · ${this.session.teamName}`;
        $identityPill.classList.remove("hidden");
      } else {
        $identityPill.classList.add("hidden");
      }
      this.updateReconnectUI();

      const inActiveRound = this.state && this.state.phase === "round" && this.roundCache;
      $glossaryBtn.classList.toggle("hidden", !!inActiveRound);

      if (this.pendingReq) return this.renderPendingApproval();
      if (!this.session) return this.renderJoinScreen();
      if (this.offlineCode) return this.renderOfflineFallback();

      if (!this.state) {
        $app.innerHTML = `
          ${this.disconnectBannerHtml()}
          <div class="card card-strong" style="text-align:center; padding:32px 20px;">
            <span class="event-badge">Connecting to Arena</span>
            <h2 class="card-title">Syncing ${escapeHtml(this.session.teamName)} (${escapeHtml(this.session.teamId)})...</h2>
            <p class="card-subtitle">Connecting to Room <strong class="mono">${escapeHtml(this.session.roomCode)}</strong> via ${BACKEND === "supabase" ? "Supabase HTTPS" : "PeerJS"}...</p>
            <div class="btn-row" style="justify-content:center; margin-top:16px;">
              <button class="btn btn-primary" id="pl-retry-conn">${BACKEND === "supabase" ? "Sync Now" : "Reconnect Now"}</button>
              <button class="btn" id="pl-signout-now">Sign Out</button>
            </div>
          </div>
        `;
        this.bindDisconnectBanner();
        document.getElementById("pl-retry-conn").onclick = () => this.manualReconnect(false);
        document.getElementById("pl-signout-now").onclick = () => this.fullSignOutAndWipe();
        return;
      }

      const ph = this.state.phase;
      if (ph === "report") return this.renderReportCard();
      if (ph === "break") return this.renderBreakScreen();
      if (ph === "debrief") return this.renderDebriefScreen();
      if (ph === "round") {
        if (!this.roundCache) return this.renderRoundSubmittedWait();
        if (this.roundCache.roundId === "round1") return this.renderRound1();
        if (this.roundCache.roundId === "round2") return this.renderRound2();
        if (this.roundCache.roundId === "round3") return this.renderRound3();
        if (this.roundCache.roundId === "round4") return this.renderRound4();
      }
      this.renderLobby();
    },

    renderJoinScreen() {
      const defRoom = URL_ROOM || CFG.DEFAULT_ROOM_CODE || "CLOUD31";
      const cand = this.loginCandidate;

      let loginTabHtml = "";
      if (cand && cand.verified) {
        const roster = Array.isArray(cand.members) ? cand.members : [];
        loginTabHtml = `
          <div class="alert alert-success" style="margin-bottom:12px;">
            <strong>✓ Team Verified:</strong> ${escapeHtml(cand.teamName)} (<span class="mono">${escapeHtml(cand.teamId)}</span>)
          </div>
          <div style="font-weight:800; font-size:0.9rem; margin-bottom:4px;">Who are you? Tap your name to enter:</div>
          <p class="card-subtitle">Picking your name keeps Round 4 private roles cleanly synced with your teammates.</p>
          <div class="member-picker-grid">
            ${roster.map((m, idx) => `
              <button type="button" class="member-chip-btn ${idx === 0 ? "leader" : ""}" data-pick-member="${escapeHtml(m)}">
                <span>${idx === 0 ? "👑 " : ""}${escapeHtml(m)}</span>
                <span class="pill ${idx === 0 ? "pill-orange" : ""}" style="font-size:0.68rem;">${idx === 0 ? "Leader" : "Member " + (idx + 1)}</span>
              </button>
            `).join("")}
          </div>
          <form id="custom-member-form" style="margin-top:12px; padding-top:12px; border-top:1px dashed var(--border);">
            <div class="field" style="margin-bottom:10px;">
              <label>Not on the list? Type your name</label>
              <div class="btn-row">
                <input type="text" id="lg-custom-member" placeholder="Your first name" style="flex:1;" required />
                <button class="btn btn-primary" type="submit">Enter Arena</button>
              </div>
            </div>
          </form>
          <button class="btn btn-sm" id="lg-switch-team" type="button">← Use a Different Team Code</button>
        `;
      } else {
        loginTabHtml = `
          <form id="login-team-form">
            <div class="field">
              <label>Room Code</label>
              <input type="text" id="lg-room" class="mono" value="${escapeHtml(defRoom)}" required />
            </div>
            <div class="grid-2">
              <div class="field">
                <label>Team Entry Code (e.g. CA-01)</label>
                <input type="text" id="lg-tid" class="mono" placeholder="CA-01" required />
              </div>
              <div class="field">
                <label>Team PIN (4 to 6 digits)</label>
                <input type="text" id="lg-pin" class="mono" placeholder="1234" maxlength="6" required />
              </div>
            </div>
            <div id="lg-form-err" class="alert alert-danger hidden"></div>
            <button class="btn btn-primary btn-block" type="submit">Verify Team &amp; Choose Your Name →</button>
          </form>
        `;
      }

      $app.innerHTML = `
        <div class="card card-strong" style="max-width:560px; margin:16px auto;">
          <span class="event-badge">AWS SBG GNDU · Live Cloud Arena</span>
          <h2 class="card-title">Join the Cloud Arena</h2>
          <p class="card-subtitle"><strong>Team Leader</strong> requests the Team Entry Code once. Teammates log in with the Team Code + PIN and tap their name!</p>

          <div class="tabs" style="margin-top:14px;">
            <button class="tab-btn ${this.joinTab === "request" ? "active" : ""}" id="jt-req" type="button">👑 Leader: Register Team</button>
            <button class="tab-btn ${this.joinTab === "login" ? "active" : ""}" id="jt-login" type="button">Login with Team Code &amp; PIN</button>
          </div>

          ${this.joinTab === "request" ? `
            <form id="req-team-form">
              <div class="grid-2">
                <div class="field">
                  <label>Room Code (from Host)</label>
                  <input type="text" id="rq-room" class="mono" value="${escapeHtml(defRoom)}" required />
                </div>
                <div class="field">
                  <label>Team Size</label>
                  <select id="rq-size">
                    <option value="4">4 Members</option>
                    <option value="3">3 Members</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label>Team Name</label>
                <input type="text" id="rq-name" placeholder="e.g. Cloud Titans" required maxlength="40" />
              </div>
              <div class="field">
                <label>Your Name (You will be Team Leader 👑)</label>
                <input type="text" id="rq-leader" placeholder="e.g. Prabh" required maxlength="30" />
              </div>
              <div class="field">
                <label>Other Teammate Names (comma separated)</label>
                <input type="text" id="rq-members" placeholder="e.g. Simran, Kabir, Neha" required />
                <div class="hint">Teammates will tap their name from this list when logging in!</div>
              </div>
              <div class="field">
                <label>Custom Team Lock PIN (Optional · 4 to 6 digits)</label>
                <input type="text" id="rq-pin" class="mono" placeholder="Leave blank for auto PIN, or type 4–6 digits" maxlength="6" inputmode="numeric" />
                <div class="hint">Your team's secret PIN paired with your issued CA-XX Team Entry Code.</div>
              </div>
              <div id="rq-form-err" class="alert alert-danger hidden"></div>
              <button class="btn btn-primary btn-block" type="submit">Send Request to Host for Approval</button>
            </form>
          ` : loginTabHtml}

          ${CFG.ALLOW_SOLO_PRACTICE ? `
            <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border); text-align:center;">
              <button class="btn btn-sm btn-blue" id="btn-solo-mode" type="button">Self-Practice Mode (Solo Learning)</button>
            </div>
          ` : ""}
        </div>
      `;

      document.getElementById("jt-req").onclick = () => { this.joinTab = "request"; this.loginCandidate = null; this.render(); };
      document.getElementById("jt-login").onclick = () => { this.joinTab = "login"; this.render(); };

      const reqForm = document.getElementById("req-team-form");
      if (reqForm) {
        reqForm.onsubmit = async (e) => {
          e.preventDefault();
          const roomCode = document.getElementById("rq-room").value.trim().toUpperCase();
          const teamName = document.getElementById("rq-name").value.trim();
          const leaderName = document.getElementById("rq-leader").value.trim();
          const size = Number(document.getElementById("rq-size").value);
          const others = document.getElementById("rq-members").value.split(",").map((s) => s.trim()).filter(Boolean);
          const members = [leaderName, ...others.filter((x) => normalizeName(x) !== normalizeName(leaderName))].slice(0, size);
          const customPin = document.getElementById("rq-pin").value.replace(/[^0-9]/g, "").slice(0, 6);

          const errBox = document.getElementById("rq-form-err");
          if (errBox) errBox.classList.add("hidden");

          if (customPin && customPin.length < 4) {
            const msg = "Custom PIN must be 4 to 6 digits (or leave it blank for an auto PIN).";
            if (errBox) { errBox.textContent = msg; errBox.classList.remove("hidden"); }
            return showToast(msg);
          }

          if (BACKEND === "supabase") {
            try {
              setConnStatus("warn", "Checking Room...");
              const existingRoom = await SB.getRoom(roomCode);
              if (!existingRoom) {
                setConnStatus("warn", "Room Not Found");
                const msg = `Room "${roomCode}" not found — double-check the Room Code with the Host.`;
                if (errBox) { errBox.textContent = msg; errBox.classList.remove("hidden"); }
                showToast(msg);
                return;
              }
              setConnStatus("warn", "Sending Request...");
              const row = await SB.createPendingTeam(roomCode, teamName, size, members, customPin);
              if (!row || !row.id) throw new Error("Server did not return a request ID.");
              this.pendingReq = { roomCode, teamName, size, members, customPin, dbRowId: row.id };
              this.savePending();
              showToast("Request sent! Waiting for Host approval...");
              this.render();
              this.pollSupabase();
            } catch (err) {
              setConnStatus("offline", "Request Failed");
              showToast("Could not send request: " + err.message);
            }
            return;
          }

          this.pendingReq = { roomCode, teamName, size, members, customPin };
          this.savePending();
          this.render();
          this.connectToHost(roomCode, () => {
            this.send({ type: "REQ_REGISTER", teamName, size, members, customPin });
          });
        };
      }

      const completeMemberLogin = (memberName) => {
        if (!this.loginCandidate) return;
        const cleanMember = String(memberName || "").trim();
        if (!cleanMember) return showToast("Enter or tap your name.");
        const { roomCode, teamId, pin, teamName } = this.loginCandidate;
        this.loginCandidate = null;
        hapticTick(12);

        if (BACKEND === "supabase") {
          this.session = { roomCode, teamId, pin, teamName, memberName: cleanMember, seenForceClearToken: null };
          this.saveSession();
          showToast(`Welcome, ${cleanMember} (${teamId})!`);
          this.render();
          this.pollSupabase();
          return;
        }

        this.session = { roomCode, teamId, pin, teamName, memberName: cleanMember };
        this.saveSession();
        if (!this.send({ type: "LOGIN_TEAM", teamId, pin, memberName: cleanMember })) {
          this.connectToHost(roomCode, () => this.sendLoginPayload());
        }
        this.render();
      };

      document.querySelectorAll("[data-pick-member]").forEach((btn) => {
        btn.onclick = () => completeMemberLogin(btn.dataset.pickMember);
      });

      const customMemForm = document.getElementById("custom-member-form");
      if (customMemForm) {
        customMemForm.onsubmit = (e) => {
          e.preventDefault();
          completeMemberLogin(document.getElementById("lg-custom-member").value);
        };
      }

      const switchBtn = document.getElementById("lg-switch-team");
      if (switchBtn) {
        switchBtn.onclick = () => { this.loginCandidate = null; this.render(); };
      }

      const loginForm = document.getElementById("login-team-form");
      if (loginForm) {
        loginForm.onsubmit = async (e) => {
          e.preventDefault();
          const roomCode = document.getElementById("lg-room").value.trim().toUpperCase();
          const teamId = document.getElementById("lg-tid").value.trim().toUpperCase();
          const pin = document.getElementById("lg-pin").value.trim();
          const errBox = document.getElementById("lg-form-err");
          if (errBox) errBox.classList.add("hidden");

          if (BACKEND === "supabase") {
            try {
              setConnStatus("warn", "Verifying...");
              const row = await SB.loginTeam(roomCode, teamId, pin);
              if (!row) {
                setConnStatus("warn", "Invalid Login");
                const msg = "Invalid Room Code, Team Entry Code, or PIN.";
                if (errBox) { errBox.textContent = msg; errBox.classList.remove("hidden"); }
                return showToast(msg);
              }
              this.loginCandidate = {
                roomCode,
                teamId: row.team_id,
                pin: row.pin,
                teamName: row.team_name,
                members: Array.isArray(row.members) ? row.members : [],
                verified: true
              };
              setConnStatus("online", "Team Verified");
              this.render();
            } catch (err) {
              setConnStatus("offline", "Network Error");
              showToast("Could not verify login: " + err.message);
            }
            return;
          }

          this.loginCandidate = { roomCode, teamId, pin, teamName: teamId, members: [], verified: false };
          this.connectToHost(roomCode, () => {
            this.send({ type: "LOOKUP_TEAM", teamId, pin });
          });
        };
      }

      const soloBtn = document.getElementById("btn-solo-mode");
      if (soloBtn && CFG.ALLOW_SOLO_PRACTICE) {
        soloBtn.onclick = () => this.startSoloPractice();
      }
    },

    async startSoloPractice() {
      try { await ensureQuestionsLoaded(); } catch (err) { return showToast("Could not load practice bank."); }
      const qs = DATA.round1.questions;
      const ans = {};
      const renderSolo = (submitted) => {
        let score = 0;
        const cards = qs.map((q, idx) => {
          const picked = ans[q.id];
          if (submitted && Number(picked) === q.correctIndex) score++;
          return `
            <div class="q-card">
              <div class="q-meta">
                <span class="pill pill-dark">Q${idx + 1} / ${qs.length}</span>
                <span class="pill">${escapeHtml(q.topic)}</span>
              </div>
              <div style="font-weight:700; margin-bottom:8px;">${escapeHtml(q.question)}</div>
              <div class="option-list">
                ${q.options.map((opt, oi) => {
                  let cls = "";
                  if (submitted) {
                    if (oi === q.correctIndex) cls = "correct";
                    else if (Number(picked) === oi) cls = "wrong";
                  } else if (Number(picked) === oi) cls = "selected";
                  return `
                    <button type="button" class="option-btn ${cls}" data-sq="${q.id}" data-so="${oi}" ${submitted ? "disabled" : ""}>
                      <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                      <span>${escapeHtml(opt)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
              ${submitted ? `<div class="alert alert-info" style="margin-top:10px; margin-bottom:0;"><strong>Cloud Takeaway:</strong> ${escapeHtml(q.takeaway)}</div>` : ""}
            </div>
          `;
        }).join("");

        $app.innerHTML = `
          <div class="card card-strong">
            <div class="card-header">
              <div>
                <span class="event-badge">Self-Practice Mode</span>
                <h2 class="card-title">Cloud Foundations Self-Test</h2>
                <p class="card-subtitle">${submitted ? `You scored <strong>${score} / ${qs.length}</strong>! Review the takeaways below.` : "Test yourself anytime without a live host."}</p>
              </div>
              <button class="btn btn-sm" id="solo-back">Back</button>
            </div>
          </div>
          ${cards}
          ${!submitted ? `<button class="btn btn-primary btn-block" id="solo-submit">Check My Answers &amp; Show Takeaways</button>` : ""}
        `;

        document.getElementById("solo-back").onclick = () => this.render();
        if (!submitted) {
          document.querySelectorAll("[data-sq]").forEach((b) => {
            b.onclick = () => {
              ans[b.dataset.sq] = Number(b.dataset.so);
              const list = b.closest(".option-list");
              if (list) list.querySelectorAll(".option-btn").forEach((o) => o.classList.remove("selected"));
              b.classList.add("selected");
            };
          });
          document.getElementById("solo-submit").onclick = () => renderSolo(true);
        }
      };
      renderSolo(false);
    },

    renderPendingApproval() {
      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        <div class="card card-strong" style="max-width:480px; margin:28px auto; text-align:center;">
          <span class="pill pill-orange" style="margin-bottom:10px;">Pending Host Approval</span>
          <h2 class="card-title">${escapeHtml(this.pendingReq.teamName)}</h2>
          <p class="card-subtitle">Your request has been sent to the Host on Room <strong class="mono">${escapeHtml(this.pendingReq.roomCode)}</strong>. You'll enter automatically the instant Host clicks Approve!</p>
          <div class="btn-row" style="justify-content:center; margin-top:16px;">
            <button class="btn btn-sm btn-primary" id="req-retry">${BACKEND === "supabase" ? "Check Approval Now" : "Reconnect / Resend"}</button>
            <button class="btn btn-sm" id="cancel-req">Cancel &amp; Go Back</button>
          </div>
        </div>
      `;
      this.bindDisconnectBanner();
      document.getElementById("req-retry").onclick = () => this.manualReconnect(false);
      document.getElementById("cancel-req").onclick = () => {
        this.pendingReq = null;
        this.savePending();
        this.render();
      };
    },

    renderOfflineFallback() {
      $app.innerHTML = `
        <div class="card card-strong" style="max-width:560px; margin:16px auto;">
          <span class="pill pill-orange" style="margin-bottom:10px;">Offline Safety Backup</span>
          <h2 class="card-title">Your Answers Are Saved!</h2>
          <p class="card-subtitle">${BACKEND === "supabase" ? "Signal blipped while submitting. We are auto-retrying Supabase in the background — or copy this backup Sync Code to hand to the Host right now:" : "Mobile signal dropped while submitting, so we generated a backup Score Sync Code. Copy or show this to the Host to sync your exact score in 2 seconds:"}</p>
          <textarea readonly id="off-code-box" class="mono" style="margin:12px 0; font-size:0.76rem; min-height:86px;">${escapeHtml(this.offlineCode)}</textarea>
          <div class="btn-row">
            <button class="btn btn-primary" id="copy-off-code">Copy Sync Code</button>
            ${BACKEND === "supabase" ? `<button class="btn btn-green" id="retry-off-sb">Retry Auto-Sync</button>` : ""}
            <button class="btn" id="done-off-code">Host Imported It → Back to Lobby</button>
          </div>
        </div>
      `;
      document.getElementById("copy-off-code").onclick = () => copyTextToClipboard(this.offlineCode, "Backup Sync Code copied!");
      const retrySb = document.getElementById("retry-off-sb");
      if (retrySb) retrySb.onclick = () => this.flushPlayerQueue(true);
      document.getElementById("done-off-code").onclick = () => {
        this.offlineCode = null;
        this.render();
      };
    },

    renderLeaderboardBlock() {
      const lb = this.state && this.state.leaderboard;
      if (!lb) return "";
      const rows = lb.map((t, i) => `
        <tr style="${t.teamId === this.session.teamId ? "background:#eff6ff; font-weight:800;" : ""}">
          <td>#${i + 1}</td>
          <td>${escapeHtml(t.teamName)} <span class="mono" style="font-size:0.74rem; color:#64748b;">(${t.teamId})</span>${(t.badges || []).slice(0, 2).filter((b) => b.id !== "builder").map((b) => `<span class="badge-mini" style="background:${b.color};">${escapeHtml(b.title)}</span>`).join("")}</td>
          <td>${t.r1 ?? "—"}</td>
          <td>${t.r2 ?? "—"}</td>
          <td>${t.r3 ?? "—"}</td>
          <td>${t.eligibleR4 ? (t.r4 ?? "—") : "Obs"}</td>
          <td><strong>${t.total}</strong></td>
        </tr>
      `).join("");
      return `
        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">Live Leaderboard</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Team</th><th>R1</th><th>R2</th><th>R3</th><th>R4</th><th>Total</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;
    },

    renderJourneyStepper() {
      const order = (this.state && this.state.roundOrder) || ["round1", "round2", "round3", "round4"];
      const done = new Set((this.state && this.state.completedRounds) || []);
      const rs = (this.state && this.state.roundSettings) || {};
      const nextId = this.state && this.state.nextBrief ? this.state.nextBrief.roundId : null;
      const labels = {
        round1: "R1 · Foundations",
        round2: "R2 · Cases",
        round3: "R3 · Architect",
        round4: "R4 · Finale"
      };
      return `
        <div class="journey-stepper">
          ${order.map((rId) => {
            const skipped = rs[rId] && rs[rId].enabled === false;
            const isDone = done.has(rId);
            const isCur = !skipped && !isDone && rId === nextId;
            const cls = skipped ? "skipped" : isDone ? "done" : isCur ? "current" : "";
            const tag = skipped ? "Skipped" : isDone ? "✓ Done" : isCur ? "Up Next" : "Upcoming";
            return `
              <div class="step-item ${cls}">
                <div style="font-weight:800;">${escapeHtml(labels[rId] || rId)}</div>
                <div style="font-size:0.72rem; margin-top:2px;">${tag}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    },

    renderLobby() {
      const t = this.state.team;
      const brief = this.state.nextBrief;

      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        <div class="card card-strong">
          <div class="card-header">
            <div>
              <span class="event-badge">Waiting Lobby · Cached &amp; Ready</span>
              <h2 class="card-title">${escapeHtml(t.teamName)}</h2>
              <p class="card-subtitle">Logged in as: <strong>${escapeHtml(this.session.memberName)}</strong>${normalizeName(this.session.memberName) === normalizeName(t.members[0]) ? ' <span class="pill pill-orange" style="padding:2px 8px; font-size:0.68rem;">👑 Leader</span>' : ""} · ${t.size} Members (👑 ${escapeHtml(t.members[0] || "Leader")}${t.members.length > 1 ? ", " + escapeHtml(t.members.slice(1).join(", ")) : ""})</p>
            </div>
            <button class="btn ${t.ready ? "btn-green" : "btn-primary"}" id="pl-ready-btn">
              ${t.ready ? "✓ Team Ready!" : "Tap When Ready"}
            </button>
          </div>

          <div class="team-pass">
            <div>
              <div style="font-size:0.7rem; font-weight:800; text-transform:uppercase; color:#525866;">Team Entry Pass · Share with Teammates to Log In</div>
              <div class="mono" style="font-size:0.92rem; font-weight:800; margin-top:2px;">
                Room: ${escapeHtml(this.session.roomCode)} · Code: ${escapeHtml(t.teamId)} · PIN: ${escapeHtml(this.session.pin)}
              </div>
            </div>
            <button class="btn btn-sm btn-primary" id="copy-team-pass" type="button">Copy ID &amp; PIN</button>
          </div>

          ${this.renderJourneyStepper()}

          <div class="grid-4" style="margin-top:12px;">
            <div class="stat-box"><div class="stat-label">Round 1</div><div class="stat-value">${t.scores.round1 ?? "—"}</div></div>
            <div class="stat-box"><div class="stat-label">Round 2</div><div class="stat-value">${t.scores.round2 ?? "—"}</div></div>
            <div class="stat-box"><div class="stat-label">Round 3</div><div class="stat-value">${t.scores.round3 ?? "—"}</div></div>
            <div class="stat-box"><div class="stat-label">Round 4</div><div class="stat-value">${t.scores.round4 ?? "—"}</div></div>
          </div>
        </div>

        ${brief ? `
          <div class="card">
            <span class="pill pill-blue" style="margin-bottom:8px;">${brief.roundId === "done" ? "Session Status" : "Up Next"}</span>
            <h3 class="card-title">${escapeHtml(brief.title)}</h3>
            <p class="card-subtitle">${escapeHtml(brief.description)}</p>
            <div class="alert alert-info" style="margin-top:10px;"><strong>Format:</strong> ${escapeHtml(brief.timing)}</div>
            <ul style="margin:8px 0 0 18px; padding:0; font-size:0.88rem; line-height:1.55;">
              ${brief.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
            </ul>
          </div>
        ` : ""}

        ${this.renderLeaderboardBlock()}

        <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <span style="font-size:0.82rem; color:#525866;">New to AWS or Cloud terms? Check the <strong>Cloud Glossary</strong> while waiting!</span>
          <div class="btn-row">
            <button class="btn btn-sm btn-blue" id="lob-glossary">Open Cloud Glossary</button>
            <button class="btn btn-sm" id="lob-reconnect">${BACKEND === "supabase" ? "Refresh Sync" : "Reconnect"}</button>
            <button class="btn btn-sm" id="lob-signout">Sign Out &amp; Clear Cache</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();
      document.getElementById("copy-team-pass").onclick = () => {
        hapticTick(12);
        copyTextToClipboard(
          `Cloud Arena Team Pass (${t.teamName})\nRoom: ${this.session.roomCode}\nTeam ID: ${t.teamId}\nPIN: ${this.session.pin}`,
          "Team Pass copied! Paste in your team WhatsApp chat."
        );
      };
      document.getElementById("pl-ready-btn").onclick = async () => {
        hapticTick(10);
        const nextReady = !t.ready;
        if (BACKEND === "supabase") {
          try {
            await SB.patchTeamByTeamId(this.session.roomCode, this.session.teamId, { ready: nextReady, last_seen: new Date().toISOString() });
            this.pollSupabase();
          } catch (err) {
            showToast("Offline — retry in a moment.");
          }
          return;
        }
        if (!this.send({ type: "SET_READY", ready: nextReady })) {
          showToast("Offline — tap Reconnect first.");
        }
      };
      document.getElementById("lob-glossary").onclick = openGlossaryModal;
      document.getElementById("lob-reconnect").onclick = () => this.manualReconnect(false);
      document.getElementById("lob-signout").onclick = () => {
        if (confirm("Sign out and clear local cache on this device?")) this.fullSignOutAndWipe();
      };
    },

    renderBreakScreen() {
      const rem = this.state.breakEndsAt ? Math.max(0, Math.ceil((this.state.breakEndsAt - Date.now()) / 1000)) : 0;
      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        <div class="card card-strong" style="text-align:center; padding:32px 20px;">
          <span class="pill pill-orange" style="margin-bottom:10px;">Break Time</span>
          <h2 class="card-title">Take a Quick Breather!</h2>
          <p class="card-subtitle" style="max-width:520px; margin:8px auto 16px;">${escapeHtml(this.state.breakMessage)}</p>
          <div class="timer-clock mono" id="player-break-clock" style="display:inline-block; font-size:2rem; padding:8px 20px;">${formatTime(rem)}</div>
          <div style="margin-top:18px;">
            <button class="btn btn-blue" id="brk-glossary">Read Cloud Glossary</button>
          </div>
        </div>
        ${this.renderLeaderboardBlock()}
      `;
      this.bindDisconnectBanner();
      document.getElementById("brk-glossary").onclick = openGlossaryModal;
    },

    renderDebriefScreen() {
      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        <div class="card card-strong">
          <span class="pill pill-purple" style="margin-bottom:8px;">Learning Debrief</span>
          <h2 class="card-title">${escapeHtml(this.state.debriefTitle)}</h2>
          <p style="font-size:0.96rem; line-height:1.6; margin-top:10px;">${escapeHtml(this.state.debriefNotes)}</p>
          <div class="btn-row" style="margin-top:14px;">
            <button class="btn btn-blue" id="db-glossary">Open Cloud Glossary</button>
          </div>
        </div>
        ${this.renderLeaderboardBlock()}
      `;
      this.bindDisconnectBanner();
      document.getElementById("db-glossary").onclick = openGlossaryModal;
    },

    renderRoundSubmittedWait() {
      let r4TrackerHtml = "";
      if (this.state && this.state.activeRoundId === "round4" && this.state.team) {
        const claims = this.state.team.r4Claims || {};
        const doneSet = new Set(this.state.team.r4CompletedTracks || []);
        const p = this.state.roundPayload;
        const tracks = (p && (this.state.team.r4Mode === "3C" ? p.overviewTracks : p.specialistTracks))
          || this.state.r4TrackMeta || [];
        if (tracks.length) {
          r4TrackerHtml = `
            <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--border);">
              <div style="font-size:0.76rem; font-weight:800; text-transform:uppercase; color:var(--ink-muted); text-align:left;">Live Team Progress (Round 4 Roles)</div>
              <div class="tracker-list">
                ${tracks.map((tr) => {
                  const owner = claims[tr.id];
                  const isDone = doneSet.has(tr.id);
                  const status = isDone
                    ? `<span class="pill pill-green">✓ Submitted (${escapeHtml(owner || "Done")})</span>`
                    : owner
                      ? `<span class="pill pill-orange">⏳ In Progress (${escapeHtml(owner)})</span>`
                      : `<span class="pill">○ Unclaimed</span>`;
                  return `<div class="tracker-row"><strong>${escapeHtml(tr.name)}</strong>${status}</div>`;
                }).join("")}
              </div>
            </div>
          `;
        }
      }

      // 2-Minute Post-Submit Review Window (Right vs Wrong + Download)
      let reviewHtml = "";
      if (this.activeReview && Date.now() < this.activeReview.expiresAt) {
        const rev = this.activeReview;
        const revRem = Math.max(0, Math.ceil((rev.expiresAt - Date.now()) / 1000));
        const rightCount = rev.items.filter((x) => x.isCorrect).length;
        reviewHtml = `
          <div class="card card-strong" style="text-align:left;">
            <div class="card-header">
              <div>
                <span class="pill pill-blue" style="margin-bottom:6px;">2-Minute Answer Review</span>
                <h3 class="card-title">${escapeHtml(rev.title)} · ${rightCount}/${rev.items.length} Right</h3>
                <p class="card-subtitle">Check what you got right &amp; wrong before this review window closes automatically.</p>
              </div>
              <div class="btn-row">
                <span class="timer-clock mono" id="review-window-clock" style="font-size:1.1rem;">${formatTime(revRem)}</span>
                <button class="btn btn-sm btn-primary" id="btn-download-review" type="button">Download Review</button>
              </div>
            </div>
            ${rev.items.map((it) => `
              <div class="review-item ${it.isCorrect ? "right" : it.skipped ? "skipped" : "wrong"}">
                <div class="q-meta" style="margin-bottom:4px;">
                  <strong>${escapeHtml(it.num)} · ${escapeHtml(it.topic)}</strong>
                  <span class="pill ${it.isCorrect ? "pill-green" : it.skipped ? "" : it.outcome === "void" ? "pill-orange" : "pill-red"}">
                    ${it.isCorrect ? "✓ Right" : it.skipped ? "Skipped" : it.outcome === "void" ? "🛡️ Wrong (Void)" : "✗ Wrong"}
                  </span>
                </div>
                <div style="font-size:0.86rem; font-weight:700; margin-bottom:6px;">${escapeHtml(it.question)}</div>
                <div style="font-size:0.82rem; color:#334155;"><strong>Your Answer:</strong> ${escapeHtml(it.yourOption)}</div>
                ${!it.isCorrect ? `<div style="font-size:0.82rem; color:#15803d; margin-top:2px;"><strong>Correct Answer:</strong> ${escapeHtml(it.correctOption)}</div>` : ""}
                <div style="font-size:0.79rem; color:var(--ink-muted); margin-top:5px;">💡 ${escapeHtml(it.takeaway)}</div>
              </div>
            `).join("")}
          </div>
        `;
      }

      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        <div class="card card-strong" id="submitted-wait-card" style="text-align:center; padding:26px 20px;">
          <span class="pill pill-green" style="margin-bottom:10px;">✓ Locked In &amp; Cache Cleared</span>
          <h2 class="card-title">Submission Recorded!</h2>
          <p class="card-subtitle" style="max-width:480px; margin:6px auto;">Raw round questions have been cleared from your device cache. Hang tight while other teams wrap up or Host moves to the next stage.</p>
          ${r4TrackerHtml}
          <div class="btn-row" style="justify-content:center; margin-top:16px;">
            <button class="btn btn-sm btn-blue" id="wait-glossary">Review Cloud Glossary</button>
          </div>
        </div>
        ${reviewHtml}
        ${this.renderLeaderboardBlock()}
      `;
      this.bindDisconnectBanner();
      document.getElementById("wait-glossary").onclick = openGlossaryModal;
      const dlRev = document.getElementById("btn-download-review");
      if (dlRev) dlRev.onclick = () => this.downloadReviewTxt();
    },

    /* ---------- ROUND 1 (One Question at a Time · Fixed Live General Timer) ---------- */
    renderRound1() {
      const p = this.roundCache.payload;
      const ans = this.roundCache.answers || {};
      const totalQ = p.questions.length;
      const idx = Math.min(totalQ - 1, Math.max(0, this.roundCache.qIdx || 0));
      this.roundCache.qIdx = idx;
      const q = p.questions[idx];
      const answeredCount = Object.keys(ans).length;
      const rem = getLiveRemainingSec(this.state && this.state.timer);
      const pct1 = totalQ ? Math.round((answeredCount / totalQ) * 100) : 0;

      const navPills = p.questions.map((item, i) => {
        const isAns = ans[item.id] != null;
        return `<button type="button" class="q-nav-pill ${i === idx ? "active" : ""} ${isAns ? "answered" : ""}" data-r1-goto="${i}">${i + 1}</button>`;
      }).join("");

      $app.innerHTML = `
        <div id="r1-workspace">
          ${this.disconnectBannerHtml()}
          <div class="timer-banner sticky-round">
            <div style="flex:1; min-width:200px;">
              <div style="font-weight:900; font-size:1rem;">${escapeHtml(p.title)} <span class="pill pill-orange ${this.state.timer.paused ? "" : "hidden"}" id="player-pause-pill">PAUSED</span></div>
              <div style="font-size:0.78rem; color:var(--ink-muted);">Zero Negative Marking · Answered <strong id="r1-answered-top">${answeredCount}/${totalQ}</strong></div>
              <div class="progress-track"><div class="progress-fill" id="r1-progress-fill" style="width:${pct1}%"></div></div>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm" id="r1-jump-unanswered" type="button">Unanswered</button>
              <span class="timer-clock mono ${rem <= 60 && this.state.timer.running ? "urgent" : ""}" id="player-clock">${formatTime(rem)}</span>
            </div>
          </div>

          <div class="q-nav-strip">${navPills}</div>

          <div class="q-card card-strong" id="r1-card-${q.id}">
            <div class="q-meta">
              <span class="pill pill-dark">Question ${idx + 1} of ${totalQ}</span>
              <span class="pill pill-blue">${escapeHtml(q.topic)} · +${p.pointsPerQ} pts</span>
            </div>
            <div style="font-weight:800; font-size:1.02rem; line-height:1.5; margin-bottom:12px;">${escapeHtml(q.question)}</div>
            <div class="option-list">
              ${q.options.map((opt, oi) => `
                <button type="button" class="option-btn ${Number(ans[q.id]) === oi ? "selected" : ""}" data-r1-q="${q.id}" data-r1-opt="${oi}">
                  <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `).join("")}
            </div>

            <div class="q-pager">
              <button class="btn" id="r1-prev-btn" type="button" ${idx === 0 ? "disabled" : ""}>← Previous</button>
              ${idx < totalQ - 1
                ? `<button class="btn btn-primary" id="r1-next-btn" type="button">Next Question →</button>`
                : `<button class="btn btn-green" id="submit-r1-btn" type="button">Submit Round 1 (${answeredCount}/${totalQ}) ✓</button>`}
            </div>
          </div>

          <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <span style="font-size:0.84rem; color:var(--ink-muted);">Answered <strong id="r1-answered-bottom">${answeredCount} of ${totalQ}</strong> · No negative marking!</span>
            <button class="btn btn-sm btn-primary" id="submit-r1-anytime" type="button">Finish &amp; Submit Round 1</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();

      document.querySelectorAll("[data-r1-goto]").forEach((b) => {
        b.onclick = () => {
          this.roundCache.qIdx = Number(b.dataset.r1Goto);
          this.saveRoundCache();
          this.renderRound1();
        };
      });

      document.getElementById("r1-jump-unanswered").onclick = () => {
        if (!this.roundCache) return;
        const nextI = p.questions.findIndex((item) => this.roundCache.answers[item.id] == null);
        if (nextI < 0) return showToast("All questions answered — ready to submit!");
        this.roundCache.qIdx = nextI;
        this.saveRoundCache();
        this.renderRound1();
      };

      const prevBtn = document.getElementById("r1-prev-btn");
      if (prevBtn) prevBtn.onclick = () => {
        if (idx > 0) { this.roundCache.qIdx = idx - 1; this.saveRoundCache(); this.renderRound1(); }
      };
      const nextBtn = document.getElementById("r1-next-btn");
      if (nextBtn) nextBtn.onclick = () => {
        if (idx < totalQ - 1) { this.roundCache.qIdx = idx + 1; this.saveRoundCache(); this.renderRound1(); }
      };

      document.querySelectorAll("[data-r1-q]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache) return;
          hapticTick(10);
          this.roundCache.answers[btn.dataset.r1Q] = Number(btn.dataset.r1Opt);
          this.saveRoundCache();
          const list = btn.closest(".option-list");
          if (list) list.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          const c = Object.keys(this.roundCache.answers).length;
          const topEl = document.getElementById("r1-answered-top");
          const botEl = document.getElementById("r1-answered-bottom");
          const fillEl = document.getElementById("r1-progress-fill");
          const navEl = document.querySelector(`[data-r1-goto="${idx}"]`);
          const finBtn = document.getElementById("submit-r1-btn");
          if (topEl) topEl.textContent = `${c}/${totalQ}`;
          if (botEl) botEl.textContent = `${c} of ${totalQ}`;
          if (fillEl) fillEl.style.width = `${Math.round((c / totalQ) * 100)}%`;
          if (navEl) navEl.classList.add("answered");
          if (finBtn) finBtn.textContent = `Submit Round 1 (${c}/${totalQ}) ✓`;
        };
      });

      const subMain = document.getElementById("submit-r1-btn");
      if (subMain) subMain.onclick = () => this.submitRound1(false);
      document.getElementById("submit-r1-anytime").onclick = () => this.submitRound1(false);
    },

    /* ---------- ROUND 2 ---------- */
    computeR2LocalTally() {
      const p = this.roundCache.payload;
      const decs = this.roundCache.r2Decisions || {};
      const pts = Number(p.pointsPerQ) || 20;
      const halfCut = Math.round(pts / 2);
      let mistakes = 0, lockedCount = 0, liveScore = 0;
      p.questions.forEach((c) => {
        const d = decs[c.id];
        if (!d) return;
        lockedCount++;
        if (d.skipped) return;
        if (d.outcome === "correct") liveScore += pts;
        else if (d.outcome === "void") mistakes++;
        else if (d.outcome === "penalty") { mistakes++; liveScore -= halfCut; }
      });
      return { mistakes, lockedCount, liveScore, pts, halfCut };
    },

    r2LockedCardHtml(c, d, pts, halfCut) {
      let badge = `<span class="pill">Skipped · 0 pts</span>`;
      if (!d.skipped) {
        if (d.outcome === "correct") badge = `<span class="pill pill-green">✓ Correct · +${pts} pts</span>`;
        else if (d.outcome === "void") badge = `<span class="pill pill-orange">🛡️ Wrong — 1st Mistake VOID (0 cut)</span>`;
        else if (d.outcome === "penalty") badge = `<span class="pill pill-red">✗ Wrong — Half Marks Cut (-${halfCut} pts)</span>`;
        else badge = `<span class="pill pill-blue">🔒 Locked (Verifying with Host...)</span>`;
      }
      return `
        <div class="q-meta">
          <strong>${escapeHtml(c.title)}</strong>
          ${badge}
        </div>
        ${d.takeaway ? `<div class="alert alert-info" style="margin-bottom:0;"><strong>Cloud Takeaway:</strong> ${escapeHtml(d.takeaway)}</div>` : `<div class="alert" style="margin-bottom:0;">Answer locked in device cache.</div>`}
      `;
    },

    updateR2CaseInPlace(caseId) {
      if (!this.roundCache || this.roundCache.roundId !== "round2") return;
      const p = this.roundCache.payload;
      const c = p.questions.find((x) => x.id === caseId);
      const d = this.roundCache.r2Decisions[caseId];
      const tally = this.computeR2LocalTally();

      const cardEl = document.getElementById(`r2-card-${caseId}`);
      if (cardEl && c && d) {
        cardEl.classList.add("locked");
        cardEl.innerHTML = this.r2LockedCardHtml(c, d, tally.pts, tally.halfCut);
      }

      const shieldEl = document.getElementById("r2-shield-pill");
      if (shieldEl) {
        if (tally.mistakes === 0) {
          shieldEl.className = "pill pill-green";
          shieldEl.textContent = "🛡️ 1st Mistake VOID Shield: ACTIVE";
        } else {
          shieldEl.className = "pill pill-red";
          shieldEl.textContent = `⚠️ Shield Used (${tally.mistakes} mistake${tally.mistakes > 1 ? "s" : ""}) · Next Wrong = -${tally.halfCut} pts`;
        }
      }
      const lockEl = document.getElementById("r2-locked-pill");
      if (lockEl) lockEl.textContent = `Locked: ${tally.lockedCount}/${p.questions.length}`;
      const scoreEl = document.getElementById("r2-score-pill");
      if (scoreEl) scoreEl.textContent = `Live Score: ${tally.liveScore}`;
      const botEl = document.getElementById("r2-locked-bottom");
      if (botEl) botEl.textContent = `${tally.lockedCount} of ${p.questions.length}`;
      const fillEl = document.getElementById("r2-progress-fill");
      if (fillEl) fillEl.style.width = `${Math.round((tally.lockedCount / p.questions.length) * 100)}%`;
      const idx = p.questions.findIndex((x) => x.id === caseId);
      const pill = idx >= 0 ? document.querySelector(`[data-r2-goto="${idx}"]`) : null;
      if (pill && d) {
        pill.classList.remove("ok", "void", "bad", "skip", "answered");
        if (d.skipped) pill.classList.add("skip");
        else if (d.outcome === "correct") pill.classList.add("ok");
        else if (d.outcome === "void") pill.classList.add("void");
        else if (d.outcome === "penalty") pill.classList.add("bad");
        else pill.classList.add("answered");
      }
    },

    lockR2CaseAction(cid, selectedIndex, skipped) {
      hapticTick(14);
      this.roundCache.r2Decisions[cid] = { skipped: !!skipped, selectedIndex: skipped ? null : selectedIndex, outcome: skipped ? "skipped" : "pending" };
      this.saveRoundCache();
      this.updateR2CaseInPlace(cid);

      if (BACKEND === "supabase") {
        const rc = this.session.roomCode;
        const tid = this.session.teamId;
        SB.insertSubmission(rc, tid, "round2_lock", cid, this.session.memberName, { skipped: !!skipped, selectedIndex: skipped ? null : selectedIndex }, false)
          .catch(() => {
            this.submitQueue.push({
              roomCode: rc, teamId: tid, roundId: "round2_lock", subKey: cid,
              memberName: this.session.memberName, payload: { skipped: !!skipped, selectedIndex: skipped ? null : selectedIndex }
            });
            this.saveSubmitQueue();
          });
      } else {
        this.send({ type: "LOCK_R2_CASE", caseId: cid, selectedIndex: skipped ? null : selectedIndex, skipped: !!skipped });
      }
    },

    renderRound2() {
      const p = this.roundCache.payload;
      const decs = this.roundCache.r2Decisions || {};
      const totalC = p.questions.length;
      const idx = Math.min(totalC - 1, Math.max(0, this.roundCache.qIdx || 0));
      this.roundCache.qIdx = idx;
      const c = p.questions[idx];
      const d = decs[c.id];
      const draftSel = this.roundCache.answers[c.id];
      const rem = getLiveRemainingSec(this.state && this.state.timer);
      const tally = this.computeR2LocalTally();
      const isPerCase = p.timerMode === "per_case";

      // Start dedicated per-case countdown the first time this case is opened
      let remCase = (Number(p.minutesPerCase) || 3) * 60;
      if (isPerCase && !d) {
        this.roundCache.r2CaseEndsAt = this.roundCache.r2CaseEndsAt || {};
        if (!this.roundCache.r2CaseEndsAt[c.id]) {
          this.roundCache.r2CaseEndsAt[c.id] = Date.now() + remCase * 1000;
          this.saveRoundCache();
        }
        remCase = Math.max(0, Math.ceil((this.roundCache.r2CaseEndsAt[c.id] - Date.now()) / 1000));
      }

      const navPills = p.questions.map((item, i) => {
        const dec = decs[item.id];
        let st = "";
        if (dec) {
          if (dec.skipped) st = "skip";
          else if (dec.outcome === "correct") st = "ok";
          else if (dec.outcome === "void") st = "void";
          else if (dec.outcome === "penalty") st = "bad";
          else st = "answered";
        }
        return `<button type="button" class="q-nav-pill ${i === idx ? "active" : ""} ${st}" data-r2-goto="${i}">C${i + 1}</button>`;
      }).join("");

      const cardBodyHtml = d
        ? `<div class="q-card locked card-strong" id="r2-card-${c.id}">${this.r2LockedCardHtml(c, d, tally.pts, tally.halfCut)}</div>`
        : `
          <div class="q-card card-strong" id="r2-card-${c.id}">
            <div class="q-meta">
              <span class="pill pill-dark">Case ${idx + 1} of ${totalC}</span>
              <div class="btn-row">
                <span class="pill pill-purple">${escapeHtml(c.topic)} · +${tally.pts} pts</span>
                ${isPerCase ? `<span class="pill pill-orange mono" id="r2-case-clock">${formatTime(remCase)}</span>` : ""}
              </div>
            </div>
            <h3 style="margin:0 0 6px; font-size:1.05rem;">${escapeHtml(c.title)}</h3>
            <div class="scenario-box">${escapeHtml(c.scenario)}</div>
            <div style="font-weight:800; font-size:0.96rem; line-height:1.45;">${escapeHtml(c.question)}</div>
            <div class="option-list">
              ${c.options.map((opt, oi) => `
                <button type="button" class="option-btn ${Number(draftSel) === oi ? "selected" : ""}" data-r2-c="${c.id}" data-r2-opt="${oi}">
                  <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `).join("")}
            </div>
            <div class="btn-row" style="margin-top:14px;">
              <button class="btn btn-primary" data-r2-lock="${c.id}" ${draftSel == null ? "disabled" : ""}>Confirm &amp; Lock Answer</button>
              <button class="btn btn-sm" data-r2-skip="${c.id}">Skip Case (0 pts · Keeps Shield)</button>
            </div>
          </div>
        `;

      $app.innerHTML = `
        <div id="r2-workspace">
          ${this.disconnectBannerHtml()}
          <div class="timer-banner sticky-round">
            <div style="flex:1; min-width:210px;">
              <div style="font-weight:900; font-size:1rem;">${escapeHtml(p.title)} <span class="pill pill-orange ${this.state.timer.paused ? "" : "hidden"}" id="player-pause-pill">PAUSED</span></div>
              <div class="btn-row" style="margin-top:4px;">
                <span class="pill ${tally.mistakes === 0 ? "pill-green" : "pill-red"}" id="r2-shield-pill">
                  ${tally.mistakes === 0 ? "🛡️ 1st Mistake VOID Shield: ACTIVE" : `⚠️ Shield Used (${tally.mistakes} mistake${tally.mistakes > 1 ? "s" : ""}) · Next Wrong = -${tally.halfCut} pts`}
                </span>
                <span class="pill" id="r2-locked-pill">Locked: ${tally.lockedCount}/${totalC}</span>
                <span class="pill pill-blue" id="r2-score-pill">Live Score: ${tally.liveScore}</span>
              </div>
              <div class="progress-track"><div class="progress-fill" id="r2-progress-fill" style="width:${totalC ? Math.round((tally.lockedCount / totalC) * 100) : 0}%"></div></div>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm" id="r2-jump-open" type="button">Next Open</button>
              <span class="timer-clock mono ${rem <= 60 && this.state.timer.running ? "urgent" : ""}" id="player-clock">${formatTime(rem)}</span>
            </div>
          </div>

          <div class="q-nav-strip">${navPills}</div>

          ${cardBodyHtml}

          <div class="q-pager" style="margin-bottom:14px;">
            <button class="btn" id="r2-prev-btn" type="button" ${idx === 0 ? "disabled" : ""}>← Previous Case</button>
            ${idx < totalC - 1
              ? `<button class="btn btn-primary" id="r2-next-btn" type="button">Next Case →</button>`
              : `<button class="btn btn-green" id="submit-r2-btn" type="button">Finish &amp; Submit Round 2 ✓</button>`}
          </div>

          <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <span style="font-size:0.84rem; color:var(--ink-muted);">Locked <strong id="r2-locked-bottom">${tally.lockedCount} of ${totalC}</strong> cases · ${isPerCase ? `Per-Case Timer (${p.minutesPerCase}m each)` : "General Shared Timer"}</span>
            <button class="btn btn-sm btn-primary" id="submit-r2-anytime" type="button">Submit Round 2 Now</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();

      document.querySelectorAll("[data-r2-goto]").forEach((b) => {
        b.onclick = () => {
          this.roundCache.qIdx = Number(b.dataset.r2Goto);
          this.saveRoundCache();
          this.renderRound2();
        };
      });

      document.getElementById("r2-jump-open").onclick = () => {
        if (!this.roundCache) return;
        const nextI = p.questions.findIndex((item) => !this.roundCache.r2Decisions[item.id]);
        if (nextI < 0) return showToast("All cases locked — ready to submit Round 2!");
        this.roundCache.qIdx = nextI;
        this.saveRoundCache();
        this.renderRound2();
      };

      const prevBtn = document.getElementById("r2-prev-btn");
      if (prevBtn) prevBtn.onclick = () => {
        if (idx > 0) { this.roundCache.qIdx = idx - 1; this.saveRoundCache(); this.renderRound2(); }
      };
      const nextBtn = document.getElementById("r2-next-btn");
      if (nextBtn) nextBtn.onclick = () => {
        if (idx < totalC - 1) { this.roundCache.qIdx = idx + 1; this.saveRoundCache(); this.renderRound2(); }
      };

      document.querySelectorAll("[data-r2-c]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache) return;
          hapticTick(10);
          const cid = btn.dataset.r2C;
          this.roundCache.answers[cid] = Number(btn.dataset.r2Opt);
          this.saveRoundCache();
          const list = btn.closest(".option-list");
          if (list) list.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          const lockBtn = document.querySelector(`[data-r2-lock="${cid}"]`);
          if (lockBtn) lockBtn.disabled = false;
        };
      });

      document.querySelectorAll("[data-r2-lock]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache || this.roundCache.roundId !== "round2") return;
          const cid = btn.dataset.r2Lock;
          const targetC = p.questions.find((x) => x.id === cid);
          const sel = this.roundCache.answers[cid];
          if (!targetC || sel == null) return;

          const cur = this.computeR2LocalTally();
          const warnText = cur.mistakes === 0
            ? `If wrong, this uses your <strong>1st Mistake VOID Shield</strong> (0 marks deducted).`
            : `Your Void Shield is already used! If wrong, <strong>-${cur.halfCut} marks (50%)</strong> will be cut.`;

          openModal(`
            <h3 class="card-title">Confirm &amp; Lock ${escapeHtml(targetC.title)}?</h3>
            <p class="card-subtitle" style="margin-top:6px;">Once locked, you cannot change this answer.</p>
            <div class="alert alert-info" style="margin-top:12px;">
              <strong>Your Selection (${String.fromCharCode(65 + sel)}):</strong><br>
              ${escapeHtml(targetC.options[sel])}
            </div>
            <div class="alert ${cur.mistakes === 0 ? "alert-warn" : "alert-danger"}">${warnText}</div>
            <div class="btn-row">
              <button class="btn btn-primary" id="r2-confirm-yes">Yes, Lock This Answer</button>
              <button class="btn" id="r2-confirm-no">Go Back</button>
            </div>
          `);
          document.getElementById("r2-confirm-no").onclick = closeModal;
          document.getElementById("r2-confirm-yes").onclick = () => {
            if (!this.roundCache || this.roundCache.roundId !== "round2") {
              closeModal();
              return;
            }
            closeModal();
            this.lockR2CaseAction(cid, sel, false);
          };
        };
      });

      document.querySelectorAll("[data-r2-skip]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache || this.roundCache.roundId !== "round2") return;
          const cid = btn.dataset.r2Skip;
          if (!confirm("Skip this case? You get 0 pts and it will NOT count as a mistake.")) return;
          this.lockR2CaseAction(cid, null, true);
        };
      });

      const subBtn = document.getElementById("submit-r2-btn");
      if (subBtn) subBtn.onclick = () => this.submitRound2(false);
      document.getElementById("submit-r2-anytime").onclick = () => this.submitRound2(false);
    },

    /* ---------- ROUND 3 (Debounced 300ms localStorage Save!) ---------- */
    renderRound3() {
      const p = this.roundCache.payload;
      const q = p.question;
      const rem = getLiveRemainingSec(this.state && this.state.timer);

      $app.innerHTML = `
        <div id="r3-workspace">
          ${this.disconnectBannerHtml()}
          <div class="timer-banner">
            <div>
              <div style="font-weight:900; font-size:1rem;">${escapeHtml(p.title)} · Prompt ${p.promptIndex + 1}/${p.totalPrompts} <span class="pill pill-orange ${this.state.timer.paused ? "" : "hidden"}" id="player-pause-pill">PAUSED</span></div>
              <div style="font-size:0.78rem; color:#525866;">Dedicated Timer · Best ${p.bestOf} of ${p.totalPrompts} count · Max ${p.pointsPerQ} pts</div>
            </div>
            <span class="timer-clock mono" id="player-clock">${formatTime(rem)}</span>
          </div>

          <div class="card card-strong">
            <div class="q-meta">
              <span class="pill pill-blue">${escapeHtml(q.topic)}</span>
              <span class="pill">Short Answer</span>
            </div>
            <h3 class="card-title">${escapeHtml(q.title)}</h3>
            <div class="scenario-box">${escapeHtml(q.scenario)}</div>
            <div style="font-weight:800; margin-bottom:10px;">${escapeHtml(q.prompt)}</div>

            <div class="field">
              <label>Your Cloud Solution (1–3 crisp lines — explain which services &amp; WHY)</label>
              <textarea id="r3-answer-input" placeholder="e.g. Move static files to S3 + CloudFront CDN so the origin server isn't overloaded, and add a Load Balancer with Auto Scaling...">${escapeHtml(this.roundCache.r3Text || "")}</textarea>
            </div>
            <button class="btn btn-primary btn-block" id="submit-r3-btn">Confirm &amp; Submit Prompt ${p.promptIndex + 1}</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();
      const ta = document.getElementById("r3-answer-input");
      ta.oninput = () => {
        if (!this.roundCache) return;
        this.roundCache.r3Text = ta.value;
        // FIX: Debounced localStorage write (300ms) for zero typing stutter on budget phones
        if (this.r3SaveTimer) clearTimeout(this.r3SaveTimer);
        this.r3SaveTimer = setTimeout(() => {
          this.r3SaveTimer = null;
          this.saveRoundCache();
        }, 300);
      };
      document.getElementById("submit-r3-btn").onclick = () => this.submitRound3Prompt(false);
    },

    /* ---------- ROUND 4 ---------- */
    renderRound4() {
      const p = this.roundCache.payload;
      const t = this.state.team;
      const observerBanner = !t.eligibleR4
        ? `<div class="alert alert-warn"><strong>Observer &amp; Learning Mode:</strong> Your team is below the competitive Finale cutoff, so you are playing unranked for pure cloud learning &amp; your final Report Card!</div>`
        : "";

      if (t.size === 3 && !t.r4Mode) {
        $app.innerHTML = `
          ${this.disconnectBannerHtml()}
          ${observerBanner}
          <div class="card card-strong">
            <span class="event-badge">${escapeHtml(p.storyTitle)}</span>
            <h2 class="card-title">3-Member Team: Choose Your Finale Mode</h2>
            <p class="card-subtitle" style="margin-top:6px;">${escapeHtml(p.storyBrief)}</p>
            <div class="grid-2" style="margin-top:16px;">
              <div class="track-card">
                <div>
                  <div class="track-bar" style="background:var(--blue);"></div>
                  <h3 class="card-title">Mode 3B · Pick 3 of 4 Specialist Tracks</h3>
                  <p class="card-subtitle">Each teammate picks 1 unique specialist track out of 4 (3 Qs each). Your team score is automatically normalized to the exact same <strong>${p.maxPoints}-pt</strong> cap!</p>
                </div>
                <button class="btn btn-blue btn-block" id="pick-3b">Choose Mode 3B</button>
              </div>
              <div class="track-card">
                <div>
                  <div class="track-bar" style="background:var(--purple);"></div>
                  <h3 class="card-title">Mode 3C · 3 Combined Overview Tracks</h3>
                  <p class="card-subtitle">All 3 teammates take broader combined crisis roles (4 Qs each = 12 Qs total) covering Speed &amp; Scale, Data &amp; Security, and Cost &amp; Reliability.</p>
                </div>
                <button class="btn btn-primary btn-block" id="pick-3c">Choose Mode 3C</button>
              </div>
            </div>
          </div>
        `;
        this.bindDisconnectBanner();
        const chooseMode = async (m) => {
          if (BACKEND === "supabase") {
            try {
              await SB.patchTeamByTeamId(this.session.roomCode, this.session.teamId, { r4_mode: m });
              this.pollSupabase();
            } catch (err) { showToast("Offline — retry in a moment."); }
          } else {
            this.send({ type: "SET_R4_MODE", mode: m });
          }
        };
        document.getElementById("pick-3b").onclick = () => chooseMode("3B");
        document.getElementById("pick-3c").onclick = () => chooseMode("3C");
        return;
      }

      const mode = t.r4Mode || (t.size === 4 ? "4S" : "3B");
      const tracks = mode === "3C" ? p.overviewTracks : p.specialistTracks;

      const activeTrackId = this.roundCache.r4ActiveTrackId;
      if (activeTrackId) {
        const track = tracks.find((tr) => tr.id === activeTrackId);
        if (track) {
          const ans = this.roundCache.answers || {};
          const totalT = track.questions.length;
          const qIdx = Math.min(totalT - 1, Math.max(0, this.roundCache.r4QIdx || 0));
          this.roundCache.r4QIdx = qIdx;
          const q = track.questions[qIdx];
          const answeredT = track.questions.filter((item) => ans[item.id] != null).length;
          const rem4 = this.roundCache.r4TrackEndsAt
            ? Math.max(0, Math.ceil((this.roundCache.r4TrackEndsAt - Date.now()) / 1000))
            : p.minutesPerTrack * 60;

          const navPills4 = track.questions.map((item, i) => `
            <button type="button" class="q-nav-pill ${i === qIdx ? "active" : ""} ${ans[item.id] != null ? "answered" : ""}" data-r4-goto="${i}">T${i + 1}</button>
          `).join("");

          $app.innerHTML = `
            <div id="r4-workspace-active">
              ${this.disconnectBannerHtml()}
              ${observerBanner}
              <div class="timer-banner sticky-round">
                <div>
                  <div style="font-size:0.74rem; font-weight:800; color:${track.color}; text-transform:uppercase;">NO TALKING · PRIVATE ROLE (${escapeHtml(this.session.memberName)})</div>
                  <div style="font-weight:900; font-size:1.05rem;">${escapeHtml(track.name)} · ${escapeHtml(track.pillar)}</div>
                </div>
                <span class="timer-clock mono ${rem4 <= 60 ? "urgent" : ""}" id="r4-track-clock">${formatTime(rem4)}</span>
              </div>

              <details class="card" style="border-left:5px solid ${track.color}; padding:14px 16px;" ${qIdx === 0 ? "open" : ""}>
                <summary style="font-weight:800; font-size:0.86rem; cursor:pointer;">30-Second Role Primer (Tap to show/hide)</summary>
                <ul style="margin:8px 0 0 18px; padding:0; font-size:0.85rem; line-height:1.5; color:#334155;">
                  ${track.primer.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
                </ul>
              </details>

              <div class="q-nav-strip">${navPills4}</div>

              <div class="q-card card-strong">
                <div class="q-meta">
                  <span class="pill pill-dark">Crisis Task ${qIdx + 1} of ${totalT}</span>
                  <span class="pill pill-blue" id="r4-ans-pill">Answered ${answeredT}/${totalT}</span>
                </div>
                <div style="font-weight:800; font-size:1rem; line-height:1.45; margin-bottom:10px;">${escapeHtml(q.question)}</div>
                <div class="option-list">
                  ${q.options.map((opt, oi) => `
                    <button type="button" class="option-btn ${Number(ans[q.id]) === oi ? "selected" : ""}" data-r4-q="${q.id}" data-r4-opt="${oi}">
                      <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                      <span>${escapeHtml(opt)}</span>
                    </button>
                  `).join("")}
                </div>

                <div class="q-pager">
                  <button class="btn" id="r4-prev-btn" type="button" ${qIdx === 0 ? "disabled" : ""}>← Previous</button>
                  ${qIdx < totalT - 1
                    ? `<button class="btn btn-primary" id="r4-next-btn" type="button">Next Task →</button>`
                    : `<button class="btn btn-green" id="submit-r4-track" type="button">Submit My Role Track ✓</button>`}
                </div>
              </div>
            </div>
          `;

          this.bindDisconnectBanner();
          document.querySelectorAll("[data-r4-goto]").forEach((b) => {
            b.onclick = () => { this.roundCache.r4QIdx = Number(b.dataset.r4Goto); this.saveRoundCache(); this.renderRound4(); };
          });
          const prev4 = document.getElementById("r4-prev-btn");
          if (prev4) prev4.onclick = () => { if (qIdx > 0) { this.roundCache.r4QIdx = qIdx - 1; this.saveRoundCache(); this.renderRound4(); } };
          const next4 = document.getElementById("r4-next-btn");
          if (next4) next4.onclick = () => { if (qIdx < totalT - 1) { this.roundCache.r4QIdx = qIdx + 1; this.saveRoundCache(); this.renderRound4(); } };

          document.querySelectorAll("[data-r4-q]").forEach((btn) => {
            btn.onclick = () => {
              if (!this.roundCache) return;
              hapticTick(10);
              this.roundCache.answers[btn.dataset.r4Q] = Number(btn.dataset.r4Opt);
              this.saveRoundCache();
              const list = btn.closest(".option-list");
              if (list) list.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
              btn.classList.add("selected");
              const c4 = track.questions.filter((item) => this.roundCache.answers[item.id] != null).length;
              const pill4 = document.getElementById("r4-ans-pill");
              const nav4 = document.querySelector(`[data-r4-goto="${qIdx}"]`);
              if (pill4) pill4.textContent = `Answered ${c4}/${totalT}`;
              if (nav4) nav4.classList.add("answered");
            };
          });
          const sub4 = document.getElementById("submit-r4-track");
          if (sub4) sub4.onclick = () => this.submitRound4Track(false);
          return;
        }
      }

      const claims = t.r4Claims || {};
      const completed = new Set(t.r4CompletedTracks || []);
      const myNorm = normalizeName(this.session.memberName);
      const myClaimedTrackId = Object.keys(claims).find((tid) => normalizeName(claims[tid]) === myNorm) || null;

      const cardsHtml = tracks.map((tr) => {
        const claimedBy = claims[tr.id];
        const isDone = completed.has(tr.id);
        const isMine = claimedBy && normalizeName(claimedBy) === myNorm;
        const blockedByMyOther = myClaimedTrackId && myClaimedTrackId !== tr.id;
        const disabled = isDone || (claimedBy && !isMine) || blockedByMyOther;

        return `
          <div class="track-card ${disabled && !isMine ? "claimed" : ""}">
            <div>
              <div class="track-bar" style="background:${tr.color};"></div>
              <h3 class="card-title" style="font-size:1rem;">${escapeHtml(tr.name)}</h3>
              <p class="card-subtitle">${escapeHtml(tr.pillar)} · ${tr.questions.length} Crisis Tasks</p>
              <div style="margin-top:8px;">
                ${isDone ? `<span class="pill pill-green">✓ Completed (${escapeHtml(claimedBy || "Done")})</span>`
                  : claimedBy ? `<span class="pill pill-orange">Claimed by ${escapeHtml(claimedBy)}</span>`
                  : `<span class="pill">Available</span>`}
              </div>
            </div>
            <button class="btn btn-sm ${isDone ? "" : "btn-primary"} btn-block" data-claim-track="${tr.id}" ${disabled ? "disabled" : ""}>
              ${isDone ? "Completed" : isMine ? "Enter My Role →" : claimedBy ? "Taken" : blockedByMyOther ? "You Already Have a Role" : "Lock This Role"}
            </button>
          </div>
        `;
      }).join("");

      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        ${observerBanner}
        <div class="card card-strong">
          <span class="event-badge">${escapeHtml(p.storyTitle)} · Mode ${escapeHtml(mode)}</span>
          <h2 class="card-title">Claim Your Private Role (No Talking!)</h2>
          <p class="card-subtitle" style="margin-top:6px;">${escapeHtml(p.storyBrief)}</p>
          <div class="alert alert-info" style="margin-top:10px;">
            Playing as: <strong>${escapeHtml(this.session.memberName)}</strong> · Dedicated track timer: <strong>${p.minutesPerTrack} min</strong> · 1 unique role per teammate.
          </div>
          <div class="grid-2" style="margin-top:12px;">
            ${cardsHtml}
          </div>
        </div>
      `;

      this.bindDisconnectBanner();
      document.querySelectorAll("[data-claim-track]").forEach((btn) => {
        btn.onclick = async () => {
          const trackId = btn.dataset.claimTrack;
          if (BACKEND === "supabase") {
            try {
              const res = await SB.claimR4Track(this.session.roomCode, this.session.teamId, trackId, this.session.memberName);
              if (!res || !res.ok) {
                return showToast((res && res.error) || "Role unavailable.");
              }
              this.handleHostMessage({ type: "TRACK_CLAIM_OK", trackId });
            } catch (err) {
              showToast("Could not lock role (check signal): " + err.message);
            }
            return;
          }
          if (!this.send({ type: "CLAIM_R4_TRACK", trackId, memberName: this.session.memberName })) {
            showToast("Offline — tap Reconnect first.");
          }
        };
      });
    },

    /* ---------- FINAL REPORT CARD + 1-TAP 4:5 BEIGE SHAREABLE PNG ---------- */
    buildFallbackReport(t) {
      const sc = t.scores || {};
      const lb = this.state && Array.isArray(this.state.leaderboard) ? this.state.leaderboard : null;
      const myIdx = lb ? lb.findIndex((x) => x.teamId === t.teamId) : -1;
      const rs = (this.state && this.state.roundSettings) || {};
      const total = (Number(sc.round1) || 0) + (Number(sc.round2) || 0) + (Number(sc.round3) || 0) + (t.eligibleR4 !== false ? (Number(sc.round4) || 0) : 0) + (Number(sc.bonus) || 0);
      return {
        rank: myIdx >= 0 ? myIdx + 1 : "-",
        totalTeams: lb ? lb.length : "-",
        scores: sc,
        maxScores: {
          round1: 12 * (Number(rs.round1 && rs.round1.pointsPerQ) || 10),
          round2: (Number(rs.round2 && rs.round2.caseCount) || 8) * (Number(rs.round2 && rs.round2.pointsPerQ) || 20),
          round3: (Number(rs.round3 && rs.round3.bestOf) || 4) * (Number(rs.round3 && rs.round3.pointsPerQ) || 20),
          round4: Number(rs.round4 && rs.round4.maxPoints) || 100
        },
        enabledRounds: {
          round1: !(rs.round1 && rs.round1.enabled === false),
          round2: !(rs.round2 && rs.round2.enabled === false),
          round3: !(rs.round3 && rs.round3.enabled === false),
          round4: !(rs.round4 && rs.round4.enabled === false)
        },
        eligibleR4: t.eligibleR4 !== false,
        total,
        badges: [{ id: "builder", title: "Cloud Builder", reason: "AWS SBG GNDU Cloud Arena Finisher", color: "#1e1914", icon: "cloud" }],
        pillars: [],
        takeaways: [
          { topic: "Elasticity", takeaway: "Auto Scaling + Load Balancers absorb sudden traffic surges without manual reboots." },
          { topic: "Security", takeaway: "Keep databases in Private Subnets, never commit cloud keys to Git, and enforce IAM Least Privilege." },
          { topic: "Cost Efficiency", takeaway: "Match spending to real demand with Serverless functions, Lifecycle archiving, and Budget Alarms." }
        ]
      };
    },

    getVisibleReportRounds(rep) {
      const maxS = rep.maxScores || { round1: 120, round2: 160, round3: 80, round4: 100 };
      const en = rep.enabledRounds || { round1: true, round2: true, round3: true, round4: true };
      const all = [
        { id: "round1", label: "R1 · Cloud Foundations", val: rep.scores.round1, max: maxS.round1, color: "#0077ff", enabled: en.round1 !== false },
        { id: "round2", label: "R2 · Case Diagnosis", val: rep.scores.round2, max: maxS.round2, color: "#9b51e0", enabled: en.round2 !== false },
        { id: "round3", label: "R3 · Cloud Architect", val: rep.scores.round3, max: maxS.round3, color: "#58cc02", enabled: en.round3 !== false },
        { id: "round4", label: "R4 · Crisis Finale", val: rep.eligibleR4 ? rep.scores.round4 : null, max: maxS.round4, color: "#ff6b00", obs: !rep.eligibleR4, enabled: en.round4 !== false }
      ];
      // Cleanly hide Round 3 (or any round) if skipped OR if Round 3 wasn't played/graded
      return all.filter((r) => {
        if (!r.enabled) return false;
        if (r.id === "round3" && r.val == null) return false;
        return true;
      });
    },

    renderReportCard() {
      const t = this.state.team;
      const rep = this.state.report || this.buildFallbackReport(t);
      const pct = (val, max) => (val == null || !max ? 0 : Math.max(0, Math.min(100, Math.round((val / max) * 100))));

      const badgesHtml = (rep.badges || []).map((b) => `
        <div class="badge-tile">
          <span class="badge-icon" style="background:${b.color};">${BADGE_SVG[b.icon] || BADGE_SVG.cloud}</span>
          <div>
            <div style="font-weight:800; font-size:0.86rem;">${escapeHtml(b.title)}</div>
            <div style="font-size:0.75rem; color:var(--ink-muted); margin-top:1px;">${escapeHtml(b.reason)}</div>
          </div>
        </div>
      `).join("");

      const visibleRounds = this.getVisibleReportRounds(rep);
      const roundBars = visibleRounds.map((r) => `
        <div class="bar-row">
          <div class="bar-row-head">
            <span>${escapeHtml(r.label)}</span>
            <span class="mono">${r.obs ? "Observer" : (r.val != null ? `${r.val} / ${r.max}` : "—")}</span>
          </div>
          <div class="bar-bg"><div class="bar-fg" style="width:${r.obs ? 0 : pct(r.val, r.max)}%; background:${r.color};"></div></div>
        </div>
      `).join("");

      const pillarBars = (rep.pillars || []).map((p) => `
        <div class="bar-row">
          <div class="bar-row-head">
            <span>${escapeHtml(p.label)}</span>
            <span class="mono">${p.pct}% (${escapeHtml(p.detail)})</span>
          </div>
          <div class="bar-bg"><div class="bar-fg" style="width:${p.pct}%; background:${p.color};"></div></div>
        </div>
      `).join("");

      $app.innerHTML = `
        <div class="card card-strong">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:14px;">
            <div>
              <span class="event-badge">Official AWS SBG GNDU · Report Card</span>
              <h2 class="card-title" style="font-size:1.45rem;">${escapeHtml(t.teamName)}</h2>
              <p class="card-subtitle">Team Code: <strong class="mono">${escapeHtml(t.teamId)}</strong> · 👑 ${escapeHtml(t.members[0] || "Leader")}${t.members.length > 1 ? ", " + escapeHtml(t.members.slice(1).join(", ")) : ""}</p>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; color:var(--ink-muted);">Final Standing</div>
              <div style="font-size:2.1rem; font-weight:900; line-height:1;">#${rep.rank} <span style="font-size:0.9rem; color:var(--ink-muted);">/ ${rep.totalTeams}</span></div>
              <span class="pill pill-blue" style="margin-top:6px;">Total: ${rep.total} pts${rep.scores.bonus ? ` (${rep.scores.bonus > 0 ? "+" : ""}${rep.scores.bonus} bonus)` : ""}</span>
            </div>
          </div>

          ${badgesHtml ? `<h3 class="card-title" style="font-size:0.95rem;">Earned Badges</h3><div class="badge-grid">${badgesHtml}</div>` : ""}

          <div class="grid-2" style="margin-bottom:16px;">
            <div class="stat-box">
              <div class="stat-label" style="margin-bottom:10px;">Round-by-Round Score</div>
              ${roundBars}
            </div>
            <div class="stat-box">
              <div class="stat-label" style="margin-bottom:10px;">Cloud Pillar Strength</div>
              ${pillarBars || '<p class="card-subtitle">Complete MCQ/case rounds to unlock pillar stats.</p>'}
            </div>
          </div>

          <div style="border-top:2px solid var(--ink); padding-top:14px;">
            <h3 class="card-title" style="font-size:1rem; margin-bottom:8px;">What Clicked Today — Your Personalized Cloud Takeaways</h3>
            ${(rep.takeaways || []).map((item) => `
              <div style="padding:9px 12px; background:#f5efe2; border-left:4px solid #0077ff; border-radius:0 8px 8px 0; margin-bottom:8px; font-size:0.88rem;">
                <strong>${escapeHtml(item.topic)}:</strong> ${escapeHtml(item.takeaway)}
              </div>
            `).join("")}
          </div>

          <div class="btn-row no-print" style="margin-top:18px; padding-top:14px; border-top:1px solid var(--border);">
            <button class="btn btn-primary" id="rc-png">Download Shareable Card (PNG)</button>
            <button class="btn btn-blue" id="rc-print">Save / Print PDF</button>
            <button class="btn" id="rc-glossary">Cloud Glossary</button>
            <button class="btn btn-danger" id="rc-signout">Sign Out &amp; Clear Cache</button>
          </div>
        </div>
      `;

      document.getElementById("rc-png").onclick = () => this.downloadReportCardPNG(t, rep);
      document.getElementById("rc-print").onclick = () => window.print();
      document.getElementById("rc-glossary").onclick = openGlossaryModal;
      document.getElementById("rc-signout").onclick = () => this.fullSignOutAndWipe();
    },

    downloadReportCardPNG(team, rep) {
      hapticTick(15);
      const W = 1080, H = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      // Warm Beige paper canvas + subtle textured grid
      ctx.fillStyle = "#f5efe4";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(120,96,68,0.07)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Main warm ivory card frame + neo-brutalist shadow
      ctx.fillStyle = "#1e1914";
      ctx.fillRect(58, 58, W - 104, H - 104);
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(46, 46, W - 104, H - 104);
      ctx.strokeStyle = "#1e1914";
      ctx.lineWidth = 5;
      ctx.strokeRect(46, 46, W - 104, H - 104);

      // AWS SBG 4-color accent bar
      const barColors = ["#9b51e0", "#58cc02", "#0077ff", "#ff6b00"];
      const segW = (W - 104) / 4;
      barColors.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(46 + i * segW, 46, segW, 18); });

      // Event Title
      ctx.fillStyle = "#1e1914";
      ctx.font = "800 26px Inter, sans-serif";
      ctx.fillText("BUZZER & BYTES: CLOUD ARENA", 86, 126);
      ctx.fillStyle = "#5e5449";
      ctx.font = "600 20px Inter, sans-serif";
      ctx.fillText("AWS Student Builder Group · Guru Nanak Dev University", 86, 158);

      // Team Name & Members
      ctx.fillStyle = "#1e1914";
      ctx.font = "900 54px Inter, sans-serif";
      ctx.fillText(String(team.teamName || "").slice(0, 26), 86, 245);
      ctx.fillStyle = "#5e5449";
      ctx.font = "600 22px Inter, sans-serif";
      ctx.fillText(`${team.teamId} · ${(team.members || []).join(", ")}`.slice(0, 62), 86, 284);

      // Rank & Total Score Banner
      ctx.fillStyle = "#1e1914";
      ctx.fillRect(86, 320, W - 184, 130);
      ctx.fillStyle = "#dfd6c7";
      ctx.font = "700 20px Inter, sans-serif";
      ctx.fillText("FINAL STANDING", 122, 362);
      ctx.fillStyle = "#fffdf8";
      ctx.font = "900 56px Inter, sans-serif";
      ctx.fillText(`#${rep.rank} / ${rep.totalTeams}`, 122, 424);
      ctx.fillStyle = "#93c5fd";
      ctx.font = "700 20px Inter, sans-serif";
      ctx.fillText("TOTAL SCORE", 640, 362);
      ctx.fillStyle = "#fffdf8";
      ctx.font = "900 56px Inter, sans-serif";
      ctx.fillText(`${rep.total} pts`, 640, 424);

      // Round Breakdown (omits skipped/ungraded Round 3 cleanly!)
      const rounds = this.getVisibleReportRounds(rep);
      ctx.fillStyle = "#1e1914";
      ctx.font = "800 22px Inter, sans-serif";
      ctx.fillText("ROUND BREAKDOWN", 86, 512);
      rounds.forEach((r, idx) => {
        const y = 550 + idx * 72;
        const ratio = r.obs || r.val == null || !r.max ? 0 : Math.max(0, Math.min(1, r.val / r.max));
        ctx.fillStyle = "#1e1914";
        ctx.font = "700 22px Inter, sans-serif";
        ctx.fillText(r.label, 86, y);
        ctx.textAlign = "right";
        ctx.fillText(r.obs ? "Observer" : (r.val != null ? `${r.val} / ${r.max}` : "—"), W - 98, y);
        ctx.textAlign = "left";
        ctx.fillStyle = "#e7dfd0";
        ctx.fillRect(86, y + 14, W - 184, 18);
        ctx.fillStyle = r.color;
        ctx.fillRect(86, y + 14, Math.round((W - 184) * ratio), 18);
      });

      // Cloud Pillars
      const pillars = rep.pillars || [];
      ctx.fillStyle = "#1e1914";
      ctx.font = "800 22px Inter, sans-serif";
      ctx.fillText("CLOUD PILLAR STRENGTH", 86, 875);
      pillars.slice(0, 4).forEach((pl, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const x = 86 + col * 462, y = 910 + row * 78;
        ctx.fillStyle = "#1e1914";
        ctx.font = "700 20px Inter, sans-serif";
        ctx.fillText(`${pl.label} — ${pl.pct}%`, x, y);
        ctx.fillStyle = "#e7dfd0";
        ctx.fillRect(x, y + 14, 420, 14);
        ctx.fillStyle = pl.color;
        ctx.fillRect(x, y + 14, Math.round(420 * (pl.pct / 100)), 14);
      });

      // Earned Badges
      ctx.fillStyle = "#1e1914";
      ctx.font = "800 22px Inter, sans-serif";
      ctx.fillText("EARNED BADGES", 86, 1105);
      let bx = 86, by = 1130;
      (rep.badges || []).slice(0, 6).forEach((b) => {
        ctx.font = "800 20px Inter, sans-serif";
        const tw = ctx.measureText(b.title).width + 38;
        if (bx + tw > W - 96) { bx = 86; by += 56; }
        ctx.fillStyle = b.color || "#1e1914";
        ctx.fillRect(bx, by, tw, 42);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(b.title, bx + 19, by + 28);
        bx += tw + 14;
      });

      // Footer
      ctx.fillStyle = "#5e5449";
      ctx.font = "600 18px Inter, sans-serif";
      ctx.fillText("Verified Official Cloud Arena Report · awssbggndu.dpdns.org", 86, H - 82);

      const a = document.createElement("a");
      a.download = `cloud-arena-report-${team.teamId || "team"}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      showToast("Shareable 4:5 Report Card PNG downloaded!");
    }
  };

  /* ==========================================================================
   * BOOTSTRAP
   * ========================================================================== */
  if (IS_ADMIN_MODE) {
    Admin.init();
  } else {
    Player.init();
  }
})();
