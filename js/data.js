/* =========================================================================
   SENPEGINO — Data & Storage layer
   Persistence model (works like a real site):
   - Primary store: localStorage (instant, works everywhere).
   - Git-based store: data/data.json committed to the GitHub repo.
       • On load, if a data.json exists in the repo it is fetched and merged
         so content survives across visitors/devices (GitHub Pages mode).
       • On every change, a debounced auto-commit pushes data.json via the
         GitHub Contents API (requires a Personal Access Token configured
         in Admin → GitHub Sync).
   ========================================================================= */
(function () {
  const LS_KEY = "senpegino_data_v1";
  const GH_KEY = "senpegino_gh_config";
  const REMOTE_KEY = "senpegino_remote_ts";
  let dataPath = "data/data.json";

  function clone(o){ return JSON.parse(JSON.stringify(o)); }

  function load() {
    let data = clone(window.SENPEGINO_DEFAULT);
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) data = deepMerge(data, JSON.parse(raw));
    } catch (e) { console.warn("Data load failed", e); }
    ensureAdmin(data);
    scrubJunkText(data);
    if (window.THEMES && window.THEMES.overlayPrefs && data.meta) window.THEMES.overlayPrefs(data.meta);
    return data;
  }

  function isJunkText(s){
    s = String(s || "");
    return /URL Source:|User Agreement|authwall|linkedin-tc-auth|Skip to main content|Cookie Policy|sign in to view/i.test(s)
      || (s.length > 80 && /https?:\/\/www\.linkedin\.com/i.test(s) && /privacy/i.test(s));
  }

  function scrubJunkText(data){
    const def = window.SENPEGINO_DEFAULT;
    if (data.profile) {
      if (isJunkText(data.profile.bioFa)) data.profile.bioFa = def.profile.bioFa;
      if (isJunkText(data.profile.bioEn)) data.profile.bioEn = def.profile.bioEn;
      if (isJunkText(data.profile.titleFa)) data.profile.titleFa = def.profile.titleFa;
      if (isJunkText(data.profile.titleEn)) data.profile.titleEn = def.profile.titleEn;
    }
    if (data.linkedin) {
      if (isJunkText(data.linkedin.summary)) data.linkedin.summary = "";
      if (isJunkText(data.linkedin.headline)) data.linkedin.headline = "";
    }
  }

  function ensureAdmin(data) {
    if (!data.users) data.users = [];
    if (data.users.length === 0) {
      data.users.push({ id:"u_admin", username:window.SENPEGINO_ADMIN.username, passHash:window.SENPEGINO_ADMIN.passHash, role:"admin", main:true });
    } else if (!data.users.some(u => u.main)) {
      const a = data.users.find(u => u.role === "admin") || data.users[0];
      a.main = true;
    }
    // ensure only one main admin
    const mains = data.users.filter(u=>u.main);
    if (mains.length > 1) { mains.slice(1).forEach(u=>u.main=false); }
  }

  function deepMerge(base, override) {
    if (Array.isArray(base) || Array.isArray(override)) return (override!==undefined&&override!==null)?clone(override):clone(base);
    if (base && typeof base==="object" && override && typeof override==="object") {
      const out = clone(base);
      for (const k in override) { if (k in out) out[k]=deepMerge(out[k],override[k]); else out[k]=clone(override[k]); }
      return out;
    }
    return (override!==undefined)?override:base;
  }

  function save(data) {
    try {
      data._ts = Date.now();
      if (window.THEMES && window.THEMES.readOptimized != null) {
        const o = window.THEMES.readOptimized();
        if (o !== null && data.meta) data.meta.optimized = o;
      }
      localStorage.setItem(LS_KEY, JSON.stringify(data));
      localStorage.setItem(REMOTE_KEY, String(data._ts));
    } catch(e){ console.error("Save failed", e); }
    schedulePush(data);
    scheduleHostSave(data);
  }

  const HOST_SECRET = "senpegino-host-2026";
  let hostSaveTimer = null;
  let hostAvailable = null;

  async function detectHost() {
    if (hostAvailable !== null) return hostAvailable;
    try {
      const r = await fetch("api/save.php", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        hostAvailable = !!(j && j.canSave);
        return hostAvailable;
      }
    } catch (e) {}
    try {
      const r = await fetch("api/save", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        hostAvailable = !!(j && j.canSave);
        return hostAvailable;
      }
    } catch (e) {}
    hostAvailable = false;
    return false;
  }

  function scheduleHostSave(data) {
    clearTimeout(hostSaveTimer);
    hostSaveTimer = setTimeout(() => { pushToHost(data).catch(() => {}); }, 800);
  }

  async function pushToHost(data) {
    const ok = await detectHost();
    if (!ok) return false;
    const endpoints = ["api/save.php", "api/save"];
    for (const ep of endpoints) {
      try {
        const r = await fetch(ep, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Host-Secret": HOST_SECRET },
          body: JSON.stringify(data)
        });
        if (r.ok) {
          localStorage.setItem(REMOTE_KEY, String(Date.now()));
          return true;
        }
      } catch (e) {}
    }
    return false;
  }

  /* ---- GitHub sync (git-based persistence) ---- */
  function getGhConfig(){ try{ const c=localStorage.getItem(GH_KEY); return c?JSON.parse(c):null; }catch(e){ return null; } }

  let pushTimer = null;
  function schedulePush(data){
    const cfg = getGhConfig();
    if (!cfg || !cfg.token || !cfg.repo) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(()=>{ pushToGithub(data).catch(()=>{}); }, 1200);
  }

  async function pushToGithub(data) {
    const cfg = getGhConfig();
    if (!cfg || !cfg.token || !cfg.repo) throw new Error("GitHub not configured");
    const path = cfg.dataPath || "data/data.json";
    const url = `https://api.github.com/repos/${cfg.repo}/contents/${path}`;
    const headers = { "Authorization":`Bearer ${cfg.token}`, "Accept":"application/vnd.github+json" };
    const body = { message:`Auto-save Senpegino ${new Date().toISOString()}`, content:b64(JSON.stringify(data,null,2)) };
    try {
      const ex = await fetch(url,{ headers });
      if (ex.ok) { const j=await ex.json(); body.sha=j.sha; }
    } catch(e){ /* new file */ }
    const r = await fetch(url,{ method:"PUT", headers, body:JSON.stringify(body) });
    if (!r.ok) throw new Error("GitHub push failed: "+r.status);
    localStorage.setItem(REMOTE_KEY, String(Date.now()));
    return true;
  }

  /* ---- Load remote data.json (GitHub Pages deployed content) ---- */
  async function loadFromRemote() {
    try {
      const cfg = getGhConfig();
      const paths = [];
      if (cfg && cfg.dataPath) paths.push(cfg.dataPath);
      paths.push(dataPath, "./data/data.json");
      let remote = null;
      for (const p of paths) {
        try {
          const r = await fetch(p, { cache:"no-store" });
          if (r.ok) { remote = await r.json(); break; }
        } catch(e){}
      }
      if (!remote || !remote.meta) return null;

      const isAdmin = !!(window.SEC && window.SEC.getSession && window.SEC.getSession());
      const localRaw = localStorage.getItem(LS_KEY);
      const localTs = Number(localStorage.getItem(REMOTE_KEY) || 0);
      const remoteTs = Number(remote._ts || 0);

      // Visitors on GitHub Pages always see the published data.json.
      // Admin keeps unsaved local edits only if they are newer than the repo.
      if (!isAdmin) {
        const merged = deepMerge(clone(window.SENPEGINO_DEFAULT), remote);
        ensureAdmin(merged);
        localStorage.setItem(LS_KEY, JSON.stringify(merged));
        if (window.THEMES && window.THEMES.overlayPrefs && merged.meta) window.THEMES.overlayPrefs(merged.meta);
        return merged;
      }
      if (localRaw && localTs >= remoteTs && localTs !== 0) return null;
      const merged = deepMerge(clone(window.SENPEGINO_DEFAULT), remote);
      ensureAdmin(merged);
      localStorage.setItem(LS_KEY, JSON.stringify(merged));
      if (window.THEMES && window.THEMES.overlayPrefs && merged.meta) window.THEMES.overlayPrefs(merged.meta);
      return merged;
    } catch(e) { return null; }
  }

  function absUrl(u){
    u = String(u || "").trim().replace(/^[\s\/]+/, "");
    if (!u || u === "#") return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (u.startsWith("//")) return "https:" + u;
    if (/^(www\.)?linkedin\.com/i.test(u) || /^[\w.-]+\.[a-z]{2,}([\/:?#]|$)/i.test(u))
      return "https://" + u.replace(/^\/+/, "");
    return u;
  }

  function parseLiInput(raw){
    raw = String(raw || "").trim();
    const m = raw.match(/linkedin\.com\/in\/([^\/?#\s]+)/i);
    if (m) {
      const slug = decodeURIComponent(m[1]);
      return { slug, url: "https://www.linkedin.com/in/" + slug };
    }
    if (/^https?:\/\//i.test(raw)) return { slug: "", url: absUrl(raw) };
    const slug = raw.replace(/^@/, "").replace(/\s+/g, "-").replace(/[^a-zA-Z0-9_-]/g, "");
    if (slug) return { slug, url: "https://www.linkedin.com/in/" + slug };
    return { slug: "", url: "" };
  }

  function syncResumeToLinkedin(data){
    const lk = data.linkedin || {};
    const r = data.resume || {};
    if (!(lk.positions && lk.positions.length) && r.experience && r.experience.length) {
      lk.positions = r.experience.map(x => ({
        title: x.roleFa || x.roleEn || "",
        company: x.orgFa || x.orgEn || "",
        start: x.periodFa || x.periodEn || "",
        end: "",
        desc: x.descFa || x.descEn || ""
      }));
    }
    if (!(lk.education && lk.education.length) && r.education && r.education.length) {
      lk.education = r.education.map(x => ({
        degree: x.degFa || x.degEn || "",
        school: x.instFa || x.instEn || "",
        year: x.periodFa || x.periodEn || ""
      }));
    }
    if (!(lk.certificates && lk.certificates.length) && r.certificates && r.certificates.length) {
      lk.certificates = r.certificates.map(x => ({
        title: x.titleFa || x.titleEn || "",
        issuer: x.issuerFa || x.issuerEn || "",
        year: x.year || ""
      }));
    }
    data.linkedin = lk;
  }

  function prettyNameFromSlug(slug){
    return String(slug||"").replace(/[-_]+/g," ").replace(/\b\d+\w*$/,"").replace(/\s+/g," ").trim()
      .split(" ").filter(Boolean).map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
  }

  function applyLinkedinJson(data, j){
    if (!j || typeof j !== "object") return false;
    const lk = data.linkedin;
    if (j.headline && !isJunkText(j.headline)) lk.headline = j.headline;
    if (j.summary && !isJunkText(j.summary)) lk.summary = j.summary;
    if (j.firstName) lk.firstName = j.firstName;
    if (j.lastName) lk.lastName = j.lastName;
    if (j.username) lk.username = j.username;
    if (j.profileUrl) lk.profileUrl = absUrl(j.profileUrl);
    if (j.resumeUrl) lk.resumeUrl = absUrl(j.resumeUrl);
    if (Array.isArray(j.positions)) lk.positions = j.positions;
    if (Array.isArray(j.education)) lk.education = j.education;
    if (Array.isArray(j.certificates)) lk.certificates = j.certificates;
    lk.connected = !!(lk.headline || lk.summary || (lk.positions && lk.positions.length) || lk.profileUrl);
    lk.lastSync = Date.now();
    mergeLinkedinIntoResume(data);
    return lk.connected;
  }

  function mergeLinkedinIntoResume(data){
    const lk = data.linkedin || {};
    data.resume = data.resume || {};
    if (lk.positions && lk.positions.length) {
      data.resume.experience = lk.positions.map((p, i) => {
        const title = p.title || p.role || "";
        const company = p.company || p.org || "";
        const period = [p.start, p.end].filter(Boolean).join(" - ") || p.period || "";
        const desc = p.desc || p.description || "";
        return {
          id: p.id || ("li_exp" + i),
          roleFa: title, roleEn: title,
          orgFa: company, orgEn: company,
          start: p.start || "", end: p.end || "", type: p.type || "",
          url: p.url || "", logo: p.logo || "",
          periodFa: period, periodEn: period,
          descFa: desc, descEn: desc
        };
      });
    }
    if (lk.education && lk.education.length) {
      data.resume.education = lk.education.map((e, i) => {
        const deg = e.degree || e.deg || "";
        const school = e.school || e.inst || "";
        const year = e.year || e.period || "";
        return {
          id: e.id || ("li_edu" + i),
          degFa: deg, degEn: deg,
          instFa: school, instEn: school,
          start: e.start || "", end: e.end || e.year || "", type: e.type || "",
          url: e.url || "", logo: e.logo || "",
          periodFa: year, periodEn: year
        };
      });
    }
    if (lk.certificates && lk.certificates.length) {
      data.resume.certificates = lk.certificates.map((c, i) => {
        const title = c.title || c.name || "";
        const issuer = c.issuer || c.org || "";
        return {
          id: c.id || ("li_c" + i),
          titleFa: title, titleEn: title,
          issuerFa: issuer, issuerEn: issuer,
          start: c.start || "", end: c.end || c.year || "", type: c.type || "",
          url: c.url || c.credentialUrl || "", logo: c.logo || "",
          year: c.year || c.end || "", descFa: c.desc || "", descEn: c.desc || ""
        };
      });
    }
    if (lk.headline && data.profile && !isJunkText(lk.headline) && lk.headline.length < 120) {
      if (!data.profile.titleEn || data.profile.titleEn === window.SENPEGINO_DEFAULT.profile.titleEn)
        data.profile.titleEn = lk.headline;
      if (!data.profile.titleFa || data.profile.titleFa === window.SENPEGINO_DEFAULT.profile.titleFa)
        data.profile.titleFa = lk.headline;
    }
    const full = [lk.firstName, lk.lastName].filter(Boolean).join(" ");
    if (full && data.profile && (!data.profile.name || data.profile.name === "Your Name"))
      data.profile.name = full;
  }

  function parseOgBundle(html){
    const pick = (re) => { const m = html.match(re); return m ? m[1].replace(/&amp;/g,"&").replace(/&#39;/g,"'").trim() : ""; };
    const title = pick(/property=["']og:title["']\s+content=["']([^"']+)/i) || pick(/content=["']([^"']+)["']\s+property=["']og:title["']/i);
    const desc = pick(/property=["']og:description["']\s+content=["']([^"']+)/i) || pick(/content=["']([^"']+)["']\s+property=["']og:description["']/i);
    const name = title.split("|")[0].split("-")[0].trim();
    const parts = name.split(/\s+/);
    return {
      headline: title.replace(/\s*\|\s*LinkedIn.*/i, "").trim(),
      summary: desc,
      firstName: parts[0] || "",
      lastName: parts.slice(1).join(" ")
    };
  }

  /* ---- Load LinkedIn public data file (works on GitHub Pages) ---- */
  async function loadLinkedin(data) {
    const candidates = ["linkedin-data.json", "data/linkedin-data.json"];
    (function extraLiPaths(){
      try {
        const det = detectRepo();
        if (det) {
          candidates.push(`https://${det.owner}.github.io/${det.repo}/linkedin-data.json`);
          candidates.push(`https://raw.githubusercontent.com/${det.owner}/${det.repo}/main/linkedin-data.json`);
        }
      } catch(e){}
    })();
    for (const p of candidates) {
      try {
        const r = await fetch(p, { cache:"no-store" });
        if (!r.ok) continue;
        const j = await r.json();
        if (applyLinkedinJson(data, j)) {
          localStorage.setItem(LS_KEY, JSON.stringify(data));
          return true;
        }
      } catch(e) { /* try next */ }
    }
    return false;
  }

  async function importLinkedin(data) {
    const fromFile = await loadLinkedin(data);
    if (fromFile) return { ok: true, source: "file" };

    const resume = absUrl(data.linkedin.resumeUrl);
    if (resume && /\.json(\?|$)/i.test(resume)) {
      try {
        const r = await fetch(resume, { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          if (applyLinkedinJson(data, j)) return { ok: true, source: "resume-json" };
        }
      } catch (e) {}
    }

    const parsed = parseLiInput(data.linkedin.profileUrl || data.linkedin.username || "");
    if (parsed.url) {
      data.linkedin.profileUrl = parsed.url;
      if (parsed.slug) data.linkedin.username = parsed.slug;
    }
    const target = parsed.url || resume;
    if (!target) return { ok: false, reason: "nourl" };

    try {
      const r = await fetch("api/linkedin.php?url=" + encodeURIComponent(target), { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        if (j && (j.ok || j.headline || j.summary || (j.positions && j.positions.length))) {
          applyLinkedinJson(data, j);
          return { ok: true, source: "php", partial: !!j.partial };
        }
      }
    } catch (e) {}

    try {
      const r = await fetch("https://r.jina.ai/" + target, { cache: "no-store" });
      if (r.ok) {
        const text = await r.text();
        if (text && text.length > 80 && !/login|sign in to linkedin/i.test(text.slice(0, 400))) {
          const lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
          const headline = (lines.find(l => l.length > 12 && l.length < 140) || "").replace(/^#+\s*/, "");
          const summary = lines.filter(l => l.length > 40).slice(0, 3).join(" ");
          applyLinkedinJson(data, { headline, summary, profileUrl: parsed.url, username: parsed.slug });
          return { ok: true, source: "public", partial: true };
        }
      }
    } catch (e) {}

    return { ok: false, reason: "blocked", url: target };
  }

  /* Detect the GitHub Pages repo from the current page URL (read-only info). */
  function detectRepo() {
    try {
      const host = window.location.hostname;
      // user.github.io/<repo>/  OR  custom domain (unknown)
      const m = host.match(/^([^.\/]+)\.github\.io$/i);
      if (m) {
        const parts = (window.location.pathname || "").split("/").filter(Boolean);
        if (parts.length) return { owner: m[1], repo: parts[0] };
        return { owner: m[1], repo: m[1] + ".github.io" };
      }
    } catch(e){}
    return null;
  }

  function b64(s){
    const bytes = new TextEncoder().encode(s);
    let bin=""; bytes.forEach(b=>bin+=String.fromCharCode(b));
    return btoa(bin);
  }

  window.DB = {
    load,
    save,
    getGhConfig,
    setGhConfig: function(cfg){ localStorage.setItem(GH_KEY, JSON.stringify(cfg)); },
    pushToGithub,
    loadFromRemote,
    loadLinkedin,
    importLinkedin,
    applyLinkedinJson,
    mergeLinkedinIntoResume,
    syncResumeToLinkedin,
    prettyNameFromSlug,
    absUrl,
    parseLiInput,
    detectHost,
    pushToHost,
    detectRepo,
    isJunkText,
    scrubJunkText
  };
})();
