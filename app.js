/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Application Engine v2 (Mobile-Hardened)
 * Zero-Database Static Architecture · PeerJS WebRTC + localStorage Cache
 *
 * Key v2 Fixes:
 *  1. SUBMIT_R4_TRACK acks ONLY the submitting conn (never wipes teammates!)
 *  2. Round 4 role claim is case-insensitive & strictly 1 track per member
 *  3. Player auto-reconnect (backoff + visibilitychange + online) & Reconnect UI
 *  4. Admin auto-retry on PeerJS unavailable-id & auto-reconnect on disconnect
 *  5. questions.js dynamically injected ONLY for authenticated Admin / Solo mode
 *  6. In-place option selection & input-focus guard (no R3 keyboard drop / Admin wipe)
 *  7. Round 2 timeout safely closes modal & guards null roundCache; zero answer leak
 *  8. Lobby Next-Round brief dynamically advances past completed rounds
 *  9. WhatsApp/HTTP clipboard fallback (execCommand) + duplicate submission guards
 * ============================================================================ */

(function () {
  "use strict";

  const CFG = window.CLOUD_ARENA_CONFIG;

  const ADMIN_STORAGE_KEY = "ca_admin_ledger_v2";
  const PLAYER_STORAGE_KEY = "ca_player_session_v2";
  const PLAYER_CACHE_KEY = "ca_player_round_cache_v2";
  const ADMIN_AUTH_SESSION_KEY = "ca_admin_authed_hash_v2";

  const $app = document.getElementById("app");
  const $modalRoot = document.getElementById("modal-root");
  const $toastRoot = document.getElementById("toast-root");
  const $connDot = document.getElementById("conn-dot");
  const $connText = document.getElementById("conn-text");
  const $reconnectBtn = document.getElementById("reconnect-btn");
  const $glossaryBtn = document.getElementById("glossary-btn");
  const $identityPill = document.getElementById("identity-pill");

  const params = new URLSearchParams(window.location.search);
  const IS_ADMIN_MODE = params.get("mode") === "admin";
  const URL_ROOM = (params.get("room") || "").trim().toUpperCase();

  let DATA = null; // Loaded dynamically ONLY when Admin authenticates or Solo Practice launches!
  let questionsLoadPromise = null;

  /* ==========================================================================
   * UTILITIES, DYNAMIC SCRIPT LOADER, CLIPBOARD FALLBACK & SHA-256 AUTH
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
   * SHARED MODALS (Glossary from safe glossary.js, Hash Generator)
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
      phase: "lobby", // lobby | round | break | debrief | report
      breakMessage: "Short 5-minute break! Grab water, check the Pocket Cloud Glossary, and get ready for the next round.",
      breakEndsAt: null,
      debriefTitle: "Live Cloud Debrief",
      debriefNotes: "Listen in! We are walking through the real-world cloud fixes from the round we just finished.",
      showLeaderboardToPlayers: false,
      roundOrder: ["round1", "round2", "round3", "round4"],
      completedRounds: [],
      roundSettings: {
        round1: { enabled: true, minutes: 20, pointsPerQ: 10 },
        round2: { enabled: true, minutes: 20, pointsPerQ: 20, caseCount: 8 },
        round3: { enabled: true, minutesPerQ: 3, pointsPerQ: 20, bestOf: 4 },
        round4: {
          enabled: true,
          minutesPerTrack: 8,
          maxPoints: 100,
          eliminationEnabled: false,
          cutoffMode: "points", // points | topN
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
    peer: null,
    conns: {}, // peerId -> DataConnection
    peerToTeam: {}, // peerId -> teamId
    activeTab: "live",
    selectedR3PromptIdx: 0,
    tickHandle: null,
    retryHandle: null,
    retryCount: 0,
    dirtyRounds: false,
    pendingRender: false,

    init() {
      $app.classList.add("container-wide");
      document.getElementById("admin-footer-link").classList.add("hidden");
      $identityPill.textContent = "ADMIN NODE";
      $identityPill.classList.remove("hidden");

      $reconnectBtn.textContent = "Retry Node";
      $reconnectBtn.onclick = () => {
        this.retryCount = 0;
        this.startPeerNode();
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
      this.startPeerNode();
      this.startTicker();
      this.render();
    },

    renderLogin() {
      $app.classList.remove("container-wide");
      $app.innerHTML = `
        <div class="card card-strong" style="max-width:480px; margin:28px auto;">
          <span class="event-badge">Encrypted Admin Access</span>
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
          this.ledger.roundSettings = Object.assign(defaultAdminLedger().roundSettings, parsed.roundSettings || {});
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

    /* ---------- Admin Input-Focus Protection (Never Wipes Unsaved Edits!) ---------- */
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

    /* ---------- PeerJS Node with Auto-Retry on unavailable-id & Auto-Reconnect ---------- */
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
        setConnStatus("online", "Room: " + this.ledger.roomCode);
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
        try {
          if (!peer.destroyed) peer.reconnect();
        } catch (e) {}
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
        if (this.ledger.phase === "break" && this.ledger.breakEndsAt) {
          changed = true;
        }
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
      keys.forEach((tid) => {
        totalCorrect += subs[tid].correctCount || 0;
      });
      return Math.round((totalCorrect / totalPossible) * maxPts);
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
      return Object.values(this.ledger.teams)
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
    },

    /* ---------- Payload Push to Players (ZERO Answers Sent!) ---------- */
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
          // Stripped correctIndex & takeaway! Host validates each locked case in real time.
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

    /* ---------- Fixed Lobby Brief: Dynamically Advances Past Completed Rounds ---------- */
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
        if (rId === "round2") timing = `${s.minutes} min total · ${s.caseCount} cases · 1st wrong VOID, 2nd+ -50%`;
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

    buildStateForTeam(teamId) {
      const team = this.ledger.teams[teamId];
      if (!team) return null;
      const lb = this.getLeaderboard();
      const myRankIdx = lb.findIndex((x) => x.teamId === teamId);
      const reportData = this.ledger.phase === "report" ? {
        rank: myRankIdx >= 0 ? myRankIdx + 1 : "-",
        totalTeams: lb.length,
        scores: team.scores,
        eligibleR4: this.isTeamR4Eligible(team),
        total: this.getTeamTotal(team),
        takeaways: this.getTopTakeawaysForTeam(team)
      } : null;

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
      Object.entries(this.peerToTeam).forEach(([peerId, tId]) => {
        if (tId === teamId && this.conns[peerId] && this.conns[peerId].open) {
          try { this.conns[peerId].send(payload); } catch (e) {}
        }
      });
    },

    broadcastState() {
      Object.entries(this.peerToTeam).forEach(([peerId, tId]) => {
        const conn = this.conns[peerId];
        if (conn && conn.open && this.ledger.teams[tId]) {
          try { conn.send(this.buildStateForTeam(tId)); } catch (e) {}
        }
      });
    },

    /* ---------- Handle Incoming Player Messages ---------- */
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
        this.ledger.pendingRequests.push({
          reqId,
          peerId: conn.peer,
          teamName,
          size,
          members: members.length ? members : Array.from({ length: size }, (_, i) => `Member ${i + 1}`),
          requestedAt: nowTimeStr()
        });
        this.addLog("REGISTER", "PENDING", `Registration request from "${teamName}" (${size} members)`);
        conn.send({ type: "REQ_RECEIVED", reqId, teamName });
        showToast(`New team request: ${teamName}`);
        this.scheduleRender();
        return;
      }

      if (msg.type === "LOGIN_TEAM") {
        const teamId = String(msg.teamId || "").trim().toUpperCase();
        const pin = String(msg.pin || "").trim();
        const team = this.ledger.teams[teamId];
        if (!team || team.pin !== pin) {
          conn.send({ type: "LOGIN_ERROR", message: "Invalid Team ID or 4-digit PIN." });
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
        this.sendToTeam(teamId, { type: "SUBMISSION_ACK", roundId: "round1", score: team.scores.round1, duplicate: !!res.duplicate, purgeCache: true });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "LOCK_R2_CASE") {
        const cid = msg.caseId;
        const c = DATA.round2.questions.find((x) => x.id === cid);
        if (!c) return;
        team.r2LiveDecisions = team.r2LiveDecisions || {};
        // Prevent changing an already-locked case
        if (!team.r2LiveDecisions[cid]) {
          const priorMistakes = Object.values(team.r2LiveDecisions).filter((d) => d.outcome === "void" || d.outcome === "penalty").length;
          let outcome = "skipped";
          if (!msg.skipped && msg.selectedIndex != null) {
            if (Number(msg.selectedIndex) === c.correctIndex) {
              outcome = "correct";
            } else {
              outcome = priorMistakes === 0 ? "void" : "penalty";
            }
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
        this.sendToTeam(teamId, { type: "SUBMISSION_ACK", roundId: "round2", score: team.scores.round2, duplicate: !!res.duplicate, purgeCache: true });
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
        if (team.size === 3 && (msg.mode === "3B" || msg.mode === "3C")) {
          if (!team.r4Mode) {
            team.r4Mode = msg.mode;
            this.addLog("R4_MODE", teamId, `${team.teamName} chose Round 4 Mode ${msg.mode}`);
            this.saveLedger();
          }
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

        // Case-insensitive check if track is claimed by someone else
        if (team.r4Claims[trackId] && normalizeName(team.r4Claims[trackId]) !== myNorm) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: `Already claimed by ${team.r4Claims[trackId]}. Pick another role!` });
          return;
        }

        // Enforce strictly 1 track per member (case-insensitive)
        const myOtherTrack = Object.entries(team.r4Claims).find(
          ([tid, owner]) => tid !== trackId && normalizeName(owner) === myNorm
        );
        if (myOtherTrack) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: `You already locked another role ("${myOtherTrack[0]}"). Each teammate takes only 1 role!` });
          return;
        }

        // Prevent Mode 3B team from claiming a 4th track
        const mode = team.r4Mode || (team.size === 4 ? "4S" : "3B");
        const existingClaimed = Object.keys(team.r4Claims).length;
        if (mode === "3B" && !team.r4Claims[trackId] && existingClaimed >= 3) {
          conn.send({ type: "TRACK_CLAIM_ERR", message: "Mode 3B allows picking 3 of the 4 tracks." });
          return;
        }

        if (!team.r4Claims[trackId]) {
          team.r4Claims[trackId] = memberName;
          this.addLog("R4_CLAIM", teamId, `${memberName} locked role "${trackId}"`);
          this.saveLedger();
        }
        // Only send TRACK_CLAIM_OK to THIS teammate's connection!
        conn.send({ type: "TRACK_CLAIM_OK", trackId });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }

      if (msg.type === "SUBMIT_R4_TRACK") {
        const res = this.processR4TrackSubmission(team, msg.trackId, msg.memberName, msg.answers || {}, false);
        // CRITICAL FIX: Ack ONLY the submitting connection (conn.send), NEVER sendToTeam!
        conn.send({ type: "SUBMISSION_ACK", roundId: "round4", trackId: msg.trackId, duplicate: !!res.duplicate, purgeCache: true });
        this.sendToTeam(teamId, this.buildStateForTeam(teamId));
        this.scheduleRender();
        return;
      }
    },

    /* ---------- Submission Processors (With Duplicate Guards!) ---------- */
    processR1Submission(team, answers, force = false) {
      if (!force && team.submissions.round1) {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate Round 1 submission for ${team.teamName}`);
        return { duplicate: true };
      }
      const pts = Number(this.ledger.roundSettings.round1.pointsPerQ) || 10;
      let correct = 0;
      DATA.round1.questions.forEach((q) => {
        if (Number(answers[q.id]) === q.correctIndex) {
          correct++;
        } else {
          this.addMissedTakeaway(team, q.id, q.topic, q.takeaway);
        }
      });
      team.scores.round1 = correct * pts;
      team.submissions.round1 = { answers, correct, total: DATA.round1.questions.length, submittedAt: nowTimeStr() };
      this.addLog("SUBMIT_R1", team.teamId, `${team.teamName} scored ${team.scores.round1} pts (${correct}/${DATA.round1.questions.length})`);
      this.saveLedger();
      return { duplicate: false };
    },

    processR2Submission(team, decisions, force = false) {
      if (!force && team.submissions.round2) {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate Round 2 submission for ${team.teamName}`);
        return { duplicate: true };
      }
      const s = this.ledger.roundSettings.round2;
      const pts = Number(s.pointsPerQ) || 20;
      const halfCut = Math.round(pts / 2);
      const count = Math.min(DATA.round2.questions.length, Number(s.caseCount) || 8);
      const cases = DATA.round2.questions.slice(0, count);

      // Merge any server-verified live locks with submitted decisions (live locks take precedence)
      const merged = Object.assign({}, decisions || {}, team.r2LiveDecisions || {});

      let score = 0;
      let mistakes = 0;
      let correct = 0;
      let voided = 0;
      let penalized = 0;
      let skipped = 0;

      cases.forEach((c) => {
        const dec = merged[c.id];
        if (!dec || dec.skipped || dec.selectedIndex == null) {
          skipped++;
          this.addMissedTakeaway(team, c.id, c.topic, c.takeaway);
          return;
        }
        if (Number(dec.selectedIndex) === c.correctIndex) {
          correct++;
          score += pts;
        } else {
          mistakes++;
          this.addMissedTakeaway(team, c.id, c.topic, c.takeaway);
          if (mistakes === 1) {
            voided++;
          } else {
            penalized++;
            score -= halfCut;
          }
        }
      });

      team.scores.round2 = score;
      team.submissions.round2 = { decisions: merged, correct, voided, penalized, skipped, submittedAt: nowTimeStr() };
      this.addLog("SUBMIT_R2", team.teamId, `${team.teamName} scored ${score} pts (${correct}✓, ${voided} void, ${penalized} half-cut, ${skipped} skip)`);
      this.saveLedger();
      return { duplicate: false };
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
        marks: existing && typeof existing.marks === "number" ? existing.marks : null
      };
      this.addLog("SUBMIT_R3", team.teamId, `${team.teamName} submitted ${qId}`);
      this.saveLedger();
      return { duplicate: false };
    },

    processR4TrackSubmission(team, trackId, memberName, answers, force = false) {
      team.r4Submissions = team.r4Submissions || {};
      if (!force && team.r4Submissions[trackId]) {
        this.addLog("DUP_GUARD", team.teamId, `Ignored duplicate R4 (${trackId}) submission for ${team.teamName}`);
        return { duplicate: true };
      }
      const mode = team.r4Mode || (team.size === 4 ? "4S" : "3B");
      const tracks = mode === "3C" ? DATA.round4.overviewTracks : DATA.round4.specialistTracks;
      const track = tracks.find((t) => t.id === trackId);
      if (!track) return { duplicate: false };

      let correctCount = 0;
      track.questions.forEach((q) => {
        if (Number(answers[q.id]) === q.correctIndex) {
          correctCount++;
        } else {
          this.addMissedTakeaway(team, q.id, track.pillar, q.takeaway);
        }
      });

      team.r4Submissions[trackId] = {
        memberName: memberName || "Member",
        answers,
        correctCount,
        totalQ: track.questions.length,
        submittedAt: nowTimeStr()
      };
      team.scores.round4 = this.computeR4Score(team);
      const tag = this.isTeamR4Eligible(team) ? "" : " [OBSERVER]";
      this.addLog("SUBMIT_R4", team.teamId, `${team.teamName} (${memberName} · ${track.name}): ${correctCount}/${track.questions.length} → R4 Total ${team.scores.round4}${tag}`);
      this.saveLedger();
      return { duplicate: false };
    },

    /* ---------- Admin Team Actions ---------- */
    approveRequest(reqId) {
      const idx = this.ledger.pendingRequests.findIndex((r) => r.reqId === reqId);
      if (idx < 0) return;
      const req = this.ledger.pendingRequests.splice(idx, 1)[0];
      const team = this.createTeamRecord(req.teamName, req.size, req.members);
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
      this.saveLedger();
      showToast(`Approved ${team.teamName} → ${team.teamId} (PIN ${team.pin})`);
      this.render();
    },

    rejectRequest(reqId) {
      const idx = this.ledger.pendingRequests.findIndex((r) => r.reqId === reqId);
      if (idx < 0) return;
      const req = this.ledger.pendingRequests.splice(idx, 1)[0];
      const conn = this.conns[req.peerId];
      if (conn && conn.open) {
        conn.send({ type: "REQ_REJECTED", message: "Your team request was declined by the Host. Check with the organizer." });
      }
      this.addLog("REJECT", "PENDING", `Rejected request "${req.teamName}"`);
      this.saveLedger();
      this.render();
    },

    createTeamRecord(teamName, size, members) {
      const num = this.ledger.nextTeamNumber++;
      const teamId = "CA-" + String(num).padStart(2, "0");
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      const cleanMembers = (members && members.length) ? members : Array.from({ length: size }, (_, i) => `Member ${i + 1}`);
      const team = {
        teamId,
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
      return team;
    },

    /* ---------- Admin Phase & Round Controls ---------- */
    startRound(roundId) {
      const set = this.ledger.roundSettings[roundId];
      if (!set || !set.enabled) {
        showToast("Enable this round in Rounds & Weights first.");
        return;
      }
      // Remove from completedRounds if Host explicitly re-launches it
      this.ledger.completedRounds = (this.ledger.completedRounds || []).filter((id) => id !== roundId);
      this.ledger.phase = "round";
      this.ledger.activeRoundId = roundId;
      this.ledger.activeQuestionIdx = 0;

      let durMin = 20;
      if (roundId === "round1") durMin = Number(set.minutes) || 20;
      if (roundId === "round2") durMin = Number(set.minutes) || 20;
      if (roundId === "round3") durMin = Number(set.minutesPerQ) || 3;
      if (roundId === "round4") durMin = Number(set.minutesPerTrack) || 8;

      const sec = Math.max(30, Math.round(durMin * 60));
      this.ledger.timer = {
        running: true,
        paused: false,
        remainingSec: sec,
        endsAt: Date.now() + sec * 1000
      };
      Object.values(this.ledger.teams).forEach((t) => { t.ready = false; });
      this.addLog("START_ROUND", "HOST", `Started ${DATA[roundId].title} (${durMin} min)`);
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
      // When leaving an active round, mark it completed so Lobby brief advances to the NEXT round!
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
      this.addLog("PHASE", "HOST", `Switched arena to ${phase.toUpperCase()}`);
      this.saveLedger();
      this.broadcastState();
      this.render();
    },

    forceClearAllDevices() {
      if (!confirm("Force sign-out and wipe local cache on ALL currently connected player devices?")) return;
      Object.values(this.conns).forEach((conn) => {
        if (conn && conn.open) {
          try { conn.send({ type: "FORCE_CLEAR_CACHE" }); } catch (e) {}
        }
      });
      this.addLog("WIPE", "HOST", "Sent Force Clear Cache command to all connected devices");
      showToast("Cache wipe sent to all connected devices!");
    },

    openImportCodeModal() {
      openModal(`
        <div class="card-header">
          <div>
            <h3 class="card-title">Import Offline Score Code</h3>
            <p class="card-subtitle">If a team lost Wi-Fi during submit, paste their <code>CA-SYNC:...</code> code here to record their exact answers &amp; score.</p>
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

          // Duplicate guard with explicit Admin overwrite confirm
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

      $app.innerHTML = `
        <div class="sync-banner ${this.pendingRender ? "" : "hidden"}" id="admin-deferred-banner">
          <span>Live student updates arrived while you were typing (your inputs were protected).</span>
          <button class="btn btn-sm btn-orange" id="adm-refresh-now" type="button">Refresh View</button>
        </div>

        <div class="grid-4" style="margin-bottom:14px;">
          <div class="stat-box">
            <div class="stat-label">Room Code</div>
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
                ${rId === "round4" ? `Role Split · ${set.minutesPerTrack}m/role · Max ${set.maxPoints} pts · Cutoff: ${set.eliminationEnabled ? (set.cutoffMode === "points" ? "≥" + set.minPoints + " pts" : "Top " + set.topN) : "All Teams"}` : ""}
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
            <div style="font-weight:900; font-size:1.05rem;">${escapeHtml(DATA[L.activeRoundId].title)} ${L.activeRoundId === "round3" ? `· Prompt ${L.activeQuestionIdx + 1}/${DATA.round3.questions.length}` : ""}</div>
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
            <p class="card-subtitle">Hitting "Push &amp; Start" sends questions (zero answers!) to all connected phones &amp; caches them locally.</p>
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
        this.startPeerNode();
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
              <div style="font-size:0.78rem; color:#525866;">Members: ${escapeHtml(r.members.join(", "))} · Requested ${escapeHtml(r.requestedAt)}</div>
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
                <span style="font-size:0.74rem; color:#64748b;">${escapeHtml(t.members.join(", "))}</span>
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
            <label>Member Names (comma separated, optional)</label>
            <input type="text" id="mc-members" placeholder="Aman, Simran, Kabir, Neha" />
          </div>
          <div class="btn-row">
            <button class="btn btn-primary" id="mc-save">Create &amp; Issue PIN</button>
            <button class="btn" id="mc-cancel">Cancel</button>
          </div>
        `);
        document.getElementById("mc-cancel").onclick = closeModal;
        document.getElementById("mc-save").onclick = () => {
          const name = document.getElementById("mc-name").value.trim();
          if (!name) return showToast("Enter a team name.");
          const size = Number(document.getElementById("mc-size").value);
          const mems = document.getElementById("mc-members").value.split(",").map((s) => s.trim()).filter(Boolean);
          const t = this.createTeamRecord(name, size, mems);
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
              <div class="grid-3">
                <div class="field" style="margin-bottom:0;">
                  <label>Number of Case Studies (6 or 8)</label>
                  <select class="round-cfg-input" id="cfg-r2-count">
                    <option value="6" ${Number(s.caseCount) === 6 ? "selected" : ""}>6 Cases</option>
                    <option value="8" ${Number(s.caseCount) === 8 ? "selected" : ""}>8 Cases (Full Set)</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>General Total Time (minutes)</label>
                  <input type="number" class="round-cfg-input" id="cfg-r2-min" value="${s.minutes}" min="4" max="90" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label>Points per Case (2nd+ wrong cuts -50%)</label>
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
              <p class="card-subtitle">Edits stay safely protected even if students join or click Ready. Click "Save All Settings" to push.</p>
            </div>
            <button class="btn btn-primary" id="save-round-cfg">Save All Settings</button>
          </div>
          ${orderRows}
        </div>
      `;

      document.querySelectorAll(".round-cfg-input").forEach((inp) => {
        inp.addEventListener("input", () => { this.dirtyRounds = true; });
        inp.addEventListener("change", () => {
          this.dirtyRounds = true;
          if (inp.id === "cfg-r4-mode") {
            const lbl = document.getElementById("cfg-r4-val-label");
            if (lbl) lbl.textContent = inp.value === "points" ? "Min Points Cutoff" : "Top N Count";
          }
        });
      });

      document.querySelectorAll("[data-move-up]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.moveUp);
          [L.roundOrder[i - 1], L.roundOrder[i]] = [L.roundOrder[i], L.roundOrder[i - 1]];
          this.dirtyRounds = false;
          this.saveLedger();
          this.render();
        };
      });

      document.querySelectorAll("[data-move-down]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.moveDown);
          [L.roundOrder[i + 1], L.roundOrder[i]] = [L.roundOrder[i], L.roundOrder[i + 1]];
          this.dirtyRounds = false;
          this.saveLedger();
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

        rs.round2.caseCount = Number(document.getElementById("cfg-r2-count").value) || 8;
        rs.round2.minutes = Number(document.getElementById("cfg-r2-min").value) || 20;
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
          if (r3 !== null) t.scores.round3 = r3;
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
        t.submissions.round3[q.id].marks = Math.max(0, Math.min(maxPts, Number(val) || 0));
        t.scores.round3 = this.computeR3Score(t);
        this.saveLedger();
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
            <td><strong>${escapeHtml(t.teamName)}</strong> (${t.size}p)</td>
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
              <p class="card-subtitle">All records auto-save locally in your Admin browser cache. Export CSV/JSON anytime.</p>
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
        if (!confirm("Erase ALL teams, scores, and logs from this Admin cache?")) return;
        this.ledger = defaultAdminLedger();
        this.saveLedger();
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
    offlineCode: null,
    peer: null,
    conn: null,
    connected: false,
    reconnectHandle: null,
    reconnectAttempts: 0,
    joinTab: "request",
    tickHandle: null,

    init() {
      document.getElementById("player-footer-link").classList.add("hidden");
      this.loadLocal();
      this.startTicker();

      $reconnectBtn.textContent = "Reconnect";
      $reconnectBtn.onclick = () => this.manualReconnect();

      // Auto-reconnect when returning from screen lock / WhatsApp or regaining mobile data!
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && (this.session || this.pendingReq)) {
          if (!this.conn || !this.conn.open) {
            this.manualReconnect(true);
          }
        }
      });
      window.addEventListener("online", () => {
        if ((this.session || this.pendingReq) && (!this.conn || !this.conn.open)) {
          this.manualReconnect(true);
        }
      });

      if (this.session && this.session.roomCode && this.session.teamId) {
        this.connectToHost(this.session.roomCode, () => this.sendLoginPayload());
      } else {
        setConnStatus("warn", "Not Joined");
      }
      this.render();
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
      if (this.reconnectHandle) {
        clearTimeout(this.reconnectHandle);
        this.reconnectHandle = null;
      }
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
    },

    loadLocal() {
      try {
        const s = localStorage.getItem(PLAYER_STORAGE_KEY);
        if (s) this.session = JSON.parse(s);
        const c = localStorage.getItem(PLAYER_CACHE_KEY);
        if (c) this.roundCache = JSON.parse(c);
      } catch (e) {}
    },

    saveSession() {
      try {
        if (this.session) localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(this.session));
        else localStorage.removeItem(PLAYER_STORAGE_KEY);
      } catch (e) {}
    },

    saveRoundCache() {
      try {
        if (this.roundCache) localStorage.setItem(PLAYER_CACHE_KEY, JSON.stringify(this.roundCache));
        else localStorage.removeItem(PLAYER_CACHE_KEY);
      } catch (e) {}
    },

    purgeRawQuestionsCache() {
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
      this.connected = false;
      localStorage.removeItem(PLAYER_STORAGE_KEY);
      localStorage.removeItem(PLAYER_CACHE_KEY);
      if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
      this.conn = null;
      $identityPill.classList.add("hidden");
      $glossaryBtn.classList.add("hidden");
      $reconnectBtn.classList.add("hidden");
      setConnStatus("warn", "Signed Out");
      showToast("Signed out & device cache cleared!");
      this.render();
    },

    connectToHost(roomCode, onOpenCb) {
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

        // Guard against hanging forever on strict CGNAT (12s handshake timeout)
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
          setConnStatus("online", "Connected · " + cleanRoom);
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

      peer.on("disconnected", () => {
        this.connected = false;
        this.scheduleReconnect();
      });

      peer.on("error", (err) => {
        console.warn("Player PeerJS err:", err);
        this.connected = false;
        this.scheduleReconnect();
      });
    },

    send(msg) {
      if (this.conn && this.conn.open) {
        try {
          this.conn.send(msg);
          return true;
        } catch (e) {}
      }
      return false;
    },

    /* ---------- In-Place Status/Timer Sync During Active Rounds (No Keyboard/Scroll Loss!) ---------- */
    syncActiveRoundUIInPlace() {
      const rem = this.state && this.state.timer ? this.state.timer.remainingSec : 0;
      const el = document.getElementById("player-clock");
      if (el) {
        el.textContent = formatTime(rem);
        el.classList.toggle("urgent", rem <= 60 && this.state.timer.running);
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
        showToast(msg.message || "Request declined.");
        this.render();
        return;
      }

      if (msg.type === "REQ_APPROVED" || msg.type === "LOGIN_OK") {
        const room = (this.pendingReq && this.pendingReq.roomCode) || (this.session && this.session.roomCode) || URL_ROOM || CFG.DEFAULT_ROOM_CODE;
        this.pendingReq = null;
        this.session = {
          roomCode: room,
          teamId: msg.teamId,
          pin: msg.pin,
          teamName: msg.teamName || (this.session && this.session.teamName) || msg.teamId,
          memberName: msg.memberName || (this.session && this.session.memberName) || "Leader"
        };
        this.saveSession();
        // Do NOT wipe active roundCache on silent reconnect!
        if (!this.state) {
          showToast(`Logged in as ${msg.teamId}!`);
          this.render();
        }
        return;
      }

      if (msg.type === "LOGIN_ERROR") {
        showToast(msg.message || "Login failed.");
        this.session = null;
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
        if (msg.purgeCache) {
          this.purgeRawQuestionsCache();
        }
        this.offlineCode = null;
        showToast(msg.duplicate ? "Already recorded on Host!" : "Submitted & raw questions cleared from device cache!");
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
        this.state = msg;

        if (this.session && msg.team) {
          this.session.teamName = msg.team.teamName;
          this.saveSession();
        }

        if (msg.phase === "round" && msg.roundPayload) {
          const p = msg.roundPayload;
          const cacheKey = p.roundId === "round3" ? `${p.roundId}_p${p.promptIndex}` : p.roundId;

          // Determine if THIS player/team already finished this round
          let alreadyDone = false;
          if (p.roundId === "round1" && msg.team.submittedR1) alreadyDone = true;
          if (p.roundId === "round2" && msg.team.submittedR2) alreadyDone = true;
          if (p.roundId === "round3" && msg.team.submittedR3Prompts.includes(p.question.id)) alreadyDone = true;
          if (p.roundId === "round4") {
            // In Round 4, a teammate is done ONLY if THEY completed their own claimed track!
            const myNorm = normalizeName(this.session && this.session.memberName);
            const myClaimedEntry = Object.entries(msg.team.r4Claims || {}).find(([, owner]) => normalizeName(owner) === myNorm);
            if (myClaimedEntry && msg.team.r4CompletedTracks.includes(myClaimedEntry[0])) {
              alreadyDone = true;
            }
          }

          if (alreadyDone) {
            closeModal();
            this.purgeRawQuestionsCache();
            this.render();
            return;
          }

          const sameRoundAndPrompt = this.roundCache && this.roundCache.cacheKey === cacheKey;
          if (!sameRoundAndPrompt) {
            closeModal();
            this.roundCache = {
              cacheKey,
              roundId: p.roundId,
              payload: p,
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

          // Same active round & prompt!
          // Merge any verified R2 live decisions & flush offline-pending locks on reconnect
          if (p.roundId === "round2") {
            if (msg.team.r2LiveDecisions) {
              Object.assign(this.roundCache.r2Decisions, msg.team.r2LiveDecisions);
              this.saveRoundCache();
            }
            Object.entries(this.roundCache.r2Decisions || {}).forEach(([cid, dec]) => {
              if (dec && dec.outcome === "pending") {
                this.send({ type: "LOCK_R2_CASE", caseId: cid, selectedIndex: dec.selectedIndex, skipped: !!dec.skipped });
              }
            });
          }

          // Preserve active inputs/keyboard/scroll/open modals!
          const r3Active = p.roundId === "round3" && !!document.getElementById("r3-answer-input");
          const r1Active = p.roundId === "round1" && !!document.getElementById("r1-workspace");
          const r2Active = p.roundId === "round2" && !!document.getElementById("r2-workspace");
          const r4WorkspaceActive = p.roundId === "round4" && !!document.getElementById("r4-workspace-active");

          if (prevPhase === "round" && prevCacheKey === cacheKey && (r1Active || r2Active || r3Active || r4WorkspaceActive)) {
            this.syncActiveRoundUIInPlace();
            return;
          }

          this.render();
          return;
        } else if (msg.phase !== "round") {
          closeModal();
          this.purgeRawQuestionsCache();
          this.render();
        }
      }
    },

    startTicker() {
      if (this.tickHandle) clearInterval(this.tickHandle);
      this.tickHandle = setInterval(() => {
        if (!this.state) return;

        if (this.state.phase === "round" && this.state.timer) {
          const t = this.state.timer;
          let rem = t.remainingSec || 0;
          if (t.running && !t.paused && t.endsAt) {
            rem = Math.max(0, Math.ceil((t.endsAt - Date.now()) / 1000));
          }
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

        if (this.state.phase === "break" && this.state.breakEndsAt) {
          const bRem = Math.max(0, Math.ceil((this.state.breakEndsAt - Date.now()) / 1000));
          const bel = document.getElementById("player-break-clock");
          if (bel) bel.textContent = formatTime(bRem);
        }
      }, 500);
    },

    /* ---------- Round Submitters (Always closeModal() first!) ---------- */
    submitRound1(isAuto = false) {
      if (!this.roundCache) return;
      if (!isAuto && !confirm("Submit Round 1 answers now? You cannot edit after submitting.")) return;
      closeModal();
      const payload = {
        type: "SUBMIT_R1",
        roundId: "round1",
        teamId: this.session.teamId,
        answers: this.roundCache.answers || {}
      };
      const sent = this.send(payload);
      this.purgeRawQuestionsCache();
      if (!sent) {
        this.offlineCode = encodeSyncCode(payload);
        showToast("Offline detected! Share your backup Sync Code with Host.");
      }
      this.render();
    },

    submitRound2(isAuto = false) {
      if (!this.roundCache) return;
      if (!isAuto && !confirm("Finish & Submit Round 2? Any unlocked cases will count as skipped (0 pts).")) return;
      closeModal(); // CRITICAL FIX: prevents crash if confirmation modal was open on 00:00 timeout!
      const payload = {
        type: "SUBMIT_R2",
        roundId: "round2",
        teamId: this.session.teamId,
        decisions: this.roundCache.r2Decisions || {}
      };
      const sent = this.send(payload);
      this.purgeRawQuestionsCache();
      if (!sent) {
        this.offlineCode = encodeSyncCode(payload);
        showToast("Offline detected! Share your backup Sync Code with Host.");
      }
      this.render();
    },

    submitRound3Prompt(isAuto = false) {
      if (!this.roundCache) return;
      const q = this.roundCache.payload.question;
      const text = (this.roundCache.r3Text || "").trim();
      if (!isAuto && !confirm("Lock and submit your answer for this prompt?")) return;
      closeModal();
      const payload = {
        type: "SUBMIT_R3_Q",
        roundId: "round3",
        teamId: this.session.teamId,
        qId: q.id,
        text
      };
      const sent = this.send(payload);
      this.purgeRawQuestionsCache();
      if (!sent) {
        this.offlineCode = encodeSyncCode(payload);
        showToast("Offline! Share your backup Sync Code with Host.");
      }
      this.render();
    },

    submitRound4Track(isAuto = false) {
      if (!this.roundCache || !this.roundCache.r4ActiveTrackId) return;
      if (!isAuto && !confirm("Lock & Submit your role track? Raw questions will clear immediately.")) return;
      closeModal();
      const payload = {
        type: "SUBMIT_R4_TRACK",
        roundId: "round4",
        teamId: this.session.teamId,
        trackId: this.roundCache.r4ActiveTrackId,
        memberName: this.session.memberName,
        answers: this.roundCache.answers || {}
      };
      const sent = this.send(payload);
      this.purgeRawQuestionsCache();
      if (!sent) {
        this.offlineCode = encodeSyncCode(payload);
        showToast("Offline! Share your backup Sync Code with Host.");
      }
      this.render();
    },

    disconnectBannerHtml() {
      const show = !this.connected && !!(this.session || this.pendingReq);
      return `
        <div class="conn-banner ${show ? "" : "hidden"}" id="pl-disconnect-banner">
          <span>Connection dropped — your progress is safely cached on this phone.</span>
          <button class="btn btn-sm btn-danger" id="pl-banner-reconnect" type="button">Reconnect Now</button>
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
            <p class="card-subtitle">Connecting to Room <strong class="mono">${escapeHtml(this.session.roomCode)}</strong>. Auto-retrying in background...</p>
            <div class="btn-row" style="justify-content:center; margin-top:16px;">
              <button class="btn btn-primary" id="pl-retry-conn">Reconnect Now</button>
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
      $app.innerHTML = `
        <div class="card card-strong" style="max-width:540px; margin:16px auto;">
          <span class="event-badge">AWS SBG GNDU · Live Cloud Arena</span>
          <h2 class="card-title">Join the Cloud Arena</h2>
          <p class="card-subtitle">Only <strong>1 person per team</strong> needs to request a Team ID at the start. Teammates use the approved ID + PIN in Round 4.</p>

          <div class="tabs" style="margin-top:14px;">
            <button class="tab-btn ${this.joinTab === "request" ? "active" : ""}" id="jt-req" type="button">Request New Team ID</button>
            <button class="tab-btn ${this.joinTab === "login" ? "active" : ""}" id="jt-login" type="button">Login with Team ID &amp; PIN</button>
          </div>

          ${this.joinTab === "request" ? `
            <form id="req-team-form">
              <div class="field">
                <label>Room Code (from Host)</label>
                <input type="text" id="rq-room" class="mono" value="${escapeHtml(defRoom)}" required />
              </div>
              <div class="field">
                <label>Choose Your Team Name</label>
                <input type="text" id="rq-name" placeholder="e.g. Cloud Titans" required maxlength="40" />
              </div>
              <div class="field">
                <label>Team Size</label>
                <select id="rq-size">
                  <option value="4">4 Members</option>
                  <option value="3">3 Members</option>
                </select>
              </div>
              <div class="field">
                <label>Teammate Names (comma separated)</label>
                <input type="text" id="rq-members" placeholder="e.g. Prabh, Simran, Kabir, Neha" required />
                <div class="hint">Used to assign individual private roles in Round 4.</div>
              </div>
              <button class="btn btn-primary btn-block" type="submit">Send Request to Host for Approval</button>
            </form>
          ` : `
            <form id="login-team-form">
              <div class="field">
                <label>Room Code</label>
                <input type="text" id="lg-room" class="mono" value="${escapeHtml(defRoom)}" required />
              </div>
              <div class="grid-2">
                <div class="field">
                  <label>Approved Team ID</label>
                  <input type="text" id="lg-tid" class="mono" placeholder="CA-01" required />
                </div>
                <div class="field">
                  <label>4-Digit PIN</label>
                  <input type="text" id="lg-pin" class="mono" placeholder="1234" required />
                </div>
              </div>
              <div class="field">
                <label>Your Name (especially for Round 4 Role Split)</label>
                <input type="text" id="lg-member" placeholder="Your first name" required />
              </div>
              <button class="btn btn-primary btn-block" type="submit">Enter Arena</button>
            </form>
          `}

          ${CFG.ALLOW_SOLO_PRACTICE ? `
            <div style="margin-top:14px; padding-top:12px; border-top:1px solid #e5e7eb; text-align:center;">
              <button class="btn btn-sm btn-blue" id="btn-solo-mode" type="button">Self-Practice Mode (Solo Learning)</button>
            </div>
          ` : ""}
        </div>
      `;

      document.getElementById("jt-req").onclick = () => { this.joinTab = "request"; this.render(); };
      document.getElementById("jt-login").onclick = () => { this.joinTab = "login"; this.render(); };

      const reqForm = document.getElementById("req-team-form");
      if (reqForm) {
        reqForm.onsubmit = (e) => {
          e.preventDefault();
          const roomCode = document.getElementById("rq-room").value.trim().toUpperCase();
          const teamName = document.getElementById("rq-name").value.trim();
          const size = Number(document.getElementById("rq-size").value);
          const members = document.getElementById("rq-members").value.split(",").map((s) => s.trim()).filter(Boolean);
          this.pendingReq = { roomCode, teamName, size, members };
          this.render();
          this.connectToHost(roomCode, () => {
            this.send({ type: "REQ_REGISTER", teamName, size, members });
          });
        };
      }

      const loginForm = document.getElementById("login-team-form");
      if (loginForm) {
        loginForm.onsubmit = (e) => {
          e.preventDefault();
          const roomCode = document.getElementById("lg-room").value.trim().toUpperCase();
          const teamId = document.getElementById("lg-tid").value.trim().toUpperCase();
          const pin = document.getElementById("lg-pin").value.trim();
          const memberName = document.getElementById("lg-member").value.trim();
          this.session = { roomCode, teamId, pin, teamName: teamId, memberName };
          this.connectToHost(roomCode, () => this.sendLoginPayload());
          this.render();
        };
      }

      const soloBtn = document.getElementById("btn-solo-mode");
      if (soloBtn && CFG.ALLOW_SOLO_PRACTICE) {
        soloBtn.onclick = () => this.startSoloPractice();
      }
    },

    async startSoloPractice() {
      try {
        await ensureQuestionsLoaded();
      } catch (err) {
        showToast("Could not load practice bank.");
        return;
      }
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
              <div class="option-list" data-solo-list="${q.id}">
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
            <button class="btn btn-sm btn-primary" id="req-retry">Reconnect / Resend</button>
            <button class="btn btn-sm" id="cancel-req">Cancel &amp; Go Back</button>
          </div>
        </div>
      `;
      this.bindDisconnectBanner();
      document.getElementById("req-retry").onclick = () => this.manualReconnect(false);
      document.getElementById("cancel-req").onclick = () => {
        this.pendingReq = null;
        this.render();
      };
    },

    renderOfflineFallback() {
      $app.innerHTML = `
        <div class="card card-strong" style="max-width:560px; margin:16px auto;">
          <span class="pill pill-orange" style="margin-bottom:10px;">Offline Safety Backup</span>
          <h2 class="card-title">Your Answers Are Saved!</h2>
          <p class="card-subtitle">Mobile signal dropped while submitting, so we generated a backup Score Sync Code. Copy or show this to the Host to sync your exact score in 2 seconds:</p>
          <textarea readonly id="off-code-box" class="mono" style="margin:12px 0; font-size:0.76rem; min-height:86px;">${escapeHtml(this.offlineCode)}</textarea>
          <div class="btn-row">
            <button class="btn btn-primary" id="copy-off-code">Copy Sync Code</button>
            <button class="btn" id="done-off-code">Host Imported It → Back to Lobby</button>
          </div>
        </div>
      `;
      document.getElementById("copy-off-code").onclick = () => copyTextToClipboard(this.offlineCode, "Backup Sync Code copied!");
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
          <td>${escapeHtml(t.teamName)} <span class="mono" style="font-size:0.74rem; color:#64748b;">(${t.teamId})</span></td>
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
              <p class="card-subtitle">Team ID: <strong class="mono">${escapeHtml(t.teamId)}</strong> · PIN: <strong class="mono">${escapeHtml(this.session.pin)}</strong> · ${t.size} Members (${escapeHtml(t.members.join(", "))})</p>
            </div>
            <button class="btn ${t.ready ? "btn-green" : "btn-primary"}" id="pl-ready-btn">
              ${t.ready ? "✓ Team Ready!" : "Tap When Ready"}
            </button>
          </div>

          <div class="grid-4" style="margin-top:10px;">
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
            <button class="btn btn-sm" id="lob-reconnect">Reconnect</button>
            <button class="btn btn-sm" id="lob-signout">Sign Out &amp; Clear Cache</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();
      document.getElementById("pl-ready-btn").onclick = () => {
        if (!this.send({ type: "SET_READY", ready: !t.ready })) {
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
      $app.innerHTML = `
        ${this.disconnectBannerHtml()}
        <div class="card card-strong" style="text-align:center; padding:30px 20px;">
          <span class="pill pill-green" style="margin-bottom:10px;">✓ Locked In &amp; Cache Cleared</span>
          <h2 class="card-title">Submission Recorded!</h2>
          <p class="card-subtitle" style="max-width:480px; margin:6px auto;">Raw round questions have been automatically cleared from your device cache. Hang tight while other teams wrap up or Host moves to the next stage.</p>
          <div class="btn-row" style="justify-content:center; margin-top:16px;">
            <button class="btn btn-sm btn-blue" id="wait-glossary">Review Cloud Glossary</button>
          </div>
        </div>
        ${this.renderLeaderboardBlock()}
      `;
      this.bindDisconnectBanner();
      document.getElementById("wait-glossary").onclick = openGlossaryModal;
    },

    /* ---------- ROUND 1: In-Place Option Toggle (Zero Scroll Jump!) ---------- */
    renderRound1() {
      const p = this.roundCache.payload;
      const ans = this.roundCache.answers || {};
      const answeredCount = Object.keys(ans).length;
      const rem = this.state.timer ? this.state.timer.remainingSec : 0;

      const qHtml = p.questions.map((q, idx) => `
        <div class="q-card">
          <div class="q-meta">
            <span class="pill pill-dark">Q${idx + 1} / ${p.questions.length}</span>
            <span class="pill">${escapeHtml(q.topic)} · +${p.pointsPerQ} pts</span>
          </div>
          <div style="font-weight:700; font-size:0.96rem; line-height:1.45;">${escapeHtml(q.question)}</div>
          <div class="option-list">
            ${q.options.map((opt, oi) => `
              <button type="button" class="option-btn ${Number(ans[q.id]) === oi ? "selected" : ""}" data-r1-q="${q.id}" data-r1-opt="${oi}">
                <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                <span>${escapeHtml(opt)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `).join("");

      $app.innerHTML = `
        <div id="r1-workspace">
          ${this.disconnectBannerHtml()}
          <div class="timer-banner">
            <div>
              <div style="font-weight:900; font-size:1rem;">${escapeHtml(p.title)} <span class="pill pill-orange ${this.state.timer.paused ? "" : "hidden"}" id="player-pause-pill">PAUSED</span></div>
              <div style="font-size:0.78rem; color:#525866;">Zero Negative Marking · Answered <strong id="r1-answered-top">${answeredCount}/${p.questions.length}</strong></div>
            </div>
            <span class="timer-clock mono" id="player-clock">${formatTime(rem)}</span>
          </div>

          ${qHtml}

          <div class="card card-strong" style="text-align:center;">
            <p class="card-subtitle" style="margin-bottom:12px;">Answered <strong id="r1-answered-bottom">${answeredCount} of ${p.questions.length}</strong>. No negative marking — try every question!</p>
            <button class="btn btn-primary btn-block" id="submit-r1-btn">Submit Round 1 Answers</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();
      document.querySelectorAll("[data-r1-q]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache) return;
          this.roundCache.answers[btn.dataset.r1Q] = Number(btn.dataset.r1Opt);
          this.saveRoundCache();
          // In-place toggle (no innerHTML rewrite!)
          const list = btn.closest(".option-list");
          if (list) list.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
          btn.classList.add("selected");
          const c = Object.keys(this.roundCache.answers).length;
          const topEl = document.getElementById("r1-answered-top");
          const botEl = document.getElementById("r1-answered-bottom");
          if (topEl) topEl.textContent = `${c}/${p.questions.length}`;
          if (botEl) botEl.textContent = `${c} of ${p.questions.length}`;
        };
      });

      document.getElementById("submit-r1-btn").onclick = () => this.submitRound1(false);
    },

    /* ---------- ROUND 2: Zero Answer Leak · In-Place Selection · Safe Modal ---------- */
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
        else badge = `<span class="pill pill-blue">🔒 Locked (Will grade on sync)</span>`;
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
    },

    renderRound2() {
      const p = this.roundCache.payload;
      const decs = this.roundCache.r2Decisions || {};
      const rem = this.state.timer ? this.state.timer.remainingSec : 0;
      const tally = this.computeR2LocalTally();

      const casesHtml = p.questions.map((c, idx) => {
        const d = decs[c.id];
        const draftSel = this.roundCache.answers[c.id];
        if (d) {
          return `<div class="q-card locked" id="r2-card-${c.id}">${this.r2LockedCardHtml(c, d, tally.pts, tally.halfCut)}</div>`;
        }

        return `
          <div class="q-card" id="r2-card-${c.id}">
            <div class="q-meta">
              <span class="pill pill-dark">Case ${idx + 1} / ${p.questions.length}</span>
              <span class="pill">${escapeHtml(c.topic)} · +${tally.pts} pts</span>
            </div>
            <h3 style="margin:0 0 6px; font-size:1rem;">${escapeHtml(c.title)}</h3>
            <div class="scenario-box">${escapeHtml(c.scenario)}</div>
            <div style="font-weight:700; font-size:0.93rem;">${escapeHtml(c.question)}</div>
            <div class="option-list">
              ${c.options.map((opt, oi) => `
                <button type="button" class="option-btn ${Number(draftSel) === oi ? "selected" : ""}" data-r2-c="${c.id}" data-r2-opt="${oi}">
                  <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `).join("")}
            </div>
            <div class="btn-row" style="margin-top:12px;">
              <button class="btn btn-primary btn-sm" data-r2-lock="${c.id}" ${draftSel == null ? "disabled" : ""}>Confirm &amp; Lock Answer</button>
              <button class="btn btn-sm" data-r2-skip="${c.id}">Skip Case (0 pts · Keeps Shield)</button>
            </div>
          </div>
        `;
      }).join("");

      $app.innerHTML = `
        <div id="r2-workspace">
          ${this.disconnectBannerHtml()}
          <div class="timer-banner">
            <div>
              <div style="font-weight:900; font-size:1rem;">${escapeHtml(p.title)} <span class="pill pill-orange ${this.state.timer.paused ? "" : "hidden"}" id="player-pause-pill">PAUSED</span></div>
              <div class="btn-row" style="margin-top:4px;">
                <span class="pill ${tally.mistakes === 0 ? "pill-green" : "pill-red"}" id="r2-shield-pill">
                  ${tally.mistakes === 0 ? "🛡️ 1st Mistake VOID Shield: ACTIVE" : `⚠️ Shield Used (${tally.mistakes} mistake${tally.mistakes > 1 ? "s" : ""}) · Next Wrong = -${tally.halfCut} pts`}
                </span>
                <span class="pill" id="r2-locked-pill">Locked: ${tally.lockedCount}/${p.questions.length}</span>
                <span class="pill pill-blue" id="r2-score-pill">Live Score: ${tally.liveScore}</span>
              </div>
            </div>
            <span class="timer-clock mono" id="player-clock">${formatTime(rem)}</span>
          </div>

          ${casesHtml}

          <div class="card card-strong" style="text-align:center;">
            <p class="card-subtitle" style="margin-bottom:10px;">Locked <strong id="r2-locked-bottom">${tally.lockedCount} of ${p.questions.length}</strong> cases. Submit when finished (or auto-submits at 00:00).</p>
            <button class="btn btn-primary btn-block" id="submit-r2-btn">Finish &amp; Submit Round 2</button>
          </div>
        </div>
      `;

      this.bindDisconnectBanner();

      // In-place option selection
      document.querySelectorAll("[data-r2-c]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache) return;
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
          const c = p.questions.find((x) => x.id === cid);
          const sel = this.roundCache.answers[cid];
          if (!c || sel == null) return;

          const cur = this.computeR2LocalTally();
          const warnText = cur.mistakes === 0
            ? `If wrong, this uses your <strong>1st Mistake VOID Shield</strong> (0 marks deducted).`
            : `Your Void Shield is already used! If wrong, <strong>-${cur.halfCut} marks (50%)</strong> will be cut.`;

          openModal(`
            <h3 class="card-title">Confirm &amp; Lock ${escapeHtml(c.title)}?</h3>
            <p class="card-subtitle" style="margin-top:6px;">Once locked, you cannot change this answer.</p>
            <div class="alert alert-info" style="margin-top:12px;">
              <strong>Your Selection (${String.fromCharCode(65 + sel)}):</strong><br>
              ${escapeHtml(c.options[sel])}
            </div>
            <div class="alert ${cur.mistakes === 0 ? "alert-warn" : "alert-danger"}">${warnText}</div>
            <div class="btn-row">
              <button class="btn btn-primary" id="r2-confirm-yes">Yes, Lock This Answer</button>
              <button class="btn" id="r2-confirm-no">Go Back</button>
            </div>
          `);
          document.getElementById("r2-confirm-no").onclick = closeModal;
          document.getElementById("r2-confirm-yes").onclick = () => {
            // Null-safe guard in case timer ended while modal was open
            if (!this.roundCache || this.roundCache.roundId !== "round2") {
              closeModal();
              return;
            }
            this.roundCache.r2Decisions[cid] = { skipped: false, selectedIndex: sel, outcome: "pending" };
            this.saveRoundCache();
            closeModal();
            this.updateR2CaseInPlace(cid);
            // Send to Host for authoritative zero-leak verification!
            this.send({ type: "LOCK_R2_CASE", caseId: cid, selectedIndex: sel, skipped: false });
          };
        };
      });

      document.querySelectorAll("[data-r2-skip]").forEach((btn) => {
        btn.onclick = () => {
          if (!this.roundCache || this.roundCache.roundId !== "round2") return;
          const cid = btn.dataset.r2Skip;
          if (!confirm("Skip this case? You get 0 pts and it will NOT count as a mistake.")) return;
          this.roundCache.r2Decisions[cid] = { skipped: true, selectedIndex: null, outcome: "skipped" };
          this.saveRoundCache();
          this.updateR2CaseInPlace(cid);
          this.send({ type: "LOCK_R2_CASE", caseId: cid, selectedIndex: null, skipped: true });
        };
      });

      document.getElementById("submit-r2-btn").onclick = () => this.submitRound2(false);
    },

    /* ---------- ROUND 3: Keyboard-Safe Short-Answer Workspace ---------- */
    renderRound3() {
      const p = this.roundCache.payload;
      const q = p.question;
      const rem = this.state.timer ? this.state.timer.remainingSec : 0;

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
        this.saveRoundCache();
      };
      document.getElementById("submit-r3-btn").onclick = () => this.submitRound3Prompt(false);
    },

    /* ---------- ROUND 4: Silent Crisis Finale (Case-Insensitive 1-Role Lock + In-Place Selection) ---------- */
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
        document.getElementById("pick-3b").onclick = () => this.send({ type: "SET_R4_MODE", mode: "3B" });
        document.getElementById("pick-3c").onclick = () => this.send({ type: "SET_R4_MODE", mode: "3C" });
        return;
      }

      const mode = t.r4Mode || (t.size === 4 ? "4S" : "3B");
      const tracks = mode === "3C" ? p.overviewTracks : p.specialistTracks;

      const activeTrackId = this.roundCache.r4ActiveTrackId;
      if (activeTrackId) {
        const track = tracks.find((tr) => tr.id === activeTrackId);
        if (track) {
          const ans = this.roundCache.answers || {};
          const rem4 = this.roundCache.r4TrackEndsAt
            ? Math.max(0, Math.ceil((this.roundCache.r4TrackEndsAt - Date.now()) / 1000))
            : p.minutesPerTrack * 60;

          $app.innerHTML = `
            <div id="r4-workspace-active">
              ${this.disconnectBannerHtml()}
              ${observerBanner}
              <div class="timer-banner">
                <div>
                  <div style="font-size:0.74rem; font-weight:800; color:${track.color}; text-transform:uppercase;">NO TALKING · PRIVATE ROLE (${escapeHtml(this.session.memberName)})</div>
                  <div style="font-weight:900; font-size:1.05rem;">${escapeHtml(track.name)} · ${escapeHtml(track.pillar)}</div>
                </div>
                <span class="timer-clock mono" id="r4-track-clock">${formatTime(rem4)}</span>
              </div>

              <div class="card" style="border-left:5px solid ${track.color};">
                <div style="font-weight:800; font-size:0.86rem; margin-bottom:6px;">30-Second Role Primer (Read Before Answering!)</div>
                <ul style="margin:0 0 0 18px; padding:0; font-size:0.86rem; line-height:1.5; color:#334155;">
                  ${track.primer.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
                </ul>
              </div>

              ${track.questions.map((q, idx) => `
                <div class="q-card">
                  <div class="q-meta">
                    <span class="pill pill-dark">Crisis Task ${idx + 1} / ${track.questions.length}</span>
                  </div>
                  <div style="font-weight:700; font-size:0.95rem; line-height:1.45;">${escapeHtml(q.question)}</div>
                  <div class="option-list">
                    ${q.options.map((opt, oi) => `
                      <button type="button" class="option-btn ${Number(ans[q.id]) === oi ? "selected" : ""}" data-r4-q="${q.id}" data-r4-opt="${oi}">
                        <span class="option-letter">${String.fromCharCode(65 + oi)}</span>
                        <span>${escapeHtml(opt)}</span>
                      </button>
                    `).join("")}
                  </div>
                </div>
              `).join("")}

              <button class="btn btn-primary btn-block" id="submit-r4-track">Submit My Role Track</button>
            </div>
          `;

          this.bindDisconnectBanner();
          // In-place option selection
          document.querySelectorAll("[data-r4-q]").forEach((btn) => {
            btn.onclick = () => {
              if (!this.roundCache) return;
              this.roundCache.answers[btn.dataset.r4Q] = Number(btn.dataset.r4Opt);
              this.saveRoundCache();
              const list = btn.closest(".option-list");
              if (list) list.querySelectorAll(".option-btn").forEach((b) => b.classList.remove("selected"));
              btn.classList.add("selected");
            };
          });
          document.getElementById("submit-r4-track").onclick = () => this.submitRound4Track(false);
          return;
        }
      }

      // Role Claim Board — case-insensitive & enforces 1 role per teammate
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
        btn.onclick = () => {
          if (!this.send({ type: "CLAIM_R4_TRACK", trackId: btn.dataset.claimTrack, memberName: this.session.memberName })) {
            showToast("Offline — tap Reconnect first.");
          }
        };
      });
    },

    /* ---------- FINAL CLOUD ARENA REPORT CARD + SMART CACHE WIPE ---------- */
    renderReportCard() {
      const t = this.state.team;
      const rep = this.state.report || { rank: "-", totalTeams: "-", scores: t.scores, total: 0, takeaways: [] };

      $app.innerHTML = `
        <div class="card card-strong">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:14px;">
            <div>
              <span class="event-badge">Official Cloud Arena Report Card</span>
              <h2 class="card-title" style="font-size:1.4rem;">${escapeHtml(t.teamName)}</h2>
              <p class="card-subtitle">Team ID: <strong class="mono">${escapeHtml(t.teamId)}</strong> · Members: ${escapeHtml(t.members.join(", "))}</p>
            </div>
            <div style="text-align:right;">
              <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; color:#525866;">Final Standing</div>
              <div style="font-size:2rem; font-weight:900; line-height:1;">#${rep.rank} <span style="font-size:0.9rem; color:#64748b;">/ ${rep.totalTeams}</span></div>
              <div style="font-size:0.9rem; font-weight:800; color:#0077ff; margin-top:4px;">Total: ${rep.total} pts</div>
            </div>
          </div>

          <div class="grid-4" style="margin-bottom:16px;">
            <div class="stat-box"><div class="stat-label">R1 · Foundations</div><div class="stat-value">${rep.scores.round1 ?? "—"}</div></div>
            <div class="stat-box"><div class="stat-label">R2 · Case Diagnosis</div><div class="stat-value">${rep.scores.round2 ?? "—"}</div></div>
            <div class="stat-box"><div class="stat-label">R3 · Short Answers</div><div class="stat-value">${rep.scores.round3 ?? "—"}</div></div>
            <div class="stat-box"><div class="stat-label">R4 · Crisis Finale</div><div class="stat-value">${rep.eligibleR4 ? (rep.scores.round4 ?? "—") : "Obs"}</div></div>
          </div>

          <div style="border-top:2px solid #111; padding-top:14px;">
            <h3 class="card-title" style="font-size:1rem; margin-bottom:8px;">What Clicked Today — Your Personalized Cloud Takeaways</h3>
            ${(rep.takeaways || []).map((item) => `
              <div style="padding:9px 12px; background:#f8fafc; border-left:4px solid #0077ff; border-radius:0 8px 8px 0; margin-bottom:8px; font-size:0.88rem;">
                <strong>${escapeHtml(item.topic)}:</strong> ${escapeHtml(item.takeaway)}
              </div>
            `).join("")}
          </div>

          <div class="btn-row no-print" style="margin-top:18px; padding-top:14px; border-top:1px solid #e5e7eb;">
            <button class="btn btn-primary" id="rc-print">Save / Print Report Card</button>
            <button class="btn btn-blue" id="rc-glossary">Cloud Glossary</button>
            <button class="btn btn-danger" id="rc-signout">Sign Out &amp; Clear Device Cache</button>
          </div>
        </div>
      `;

      document.getElementById("rc-print").onclick = () => window.print();
      document.getElementById("rc-glossary").onclick = openGlossaryModal;
      document.getElementById("rc-signout").onclick = () => this.fullSignOutAndWipe();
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
