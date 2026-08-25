/* =========================================================================
   SENPEGINO — Theme engine
   Luxury themes inspired by Achaemenid ornament + British/Mayfair luxury
   (Rolls-Royce vibe) and matte lacquer green with gold.
   ========================================================================= */
(function () {
  const THEME_KEY = "senpegino_theme";
  const ACCENT_KEY = "senpegino_accent";

  const themes = {
    // Matte lacquer green + gold (primary)
    "emerald-gold": {
      name: "سبز لجنی مات و طلایی", nameEn: "Matte Green & Gold", dark: true,
      vars: {
        "--bg":"#0b120e","--bg2":"#0f1712","--surface":"rgba(18,28,22,.72)","--surface-solid":"#111a15",
        "--text":"#eef3ee","--muted":"#a9b5ab","--accent":"#d4af37","--accent2":"#b9962f",
        "--gold":"#f0d68a","--border":"rgba(212,175,55,.28)","--glass":"rgba(20,32,25,.55)",
        "--shadow":"0 20px 50px rgba(0,0,0,.5)","--royal":"#d4af37"
      }
    },
    // Rolls-Royce / Black & Gold luxury
    "royal-black": {
      name: "سیاه سلطنتی و طلا (رولزرویس)", nameEn: "Royal Black & Gold", dark: true,
      vars: {
        "--bg":"#0a0a0c","--bg2":"#111114","--surface":"rgba(20,20,24,.72)","--surface-solid":"#15151a",
        "--text":"#f4f4f2","--muted":"#9b9b93","--accent":"#c9a227","--accent2":"#a8841f",
        "--gold":"#e8d48a","--border":"rgba(201,162,39,.3)","--glass":"rgba(16,16,20,.6)",
        "--shadow":"0 20px 50px rgba(0,0,0,.6)","--royal":"#c9a227"
      }
    },
    // Achaemenid / Terracotta + Stone + Gold
    "persian-gold": {
      name: "هخامنشی (اخرایی و طلا)", nameEn: "Achaemenid Terracotta & Gold", dark: true,
      vars: {
        "--bg":"#14100d","--bg2":"#1b1510","--surface":"rgba(30,24,18,.72)","--surface-solid":"#211a14",
        "--text":"#f1e9dd","--muted":"#b3a390","--accent":"#e09b3d","--accent2":"#c67f27",
        "--gold":"#f0c675","--border":"rgba(224,155,61,.3)","--glass":"rgba(26,20,14,.6)",
        "--shadow":"0 20px 50px rgba(0,0,0,.5)","--royal":"#e09b3d"
      }
    },
    // Midnight Blue + Gold (royal)
    "royal-blue": {
      name: "آبی سلطنتی و طلا", nameEn: "Royal Blue & Gold", dark: true,
      vars: {
        "--bg":"#0a0f1a","--bg2":"#0e1420","--surface":"rgba(16,24,40,.72)","--surface-solid":"#131c2c",
        "--text":"#eef2f8","--muted":"#9aa7b8","--accent":"#d4af37","--accent2":"#b9962f",
        "--gold":"#edd987","--border":"rgba(212,175,55,.28)","--glass":"rgba(14,22,38,.6)",
        "--shadow":"0 20px 50px rgba(0,0,0,.5)","--royal":"#d4af37"
      }
    },
    // Bright luxury light theme
    "ivory-gold": {
      name: "عاجی و طلایی (روشن)", nameEn: "Ivory & Gold (Light)", dark: false,
      vars: {
        "--bg":"#f6f1e7","--bg2":"#faf6ee","--surface":"rgba(255,252,245,.78)","--surface-solid":"#ffffff",
        "--text":"#201c14","--muted":"#6f6655","--accent":"#a8841f","--accent2":"#8f701b",
        "--gold":"#b9962f","--border":"rgba(168,132,31,.25)","--glass":"rgba(255,252,245,.7)",
        "--shadow":"0 20px 50px rgba(160,140,90,.25)","--royal":"#a8841f"
      }
    },
    // Amethyst Royal (deep purple + gold)
    "amethyst-royal": {
      name: "بنفش سلطنتی و طلا", nameEn: "Royal Amethyst & Gold", dark: true,
      vars: {
        "--bg":"#120e1c","--bg2":"#181228","--surface":"rgba(26,18,44,.72)","--surface-solid":"#1d1530",
        "--text":"#f0eef7","--muted":"#a79fb8","--accent":"#d4af37","--accent2":"#b9962f",
        "--gold":"#ecd98f","--border":"rgba(212,175,55,.26)","--glass":"rgba(26,18,46,.55)",
        "--shadow":"0 20px 50px rgba(0,0,0,.55)","--royal":"#d4af37"
      }
    },
    // Crimson Lux (deep red + gold)
    "crimson-lux": {
      name: "زرشکی لوکس و طلا", nameEn: "Crimson Lux & Gold", dark: true,
      vars: {
        "--bg":"#150b0d","--bg2":"#1d0f12","--surface":"rgba(38,18,22,.72)","--surface-solid":"#2a1318",
        "--text":"#f6efef","--muted":"#b39a9a","--accent":"#d4af37","--accent2":"#b9962f",
        "--gold":"#edd988","--border":"rgba(212,175,55,.26)","--glass":"rgba(36,18,22,.55)",
        "--shadow":"0 20px 50px rgba(0,0,0,.55)","--royal":"#d4af37"
      }
    },
    // Teal & Gold
    "teal-gold": {
      name: "فیروزه‌ای و طلا", nameEn: "Teal & Gold", dark: true,
      vars: {
        "--bg":"#061310","--bg2":"#0a1a15","--surface":"rgba(12,34,28,.72)","--surface-solid":"#0e241e",
        "--text":"#e9f4ef","--muted":"#9db9ad","--accent":"#3ecf9e","--accent2":"#2aa77e",
        "--gold":"#d4f0c9","--border":"rgba(62,207,158,.28)","--glass":"rgba(10,32,24,.55)",
        "--shadow":"0 20px 50px rgba(0,0,0,.5)","--royal":"#3ecf9e"
      }
    },
    // Ocean Night (deep navy + silver)
    "ocean-night": {
      name: "شب اقیانوس (نیلی و نقره‌ای)", nameEn: "Ocean Night & Silver", dark: true,
      vars: {
        "--bg":"#080f1a","--bg2":"#0c1524","--surface":"rgba(14,26,44,.72)","--surface-solid":"#101c30",
        "--text":"#eef3fa","--muted":"#93a4bd","--accent":"#9fb7d9","--accent2":"#7d9cc4",
        "--gold":"#d7e4f5","--border":"rgba(159,183,217,.26)","--glass":"rgba(12,24,40,.55)",
        "--shadow":"0 20px 50px rgba(0,0,0,.5)","--royal":"#9fb7d9"
      }
    },
    // Slate Minimal (light gray + charcoal)
    "slate-minimal": {
      name: "سرمه‌ای مینیمال", nameEn: "Slate Minimal", dark: false,
      vars: {
        "--bg":"#eef1f4","--bg2":"#f6f8fa","--surface":"rgba(255,255,255,.78)","--surface-solid":"#ffffff",
        "--text":"#1c2430","--muted":"#5f6b78","--accent":"#2c3e50","--accent2":"#1f2d3a",
        "--gold":"#405163","--border":"rgba(44,62,80,.22)","--glass":"rgba(255,255,255,.7)",
        "--shadow":"0 18px 45px rgba(40,55,70,.18)","--royal":"#2c3e50"
      }
    }
  };

  // Accent color presets
  const accents = {
    gold:"#d4af37", royalRed:"#c0282d", emerald:"#1e7d5a", sapphire:"#2e5fa3",
    violet:"#7c5bb0", rose:"#d98e9b", copper:"#c07f3a", turquoise:"#2aa79b",
    magenta:"#b8457a", orange:"#e07b2a", silver:"#aeb6c2"
  };

  function normalizeHex(s, fallback){
    s = String(s == null ? "" : s).trim().replace(/\s+/g, "");
    if (!s) return fallback || null;
    if (s.charAt(s.length-1) === "#" && s.charAt(0) !== "#") s = "#" + s.slice(0, -1);
    if (s.charAt(0) !== "#" && /^[0-9a-fA-F]{3,8}$/.test(s)) s = "#" + s;
    if (!isHex(s)) return fallback || null;
    let h = s.slice(1);
    if (h.length === 3) h = h.split("").map(function(c){ return c+c; }).join("");
    if (h.length === 8) h = h.slice(0, 6);
    if (h.length !== 6) return fallback || null;
    return ("#" + h).toLowerCase();
  }

  function applyTheme(id, accent, target, persist) {
    id = themes[id] ? id : "emerald-gold";
    const th = themes[id];
    const vars = Object.assign({}, th.vars);
    const useNative = !accent || accent === "theme" || accent === "default";
    let accentColor = null;
    if (!useNative) {
      const asHex = normalizeHex(accent);
      if (asHex) accentColor = asHex;
      else if (accents[accent]) accentColor = accents[accent];
    }
    if (accentColor) {
      vars["--accent"] = accentColor;
      vars["--royal"] = accentColor;
      vars["--accent2"] = darken(accentColor);
      vars["--gold"] = lighten(accentColor);
      vars["--border"] = hexToRgba(accentColor, 0.32);
    }
    vars["--net"] = accentColor || vars["--accent"] || vars["--royal"] || "#d4af37";
    const root = target || document.documentElement;
    for (const k in vars) root.style.setProperty(k, vars[k]);
    const doPersist = persist !== false && (!target || target === document.documentElement);
    if (doPersist) {
      try { localStorage.setItem(THEME_KEY, id); } catch(e){}
      try {
        if (useNative) localStorage.setItem(ACCENT_KEY, "theme");
        else if (accent) localStorage.setItem(ACCENT_KEY, accent);
      } catch(e){}
    }
    return id;
  }
  function clearCustomBg(){ try { localStorage.removeItem("senpegino_bg"); } catch(e){} }
  function nativeAccent(id){ return (themes[id] || themes["emerald-gold"]).vars["--accent"]; }

  function isHex(s){ return typeof s === "string" && /^#[0-9a-fA-F]{3,8}$/.test(s); }
  function withAlpha(hex, a){ const {r,g,b}=parseHex(hex); return `rgba(${r},${g},${b},${a})`; }

  function lighten(hex){ const {r,g,b}=parseHex(hex); const f=x=>Math.min(255,Math.round(x+(255-x)*0.5)); return `rgb(${f(r)},${f(g)},${f(b)})`; }
  function darken(hex){ const {r,g,b}=parseHex(hex); return `rgb(${Math.round(r*0.8)},${Math.round(g*0.8)},${Math.round(b*0.8)})`; }
  function hexToRgba(hex,a){ const {r,g,b}=parseHex(hex); return `rgba(${r},${g},${b},${a})`; }
  function parseHex(hex){ hex=hex.replace("#",""); if(hex.length===3)hex=hex.split("").map(c=>c+c).join(""); const n=parseInt(hex,16); return {r:(n>>16)&255,g:(n>>8)&255,b:n&255}; }

  function current(){ return localStorage.getItem(THEME_KEY) || "emerald-gold"; }
  function currentAccent(){ return localStorage.getItem(ACCENT_KEY) || null; }

  /* Dark / light overlay: adjust only the neutral backgrounds/surfaces so the
     theme's accent colors stay intact, just switch day/night. */
  const DAY_BG = { "--bg":"#f4f6fb", "--bg2":"#fafcff", "--surface":"rgba(255,255,255,.78)", "--surface-solid":"#ffffff", "--text":"#1a2333", "--muted":"#5f6b7a", "--glass":"rgba(255,255,255,.72)" };
  const NIGHT_BG = { "--bg":"#0b0f16", "--bg2":"#0f141d", "--surface":"rgba(18,24,36,.72)", "--surface-solid":"#131a26", "--text":"#eef2f8", "--muted":"#9aa7b8", "--glass":"rgba(16,22,34,.6)" };

  /* Apply an optional custom background hex WITHOUT touching accent colors. */
  function applyBgColor(hex, target, persist){
    if (!hex || !isHex(hex)) return;
    const root = target || document.documentElement;
    const {r,g,b} = parseHex(hex);
    const lum = (0.2126*r + 0.7152*g + 0.0722*b) / 255;
    root.style.setProperty("--bg", hex);
    root.style.setProperty("--bg2", mixHex(hex, lum > 0.55 ? "#ffffff" : "#000000", 0.12));
    root.style.setProperty("--surface-solid", mixHex(hex, lum > 0.55 ? "#ffffff" : "#111111", 0.18));
    root.style.setProperty("--surface", hexToRgba(hex, 0.72));
    root.style.setProperty("--glass", hexToRgba(hex, 0.55));
    if (lum > 0.55) {
      root.style.setProperty("--text", "#1a2333");
      root.style.setProperty("--muted", "#5f6b7a");
    } else {
      root.style.setProperty("--text", "#eef2f8");
      root.style.setProperty("--muted", "#9aa7b8");
    }
    if (persist !== false && (!target || target === document.documentElement)) {
      try { localStorage.setItem("senpegino_bg", hex); } catch(e){}
    }
  }

  function mixHex(a, b, t){
    const A = parseHex(a), B = parseHex(b);
    const m = (x,y)=>Math.round(x+(y-x)*t);
    return `rgb(${m(A.r,B.r)},${m(A.g,B.g)},${m(A.b,B.b)})`;
  }

  /* Dark/light: keep the SELECTED theme (or custom bg) and only shift luminance.
     Never replace a theme background with a generic navy/white — that was the
     "applies but doesn't save" bug. */
  function isSiteRoot(el){ return !el || el === document.documentElement; }
  function applyDarkMode(dark, target, themeId, bgHex){
    const root = target || document.documentElement;
    const id = themeId || (isSiteRoot(root) ? current() : "emerald-gold");
    const th = themes[id] || themes["emerald-gold"];
    if (isSiteRoot(root)) {
      try { document.documentElement.style.colorScheme = dark ? "dark" : "light"; } catch(e){}
    }
    const customBg = bgHex !== undefined ? bgHex : (isSiteRoot(root) ? localStorage.getItem("senpegino_bg") : "");
    const wantDark = !!dark;
    root.style.setProperty("--bg", th.vars["--bg"]);
    root.style.setProperty("--bg2", th.vars["--bg2"]);
    root.style.setProperty("--surface", th.vars["--surface"]);
    root.style.setProperty("--surface-solid", th.vars["--surface-solid"]);
    root.style.setProperty("--glass", th.vars["--glass"]);
    root.style.setProperty("--text", th.vars["--text"]);
    root.style.setProperty("--muted", th.vars["--muted"]);
    if (wantDark !== !!th.dark) {
      const vars = wantDark ? NIGHT_BG : DAY_BG;
      root.style.setProperty("--bg", vars["--bg"]);
      root.style.setProperty("--bg2", vars["--bg2"]);
      root.style.setProperty("--surface", vars["--surface"]);
      root.style.setProperty("--surface-solid", vars["--surface-solid"]);
      root.style.setProperty("--text", vars["--text"]);
      root.style.setProperty("--muted", vars["--muted"]);
      root.style.setProperty("--glass", vars["--glass"]);
    }
    if (customBg && isHex(customBg)) {
      const {r,g,b} = parseHex(customBg);
      const L = (0.2126*r + 0.7152*g + 0.0722*b) / 255;
      let hex = customBg;
      if (wantDark && L > 0.62) hex = mixHex(customBg, "#0b0f16", 0.55);
      if (!wantDark && L < 0.35) hex = mixHex(customBg, "#f4f6fb", 0.55);
      applyBgColor(hex, root, false);
      if (isSiteRoot(root)) {
        try { localStorage.setItem("senpegino_bg", customBg); } catch(e){}
      }
    }
  }
  function applySkin(target, spec, persistSite){
    spec = spec || {};
    const el = target || document.documentElement;
    const theme = spec.theme || "emerald-gold";
    const accent = spec.accent == null ? "theme" : spec.accent;
    applyTheme(theme, accent, el, !!persistSite && isSiteRoot(el));
    applyDarkMode(spec.dark !== false, el, theme, spec.bg || "");
    if (spec.bg && isHex(spec.bg)) applyBgColor(spec.bg, el, !!persistSite && isSiteRoot(el));
  }

  function themeList(){ return Object.keys(themes).map(id=>({id,name:themes[id].name,nameEn:themes[id].nameEn,dark:themes[id].dark})); }
  function accentList(){ return Object.keys(accents).map(k=>({id:k,value:accents[k]})); }

  function accountId(){
    try {
      const s = window.SEC && window.SEC.getSession && window.SEC.getSession();
      if (s && s.username) return String(s.username).toLowerCase();
    } catch(e){}
    return "guest";
  }
  function lookKey(){ return "senpegino_look_" + accountId(); }
  function emptyLook(){ return { colors:[], bgs:[], accent:"", bg:"", theme:"", optimized:null, navFx:null, darkMode:null }; }
  function migrateOldLists(look){
    try {
      const oc = JSON.parse(localStorage.getItem("senpegino_my_colors")||"[]");
      const ob = JSON.parse(localStorage.getItem("senpegino_my_bgs")||"[]");
      if (Array.isArray(oc)) oc.forEach(c => { if (c && c.hex && !look.colors.some(x=>x.hex===c.hex)) look.colors.push(fixItem(c,"mc")); });
      if (Array.isArray(ob)) ob.forEach(c => { if (c && c.hex && !look.bgs.some(x=>x.hex===c.hex)) look.bgs.push(fixItem(c,"mb")); });
    } catch(e){}
    return look;
  }
  function fixItem(c, pfx){
    return { id: c.id || (pfx+Math.random().toString(36).slice(2,8)), name: c.name||c.hex, hex: normalizeHex(c.hex)||c.hex };
  }
  function loadLook(){
    let look = emptyLook();
    try { look = Object.assign(emptyLook(), JSON.parse(localStorage.getItem(lookKey())||"{}")); } catch(e){}
    if (!Array.isArray(look.colors)) look.colors=[];
    if (!Array.isArray(look.bgs)) look.bgs=[];
    look.colors = look.colors.map(c=>fixItem(c,"mc")).filter(c=>c.hex);
    look.bgs = look.bgs.map(c=>fixItem(c,"mb")).filter(c=>c.hex);
    if (accountId()==="guest" && !look.colors.length && !look.bgs.length) look = migrateOldLists(look);
    try {
      const data = JSON.parse(localStorage.getItem("senpegino_data_v1")||"{}");
      const saved = data && data.meta && data.meta.accountLooks && data.meta.accountLooks[accountId()];
      if (saved && typeof saved==="object") {
        (saved.colors||[]).forEach(c => { if (c && c.hex && !look.colors.some(x=>x.hex===c.hex)) look.colors.push(fixItem(c,"mc")); });
        (saved.bgs||[]).forEach(c => { if (c && c.hex && !look.bgs.some(x=>x.hex===c.hex)) look.bgs.push(fixItem(c,"mb")); });
      }
    } catch(e){}
    return look;
  }
  function saveLook(look){
    try { localStorage.setItem(lookKey(), JSON.stringify(look)); } catch(e){}
    try {
      const uid = accountId();
      if (uid === "guest") return;
      const data = JSON.parse(localStorage.getItem("senpegino_data_v1")||"{}");
      if (!data.meta) return;
      data.meta.accountLooks = data.meta.accountLooks || {};
      data.meta.accountLooks[uid] = { colors: look.colors, bgs: look.bgs, accent: look.accent, bg: look.bg, theme: look.theme };
      localStorage.setItem("senpegino_data_v1", JSON.stringify(data));
    } catch(e){}
  }
  function myColors(){ return loadLook().colors; }
  function myBgs(){ return loadLook().bgs; }
  function addMyColor(name, hex){
    hex = normalizeHex(hex);
    if (!hex) return {ok:false};
    const look = loadLook();
    if (look.colors.some(c => (c.hex||"").toLowerCase()===hex || (c.name||"").toLowerCase()===String(name||"").toLowerCase()))
      return {ok:false, dup:true};
    look.colors.push({ id:"mc"+Date.now().toString(36), name: name||hex, hex });
    look.accent = hex;
    saveLook(look);
    return {ok:true};
  }
  function addMyBg(name, hex){
    hex = normalizeHex(hex);
    if (!hex) return {ok:false};
    const look = loadLook();
    if (look.bgs.some(c => (c.hex||"").toLowerCase()===hex || (c.name||"").toLowerCase()===String(name||"").toLowerCase()))
      return {ok:false, dup:true};
    look.bgs.push({ id:"mb"+Date.now().toString(36), name: name||hex, hex });
    look.bg = hex;
    saveLook(look);
    return {ok:true};
  }
  function delMyColor(idOrHex){
    const look = loadLook();
    const k = String(idOrHex||"");
    look.colors = look.colors.filter(c => c.id!==k && c.hex!==k && (c.hex||"").toLowerCase()!==k.toLowerCase());
    saveLook(look);
  }
  function delMyBg(idOrHex){
    const look = loadLook();
    const k = String(idOrHex||"");
    look.bgs = look.bgs.filter(c => c.id!==k && c.hex!==k && (c.hex||"").toLowerCase()!==k.toLowerCase());
    saveLook(look);
  }
  function rememberChoice(kind, val){
    const look = loadLook();
    if (kind==="accent") look.accent = val||"";
    if (kind==="bg") look.bg = val||"";
    if (kind==="theme") look.theme = val||"";
    if (kind==="optimized") look.optimized = !!val;
    if (kind==="navFx") look.navFx = !!val;
    if (kind==="darkMode") look.darkMode = !!val;
    if (kind==="showProgress") look.showProgress = !!val;
    if (kind==="showBackTop") look.showBackTop = !!val;
    saveLook(look);
    writeBrowserPrefs(look);
    if (kind==="accent" || kind==="bg" || kind==="theme") markSkinChosen();
  }

  const PREFS_KEY = "senpegino_prefs_v1";
  function readCookie(name){
    try {
      const m = document.cookie.match(new RegExp("(?:^|; )"+name+"=([^;]*)"));
      return m ? decodeURIComponent(m[1]) : "";
    } catch(e){ return ""; }
  }
  function writeCookie(name, val){
    try { document.cookie = name+"="+encodeURIComponent(val)+";path=/;max-age=31536000;SameSite=Lax"; } catch(e){}
  }
  function writeBrowserPrefs(look){
    look = look || loadLook();
    const p = {
      optimized: look.optimized,
      navFx: look.navFx,
      darkMode: look.darkMode,
      showProgress: look.showProgress,
      showBackTop: look.showBackTop
    };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch(e){}
    writeCookie("senpegino_prefs", JSON.stringify(p));
  }
  function loadBrowserPrefs(){
    let p = {};
    try { p = Object.assign(p, JSON.parse(localStorage.getItem(PREFS_KEY)||"{}")); } catch(e){}
    if (p.optimized == null) {
      try { p = Object.assign(p, JSON.parse(readCookie("senpegino_prefs")||"{}")); } catch(e){}
    }
    const look = (function(){ try { return JSON.parse(localStorage.getItem(lookKey())||"{}"); } catch(e){ return {}; } })();
    if (p.optimized == null && look.optimized != null) p.optimized = look.optimized;
    if (p.navFx == null && look.navFx != null) p.navFx = look.navFx;
    if (p.darkMode == null && look.darkMode != null) p.darkMode = look.darkMode;
    return p;
  }
  const OPT_KEY = "senpegino_optimized";
  function readOptimized(){
    try {
      const v = localStorage.getItem(OPT_KEY);
      if (v === "1" || v === "true") return true;
      if (v === "0" || v === "false") return false;
    } catch(e){}
    try {
      const ck = readCookie("senpegino_opt");
      if (ck === "1") return true;
      if (ck === "0") return false;
    } catch(e){}
    const p = loadBrowserPrefs();
    if (p.optimized != null) return !!p.optimized;
    return null;
  }
  function writeOptimized(on){
    on = !!on;
    try { localStorage.setItem(OPT_KEY, on ? "1" : "0"); } catch(e){}
    writeCookie("senpegino_opt", on ? "1" : "0");
    rememberChoice("optimized", on);
    try {
      const raw = localStorage.getItem("senpegino_data_v1");
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.meta) {
          data.meta.optimized = on;
          data._ts = Date.now();
          localStorage.setItem("senpegino_data_v1", JSON.stringify(data));
        }
      }
    } catch(e){}
    return on;
  }
  function overlayPrefs(meta){
    if (!meta || typeof meta !== "object") return meta;
    const p = loadBrowserPrefs();
    const opt = readOptimized();
    if (opt !== null) meta.optimized = opt;
    else if (p.optimized != null) meta.optimized = !!p.optimized;
    if (p.navFx != null) meta.navFx = !!p.navFx;
    if (p.darkMode != null) meta.darkMode = !!p.darkMode;
    if (p.showProgress != null) meta.showProgress = !!p.showProgress;
    if (p.showBackTop != null) meta.showBackTop = !!p.showBackTop;
    return meta;
  }
  function writePref(kind, val){
    if (kind === "optimized") { writeOptimized(val); return; }
    rememberChoice(kind, val);
  }
  function restoreSkins(){
    const look = loadLook();
    const theme = look.theme || current() || "emerald-gold";
    const accent = look.accent || currentAccent() || "theme";
    const bg = look.bg || "";
    const dark = look.darkMode != null ? look.darkMode : true;
    applySkin(document.documentElement, { theme: theme, accent: accent, bg: bg, dark: dark }, false);
    paintAdmin();
    if (window.ANIM && window.ANIM.initRoyalBranches) window.ANIM.initRoyalBranches();
  }

  const LOOK_VER = "3";
  const CHOSE_KEY = "senpegino_chose_skin_v3";
  function userChoseSkin(){ try { return localStorage.getItem(CHOSE_KEY) === "1"; } catch(e){ return false; } }
  function markSkinChosen(){ try { localStorage.setItem(CHOSE_KEY, "1"); } catch(e){} }

  function purgeStale(){
    try {
      if (localStorage.getItem("senpegino_look_ver") === LOOK_VER) return;
      ["senpegino_theme","senpegino_accent","senpegino_bg","senpegino_my_colors","senpegino_my_bgs","senpegino_admin_look",CHOSE_KEY].forEach(k => localStorage.removeItem(k));
      Object.keys(localStorage).forEach(k => {
        if (k.indexOf("senpegino_look_") === 0) localStorage.removeItem(k);
      });
      try { document.cookie = "senpegino_admin_look=;path=/;max-age=0"; } catch(e){}
      const data = JSON.parse(localStorage.getItem("senpegino_data_v1")||"{}");
      if (data && data.meta) {
        data.meta.theme = "emerald-gold";
        data.meta.accent = "theme";
        data.meta.bgColor = "";
        data.meta.customAccent = "";
        data.meta.adminLook = emptyAdminLook();
        data.meta.accountLooks = {};
        localStorage.setItem("senpegino_data_v1", JSON.stringify(data));
      }
      localStorage.setItem("senpegino_look_ver", LOOK_VER);
    } catch(e){}
  }

  function emptyAdminLook(){
    return { theme:"emerald-gold", accent:"theme", bg:"", darkMode:true, customColors:[], customBgs:[] };
  }
  function loadAdminLook(){
    let a = emptyAdminLook();
    try {
      const data = JSON.parse(localStorage.getItem("senpegino_data_v1")||"{}");
      const saved = data && data.meta && data.meta.adminLook;
      if (saved && typeof saved === "object") a = Object.assign(emptyAdminLook(), saved);
    } catch(e){}
    try {
      const ck = readCookie("senpegino_admin_look");
      if (ck) a = Object.assign(a, JSON.parse(ck));
    } catch(e){}
    try {
      const local = JSON.parse(localStorage.getItem("senpegino_admin_look")||"null");
      if (local && typeof local === "object") a = Object.assign(a, local);
    } catch(e){}
    if (!Array.isArray(a.customColors)) a.customColors = [];
    if (!Array.isArray(a.customBgs)) a.customBgs = [];
    return a;
  }
  function saveAdminLook(look){
    look = Object.assign(emptyAdminLook(), look || {});
    markSkinChosen();
    try { localStorage.setItem("senpegino_admin_look", JSON.stringify(look)); } catch(e){}
    try {
      writeCookie("senpegino_admin_look", JSON.stringify({
        theme: look.theme, accent: look.accent, bg: look.bg, darkMode: !!look.darkMode
      }));
    } catch(e){}
    try {
      const data = JSON.parse(localStorage.getItem("senpegino_data_v1")||"{}");
      if (data.meta) {
        data.meta.adminLook = look;
        localStorage.setItem("senpegino_data_v1", JSON.stringify(data));
      }
    } catch(e){}
    return look;
  }
  function paintAdmin(){
    const el = document.getElementById("admin-app");
    if (!el) return;
    const a = loadAdminLook();
    applySkin(el, {
      theme: a.theme || "emerald-gold",
      accent: a.accent || "theme",
      bg: a.bg || "",
      dark: a.darkMode !== false
    }, false);
    try {
      const pageBg = getComputedStyle(el).getPropertyValue("--bg").trim();
      if (pageBg) document.documentElement.style.setProperty("--admin-page-bg", pageBg);
    } catch(e){}
    if (window.ANIM && window.ANIM.initRoyalBranches) window.ANIM.initRoyalBranches();
  }

  function hasSavedSiteSkin(){
    try {
      if (localStorage.getItem(THEME_KEY)) return true;
      if (localStorage.getItem(lookKey())) return true;
      if (localStorage.getItem("senpegino_look_guest")) return true;
    } catch(e){}
    const look = loadLook();
    return !!(look.theme || look.accent || look.bg);
  }
  function ensureFirstSkin(){
    if (!userChoseSkin()) {
      applySkin(document.documentElement, { theme:"emerald-gold", accent:"theme", bg:"", dark:true }, false);
      applySkin(document.getElementById("admin-app") || document.documentElement, { theme:"emerald-gold", accent:"theme", bg:"", dark:true }, false);
      return;
    }
    if (!hasSavedSiteSkin()) {
      applySkin(document.documentElement, { theme:"emerald-gold", accent:"theme", bg:"", dark:true }, true);
    }
  }
  function paint(meta, opts){
    opts = opts || {};
    const m = meta || {};
    ensureFirstSkin();
    const look = loadLook();
    let theme = opts.theme || look.theme || current() || "emerald-gold";
    let accent = opts.accent;
    if (accent === undefined) {
      accent = look.accent || currentAccent() || "theme";
    }
    if (!accent || accent === "default") accent = "theme";
    let bg = opts.bg !== undefined ? opts.bg : (look.bg || "");
    if (!userChoseSkin()) {
      theme = "emerald-gold";
      accent = "theme";
      bg = "";
    }
    applySkin(document.documentElement, {
      theme: theme,
      accent: accent,
      bg: bg,
      dark: look.darkMode != null ? look.darkMode : (m.darkMode !== false)
    }, userChoseSkin());
    if (!bg) clearCustomBg();
    paintAdmin();
    if (window.ANIM && window.ANIM.initRoyalBranches) window.ANIM.initRoyalBranches();
  }

  function applyLook(themeId, accent, bg, dark){
    applyTheme(themeId || current() || "emerald-gold", accent || "theme");
    if (bg && isHex(bg)) applyBgColor(bg);
    else clearCustomBg();
    if (dark !== undefined) applyDarkMode(!!dark);
  }

  function resetLook(){
    clearCustomBg();
    const look = emptyLook();
    look.theme = "emerald-gold";
    look.accent = "theme";
    look.bg = "";
    look.colors = [];
    look.bgs = [];
    look.darkMode = true;
    saveLook(look);
    applySkin(document.documentElement, { theme:"emerald-gold", accent:"theme", bg:"", dark:true }, true);
    paintAdmin();
    if (window.ANIM && window.ANIM.initRoyalBranches) window.ANIM.initRoyalBranches();
  }
  function resetAdminLook(){
    const fresh = emptyAdminLook();
    saveAdminLook(fresh);
    paintAdmin();
    return fresh;
  }

  function resetToSite(siteMeta){
    void siteMeta;
    resetLook();
  }

  window.THEMES = {
    themes, accents, applyTheme, applyDarkMode, applyBgColor, applyLook, paint,
    resetLook, resetAdminLook, resetToSite, purgeStale, clearCustomBg, rememberChoice,
    overlayPrefs, loadBrowserPrefs, writePref, applySkin,
    readOptimized, writeOptimized, restoreSkins,
    loadAdminLook, saveAdminLook, paintAdmin, emptyAdminLook,
    current, currentAccent, themeList, accentList, isHex, normalizeHex, nativeAccent,
    myColors, myBgs, addMyColor, addMyBg, delMyColor, delMyBg, loadLook, accountId
  };
})();
