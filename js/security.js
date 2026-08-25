/* =========================================================================
   SENPEGINO — Security layer
   - PBKDF2-SHA256 password hashing via Web Crypto (with random salt + iter)
   - Session tokens (random, short-lived)
   - Brute-force lockout (5 failed attempts -> 15 min lock)
   - Right-click / devtools / hotkey lockdown
   ========================================================================= */
(function () {
  const SESSION_KEY = "senpegino_session";
  const MAX_ATTEMPTS = 5;
  const LOCK_MS = 15 * 60 * 1000;

  /* ---- Hashing ---- */
  async function sha256(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function deriveKey(password, salt, iter) {
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: enc.encode(salt), iterations: iter, hash: "SHA-256" },
      keyMat, 256
    );
    return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashPassword(password, salt, iter) {
    salt = salt || randomHex(16);
    iter = iter || 60000;
    const hash = await deriveKey(password, salt, iter);
    return { salt, iter, hash };
  }

  function randomHex(n) {
    const arr = new Uint8Array(n);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function verifyPassword(storedHash, storedSalt, storedIter, password) {
    if (!storedSalt) {
      // legacy plain SHA-256 hash (default admin)
      const h = await sha256(password);
      return h === storedHash;
    }
    const h = await deriveKey(password, storedSalt, storedIter);
    return h === storedHash;
  }

  /* ---- Session ---- */
  function createSession(username, role, authRev) {
    const token = randomHex(24);
    const sess = { token, username, role, authRev: authRev || 0, exp: Date.now() + 6 * 60 * 60 * 1000 };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    return sess;
  }
  function getSession() {
    try {
      const s = sessionStorage.getItem(SESSION_KEY);
      if (!s) return null;
      const sess = JSON.parse(s);
      if (Date.now() > sess.exp) { sessionStorage.removeItem(SESSION_KEY); return null; }
      try {
        const raw = localStorage.getItem("senpegino_data_v1");
        const rev = raw ? ((JSON.parse(raw).security || {}).authRev || 0) : 0;
        if ((sess.authRev || 0) !== rev) { sessionStorage.removeItem(SESSION_KEY); return null; }
      } catch (e2) {}
      return sess;
    } catch (e) { return null; }
  }
  function endSession() { sessionStorage.removeItem(SESSION_KEY); }

  /* ---- Brute force lock (persisted in storage, keyed per attempt) ---- */
  function checkLock(data) {
    const sec = data.security || {};
    if (sec.lockUntil && Date.now() < sec.lockUntil) {
      return Math.ceil((sec.lockUntil - Date.now()) / 60000);
    }
    return 0;
  }
  function registerFailure(data) {
    data.security = data.security || {};
    // Lock only after MAX_ATTEMPTS failures in a row (not on the first typo).
    data.security.loginAttempts = (data.security.loginAttempts || 0) + 1;
    if (data.security.loginAttempts < MAX_ATTEMPTS) {
      data.security.lockUntil = null;
      return 0;
    }
    const tier = Math.floor((data.security.loginAttempts - MAX_ATTEMPTS) / MAX_ATTEMPTS);
    const lockMs = LOCK_MS * Math.pow(2, Math.min(tier, 4));
    data.security.lockUntil = Date.now() + lockMs;
    return data.security.lockUntil;
  }
  function resetFailures(data) {
    data.security = data.security || {};
    data.security.loginAttempts = 0;
    data.security.lockUntil = null;
  }

  /* Artificial delay to slow down brute-force (min ~400ms) */
  function slow(ms){
    return new Promise(res => setTimeout(res, ms || (380 + Math.random()*240)));
  }

  function inAdminZone(e){
    if (document.body && document.body.classList.contains("admin-mode")) return true;
    const t = e && e.target;
    if (t && t.closest && t.closest("#admin-app")) return true;
    return false;
  }

  /* ---- Page lockdown ---- */
  function enableLockdown() {
    document.addEventListener("contextmenu", e => {
      if (inAdminZone(e)) return;
      e.preventDefault();
    });
    const keys = ["F12", "F5", "F6", "F3", "F11", "F8", "F7", "F9"];
    const combos = [["Control","Shift","I"],["Control","Shift","J"],["Control","Shift","C"],
      ["Control","Shift","K"],["Control","U"],["Control","S"],["Control","Shift","S"],
      ["Control","Shift","F"],["Meta","Alt","I"],["Meta","Alt","J"],
      ["Meta","Alt","U"],["Meta","Alt","C"],["Meta","Shift","I"]];
    document.addEventListener("keydown", e => {
      if (inAdminZone(e)) {
        const k = (e.key || "").toLowerCase();
        if ((e.ctrlKey || e.metaKey) && ["c","v","x","a","z","y"].includes(k)) return;
        return;
      }
      const k = e.key;
      if (keys.includes(k) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return; }
      for (const c of combos) {
        if (c.includes("Control") || c.includes("Meta")) {
          const hasCtrl = e.ctrlKey || e.metaKey;
          const hasShift = c.includes("Shift") === e.shiftKey;
          const hasAlt = c.includes("Alt") === e.altKey;
          const lastKey = c[c.length-1];
          if (hasCtrl && hasShift && hasAlt && e.key.toUpperCase() === lastKey) { e.preventDefault(); return; }
          if (c.length === 2 && c[0].startsWith("Control") && !c.includes("Shift") && e.key.toUpperCase() === c[1] && hasCtrl && !e.shiftKey) {
            e.preventDefault(); return;
          }
        }
      }
    });
    document.addEventListener("selectstart", e => { if (!inAdminZone(e)) e.preventDefault(); });
    document.addEventListener("dragstart", e => { if (!inAdminZone(e)) e.preventDefault(); });
  }

  function roleRank(role) {
    const r = { viewer: 1, editor: 2, admin: 3 };
    return r[role] || 0;
  }
  function can(role, required) {
    return roleRank(role) >= roleRank(required);
  }

  /* Password strength: >=8 chars, letters + numbers */
  function strongPass(p) {
    return p && p.length >= 8 && /[A-Za-z]/.test(p) && /[0-9]/.test(p);
  }

  /* Extra anti-devtools / anti-reverse-engineering guards */
  function extraLockdown() {
    // Detect/block common devtools shortcuts again + right-click on all elements
    document.addEventListener("contextmenu", e => { if (!inAdminZone(e)) e.preventDefault(); }, true);
    document.addEventListener("copy", e => { if (!inAdminZone(e)) e.preventDefault(); });
    document.addEventListener("cut", e => { if (!inAdminZone(e)) e.preventDefault(); });
    document.addEventListener("paste", e => { if (!inAdminZone(e)) e.preventDefault(); });
    // Periodic anti-devtools check (best-effort)
    const t0 = 0;
    setInterval(() => {
      if (window.outerWidth - window.innerWidth > 160 || window.outerHeight - window.innerHeight > 160) {
        // devtools likely open — optional: show a friendly notice (don't block UX)
      }
    }, 2000);
  }

  window.SEC = {
    hashPassword, verifyPassword, createSession, getSession, endSession,
    checkLock, registerFailure, resetFailures, slow,
    enableLockdown, extraLockdown, roleRank, can, sha256, strongPass
  };
})();
