/* ============================================================================
 * BUZZER & BYTES: CLOUD ARENA — Supabase HTTPS Adapter (Zero Dependencies)
 * Uses standard HTTPS fetch() against Supabase PostgREST + RPC.
 * Works on Jio/Airtel 4G/5G, campus Wi-Fi, and cafe networks with zero CGNAT
 * or WebSocket drops.
 * ============================================================================ */

(function () {
  "use strict";

  const CFG = window.CLOUD_ARENA_CONFIG || {};

  function isConfigured() {
    const mode = String(CFG.BACKEND_MODE || "auto").toLowerCase();
    if (mode === "peerjs") return false;
    const url = String(CFG.SUPABASE_URL || "").trim();
    const key = String(CFG.SUPABASE_ANON_KEY || "").trim();
    return url.startsWith("http") && key.length > 10;
  }

  function getActiveBackend() {
    return isConfigured() ? "supabase" : "peerjs";
  }

  function baseUrl() {
    return String(CFG.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  }

  function headers(extra) {
    const key = String(CFG.SUPABASE_ANON_KEY || "").trim();
    return Object.assign(
      {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json"
      },
      extra || {}
    );
  }

  async function req(method, path, body, extraHeaders, timeoutMs = 10000) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(baseUrl() + path, {
        method,
        headers: headers(extraHeaders),
        body: body != null ? JSON.stringify(body) : undefined,
        signal: ctrl ? ctrl.signal : undefined
      });
      const text = await res.text();
      let data = null;
      if (text) {
        try { data = JSON.parse(text); } catch (e) { data = text; }
      }
      if (!res.ok) {
        const err = new Error((data && data.message) || `HTTP ${res.status}`);
        err.status = res.status;
        err.code = data && data.code;
        err.data = data;
        throw err;
      }
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const enc = encodeURIComponent;

  window.CLOUD_ARENA_SB = {
    isConfigured,
    getActiveBackend,

    /* ----- Room State (Admin writes; Players read) ----- */
    async upsertRoom(roomCode, stateObj) {
      return req(
        "POST",
        "/rest/v1/arena_rooms?on_conflict=room_code",
        {
          room_code: roomCode,
          state: stateObj,
          updated_at: new Date().toISOString()
        },
        { Prefer: "resolution=merge-duplicates,return=minimal" }
      );
    },

    async getRoom(roomCode) {
      const rows = await req("GET", `/rest/v1/arena_rooms?room_code=eq.${enc(roomCode)}&select=*`);
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    /* ----- Teams ----- */
    async listTeams(roomCode) {
      const rows = await req("GET", `/rest/v1/arena_teams?room_code=eq.${enc(roomCode)}&order=created_at.asc&select=*`);
      return Array.isArray(rows) ? rows : [];
    },

    async createPendingTeam(roomCode, teamName, size, members, customPin) {
      const cleanPin = String(customPin || "").replace(/[^0-9]/g, "").slice(0, 6);
      const rows = await req(
        "POST",
        "/rest/v1/arena_teams",
        {
          room_code: roomCode,
          status: "pending",
          pin: cleanPin.length >= 4 ? cleanPin : null,
          team_name: teamName,
          size: Number(size) === 3 ? 3 : 4,
          members: Array.isArray(members) ? members : [],
          last_seen: new Date().toISOString()
        },
        { Prefer: "return=representation" }
      );
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    async getTeamByRowId(rowId) {
      const rows = await req("GET", `/rest/v1/arena_teams?id=eq.${enc(rowId)}&select=*`);
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    async getTeamByTeamId(roomCode, teamId) {
      const rows = await req(
        "GET",
        `/rest/v1/arena_teams?room_code=eq.${enc(roomCode)}&team_id=eq.${enc(teamId)}&status=eq.approved&select=*`
      );
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    async loginTeam(roomCode, teamId, pin) {
      const rows = await req(
        "GET",
        `/rest/v1/arena_teams?room_code=eq.${enc(roomCode)}&team_id=eq.${enc(teamId)}&pin=eq.${enc(pin)}&status=eq.approved&select=*`
      );
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    async createApprovedTeam(roomCode, teamObj) {
      const rows = await req(
        "POST",
        "/rest/v1/arena_teams",
        {
          room_code: roomCode,
          status: "approved",
          team_id: teamObj.teamId,
          pin: teamObj.pin,
          team_name: teamObj.teamName,
          size: teamObj.size,
          members: teamObj.members || [],
          ready: false,
          r4_mode: teamObj.r4Mode || null,
          r4_claims: teamObj.r4Claims || {},
          r4_override: teamObj.r4Override || "auto",
          bonus: teamObj.scores ? teamObj.scores.bonus || 0 : 0,
          scores: teamObj.scores || { round1: null, round2: null, round3: null, round4: null, bonus: 0 },
          last_seen: new Date().toISOString()
        },
        { Prefer: "return=representation" }
      );
      return Array.isArray(rows) && rows.length ? rows[0] : null;
    },

    async patchTeamByRowId(rowId, patch) {
      return req("PATCH", `/rest/v1/arena_teams?id=eq.${enc(rowId)}`, patch, { Prefer: "return=minimal" });
    },

    async patchTeamByTeamId(roomCode, teamId, patch) {
      return req(
        "PATCH",
        `/rest/v1/arena_teams?room_code=eq.${enc(roomCode)}&team_id=eq.${enc(teamId)}`,
        patch,
        { Prefer: "return=minimal" }
      );
    },

    async deleteTeam(roomCode, teamId) {
      await req("DELETE", `/rest/v1/arena_submissions?room_code=eq.${enc(roomCode)}&team_id=eq.${enc(teamId)}`, null, { Prefer: "return=minimal" });
      return req("DELETE", `/rest/v1/arena_teams?room_code=eq.${enc(roomCode)}&team_id=eq.${enc(teamId)}`, null, { Prefer: "return=minimal" });
    },

    /* ----- Atomic Round 4 Role Claim RPC ----- */
    async claimR4Track(roomCode, teamId, trackId, memberName) {
      return req("POST", "/rest/v1/rpc/claim_r4_track", {
        p_room_code: roomCode,
        p_team_id: teamId,
        p_track_id: trackId,
        p_member_name: memberName
      });
    },

    /* ----- Submissions (Unique constraint blocks duplicates at DB level!) ----- */
    async insertSubmission(roomCode, teamId, roundId, subKey, memberName, payload, overwrite = false) {
      const body = {
        room_code: roomCode,
        team_id: teamId,
        round_id: roundId,
        sub_key: subKey || "main",
        member_name: memberName || null,
        payload: payload || {}
      };
      if (overwrite) {
        await req(
          "POST",
          "/rest/v1/arena_submissions?on_conflict=room_code,team_id,round_id,sub_key",
          body,
          { Prefer: "resolution=merge-duplicates,return=minimal" }
        );
        return { ok: true, duplicate: false };
      }
      try {
        await req("POST", "/rest/v1/arena_submissions", body, { Prefer: "return=minimal" });
        return { ok: true, duplicate: false };
      } catch (err) {
        if (err.status === 409 || err.code === "23505") {
          return { ok: true, duplicate: true };
        }
        throw err;
      }
    },

    async listSubmissions(roomCode, teamId) {
      let path = `/rest/v1/arena_submissions?room_code=eq.${enc(roomCode)}&order=created_at.asc&select=*`;
      if (teamId) path += `&team_id=eq.${enc(teamId)}`;
      const rows = await req("GET", path);
      return Array.isArray(rows) ? rows : [];
    },

    async gradeSubmission(subId, gradedResult) {
      return req(
        "PATCH",
        `/rest/v1/arena_submissions?id=eq.${enc(subId)}`,
        { graded_result: gradedResult },
        { Prefer: "return=minimal" }
      );
    },

    async resetRoom(roomCode) {
      await req("DELETE", `/rest/v1/arena_submissions?room_code=eq.${enc(roomCode)}`, null, { Prefer: "return=minimal" });
      await req("DELETE", `/rest/v1/arena_teams?room_code=eq.${enc(roomCode)}`, null, { Prefer: "return=minimal" });
      await req("DELETE", `/rest/v1/arena_rooms?room_code=eq.${enc(roomCode)}`, null, { Prefer: "return=minimal" });
    }
  };
})();
