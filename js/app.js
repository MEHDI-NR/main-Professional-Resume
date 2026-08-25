/* =========================================================================
   SENPEGINO — Public site rendering (SPA)
   Site and Admin are fully separated: #site-wrap vs #admin-app.
   ========================================================================= */
(function () {
  const T = k => window.I18N.t(k);
  const lang = () => window.I18N.get();
  const fa = () => lang() === "fa";
  let F = "Fa";
  function syncF(){ F = fa() ? "Fa" : "En"; }

  let state = window.DB.load();

  /* ---------- Helpers ---------- */
  function toast(msg){ const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2600); }
  function esc(s){ const d=document.createElement("div"); d.textContent=s==null?"":s; return d.innerHTML; }
  function fmtDate(ts){ try{ return new Date(ts).toLocaleDateString(fa()?"fa-IR":"en-US",{year:"numeric",month:"short",day:"numeric"}); }catch(e){ return ""; } }
  function norm(s){ return String(s||"").toLowerCase().replace(/\u200c/g," "); }

  /* ---------- Admin / Site separation ---------- */
  function resetViewport() {
    try {
      document.documentElement.scrollLeft = 0;
      document.body.scrollLeft = 0;
      window.scrollTo(0, window.scrollY || 0);
      document.documentElement.style.overflowX = "hidden";
      document.body.style.overflowX = "hidden";
    } catch (e) {}
  }

  let lastAdmin = null;
  let navPin = "";
  let navPinT = 0;

  function sectionFromHash(h){
    h = (h || "").replace(/^#/, "");
    if (!h || h === "admin" || h === "sp-admin") return "";
    if (h === "linkedin") return "resume";
    return h;
  }

  function scrollToSection(id){
    if (!id || id === "home") {
      navPin = "home";
      window.scrollTo({ top: 0, behavior: state.meta.optimized ? "auto" : "smooth" });
      highlightNav();
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    navPin = id === "linkedin" ? "resume" : id;
    clearTimeout(navPinT);
    navPinT = setTimeout(function(){ navPin = ""; }, 2800);
    el.scrollIntoView({ behavior: state.meta.optimized ? "auto" : "smooth", block: "start" });
    highlightNav();
  }

  function applyRoute() {
    const h = window.location.hash || "";
    const isAdmin = h === "#admin" || h === "#sp-admin";
    const switched = lastAdmin !== isAdmin;
    lastAdmin = isAdmin;
    document.body.classList.toggle("admin-mode", isAdmin);
    const site = document.getElementById("site-wrap");
    const adm = document.getElementById("admin-app");
    if (site) {
      site.hidden = isAdmin;
      site.style.display = isAdmin ? "none" : "block";
    }
    if (adm) {
      adm.hidden = !isAdmin;
      adm.style.display = isAdmin ? "block" : "none";
    }
    if (isAdmin && window.ADMIN) {
      window.ADMIN.ensure();
      if (window.ADMIN.syncFromStore) window.ADMIN.syncFromStore();
      if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      if (window.ANIM && !document.body.classList.contains("perf")) {
        if (window.ANIM.startNetworkBg) window.ANIM.startNetworkBg();
        if (window.ANIM.initRoyalBranches) window.ANIM.initRoyalBranches();
      }
      return;
    }
    if (!isAdmin && switched) {
      try { state = window.DB.load(); } catch (e) {}
      if (window.THEMES.paint) window.THEMES.paint(state.meta);
      renderAll();
      resetViewport();
      revealContent();
    }
    if (!isAdmin) {
      const sec = sectionFromHash(h);
      requestAnimationFrame(function(){ scrollToSection(sec || "home"); });
    }
  }

  /* ---------- Navbar ---------- */
  function renderNav() {
    const nav = document.getElementById("navbar");
    nav.innerHTML = `
      <div class="brand" onclick="APP.brandClick()">
        <span class="logo-orb"></span><span class="brand-name">${esc(state.meta.siteName)}</span>
      </div>
      <div class="nav-links">
        <a href="#home" data-nav onclick="return APP.gotoSec(event,'home')">${T("home")}</a>
        <a href="#about" data-nav onclick="return APP.gotoSec(event,'about')">${T("about")}</a>
        <a href="#resume" data-nav onclick="return APP.gotoSec(event,'resume')">${T("resume")}</a>
        <a href="#portfolio" data-nav onclick="return APP.gotoSec(event,'portfolio')">${T("portfolio")}</a>
        <a href="#contact" data-nav onclick="return APP.gotoSec(event,'contact')">${T("contact")}</a>
      </div>
      <div class="nav-actions">
        <button class="icon-btn" id="mode-btn" title="${fa()?"حالت شب/روز":"Dark/Light mode"}" onclick="APP.toggleDarkMode()">${state.meta.darkMode?"🌙":"☀️"}</button>
        <button class="icon-btn" title="${T("settings")}" onclick="APP.openSettings()">⚙️</button>
        <a class="btn sm" href="#admin">🔐 ${T("admin")}</a>
      </div>
      <button class="icon-btn" id="hamburger" aria-label="menu" onclick="APP.toggleMobile()">☰</button>`;
    bindNavFx();
    highlightNav();
  }

  function applyNavFxFlag(){
    document.body.classList.toggle("nav-fx", state.meta.navFx !== false);
  }

  function bindNavFx(){
    applyNavFxFlag();
    const nav = document.getElementById("navbar");
    if (!nav) return;
    nav.querySelectorAll(".nav-links a").forEach(a => {
      a.addEventListener("click", function(){
        if (state.meta.navFx === false) return;
        this.classList.remove("nav-bolt");
        void this.offsetWidth;
        this.classList.add("nav-bolt");
        setTimeout(() => this.classList.remove("nav-bolt"), 650);
      });
    });
  }

  /* ---------- Hero ---------- */
  function renderHero() {
    const p = state.profile, m = state.meta;
    const avatarInner = p.avatar ? `<img class="avatar" src="${esc(p.avatar)}" alt="">`
      : `<div class="avatar initials">${esc(p.name ? p.name[0].toUpperCase() : "S")}</div>`;
    const avatar = `<div class="avatar-ring">${avatarInner}<span class="ring"></span><span class="ring2"></span></div>`;
    const nProjects = (state.projects||[]).length, nExp = ((state.resume||{}).experience||[]).length;
    const nSkills = ((state.resume||{}).skills||[]).length, nCats = (state.categories||[]).length;
    const stats = `
      <div class="hero-stats">
        <div class="stat"><b>${nProjects}</b><span>${T("projects")}</span></div>
        <div class="stat"><b>${nExp}</b><span>${T("experience")}</span></div>
        <div class="stat"><b>${nSkills}</b><span>${T("skills")}</span></div>
        <div class="stat"><b>${nCats}</b><span>${T("categories")}</span></div>
      </div>`;
    document.getElementById("hero").innerHTML = `
      <div class="hero-inner fade-up">
        ${avatar}
        <div class="tagline hero-glass">${esc(tx(m,"tagline"))}</div>
        <h1 class="hero-glass hero-title neon-frame" style="margin-top:.7rem">
          <svg class="neon-track" aria-hidden="true"><path class="neon-rail"></path><path class="neon-glow"></path></svg>
          <span class="hero-name">${esc(p.name)}</span>${titleLines(tx(p,"title"))}</h1>
        <p class="hero-glass wide" id="hero-type" data-type="${esc(tx(m,"heroSub"))}"></p>
        <div class="hero-btns">
          <a class="btn" href="#resume" onclick="return APP.gotoSec(event,'resume')">📄 ${T("resume")}</a>
          <a class="btn ghost" href="#portfolio" onclick="return APP.gotoSec(event,'portfolio')">🖼️ ${T("portfolio")}</a>
          <a class="btn ghost" href="#contact" onclick="return APP.gotoSec(event,'contact')">✉️ ${T("contact")}</a>
        </div>
        ${m.heroShowStats===false?"":stats}
      </div>`;
    requestAnimationFrame(function(){
      fitNeonTrack();
      requestAnimationFrame(fitNeonTrack);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ fitNeonTrack(); }).catch(function(){});
  }

  /* ---------- About ---------- */
  function renderAbout() {
    const p = state.profile, r = state.resume || {};
    const skills = (r.skills||[]).map(s =>
      `<div class="skill"><div class="top"><span>${esc(tx(s,"name"))}</span><span>${s.level}%</span></div>
       <div class="bar"><i data-w="${s.level}"></i></div></div>`).join("");
    const bio = tx(p,"bio");
    document.getElementById("about").innerHTML = `
      <div class="sec-head"><h2 class="sec-title">${T("about")}</h2></div>
      <div class="grid grid-2">
        <div class="glass card"><p style="line-height:1.9;color:var(--muted)">${esc((window.DB.isJunkText && window.DB.isJunkText(bio)) ? (fa()?"متن معرفی را از پنل بنویس.":bio) : bio)}</p>
          <div class="row mt-2" style="gap:1rem;flex-wrap:wrap">
            <span>✉️ ${esc(p.email)}</span><span>📞 ${esc(p.phone)}</span><span>📍 ${esc(tx(p,"location"))}</span>
          </div></div>
        <div class="glass card"><h3>${T("skills")}</h3><div class="mt-2">${skills}</div></div>
      </div>`;
  }

  /* ---------- Resume ---------- */
  function resumeCard(x, title, org, extra){
    const period = [x.start, x.end].filter(Boolean).join(" — ") || txs(x.periodEn || x.periodFa) || x.year || "";
    const logo = x.logo ? `<img class="rs-logo" src="${esc(x.logo)}" alt="" loading="lazy">` : "";
    const href = window.DB.absUrl(x.url || "");
    const link = href ? `<div class="mt-2"><button type="button" class="btn sm" onclick="APP.openHidden('${esc(href)}')">👁 ${fa()?"مشاهده / استعلام":"View / Verify"}</button></div>` : "";
    return `<div class="card glass rs-card">${logo}<div>
      <h3>${esc(title||"")}</h3>
      <div class="muted">${esc(org||"")}${period?" • "+esc(period):""}${x.type?" • "+esc(txs(x.typeEn||x.type)):""}</div>
      ${extra?`<p class="mt-1" style="color:var(--muted)">${esc(extra)}</p>`:""}
      ${link}</div></div>`;
  }

  function renderResume() {
    const r = state.resume;
    const empty = `<p class="muted">${fa()?"هنوز موردی ثبت نشده":"Nothing added yet"}</p>`;
    const exp = (r.experience||[]).map(x=>resumeCard(x, tx(x,"role"), tx(x,"org"), tx(x,"desc"))).join("") || empty;
    const edu = (r.education||[]).map(x=>resumeCard(x, tx(x,"deg"), tx(x,"inst"), tx(x,"desc"))).join("") || empty;
    const cert = (r.certificates||[]).map(x=>resumeCard(x, tx(x,"title"), tx(x,"issuer"), tx(x,"desc"))).join("") || empty;
    const langs = (r.languages||[]).map(x=>{
      const pct = langPct(x.level);
      return `<div class="skill"><div class="top"><span>${esc(tx(x,"name"))}</span><span>${pct}%</span></div><div class="bar"><i data-w="${pct}"></i></div></div>`;
    }).join("");
    const skills = (r.skills||[]).map(s=>`<div class="skill"><div class="top"><span>${esc(tx(s,"name"))}</span><span>${s.level||0}%</span></div><div class="bar"><i data-w="${s.level||0}"></i></div></div>`).join("");
    const birth = birthCard(r.birth || state.profile && state.profile.birth);
    document.getElementById("resume").innerHTML = `
      ${birth}
      <div class="rs-block">
        <div class="sec-head"><h2 class="sec-title">${T("experience")}</h2></div>
        <div class="grid grid-3">${exp}</div>
      </div>
      <div class="rs-block">
        <div class="sec-head"><h2 class="sec-title">${T("education")}</h2></div>
        <div class="grid grid-3">${edu}</div>
      </div>
      <div class="rs-block">
        <div class="sec-head"><h2 class="sec-title">${T("certificates")}</h2></div>
        <div class="grid grid-3">${cert || `<p class="muted">—</p>`}</div>
      </div>
      <div class="rs-block">
        <div class="sec-head"><h2 class="sec-title">${T("skills")}</h2></div>
        <div class="glass card reveal">${skills}</div>
      </div>
      ${langs?`<div class="rs-block">
        <div class="sec-head"><h2 class="sec-title">${fa()?"زبان‌ها":"Languages"}</h2></div>
        <div class="glass card reveal">${langs}</div>
      </div>`:""}`;
  }

  function birthCard(b){
    if (!b || (!b.jalali && !b.gregorian)) return "";
    const g = b.gregorian || jalaliToGregorianStr(b.jalali);
    const j = b.jalali || "";
    return `<div class="rs-block"><div class="glass card reveal birth-card center">
      <div class="muted">${fa()?"تاریخ تولد":"Birthday"}</div>
      <div class="birth-main">${esc(j||g)}</div>
      ${g?`<div class="muted mt-1">${fa()?"میلادی:":"Gregorian:"} ${esc(g)}</div>`:""}
    </div></div>`;
  }

  function langPct(level){
    const s = String(level==null?"":""+level).trim();
    const n = parseFloat(s.replace("%",""));
    if (!isNaN(n) && isFinite(n)) return Math.max(0, Math.min(100, Math.round(n)));
    const map = { native:100, "مادری":100, c2:98, c1:90, b2:75, b1:60, a2:40, a1:25, fluent:95, advanced:88, intermediate:65, basic:35 };
    return map[s.toLowerCase()] || 70;
  }
  function titleLines(txt){
    txt = String(txt||"").trim();
    if (!txt) return "";
    const parts = txt.split(/\s*[\n,،]+\s*/).filter(Boolean);
    return parts.map((p,i)=>`<span class="hl-line" style="--i:${i+1}">${esc(p)}</span>`).join("");
  }
  let neonRaf = 0, neonOff = 0, neonGlow = null, neonLen = 1000, neonDash = 90;
  function roundedRectPath(x,y,w,h,r){
    r = Math.max(0, Math.min(r, w/2, h/2));
    return "M"+(x+r)+","+y+" H"+(x+w-r)+" A"+r+","+r+" 0 0 1 "+(x+w)+","+(y+r)+
      " V"+(y+h-r)+" A"+r+","+r+" 0 0 1 "+(x+w-r)+","+(y+h)+
      " H"+(x+r)+" A"+r+","+r+" 0 0 1 "+x+","+(y+h-r)+
      " V"+(y+r)+" A"+r+","+r+" 0 0 1 "+(x+r)+","+y;
  }
  let neonRo = null;
  function fitNeonTrack(){
    const box = document.querySelector(".hero-title");
    const svg = box && box.querySelector(".neon-track");
    const rail = svg && svg.querySelector(".neon-rail");
    const glow = svg && svg.querySelector(".neon-glow");
    if (!box || !svg || !rail || !glow) return;
    const rec = box.getBoundingClientRect();
    const w = Math.max(48, Math.round(rec.width));
    const h = Math.max(48, Math.round(rec.height));
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.setAttribute("viewBox", "0 0 "+w+" "+h);
    svg.setAttribute("preserveAspectRatio", "none");
    let rad = 18;
    try {
      const br = getComputedStyle(box).borderTopLeftRadius || getComputedStyle(box).borderRadius;
      rad = parseFloat(br) || 18;
    } catch(e){}
    const pad = 2;
    const r = Math.max(4, Math.min(rad, (w-pad*2)/2, (h-pad*2)/2));
    const d = roundedRectPath(pad, pad, w-pad*2, h-pad*2, r);
    rail.setAttribute("d", d);
    glow.setAttribute("d", d);
    rail.setAttribute("pathLength", "1000");
    glow.setAttribute("pathLength", "1000");
    neonLen = 1000;
    neonDash = Math.max(70, Math.min(120, Math.round((w+h)/12)));
    glow.setAttribute("stroke-dasharray", neonDash+" "+(1000-neonDash));
    neonGlow = glow;
    startNeon();
    if (window.ResizeObserver && !neonRo) {
      neonRo = new ResizeObserver(function(){ fitNeonTrack(); });
      neonRo.observe(box);
    }
  }
  function stopNeon(){
    if (neonRaf) { cancelAnimationFrame(neonRaf); neonRaf = 0; }
  }
  function startNeon(){
    if (document.body.classList.contains("perf") || document.body.classList.contains("admin-mode")) { stopNeon(); return; }
    if (!neonGlow || !neonGlow.isConnected) {
      neonGlow = document.querySelector(".hero-title .neon-glow");
    }
    if (!neonGlow) return;
    if (!neonRaf) neonRaf = requestAnimationFrame(tickNeon);
  }
  function tickNeon(){
    neonRaf = 0;
    if (document.body.classList.contains("admin-mode") || document.body.classList.contains("perf")) return;
    if (!neonGlow || !neonGlow.isConnected) {
      neonGlow = document.querySelector(".hero-title .neon-glow");
      if (!neonGlow) return;
    }
    neonOff = (neonOff + 1000 / (11 * 60)) % 1000;
    const pulse = 0.68 + 0.32 * Math.sin(performance.now()/480);
    neonGlow.setAttribute("stroke-dashoffset", String(-neonOff));
    neonGlow.style.opacity = String(pulse);
    neonRaf = requestAnimationFrame(tickNeon);
  }
  function trCache(){
    try { return JSON.parse(localStorage.getItem("senpegino_tr_v1")||"{}"); } catch(e){ return {}; }
  }
  function trSave(c){ try { localStorage.setItem("senpegino_tr_v1", JSON.stringify(c)); } catch(e){} }
  function looksFa(s){ return /[\u0600-\u06FF]/.test(String(s||"")); }
  function needsEn(en, faTxt){
    faTxt = String(faTxt||"").trim(); en = String(en==null?"":en).trim();
    if (!faTxt && !looksFa(en)) return false;
    if (!en) return true;
    if (en === faTxt) return true;
    if (looksFa(en)) return true;
    if (/\[Your Name\]|Your short introduction|Example |Sample Project|Role description|goes here/i.test(en) && looksFa(faTxt)) return true;
    return false;
  }
  function tx(obj, key){
    if (!obj) return "";
    const faV = obj[key+"Fa"] != null ? obj[key+"Fa"] : obj[key];
    if (fa()) return faV || "";
    const enV = obj[key+"En"];
    if (enV && !looksFa(enV)) return enV;
    const cached = trCache()[String(faV||"").trim()];
    if (cached) return cached;
    return faV || enV || "";
  }
  function txs(s){
    s = s == null ? "" : String(s);
    if (fa() || !looksFa(s)) return s;
    return trCache()[s.trim()] || s;
  }
  async function translateFa(text){
    text = String(text||"").trim();
    if (!text) return "";
    const cache = trCache();
    if (cache[text]) return cache[text];
    let out = "";
    const urls = [
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=fa&tl=en&dt=t&q="+encodeURIComponent(text.slice(0,1800)),
      "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=fa&tl=en&q="+encodeURIComponent(text.slice(0,1800)),
      "https://api.mymemory.translated.net/get?langpair=fa|en&q="+encodeURIComponent(text.slice(0,450))
    ];
    for (let i=0;i<urls.length && !out;i++){
      try {
        const r = await fetch(urls[i]);
        if (!r.ok) continue;
        const j = await r.json();
        if (Array.isArray(j) && j[0]) {
          if (typeof j[0]==="string") out = j.join(" ");
          else out = j[0].map(function(x){ return (Array.isArray(x)?x[0]:x)||""; }).join("");
        } else if (j && j.responseData && j.responseData.translatedText) {
          out = j.responseData.translatedText;
        } else if (typeof j === "string") out = j;
        out = String(out||"").trim();
        if (looksFa(out)) out = "";
      } catch(e){}
    }
    if (out && out !== text) { cache[text] = out; trSave(cache); }
    return out;
  }
  function collectPairs(st){
    const pairs = [];
    function add(obj, faKey, enKey){ if (obj) pairs.push({obj, faKey, enKey}); }
    add(st.meta, "taglineFa", "taglineEn");
    add(st.meta, "heroSubFa", "heroSubEn");
    add(st.meta, "footerTextFa", "footerTextEn");
    add(st.meta, "seoFa", "seoEn");
    add(st.meta, "availabilityFa", "availabilityEn");
    add(st.profile, "titleFa", "titleEn");
    add(st.profile, "bioFa", "bioEn");
    add(st.profile, "locationFa", "locationEn");
    (st.categories||[]).forEach(c => add(c, "nameFa", "nameEn"));
    (st.projects||[]).forEach(p => { add(p, "titleFa", "titleEn"); add(p, "descFa", "descEn"); });
    const rs = st.resume||{};
    (rs.experience||[]).forEach(x => { add(x,"roleFa","roleEn"); add(x,"orgFa","orgEn"); add(x,"descFa","descEn"); if (x.type && !x.typeFa) x.typeFa = x.type; add(x,"typeFa","typeEn"); });
    (rs.education||[]).forEach(x => { add(x,"degFa","degEn"); add(x,"instFa","instEn"); add(x,"descFa","descEn"); if (x.type && !x.typeFa) x.typeFa = x.type; add(x,"typeFa","typeEn"); });
    (rs.certificates||[]).forEach(x => { add(x,"titleFa","titleEn"); add(x,"issuerFa","issuerEn"); add(x,"descFa","descEn"); });
    (rs.skills||[]).forEach(x => add(x,"nameFa","nameEn"));
    (rs.languages||[]).forEach(x => add(x,"nameFa","nameEn"));
    if (st.linkedin && looksFa(st.linkedin.summary)) pairs.push({obj:st.linkedin, faKey:"summary", enKey:"_summaryEn"});
    return pairs.filter(p => needsEn(p.obj[p.enKey], p.obj[p.faKey]));
  }
  function applyTrCache(st){
    if (!st) return 0;
    const cache = trCache();
    let n = 0;
    collectPairs(st).forEach(function(p){
      const src = String(p.obj[p.faKey]||"").trim();
      if (cache[src]) { p.obj[p.enKey] = cache[src]; n++; }
    });
    return n;
  }
  async function hydrateEnglish(st){
    if (!st) return false;
    applyTrCache(st);
    const pairs = collectPairs(st);
    let n = 0;
    for (let i=0;i<pairs.length;i++){
      const p = pairs[i];
      const t = await translateFa(p.obj[p.faKey]);
      if (t) { p.obj[p.enKey] = t; n++; }
      if (n && (i%4===3)) try { renderAll(); } catch(e){}
    }
    return n>0;
  }
  function jalaliToGregorianStr(s){
    const m = String(s||"").match(/(\d{3,4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return "";
    const g = jalaliToGregorian(+m[1], +m[2], +m[3]);
    if (!g) return "";
    return g[0]+"-"+String(g[1]).padStart(2,"0")+"-"+String(g[2]).padStart(2,"0");
  }
  function jalaliToGregorian(jy, jm, jd){
    jy = +jy; jm = +jm; jd = +jd;
    if (!(jy>1200 && jy<1600 && jm>=1 && jm<=12 && jd>=1 && jd<=31)) return null;
    const jy0 = jy - 979, jm0 = jm - 1, jd0 = jd - 1;
    let jdn = 365*jy0 + Math.floor(jy0/33)*8 + Math.floor((jy0%33+3)/4);
    for (let i=0;i<jm0;++i) jdn += [31,31,31,31,31,31,30,30,30,30,30,29][i];
    jdn += jd0;
    let gd = jdn + 79;
    let gy = 1600 + 400*Math.floor(gd/146097); gd %= 146097;
    let leap = true;
    if (gd >= 36525) { gd--; gy += 100*Math.floor(gd/36524); gd %= 36524; if (gd >= 365) gd++; else leap = false; }
    gy += 4*Math.floor(gd/1461); gd %= 1461;
    if (gd >= 366) { leap = false; gd--; gy += Math.floor(gd/365); gd %= 365; }
    const sal_a = [0,31,(leap?29:28),31,30,31,30,31,31,30,31,30,31];
    let gm = 0;
    for (gm=1; gm<=12 && gd>=sal_a[gm]; gm++) gd -= sal_a[gm];
    return [gy, gm, gd+1];
  }

  /* ---------- Portfolio ---------- */
  let filterCat = "all", searchQ = "", featuredOnly = false, pfPage = 0;
  const PF_PAGE = 12;

  function textThumb(p) {
    const cat = state.categories.find(c=>c.id===p.categoryId);
    const title = p["title"+F] || p["titleFa"];
    const initial = title ? title.trim()[0] : "P";
    return `<div class="thumb text-thumb"><span class="tt-icon">${esc(initial)}</span>
      <div class="tt-title">${esc(title)}</div><div class="tt-cat">${cat?esc(cat["name"+F]):""}</div></div>`;
  }

  function currentCatLabel(){
    if (filterCat === "all") return T("allCategories");
    const c = state.categories.find(x=>x.id===filterCat);
    return c ? c["name"+F] : T("allCategories");
  }

  function filteredProjects() {
    let list = state.projects;
    if (featuredOnly) list = list.filter(p => p.featured);
    if (filterCat !== "all") list = list.filter(p => p.categoryId === filterCat);
    if (searchQ) {
      const q = norm(searchQ);
      list = list.filter(p => {
        const cat = state.categories.find(c=>c.id===p.categoryId);
        const haystack = norm([p.titleFa, p.titleEn, p.descFa, p.descEn, (p.tags||[]).join(" "),
          cat?cat.nameFa:"", cat?cat.nameEn:""].join(" "));
        return haystack.includes(q);
      });
    }
    return list;
  }

  function projectCardsHTML() {
    const all = filteredProjects();
    const pages = Math.max(1, Math.ceil(all.length / PF_PAGE));
    if (pfPage >= pages) pfPage = pages - 1;
    if (pfPage < 0) pfPage = 0;
    const list = all.slice(pfPage * PF_PAGE, pfPage * PF_PAGE + PF_PAGE);
    const pager = all.length > PF_PAGE ? `<div class="pf-pager" style="grid-column:1/-1">
      <button type="button" class="btn sm ghost" ${pfPage<=0?"disabled":""} onclick="APP.pfPage(-1)">‹</button>
      <span class="muted">${pfPage+1} / ${pages} — ${all.length}</span>
      <button type="button" class="btn sm ghost" ${pfPage>=pages-1?"disabled":""} onclick="APP.pfPage(1)">›</button>
    </div>` : "";
    const cards = list.map(p => {
      const cat = state.categories.find(c=>c.id===p.categoryId);
      const thumb = p.image ? `<img class="thumb" src="${esc(p.image)}" alt="" loading="lazy">` : textThumb(p);
      const tags = (p.tags||[]).map(t=>`<span>${esc(t)}</span>`).join("");
      return `<div class="card project-card" style="position:relative">
        <div class="thumb-wrap">
          ${thumb}
          ${p.featured?`<span class="badge">★ ${T("featured")}</span>`:""}
        </div>
        <h3>${esc(p["title"+F])}</h3>
        <div class="muted">${cat?esc(cat["name"+F]):""}</div>
        <p style="color:var(--muted);font-size:.9rem;margin-top:.5rem">${esc(p["desc"+F])}</p>
        <div class="tags">${tags}</div>
        <div class="row mt-2 pc-actions">
          ${p.url?`<button type="button" class="btn sm" onclick="APP.openHidden('${esc(window.DB.absUrl(p.url))}')">🔗 ${T("visitSite")}</button>`:""}
          <button class="btn sm ghost" onclick="APP.openProject('${p.id}')">👁️ ${T("viewProject")}</button>
        </div>
        <div class="muted" style="font-size:.72rem;margin-top:.4rem">${fmtDate(p.created)}</div>
      </div>`;
    }).join("") || `<p class="center muted" style="grid-column:1/-1">${T("noResults")}</p>`;
    return cards + pager;
  }

  function renderProjectCards() {
    const grid = document.getElementById("pf-grid");
    if (grid) grid.innerHTML = projectCardsHTML();
    const lab = document.getElementById("cat-dd-lab");
    if (lab) lab.textContent = currentCatLabel();
    document.querySelectorAll(".cat-dd-menu button").forEach(b=>{
      b.classList.toggle("active", b.getAttribute("data-cat") === filterCat);
    });
  }

  function renderPortfolio() {
    const elm = document.getElementById("portfolio");
    const cats = state.categories;
    const items = `<button type="button" data-cat="all" class="${filterCat==="all"?"active":""}" onclick="APP.filterCat('all')">${T("allCategories")}</button>` +
      cats.map(c=>`<button type="button" data-cat="${c.id}" class="${filterCat===c.id?"active":""}" onclick="APP.filterCat('${c.id}')">${esc(c["name"+F])}</button>`).join("");

    elm.innerHTML = `
      <div class="sec-head"><h2 class="sec-title">${T("portfolio")}</h2></div>
      <div class="filter-bar">
        <div class="search-box"><input id="ps-search" placeholder="${T("search")}" value="${esc(searchQ)}" autocomplete="off"></div>
        <div class="cat-dd" id="cat-dd">
          <button type="button" class="cat-dd-btn" id="cat-dd-btn"><span id="cat-dd-lab">${esc(currentCatLabel())}</span> ▾</button>
          <div class="cat-dd-menu">${items}</div>
        </div>
        <button type="button" class="chip ${featuredOnly?"active":""}" onclick="APP.toggleFeatured()">${fa()?"فقط ویژه":"Featured only"}</button>
      </div>
      <p class="hint pf-hint">${fa()?"میانبر: / برای جستجو — Esc برای بستن":"Shortcut: / to search — Esc to close"}</p>
      <div class="grid grid-3" id="pf-grid">${projectCardsHTML()}</div>`;

    const inp = document.getElementById("ps-search");
    if (inp) {
      inp.addEventListener("input", function(){ searchQ = this.value; renderProjectCards(); });
    }
    const btn = document.getElementById("cat-dd-btn");
    if (btn) btn.addEventListener("click", function(e){
      e.stopPropagation();
      document.getElementById("cat-dd").classList.toggle("open");
    });
  }

  /* ---------- LinkedIn ---------- */
  function renderLinkedin() {
    const box = document.getElementById("linkedin");
    if (state.meta.showLinkedin === false) { if (box) box.style.display = "none"; return; }
    if (box) box.style.display = "";
    const lk = state.linkedin;
    const name = state.profile.name || [lk.firstName, lk.lastName].filter(Boolean).join(" ") || "LinkedIn";
    let blurb = (!fa() && lk._summaryEn) ? lk._summaryEn : (lk.summary || lk.headline || "");
    if (!blurb || (window.DB.isJunkText && window.DB.isJunkText(blurb)))
      blurb = fa()?"پروفایل حرفه‌ای من در لینکدین.":"My professional LinkedIn profile.";
    const extras = (lk.otherResumes||[]).filter(x=>x && (x.url||x.name)).map((x,i)=>`
      <div class="glass card center mt-2 other-resume-card">
        <h3>${esc(x.name|| (fa()?"رزومه سایت دیگر":"Other resume"))}</h3>
        <div class="row mt-2" style="justify-content:center;gap:.6rem;flex-wrap:wrap">
          <button type="button" class="btn" onclick="APP.openOtherResume(${i})">${esc(x.name||T("resume"))}</button>
          <button type="button" class="btn ghost" onclick="APP.copyOtherResume(${i})">${fa()?"کپی لینک رزومه":"Copy resume link"}</button>
        </div>
      </div>`).join("");
    document.getElementById("linkedin").innerHTML = `<div class="sec-head"><h2 class="sec-title">${T("linkedin")}</h2></div>
      <div class="glass card center">
        <h3>${esc(name)}</h3>
        <p class="muted mt-1">${esc(blurb)}</p>
        <div class="row mt-2" style="justify-content:center;gap:.6rem;flex-wrap:wrap">
          <button type="button" class="btn" onclick="APP.openMyLinkedin()">in ${T("myLinkedin")||T("linkedin")}</button>
          <button type="button" class="btn ghost" onclick="APP.copyMyLinkedin()">${fa()?"کپی لینک پروفایل لینکدین":"Copy LinkedIn profile link"}</button>
        </div>
      </div>
      ${extras}`;
  }

  /* ---------- Contact / footer ---------- */
  function renderContact() {
    const p = state.profile, l = state.links;
    const avail = state.meta["availability"+F];
    const labels = {github:"GitHub",telegram:"Telegram",instagram:"Instagram",twitter:"X",whatsapp:"WhatsApp"};
    const socialBtns = Object.keys(l||{}).filter(k=>l[k]).map(k =>
      `<button type="button" class="btn ghost sm" onclick="APP.openHidden('${esc(window.DB.absUrl(l[k]))}')">${esc(labels[k]||k)}</button>`
    ).join(" ");
    document.getElementById("contact").innerHTML = `
      <div class="sec-head"><h2 class="sec-title">${T("contact")}</h2></div>
      <div class="glass card center">
        <h3>${esc(p.name)}</h3>
        <p class="muted mt-1">✉️ ${esc(p.email)} &nbsp; 📞 ${esc(p.phone)}</p>
        <p class="muted mt-1">📍 ${esc(p["location"+F])}</p>
        ${avail?`<p class="muted mt-1">${esc(avail)}</p>`:""}
        <div class="row mt-2" style="justify-content:center;gap:.6rem;flex-wrap:wrap">
          <button type="button" class="btn sm" onclick="APP.mailMe()">✉️ ${fa()?"ارسال ایمیل":"Email me"}</button>
          <button type="button" class="btn ghost sm" onclick="APP.copyText('${esc(p.email)}')">${fa()?"کپی ایمیل":"Copy email"}</button>
          <button type="button" class="btn ghost sm" onclick="APP.copyText('${esc(p.phone)}')">${fa()?"کپی تلفن":"Copy phone"}</button>
          <button type="button" class="btn ghost sm" onclick="APP.printResume()">🖨️ ${fa()?"چاپ رزومه":"Print resume"}</button>
        </div>
        <div class="row mt-2" style="justify-content:center;gap:.6rem;flex-wrap:wrap">${socialBtns}</div>
      </div>`;
  }

  function renderFooter() {
    document.getElementById("footer").innerHTML =
      `© ${new Date().getFullYear()} ${esc(state.meta.siteName)} — ${esc(state.meta["footerText"+F] || "")}`;
  }

  /* ---------- Comments ---------- */
  function commentsHTML(p) {
    const list = (p.comments||[]).filter(c => c.approved && !c.hidden)
      .map(c => `<div class="comment"><div class="row" style="justify-content:space-between">
        <b>${esc(c.name)}</b><span class="muted" style="font-size:.72rem">${fmtDate(c.date)}</span></div>
        <p style="color:var(--muted);margin-top:.3rem">${esc(c.text)}</p>
        ${c.reply?`<p class="mt-1" style="color:var(--gold)">↩ ${esc(c.reply)}</p>`:""}</div>`).join("");
    const count = (p.comments||[]).filter(c=>c.approved && !c.hidden).length;
    let form;
    if (p.commentsOpen !== false && state.meta.commentsOpen !== false) {
      form = `<div class="comment-form mt-2">
        <h4>💬 ${T("comments")}</h4>
        <div class="form-grid"><div><input id="cm-name" placeholder="${T("name")}"></div>
          <div><input id="cm-email" placeholder="${T("email")}"></div></div>
        <div class="mt-1"><textarea id="cm-text" rows="2" placeholder="${T("commentText")}"></textarea></div>
        <button class="btn sm mt-1" onclick="APP.addComment('${p.id}')">${T("submit")}</button>
        ${p.commentMode==="manual"?`<p class="muted" style="font-size:.78rem;margin-top:.4rem">⏳ ${T("commentPending")}</p>`:""}
      </div>`;
    } else {
      form = `<p class="muted mt-2">${T("commentsClosed")}</p>`;
    }
    return `<div class="mt-3" style="border-top:1px solid var(--border);padding-top:1rem">
      <h4>💬 ${T("comments")} (${count})</h4>
      <div class="comments-list mt-1">${list || `<p class="muted" style="font-size:.85rem">${T("noComments")}</p>`}</div>
      ${form}
    </div>`;
  }

  function openProject(id) {
    const p = state.projects.find(x=>x.id===id); if(!p) return;
    const cat = state.categories.find(c=>c.id===p.categoryId);
    const thumb = p.image ? `<img src="${esc(p.image)}" style="width:100%;border-radius:12px;margin-bottom:1rem;border:1px solid var(--border)">`
      : `<div class="thumb text-thumb text-thumb-big" style="margin-top:.5rem"><span class="tt-icon">${esc((p["titleFa"]||"P").trim()[0])}</span><div class="tt-title">${esc(p["titleFa"]||p["titleEn"])}</div><div class="tt-cat">${cat?esc(cat["nameFa"]):""}</div></div>`;
    const tags=(p.tags||[]).map(t=>`<span style="margin:.2rem;padding:.25rem .6rem;border:1px solid var(--border);border-radius:6px;font-size:.75rem;color:var(--muted)">${esc(t)}</span>`).join("");
    document.getElementById("detail-body").innerHTML = `
      <div class="settings-head"><h2 style="color:var(--gold)">${esc(p["title"+F])}</h2>
        <button class="modal-close" onclick="APP.closeDetail()">✕</button></div>
      <div class="muted mt-1">${cat?esc(cat["name"+F]):""}</div>
      ${thumb}
      <p style="margin-top:1rem;line-height:1.9">${esc(p["desc"+F])}</p>
      <div class="mt-2">${tags}</div>
      <div class="row mt-3" style="gap:.8rem">
        ${p.url?`<button type="button" class="btn" onclick="APP.openHidden('${esc(window.DB.absUrl(p.url))}')">🔗 ${T("visitSite")}</button>`:""}
        <button class="btn ghost" onclick="APP.closeDetail()">${T("cancel")}</button>
      </div>
      ${commentsHTML(p)}`;
    document.getElementById("detail-modal").classList.add("show");
  }

  function addComment(id) {
    const p = state.projects.find(x=>x.id===id); if(!p) return;
    const name = document.getElementById("cm-name").value.trim();
    const email = document.getElementById("cm-email").value.trim();
    const text = document.getElementById("cm-text").value.trim();
    if(!name || !text) { toast("⚠️ "+ (fa()?"نام و نظر را وارد کنید":"Enter name & comment")); return; }
    if (name.length>60 || text.length>800) { toast("⚠️ "+ (fa()?"متن خیلی بلند است":"Too long")); return; }
    if (email && email.indexOf("@")<0) { toast("⚠️ email"); return; }
    const approved = (p.commentMode !== "manual");
    p.comments = p.comments || [];
    p.comments.push({ id: uid(), name, email, text, date: Date.now(), approved, hidden:false });
    window.DB.save(state);
    toast(approved ? (fa()?"نظر ثبت شد ✔":"Comment added ✔") : (fa()?"نظر ثبت شد؛ پس از تأیید نمایش داده می‌شود":"Comment added; shows after approval"));
    openProject(id);
  }
  function uid(){ return "c"+Math.random().toString(36).slice(2,9); }
  function val2(id){ const e=document.getElementById(id); return e?e.value:""; }

  /* ---------- Settings modal ---------- */
  function openSettings() {
    const m = document.getElementById("settings-modal");
    const curA = window.THEMES.currentAccent() || state.meta.accent || "gold";
    const curBg = localStorage.getItem("senpegino_bg") || state.meta.bgColor || "";
    const themes = window.THEMES.themeList().map(th =>
      `<div class="theme-tile ${th.id===window.THEMES.current()?"active":""}" onclick="APP.setTheme('${th.id}')">
         <div class="theme-swatch" style="background:${swatch(th.id)}"></div>${fa()?th.name:th.nameEn}</div>`).join("");
    const accents = window.THEMES.accentList().map(a =>
      `<div class="theme-tile accent-tile ${a.id===curA?"active":""}" onclick="APP.setAccent('${a.id}')">
         <div class="theme-swatch" style="background:${a.value}"></div>${a.id}</div>`).join("");
    const myCols = (window.THEMES.myColors()||[]).map(c =>
      `<div class="theme-tile accent-tile ${curA===c.hex?"active":""}" onclick="APP.setCustomAccent('${esc(c.hex)}')">
         <div class="theme-swatch" style="background:${esc(c.hex)}"></div>✦ ${esc(c.name||c.hex)}
         <div class="muted" dir="ltr" style="font-size:.7rem">${esc(c.hex)}</div>
         <button type="button" class="btn sm danger" style="margin-top:.4rem" onclick="event.stopPropagation();APP.delMyColor('${esc(c.id||c.hex)}')">🗑️</button></div>`).join("");
    const myBgs = (window.THEMES.myBgs()||[]).map(c =>
      `<div class="theme-tile accent-tile ${curBg===c.hex?"active":""}" onclick="APP.setCustomBg('${esc(c.hex)}')">
         <div class="theme-swatch" style="background:${esc(c.hex)}"></div>🖼 ${esc(c.name||c.hex)}
         <div class="muted" dir="ltr" style="font-size:.7rem">${esc(c.hex)}</div>
         <button type="button" class="btn sm danger" style="margin-top:.4rem" onclick="event.stopPropagation();APP.delMyBg('${esc(c.id||c.hex)}')">🗑️</button></div>`).join("");
    const previewHex = window.THEMES.isHex(curA) ? curA : (window.THEMES.accents[curA] || "#d4af37");
    document.getElementById("settings-body").innerHTML = `
      <div class="settings-head"><h3 class="sec-title">⚙️ ${T("settings")}</h3>
        <button class="modal-close" onclick="APP.closeSettings()">✕</button></div>
      <div class="form-grid">
        <div><label>${T("language")}</label>
          <select onchange="APP.setLang(this.value)"><option value="fa" ${fa()?"selected":""}>فارسی</option><option value="en" ${!fa()?"selected":""}>English</option></select></div>
        <div><label>${T("performanceMode")}</label>
          <div class="switch-row"><label class="switch"><input type="checkbox" ${state.meta.optimized?"checked":""} onchange="APP.setOptimized(this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${T("performanceModeDesc")}</span></div></div>
      </div>
      <div class="mt-3"><h4 class="sub-h">${T("theme")}</h4><div class="theme-grid">${themes}</div></div>
      <div class="mt-3"><h4 class="sub-h">${fa()?"رنگ مکمل آماده":"Preset accents"}</h4><div class="theme-grid">${accents}</div></div>
      <div class="mt-2"><button type="button" class="btn ghost sm" onclick="APP.resetMyLook()">↩ ${fa()?"بازگشت به رنگ پیش‌فرض سایت":"Reset to site default colors"}</button></div>
      <div class="mt-3"><h4 class="sub-h">✦ ${T("customColors")}</h4>
        <p class="hint" style="text-align:start">${fa()?"رنگ‌های خودت — هر حساب جدا ذخیره می‌شود. رنگ‌های سایت را نمی‌توانی پاک کنی.":"Your colors — saved per account. Site colors stay."}</p>
        <div class="theme-grid">${myCols || `<p class="muted center" style="grid-column:1/-1">—</p>`}</div>
        <div class="color-maker mt-2">
          <div class="color-preview" id="vis-acc-prev" style="background:${esc(previewHex)}"></div>
          <input id="vis-acc-name" placeholder="${fa()?"نام رنگ":"Color name"}">
          <input type="color" id="vis-acc-pick" value="${esc(previewHex)}" oninput="APP.previewHex('vis-acc-pick','vis-acc-hex','vis-acc-prev')">
          <input id="vis-acc-hex" dir="ltr" value="${esc(previewHex)}" oninput="APP.previewHex('vis-acc-hex','vis-acc-pick','vis-acc-prev')">
          <button type="button" class="btn sm" onclick="APP.saveMyColor()">＋ ${fa()?"اعمال و ذخیره":"Apply & save"}</button>
        </div>
      </div>
      <div class="mt-3"><h4 class="sub-h">🖼 ${fa()?"بک‌گراند سفارشی":"Custom background"}</h4>
        <p class="hint" style="text-align:start">${fa()?"فقط روی نمای سایت ذخیره می‌شود.":"Saved only for the public site view."}</p>
        <p class="hint" style="text-align:start">${fa()?"بک‌گراندهای من":"My backgrounds"}</p>
        <div class="theme-grid">${myBgs || `<p class="muted center" style="grid-column:1/-1">—</p>`}</div>
        <div class="color-maker mt-2">
          <div class="color-preview" id="vis-bg-prev" style="background:${esc(curBg||"#0b120e")}"></div>
          <input id="vis-bg-name" placeholder="${fa()?"نام بک‌گراند":"Background name"}">
          <input type="color" id="vis-bg-pick" value="${esc(curBg&&window.THEMES.isHex(curBg)?curBg:"#0b120e")}" oninput="APP.previewHex('vis-bg-pick','vis-bg-hex','vis-bg-prev')">
          <input id="vis-bg-hex" dir="ltr" value="${esc(curBg&&window.THEMES.isHex(curBg)?curBg:"#0b120e")}" oninput="APP.previewHex('vis-bg-hex','vis-bg-pick','vis-bg-prev')">
          <button type="button" class="btn sm" onclick="APP.saveMyBg()">＋ ${fa()?"اعمال و ذخیره":"Apply & save"}</button>
        </div>
      </div>
      <div class="center mt-3"><button class="btn ghost" onclick="APP.closeSettings()">✕ ${fa()?"بستن تنظیمات":"Close Settings"}</button></div>`;
    m.classList.add("show");
  }
  function swatch(id) {
    const t = window.THEMES.themes[id];
    if (!t) return "#000";
    return `linear-gradient(135deg,${t.vars["--bg"]},${t.vars["--accent"]} 90%)`;
  }

  /* ---------- Public API ---------- */
  window.APP = {
    nav(sel){ document.querySelector(sel).scrollIntoView({behavior:"smooth"}); },
    brandClick(){
      window._spClicks = (window._spClicks||0)+1;
      clearTimeout(window._spClkT);
      window._spClkT = setTimeout(()=>{ window._spClicks=0; }, 900);
      if (window._spClicks >= 5) { window._spClicks=0; window.location.hash="#sp-admin"; return; }
      APP.nav("#home");
    },
    gotoAdmin(e){ if(e) e.preventDefault(); window.location.hash="#admin"; },
    goSite(){
      if (window.location.hash === "#admin" || window.location.hash === "#sp-admin") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      applyRoute();
    },
    toggleMobile(){
      const m=document.getElementById("mobile-menu");
      if(!m) return; m.classList.toggle("open");
      const h=document.getElementById("hamburger");
      if(h) h.setAttribute("aria-expanded", m.classList.contains("open")?"true":"false");
    },
    closeMobile(){
      const m=document.getElementById("mobile-menu");
      if(m) m.classList.remove("open");
      const h=document.getElementById("hamburger");
      if(h) h.setAttribute("aria-expanded","false");
    },
    gotoSec(e, id){
      if (e) e.preventDefault();
      APP.closeMobile();
      if (history.replaceState) history.replaceState(null, "", "#" + id);
      else window.location.hash = "#" + id;
      scrollToSection(id);
      return false;
    },
    pfPage(d){ pfPage += d; renderProjectCards(); const g=document.getElementById("pf-grid"); if(g) g.scrollIntoView({block:"start"}); },
    filterCat(c){ filterCat=c; pfPage=0; renderProjectCards(); const dd=document.getElementById("cat-dd"); if(dd) dd.classList.remove("open"); },
    toggleFeatured(){ featuredOnly=!featuredOnly; pfPage=0; renderPortfolio(); },
    search(v){ searchQ=v; renderProjectCards(); },
    openProject, addComment, closeDetail(){ document.getElementById("detail-modal").classList.remove("show"); },
    openSettings, closeSettings(){ document.getElementById("settings-modal").classList.remove("show"); },
    setLang(l){ window.I18N.setLang(l); state.meta.langDefault=l; window.DB.save(state); window.location.reload(); },
    setTheme(id){
      if (window.THEMES.clearCustomBg) window.THEMES.clearCustomBg();
      if (window.THEMES.rememberChoice) {
        window.THEMES.rememberChoice("theme", id);
        window.THEMES.rememberChoice("accent", "theme");
        window.THEMES.rememberChoice("bg", "");
      }
      window.THEMES.applyTheme(id, "theme");
      window.THEMES.applyDarkMode(state.meta.darkMode !== false);
      if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      ANIM.initRoyalBranches(); openSettings();
    },
    setAccent(id){
      window.THEMES.applyTheme(window.THEMES.current() || state.meta.theme, id);
      if (window.THEMES.rememberChoice) window.THEMES.rememberChoice("accent", id);
      const bg = (window.THEMES.loadLook && window.THEMES.loadLook().bg) || "";
      if (bg) window.THEMES.applyBgColor(bg);
      window.THEMES.applyDarkMode(state.meta.darkMode !== false);
      if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      ANIM.initRoyalBranches(); openSettings();
    },
    setCustomAccent(hex){
      hex = window.THEMES.normalizeHex ? window.THEMES.normalizeHex(hex) : hex;
      window.THEMES.applyTheme(window.THEMES.current() || state.meta.theme, hex);
      if (window.THEMES.rememberChoice) window.THEMES.rememberChoice("accent", hex);
      const bg = (window.THEMES.loadLook && window.THEMES.loadLook().bg) || "";
      if (bg) window.THEMES.applyBgColor(bg);
      window.THEMES.applyDarkMode(state.meta.darkMode !== false);
      if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      ANIM.initRoyalBranches(); openSettings();
    },
    setCustomBg(hex){
      hex = window.THEMES.normalizeHex ? window.THEMES.normalizeHex(hex) : hex;
      if (hex) window.THEMES.applyBgColor(hex);
      if (window.THEMES.rememberChoice) window.THEMES.rememberChoice("bg", hex);
      if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      ANIM.initRoyalBranches(); openSettings();
    },
    resetMyLook(){
      if (window.THEMES.resetLook) window.THEMES.resetLook();
      else {
        window.THEMES.applyTheme("emerald-gold", "theme");
        window.THEMES.applyDarkMode(true);
        if (window.ANIM) ANIM.initRoyalBranches();
      }
      toast(fa()?"سبز لجنی و طلایی ذخیره شد ✔":"Green & gold saved ✔");
      openSettings();
    },
    previewHex(fromId, toId, prevId){
      const a=document.getElementById(fromId), b=document.getElementById(toId), p=document.getElementById(prevId);
      if (!a) return;
      const v = window.THEMES.normalizeHex ? window.THEMES.normalizeHex(a.value) : a.value;
      if (!v) return;
      if (b) b.value = v;
      if (a.type !== "color") a.value = v;
      if (p) p.style.background = v;
    },
    saveMyColor(){
      const name=((document.getElementById("vis-acc-name")||{}).value||"").trim();
      const hex = window.THEMES.normalizeHex(val2("vis-acc-hex") || val2("vis-acc-pick"));
      if (!hex) { toast("⚠️"); return; }
      const r=window.THEMES.addMyColor(name||hex, hex);
      if (!r.ok && r.dup) { APP.setCustomAccent(hex); toast(fa()?"همین رنگ اعمال شد":"Applied"); return; }
      if (!r.ok) { toast("⚠️"); return; }
      APP.setCustomAccent(hex);
      toast(fa()?"رنگ اعمال و ذخیره شد ✔":"Color applied & saved ✔");
    },
    saveMyBg(){
      const name=((document.getElementById("vis-bg-name")||{}).value||"").trim();
      const hex = window.THEMES.normalizeHex(val2("vis-bg-hex") || val2("vis-bg-pick"));
      if (!hex) { toast("⚠️"); return; }
      const r=window.THEMES.addMyBg(name||hex, hex);
      if (!r.ok && r.dup) { APP.setCustomBg(hex); return; }
      if (!r.ok) { toast("⚠️"); return; }
      APP.setCustomBg(hex);
      toast(fa()?"بک‌گراند اعمال و ذخیره شد ✔":"Background applied & saved ✔");
    },
    delMyColor(id){ window.THEMES.delMyColor(id); openSettings(); },
    delMyBg(id){ window.THEMES.delMyBg(id); openSettings(); },
    setOptimized(opt){
      opt = !!opt;
      state.meta.optimized = opt;
      if (window.THEMES && window.THEMES.writeOptimized) window.THEMES.writeOptimized(opt);
      else if (window.THEMES && window.THEMES.writePref) window.THEMES.writePref("optimized", opt);
      window.DB.save(state);
      applyPerf();
      if (window.THEMES.restoreSkins) window.THEMES.restoreSkins();
      if (window.ADMIN && window.ADMIN.syncOptimized) window.ADMIN.syncOptimized(opt);
    },
    toggleDarkMode(){
      state.meta.darkMode = !state.meta.darkMode;
      if (window.THEMES && window.THEMES.writePref) window.THEMES.writePref("darkMode", !!state.meta.darkMode);
      window.DB.save(state);
      const look = window.THEMES.loadLook ? window.THEMES.loadLook() : {};
      window.THEMES.applyDarkMode(state.meta.darkMode, document.documentElement, look.theme || window.THEMES.current(), look.bg || "");
      if (window.ANIM && window.ANIM.initRoyalBranches) ANIM.initRoyalBranches();
      const mb = document.getElementById("mode-btn");
      if (mb) mb.textContent = state.meta.darkMode ? "🌙" : "☀️";
    },
    toast,
    openMyLinkedin(){
      const u = window.DB.absUrl((state.linkedin && state.linkedin.profileUrl) || "");
      if (u) window.open(u, "_blank", "noopener");
    },
    copyMyLinkedin(){
      const u = window.DB.absUrl((state.linkedin && state.linkedin.profileUrl) || "");
      if (!u) { toast(fa()?"لینک ذخیره نشده":"No link saved"); return; }
      try { navigator.clipboard.writeText(u); } catch(e) {}
      toast(fa()?"لینک کپی شد ✔":"Link copied ✔");
    },
    openOtherResume(i){
      const x = ((state.linkedin&&state.linkedin.otherResumes)||[])[i];
      const u = window.DB.absUrl(x && x.url);
      if (u) window.open(u, "_blank", "noopener");
    },
    copyOtherResume(i){
      const x = ((state.linkedin&&state.linkedin.otherResumes)||[])[i];
      const u = window.DB.absUrl(x && x.url);
      if (!u) { toast(fa()?"لینک ذخیره نشده":"No link saved"); return; }
      try { navigator.clipboard.writeText(u); } catch(e) {}
      toast(fa()?"لینک کپی شد ✔":"Link copied ✔");
    },
    openHidden(u){ if (u) window.open(u, "_blank", "noopener"); },
    copyText(s){ try{ navigator.clipboard.writeText(s||""); }catch(e){} toast(fa()?"کپی شد ✔":"Copied ✔"); },
    mailMe(){ const e=(state.profile&&state.profile.email)||""; if(e) location.href="mailto:"+e; },
    printResume(){
      document.body.classList.add("print-resume");
      document.querySelectorAll(".bar i").forEach(b=>{ b.style.width=(b.dataset.w||0)+"%"; });
      setTimeout(function(){ window.print(); }, 80);
      setTimeout(function(){
        document.body.classList.remove("print-resume");
      }, 500);
    },
    toTop(){ window.scrollTo({ top:0, behavior: state.meta.optimized?"auto":"smooth" }); },
    refreshNeon(){ fitNeonTrack(); startNeon(); }
  };

  function applySeo(){
    const m = state.meta || {};
    document.title = (m.siteName||"Senpegino") + " — " + ((state.profile&&state.profile.name)||"Resume");
    const desc = m["seo"+F] || m.taglineFa || "";
    const el = document.querySelector('meta[name="description"]');
    if (el) el.setAttribute("content", desc);
    function setOg(p, c){
      let n = document.querySelector(`meta[property="${p}"]`);
      if (!n) { n=document.createElement("meta"); n.setAttribute("property",p); document.head.appendChild(n); }
      n.setAttribute("content", c);
    }
    setOg("og:title", document.title);
    setOg("og:description", desc);
    setOg("og:type", "website");
    const tc = document.querySelector('meta[name="theme-color"]');
    try {
      const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
      if (tc && bg) tc.setAttribute("content", bg);
    } catch(e){}
  }

  function highlightNav(){
    const ids = ["home","about","resume","portfolio","contact"];
    let cur = navPin || "home";
    if (!navPin) {
      let best = "home", bestD = 1e9;
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const d = Math.abs(el.getBoundingClientRect().top - 90);
        if (el.getBoundingClientRect().top <= 160 && d < bestD) { bestD = d; best = id; }
      });
      cur = best;
    }
    if (cur === "linkedin") cur = "resume";
    document.querySelectorAll(".nav-links a[data-nav]").forEach(a => {
      const href = (a.getAttribute("href") || "").replace("#","");
      const on = href === cur;
      a.classList.toggle("is-current", on);
      if (on) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
    });
  }

  function onScrollChrome(){
    const bar = document.getElementById("scroll-progress");
    const top = document.getElementById("back-top");
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (bar) {
      const hide = state.meta.showProgress===false || document.body.classList.contains("admin-mode") || state.meta.optimized;
      bar.style.display = hide ? "none" : "";
      bar.style.width = hide ? "0" : ((window.scrollY/max)*100)+"%";
    }
    if (top) {
      top.hidden = !(state.meta.showBackTop!==false && window.scrollY > 480 && !document.body.classList.contains("admin-mode"));
    }
    highlightNav();
  }

  function applyPerf(){
    const on = !!state.meta.optimized;
    document.body.classList.toggle("perf", on);
    if (window.ANIM && window.ANIM.applyPerformance) window.ANIM.applyPerformance(on);
    else if (!on && window.ANIM) { window.ANIM.initNetworkBg(); window.ANIM.initRoyalBranches(); }
    if (on) stopNeon();
    else { fitNeonTrack(); startNeon(); }
  }

  function addOrnaments(){
    document.querySelectorAll(".sec-head").forEach(h=>{
      if (!h.querySelector(".sec-orn")) h.insertAdjacentHTML("afterbegin", '<span class="sec-orn"><i></i></span>');
    });
  }

  function revealContent(){
    setupReveals();
    startTypewriter();
  }

  function setupReveals(){
    const nodes = document.querySelectorAll("#site-wrap .card, #site-wrap .stat, #site-wrap .sec-head, #site-wrap .rs-card");
    nodes.forEach(el => { if (!el.classList.contains("reveal") && !el.classList.contains("revealed")) el.classList.add("reveal"); });
    if (state.meta.optimized || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll(".reveal").forEach(el => el.classList.add("revealed"));
      document.querySelectorAll(".bar i").forEach(b => { b.style.width = (b.dataset.w||0)+"%"; });
      return;
    }
    if (!window.IntersectionObserver) {
      document.querySelectorAll(".reveal").forEach(el => el.classList.add("revealed"));
      return;
    }
    const io = new IntersectionObserver((ents) => {
      ents.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add("revealed");
        en.target.querySelectorAll(".bar i").forEach(b => { b.style.width = (b.dataset.w||0)+"%"; b.style.setProperty("--w",(b.dataset.w||0)+"%"); });
        io.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".reveal").forEach(el => io.observe(el));
  }

  function startTypewriter(){
    const el = document.getElementById("hero-type");
    if (!el) return;
    const full = el.getAttribute("data-type") || "";
    if (state.meta.optimized || !full) { el.textContent = full; return; }
    el.textContent = "";
    let i = 0;
    const tick = () => {
      i++;
      el.textContent = full.slice(0, i);
      if (i < full.length) setTimeout(tick, 28);
    };
    setTimeout(tick, 350);
  }

  function renderAll() {
    try {
      if (!state || !state.meta) state = window.DB.load();
      if (!state.resume) state.resume = { experience:[], education:[], certificates:[], skills:[], languages:[] };
      if (!state.projects) state.projects = [];
      if (!state.categories) state.categories = [];
      if (!state.profile) state.profile = {};
      if (!state.linkedin) state.linkedin = {};
      if (!state.links) state.links = {};
      syncF();
      if (!fa()) applyTrCache(state);
      renderNav(); renderHero(); renderAbout(); renderResume();
      renderPortfolio(); renderLinkedin(); renderContact(); renderFooter(); applyPerf(); applyNavFxFlag();
      applySeo(); addOrnaments(); onScrollChrome();
      const mm = document.getElementById("mobile-menu");
      if (mm) mm.innerHTML = `<a href="#home" onclick="return APP.gotoSec(event,'home')">${T("home")}</a>
        <a href="#about" onclick="return APP.gotoSec(event,'about')">${T("about")}</a>
        <a href="#resume" onclick="return APP.gotoSec(event,'resume')">${T("resume")}</a>
        <a href="#portfolio" onclick="return APP.gotoSec(event,'portfolio')">${T("portfolio")}</a>
        <a href="#contact" onclick="return APP.gotoSec(event,'contact')">${T("contact")}</a>
        <a href="#admin" onclick="APP.closeMobile()">🔐 ${T("admin")}</a>`;
      revealContent();
    } catch (err) {
      console.error("renderAll", err);
    }
  }

  function refresh(){
    state = window.DB.load();
    window.THEMES.applyTheme(state.meta.theme || "emerald-gold", window.THEMES.currentAccent() || state.meta.accent || "gold");
    const bg0 = localStorage.getItem("senpegino_bg") || state.meta.bgColor;
    if (bg0) window.THEMES.applyBgColor(bg0);
    window.THEMES.applyDarkMode(state.meta.darkMode !== false);
    if (document.body.classList.contains("admin-mode")) return;
    renderAll(); applyPerf(); revealContent(); resetViewport();
  }

  function init() {
    window.SEC.enableLockdown();
    window.SEC.extraLockdown();
    if (!localStorage.getItem("senpegino_lang")) {
      if (state.meta && state.meta.langDefault) {
        window.I18N.setLang(state.meta.langDefault);
      } else {
        document.getElementById("lang-modal").classList.add("show");
      }
    } else {
      window.I18N.setLang(window.I18N.get());
    }
    if (window.THEMES.purgeStale) window.THEMES.purgeStale();
    if (window.THEMES.paint) window.THEMES.paint(state.meta);
    else {
      window.THEMES.applyTheme(state.meta.theme || "emerald-gold", state.meta.accent || "theme");
      window.THEMES.applyDarkMode(state.meta.darkMode !== false);
    }
    renderAll();
    applyPerf();
    if (window.I18N.get() === "en") {
      hydrateEnglish(state).then(function(changed){ if (changed) renderAll(); }).catch(function(){});
    }

    window.DB.loadFromRemote().then(remote => {
      if (remote) {
        state = remote; if (window.THEMES.paint) window.THEMES.paint(state.meta); renderAll();
        if (window.I18N.get()==="en") hydrateEnglish(state).then(function(c){ if(c) renderAll(); }).catch(function(){});
      }
      // Auto LinkedIn sync if enabled (works on GitHub Pages)
      if (state.linkedin && state.linkedin.autoSync) {
        window.DB.importLinkedin(state).then(res => { if (res && res.ok) { window.DB.save(state); renderAll(); } });
      }
    }).catch(()=>{});
    // Periodic online check for resume changes when auto-connect is on
    if (state.linkedin && state.linkedin.autoSync) {
      setInterval(() => {
        window.DB.loadLinkedin(state).then(ok => { if (ok) renderAll(); }).catch(()=>{});
      }, 60000); // every 60s
    }
    applyRoute();
    window.addEventListener("scroll", onScrollChrome, { passive:true });
    window.addEventListener("resize", function(){ fitNeonTrack(); }, { passive:true });
    finishBoot();
  }

  function finishBoot(){
    const hide = function(){
      document.body.classList.remove("booting");
      document.body.classList.add("booted");
      const s = document.getElementById("boot-splash");
      if (s) { s.classList.add("hide"); setTimeout(function(){ if (s.parentNode) s.parentNode.removeChild(s); }, 380); }
    };
    const msg = document.getElementById("boot-msg");
    if (msg && window.I18N && window.I18N.get() === "en") msg.textContent = "Preparing site ...";
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ setTimeout(hide, 160); }); });
    setTimeout(hide, 4000);
  }

  window.APP.reRender = renderAll;
  window.APP.refresh = refresh;
  window.APP.state = () => state;

  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("hashchange", () => { window.APP.closeMobile(); applyRoute(); });
  document.addEventListener("click", function(e){
    const dd = document.getElementById("cat-dd");
    if (dd && !dd.contains(e.target)) dd.classList.remove("open");
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape") {
      APP.closeSettings(); APP.closeDetail(); APP.closeMobile();
    }
    if (e.key === "/" && !document.body.classList.contains("admin-mode")) {
      const t = e.target;
      if (t && (t.tagName==="INPUT"||t.tagName==="TEXTAREA")) return;
      const s = document.getElementById("ps-search");
      if (s) { e.preventDefault(); s.focus(); }
    }
  });
})();
