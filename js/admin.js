/* =========================================================================
   SENPEGINO — Admin Panel (isolated from the public site)
   Roles: admin (all), editor (content), viewer (read-only)
   Features: login, dashboard, site content (incl. footer), projects,
             categories, comments management, backup/restore, users,
             account (username/password), theme+accent (with preview),
             GitHub sync, LinkedIn auto-connect.
   Every change is saved + auto-pushed to GitHub (if configured) + the
   public site re-renders immediately.
   ========================================================================= */
(function () {
  const T = k => window.I18N.t(k);
  const fa = () => window.I18N.get() === "fa";
  const F = fa() ? "Fa" : "En";

  let data = window.DB.load();
  let sess = null;
  let view = "dashboard";
  let ready = false;

  function esc(s){ const d=document.createElement("div"); d.textContent=s==null?"":s; return d.innerHTML; }
  function uid(p){ return p + Math.random().toString(36).slice(2,8); }
  function save(){
    try {
      const fromLs = JSON.parse(localStorage.getItem("senpegino_data_v1")||"{}");
      if (fromLs.meta && fromLs.meta.accountLooks) {
        data.meta.accountLooks = Object.assign({}, data.meta.accountLooks||{}, fromLs.meta.accountLooks);
      }
    } catch(e){}
    window.DB.save(data);
  }
  function toast(m){ const t=document.getElementById("toast"); t.textContent=m; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),3000); }
  function can(role){ return window.SEC.can(role, "admin"); }
  function edi(){ return window.SEC.can(sess? sess.role : "viewer", "editor"); }

  /* Called by app.js applyRoute when #admin is active */
  function ensure(){
    if (!ready) { ready = true; initAdmin(); }
  }

  /* ---------- Auth ---------- */
  async function doLogin(username, password) {
    await window.SEC.slow(); // slow brute force
    if (!username || !password) { toast(T("invalidLogin")); return; }
    // Sanitize: only allow simple usernames
    if (!/^[a-zA-Z0-9_\-]{1,32}$/.test(username)) { toast(T("invalidLogin")); return; }
    const user = data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) { window.SEC.registerFailure(data); save(); toast(T("invalidLogin")); return; }
    const lock = window.SEC.checkLock(data); if (lock) { toast(T("locked")+" ("+lock+"m)"); return; }
    const ok = await window.SEC.verifyPassword(user.passHash, user.salt, user.iter, password);
    if (!ok) { window.SEC.registerFailure(data); save(); toast(T("invalidLogin")); return; }
    window.SEC.resetFailures(data); save();
    sess = window.SEC.createSession(user.username, user.role, (data.security&&data.security.authRev)||0);
    enterAdmin();
  }
  function logout(){ window.SEC.endSession(); sess=null; showLogin(); }

  /* ---------- Render helpers ---------- */
  function showLogin() {
    document.getElementById("admin-app").innerHTML = `
      <div class="auth-wrap">
        <div class="auth-box glass">
          <div class="center" style="margin-bottom:1rem">
            <button class="btn ghost sm" type="button" onclick="APP.goSite()">← ${T("backToSite")}</button>
          </div>
          <h2>🔐 ${T("login")}</h2>
          <div class="field"><input id="lg-user" placeholder="${T("username")}" autocomplete="username"></div>
          <div class="field pass-wrap">
            <input id="lg-pass" type="password" placeholder="${T("password")}" autocomplete="current-password" onkeydown="if(event.key==='Enter')ADMIN.login()">
            <button type="button" class="pass-eye" onclick="ADMIN.togglePass('lg-pass',this)" aria-label="show password">👁</button>
          </div>
          <button class="btn" onclick="ADMIN.login()">${T("enter")}</button>
        </div>
      </div>`;
    if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
  }

  function enterAdmin() {
    document.getElementById("admin-app").innerHTML = `
      <div class="admin-topbar">
        <div class="row" style="gap:.6rem;align-items:center">
          <button class="btn ghost sm" type="button" onclick="APP.goSite()">← ${T("backToSite")}</button>
          <b class="admin-user">👤 ${esc(sess.username)}</b>
          <span class="role-chip">${T("role"+cap(sess.role))}</span>
        </div>
        <div class="admin-actions">
          <button class="icon-btn adm-mode-btn" type="button" title="${T("darkMode")}" onclick="ADMIN.toggleDarkMode()">${((window.THEMES.loadAdminLook&&window.THEMES.loadAdminLook().darkMode)!==false)?"🌙":"☀️"}</button>
          <button class="btn ghost sm" type="button" onclick="ADMIN.logout()">${T("logout")}</button>
        </div>
      </div>
      <div class="admin-wrap">
        <aside class="admin-side glass">
          <div class="mnu">
            <button data-view="dashboard" class="active" onclick="ADMIN.view('dashboard')">🏠 ${T("dashboard")}</button>
            <button data-view="site" onclick="ADMIN.view('site')">🌐 ${T("siteContent")}</button>
            <button data-view="projects" onclick="ADMIN.view('projects')">🖼️ ${T("projectsAdmin")}</button>
            <button data-view="categories" onclick="ADMIN.view('categories')">🗂️ ${T("categories")}</button>
            <button data-view="comments" onclick="ADMIN.view('comments')">💬 ${T("comments")}</button>
            ${edi()?`<button data-view="settings" onclick="ADMIN.view('settings')">🎨 ${T("themeSettings")}</button>`:""}
            <button data-view="resume" onclick="ADMIN.view('resume')">📄 ${T("resume")}</button>
            <button data-view="linkedin" onclick="ADMIN.view('linkedin')">💼 ${T("linkedin")}</button>
            ${edi()?`<button data-view="backup" onclick="ADMIN.view('backup')">📦 ${T("backup")}</button>`:""}
            ${edi()?`<button data-view="github" onclick="ADMIN.view('github')">🔄 ${T("githubSync")}</button>`:""}
            ${can(sess.role)?`<button data-view="users" onclick="ADMIN.view('users')">👥 ${T("users")}</button>`:""}
            <button data-view="account" onclick="ADMIN.view('account')">🔑 ${T("accountSettings")}</button>
            <button data-view="logout" onclick="ADMIN.logout()">🚪 ${T("logout")}</button>
          </div>
        </aside>
        <main class="admin-main" id="admin-main"></main>
      </div>`;
    if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
    renderView();
  }
  function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
  function resetBar(which, label){
    return `<div class="mt-3"><button class="btn ghost" type="button" onclick="ADMIN.resetSection('${which}')">${label || (fa()?"بازنشانی این بخش":"Reset this section")}</button></div>`;
  }
  function resetAllBar(){
    return `<div class="glass card mt-3" style="border-color:var(--accent)">
      <h4 class="sub-h">⚠️ ${T("resetAll")}</h4>
      <p class="hint">${fa()?"قبل از ریست، بکاپ کامل همهٔ داده‌ها دانلود و در مرورگر ذخیره می‌شود. بعد می‌توانی همان فایل را در «بکاپ» بارگذاری کنی.":"A full backup is downloaded and stored first. You can restore it from Backup."}</p>
      <button class="btn danger mt-2" type="button" onclick="ADMIN.resetAll()">♻️ ${T("resetAll")}</button>
    </div>`;
  }
  function bumpAuth(){
    data.security = data.security || {};
    data.security.authRev = (data.security.authRev || 0) + 1;
  }

  /* ---------- Views ---------- */
  function renderView() {
    const m = document.getElementById("admin-main");
    document.querySelectorAll(".admin-side .mnu button").forEach(b=>b.classList.toggle("active", b.dataset.view===view));
    if (view==="dashboard") m.innerHTML = dashboard();
    else if (view==="site") m.innerHTML = siteView();
    else if (view==="projects") m.innerHTML = projectsView();
    else if (view==="categories") m.innerHTML = categoriesView();
    else if (view==="comments") m.innerHTML = commentsView();
    else if (view==="settings") m.innerHTML = settingsView();
    else if (view==="resume") m.innerHTML = resumeAdminView();
    else if (view==="linkedin") m.innerHTML = linkedinView();
    else if (view==="backup") m.innerHTML = backupView();
    else if (view==="github") m.innerHTML = githubView();
    else if (view==="users") m.innerHTML = usersView();
    else if (view==="account") m.innerHTML = accountView();
    if (view==="dashboard" && window.DB && window.DB.detectHost) {
      window.DB.detectHost().then(ok => {
        const el = document.getElementById("host-ping");
        if (el) el.textContent = ok ? (fa()?"هاست PHP/Node: ذخیره خودکار روشن است":"PHP/Node host: auto-save is on") : (fa()?"حالت استاتیک / GitHub Pages":"Static / GitHub Pages");
      }).catch(()=>{});
    }
  }

  function dashboard() {
    const stats = [
      { l:T("projectsAdmin"), v:data.projects.length },
      { l:T("categories"), v:data.categories.length },
      { l:T("comments"), v:(data.projects||[]).reduce((s,p)=>s+(p.comments||[]).length,0) },
      { l:T("users"), v:data.users.length }
    ];
    const cards = stats.map(s=>`<div class="card glass center"><div style="font-size:2.2rem;font-weight:900;color:var(--gold)">${s.v}</div><div class="muted">${s.l}</div></div>`).join("");
    const pending = (data.projects||[]).reduce((acc,p)=>acc.concat((p.comments||[]).filter(c=>!c.approved && !c.hidden)),[]).length;
    const gh = window.DB.getGhConfig();
    const ghOk = gh && gh.token && gh.repo;
    const ghWarn = `<div class="glass card" style="margin-bottom:1.2rem;border-color:var(--accent)">
        <b>🌐 ${fa()?"انتشار برای همه (مثل بکاپ)":"Publish for everyone"}</b>
        <p class="muted mt-1">${fa()?"هاست PHP/Node: ذخیره پنل خودکار روی سرور می‌رود. گیت‌هاب Pages: دکمه زیر را بزن و data.json را جایگزین data/data.json کن.":"PHP/Node host: admin save writes the server automatically. GitHub Pages: use the button and replace data/data.json."}</p>
        <button class="btn sm mt-1" onclick="ADMIN.publish()">📤 ${fa()?"ذخیره برای انتشار":"Publish file"}</button>
        ${ghOk?"":` <button class="btn ghost sm mt-1" onclick="ADMIN.view('github')">🔄 ${T("githubSync")}</button>`}
      </div>`;
    return `<div class="admin-head"><h2 class="sec-title">${T("welcome")}, ${esc(sess.username)} 👋</h2></div>
      ${ghWarn}
      <div class="grid grid-4" style="margin-bottom:2rem">${cards}</div>
      ${pending?`<div class="glass card" style="border-color:var(--accent)"><b style="color:var(--gold)">⏳ ${pending} ${fa()?"نظر در انتظار تأیید":"pending comment(s)"}</b></div>`:""}
      ${data._ts?`<p class="hint">${fa()?"آخرین ذخیره:":"Last save:"} ${fmtDate(data._ts)}</p>`:""}
      <p class="hint" id="host-ping"></p>
      ${data.profile && data.profile.name==="Your Name"?`<p class="hint">${fa()?"پیشنهاد: از «محتوا و لوگو» نام و بیو را عوض کن تا سایت شخصی شود.":"Tip: set your name and bio in Site Content."}</p>`:""}
      ${resetAllBar()}`;
  }
  function fmtDate(ts){ try{ return new Date(ts).toLocaleDateString(); }catch(e){ return ""; } }

  /* ---------- Site / Content ---------- */
  function siteView() {
    const m = data.meta, p = data.profile;
    return `<div class="admin-head"><h2 class="sec-title">🌐 ${T("siteContent")}</h2></div>
      <div class="glass card">
        <h3>🚀 ${T("logoSite")}</h3>
        <div class="form-grid mt-2">
          <div><label>${T("siteName")}</label><input id="s-name" value="${esc(m.siteName)}"></div>
          <div><label>${T("tagline")} (فا)</label><input id="s-tagfa" value="${esc(m.taglineFa)}"></div>
          <div><label>${T("tagline")} (EN)</label><input id="s-tagen" value="${esc(m.taglineEn)}"></div>
          <div class="full"><label>${T("heroSub")} (فا)</label><textarea id="s-subfa" rows="2">${esc(m.heroSubFa)}</textarea></div>
          <div class="full"><label>${T("heroSub")} (EN)</label><textarea id="s-suben" rows="2">${esc(m.heroSubEn)}</textarea></div>
          <div class="full"><label>${T("footerText")} (فا)</label><input id="s-footfa" value="${esc(m.footerTextFa)}"></div>
          <div class="full"><label>${T("footerText")} (EN)</label><input id="s-footen" value="${esc(m.footerTextEn)}"></div>
          <div class="full"><label>${fa()?"توضیح سئو (فا)":"SEO description (FA)"}</label><input id="s-seofa" value="${esc(m.seoFa||"")}"></div>
          <div class="full"><label>${fa()?"توضیح سئو (EN)":"SEO description (EN)"}</label><input id="s-seoen" value="${esc(m.seoEn||"")}"></div>
          <div class="full"><label>${fa()?"وضعیت همکاری (فا)":"Availability (FA)"}</label><input id="s-avfa" value="${esc(m.availabilityFa||"")}" placeholder="${fa()?"مثلاً آماده همکاری پروژه‌ای":"e.g. Open to freelance"}"></div>
          <div class="full"><label>${fa()?"وضعیت همکاری (EN)":"Availability (EN)"}</label><input id="s-aven" value="${esc(m.availabilityEn||"")}"></div>
        </div>
      </div>
      <div class="glass card mt-3">
        <h3>🔗 ${fa()?"شبکه‌های اجتماعی (بدون نمایش لینک روی سایت)":"Social (opened by button, URL hidden)"}</h3>
        <div class="form-grid mt-2">
          <div><label>GitHub</label><input id="s-lgh" value="${esc((data.links&&data.links.github)||"")}"></div>
          <div><label>Telegram</label><input id="s-ltg" value="${esc((data.links&&data.links.telegram)||"")}"></div>
          <div><label>Instagram</label><input id="s-lig" value="${esc((data.links&&data.links.instagram)||"")}"></div>
          <div><label>Twitter / X</label><input id="s-ltw" value="${esc((data.links&&data.links.twitter)||"")}"></div>
          <div><label>WhatsApp</label><input id="s-lwa" value="${esc((data.links&&data.links.whatsapp)||"")}" placeholder="https://wa.me/..."></div>
        </div>
      </div>
      <div class="glass card mt-3">
        <h3>👤 ${T("profile")}</h3>
        <div class="form-grid mt-2">
          <div><label>${T("fullName")}</label><input id="s-pname" value="${esc(p.name)}"></div>
          <div><label>${T("avatar")} (URL یا آپلود)</label>
            <div class="row" style="gap:.4rem"><input id="s-pavatar" value="${esc(p.avatar&&p.avatar.startsWith("data:")?"[آپلود شده — ذخیره‌شده در پروژه]":"")}" placeholder="https://...">
              <input type="file" id="s-pavatar-file" accept="image/*" style="max-width:150px;padding:.4rem"></div>
            <p class="hint">${fa()?"با آپلود فایل، عکس به‌صورت base64 در خود پروژه ذخیره می‌شود و روی گیت‌هاب برای همه دستگاه‌ها سیو می‌ماند.":"Uploading embeds the image as base64 into the project data, so it persists on GitHub for every device."}</p>
          </div>
          <div class="full"><label>${T("title")} (فا)</label><textarea id="s-ptfa" rows="3">${esc(p.titleFa)}</textarea>
            <p class="hint">${fa()?"ویرگول متن را خط‌به‌خط در کادر هیرو می‌شکند.":"Commas split the hero title into lines."}</p></div>
          <div class="full"><label>${T("title")} (EN)</label><textarea id="s-pten" rows="3">${esc(p.titleEn)}</textarea></div>
          <div><label>Email</label><input id="s-pemail" value="${esc(p.email)}"></div>
          <div><label>Phone</label><input id="s-pphone" value="${esc(p.phone)}"></div>
          <div><label>${T("location")} (فا)</label><input id="s-plocfa" value="${esc(p.locationFa)}"></div>
          <div><label>${T("location")} (EN)</label><input id="s-plocen" value="${esc(p.locationEn)}"></div>
          <div class="full"><label>${T("about")} (فا)</label><textarea id="s-pbiofa" rows="3">${esc(p.bioFa)}</textarea></div>
          <div class="full"><label>${T("about")} (EN)</label><textarea id="s-pbioen" rows="3">${esc(p.bioEn)}</textarea></div>
          <div class="full"><button class="btn" onclick="ADMIN.saveSite()">💾 ${T("save")}</button>
          <button class="btn ghost" type="button" onclick="ADMIN.resetSection('site')">${fa()?"بازنشانی این بخش":"Reset this section"}</button></div>
        </div>
      </div>
      ${resetAllBar()}`;
  }

  /* ---------- Projects ---------- */
  function projectsView() {
    const cats = data.categories;
    const rows = data.projects.slice().sort((a,b)=>b.created-a.created).map(p=>{
      const cat = cats.find(c=>c.id===p.categoryId);
      const nC = (p.comments||[]).length;
      return `<tr>
        <td>${p.featured?"★ ":""}${esc(p["title"+F])}</td>
        <td>${cat?esc(cat["name"+F]):"—"}</td>
        <td>${esc((p.tags||[]).join(", "))}</td>
        <td><span class="muted" style="font-size:.8rem">💬 ${nC}</span></td>
        <td><div class="row-actions">
          ${edi()?`<button class="btn sm" onclick="ADMIN.editProject('${p.id}')">✏️</button>`:""}
          ${edi()?`<button class="btn sm danger" onclick="ADMIN.delProject('${p.id}')">🗑️</button>`:""}
          <button class="btn sm ghost" onclick="ADMIN.openProjectComments('${p.id}')">💬</button>
        </div></td>
      </tr>`;
    }).join("")||`<tr><td colspan=5 class="muted center">${T("noResults")}</td></tr>`;
    return `<div class="admin-head">
        <h2 class="sec-title">${T("projectsAdmin")}</h2>
        ${edi()?`<button class="btn" onclick="ADMIN.editProject()">＋ ${T("add")}</button>`:""}
      </div>
      <div class="glass card"><table><thead><tr><th>${T("title")}</th><th>${T("category")}</th><th>${T("tags")}</th><th>${T("comments")}</th><th>${T("actions")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${edi()?quickAddForm():""}
      <div class="mt-2"><button class="btn ghost" type="button" onclick="ADMIN.resetSection('projects')">${fa()?"بازنشانی پروژه‌ها":"Reset projects"}</button></div>
      ${resetAllBar()}`;
  }

  function quickAddForm() {
    const cats = data.categories.map(c=>`<option value="${c.id}">${esc(c["name"+F])}</option>`).join("");
    return `<div class="glass card mt-3"><h3>${T("quickAdd")}</h3>
      <div class="form-grid mt-2">
        <div class="full"><input id="qa-title" placeholder="${T("title")}"></div>
        <div class="full"><input id="qa-url" placeholder="${T("url")} (https://...)"></div>
        <div><select id="qa-cat">${cats}</select></div>
        <div class="full"><textarea id="qa-desc" rows="2" placeholder="${T("description")}"></textarea></div>
        <div class="full"><input id="qa-tags" placeholder="${T("tags")} (comma separated)"></div>
        <div class="full"><button class="btn" onclick="ADMIN.quickAdd()">💾 ${T("save")}</button></div>
      </div></div>`;
  }

  /* ---------- Categories ---------- */
  function categoriesView() {
    const rows = data.categories.map(c=>{
      const cnt = data.projects.filter(p=>p.categoryId===c.id).length;
      return `<tr><td>${esc(c["nameFa"])}</td><td>${esc(c["nameEn"])}</td><td>${cnt}</td>
        <td><div class="row-actions">
          ${edi()?`<button class="btn sm" onclick="ADMIN.editCat('${c.id}')">✏️</button>`:""}
          ${can(sess.role)?`<button class="btn sm danger" onclick="ADMIN.delCat('${c.id}')">🗑️</button>`:""}
        </div></td></tr>`;
    }).join("")||`<tr><td colspan=4 class="muted center">—</td></tr>`;
    const form = edi()?`<div class="glass card mt-3"><h3>${T("add")} ${T("category")}</h3>
      <div class="form-grid mt-2"><div><input id="cat-fa" placeholder="نام فارسی"></div>
        <div><input id="cat-en" placeholder="English name"></div>
        <div class="full"><button class="btn" onclick="ADMIN.addCat()">＋ ${T("add")}</button></div></div></div>`:"";
    return `<div class="admin-head"><h2 class="sec-title">${T("categories")}</h2></div>
      <div class="glass card"><table><thead><tr><th>${T("title")}</th><th>English</th><th>Projects</th><th>${T("actions")}</th></tr></thead><tbody>${rows}</tbody></table></div>${form}
      <div class="mt-2"><button class="btn ghost" type="button" onclick="ADMIN.resetSection('categories')">${fa()?"بازنشانی دسته‌ها":"Reset categories"}</button></div>
      ${resetAllBar()}`;
  }

  /* ---------- Comments management ---------- */
  function commentsView() {
    let all = [];
    (data.projects||[]).forEach(p => (p.comments||[]).forEach(c => all.push({ c, p })));
    all.sort((a,b)=>b.c.date-a.c.date);
    const rows = all.map(({c,p}) => `
      <tr>
        <td><b>${esc(c.name)}</b><div class="muted" style="font-size:.75rem">${esc(p["title"+F])}</div></td>
        <td style="max-width:320px">${esc(c.text)}${c.reply?`<div class="muted mt-1">↩ ${esc(c.reply)}</div>`:""}
          <div class="row mt-1"><input id="rp-${esc(p.id)}-${esc(c.id)}" value="${esc(c.reply||"")}" placeholder="${fa()?"پاسخ مدیر":"Admin reply"}">
          <button class="btn sm" type="button" onclick="ADMIN.replyComment('${p.id}','${c.id}')">💬</button></div></td>
        <td>${fmtDate(c.date)}</td>
        <td>${c.approved?'<span style="color:var(--accent)">✔ '+T("approved")+'</span>':'<span class="muted">⏳</span>'}${c.hidden?' / <span class="muted">'+T("hidden")+'</span>':''}</td>
        <td><div class="row-actions">
          ${!c.approved?`<button class="btn sm" onclick="ADMIN.approveComment('${p.id}','${c.id}')">✔</button>`:""}
          <button class="btn sm ghost" onclick="ADMIN.toggleHideComment('${p.id}','${c.id}')">${c.hidden?T("show"):T("hide")}</button>
          ${can(sess.role)?`<button class="btn sm danger" onclick="ADMIN.delComment('${p.id}','${c.id}')">🗑️</button>`:""}
        </div></td>
      </tr>`).join("") || `<tr><td colspan=5 class="muted center">${T("noComments")}</td></tr>`;
    return `<div class="admin-head"><h2 class="sec-title">💬 ${T("comments")}</h2></div>
      <div class="glass card"><table><thead><tr><th>${T("name")}</th><th>${T("commentText")}</th><th>Date</th><th>Status</th><th>${T("actions")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${resetBar("comments", fa()?"پاک کردن نظرات":"Clear comments")}
      ${resetAllBar()}`;
  }
  function openProjectComments(id){
    const p = data.projects.find(x=>x.id===id); if(!p) return;
    const rows = (p.comments||[]).map(c => `
      <tr><td><b>${esc(c.name)}</b></td><td>${esc(c.text)}</td>
        <td>${c.approved?'✔':'⏳'}${c.hidden?' / '+T("hidden"):''}</td>
        <td><div class="row-actions">
          ${!c.approved?`<button class="btn sm" onclick="ADMIN.approveComment('${p.id}','${c.id}')">✔ ${T("approve")}</button>`:""}
          <button class="btn sm ghost" onclick="ADMIN.toggleHideComment('${p.id}','${c.id}')">${c.hidden?T("show"):T("hide")}</button>
          ${can(sess.role)?`<button class="btn sm danger" onclick="ADMIN.delComment('${p.id}','${c.id}')">🗑️</button>`:""}
        </div></td></tr>`).join("")||`<tr><td colspan=4 class="muted center">${T("noComments")}</td></tr>`;
    document.getElementById("admin-main").innerHTML = `
      <div class="admin-head"><h2 class="sec-title">💬 ${esc(p["title"+F])} — ${T("comments")}</h2>
        <div class="row" style="gap:.5rem">
          <span class="chip ${p.commentMode!=="manual"?"active":""}" style="cursor:pointer" onclick="ADMIN.setCommentMode('${p.id}','auto')">${T("autoApprove")}</span>
          <span class="chip ${p.commentMode==="manual"?"active":""}" style="cursor:pointer" onclick="ADMIN.setCommentMode('${p.id}','manual')">${T("manualApprove")}</span>
        </div>
      </div>
      <div class="glass card"><table><thead><tr><th>${T("name")}</th><th>${T("commentText")}</th><th>Status</th><th>${T("actions")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="mt-2"><button class="btn ghost sm" onclick="ADMIN.view('projects')">← ${T("cancel")}</button></div>`;
  }

  /* ---------- Theme settings with preview ---------- */
  function settingsView() {
    const m = data.meta;
    const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || {};
    const activeTheme = al.theme || "emerald-gold";
    const themes = window.THEMES.themeList().map(th =>
      `<div class="theme-tile ${th.id===activeTheme?"active":""}" onclick="ADMIN.setTheme('${th.id}')">
         <div class="theme-swatch" style="background:${swatch(th.id)}"></div>${fa()?th.name:th.nameEn}</div>`).join("");

    const isCustom = window.THEMES.isHex ? window.THEMES.isHex(al.accent) : false;
    const accents = window.THEMES.accentList().map(a =>
      `<div class="theme-tile accent-tile ${(!isCustom && a.id===al.accent)?"active":""}" onclick="ADMIN.setAccent('${a.id}')">
         <div class="theme-swatch" style="background:${a.value}"></div>${a.id}</div>`).join("");

    const customColors = (al.customColors||[]).map(c =>
      `<div class="theme-tile accent-tile ${al.accent===c.hex?"active":""}" onclick="ADMIN.setCustomAccent('${esc(c.hex)}')">
         <div class="theme-swatch" style="background:${esc(c.hex)}"></div>✦ ${esc(c.name)}
         <div class="muted" dir="ltr" style="font-size:.72rem">${esc(c.hex)}</div>
         <div class="row" style="justify-content:center;gap:.3rem;margin-top:.4rem">
           <button class="btn sm ghost" onclick="event.stopPropagation();ADMIN.editCustomColor('${esc(c.id)}')">✏️</button>
           <button class="btn sm danger" onclick="event.stopPropagation();ADMIN.delCustomColor('${esc(c.id)}')">🗑️</button>
         </div>
       </div>`).join("");

    return `<div class="admin-head"><h2 class="sec-title">${T("themeSettings")}</h2></div>

      <div class="glass card">
        <h3>${T("language")}</h3>
        <select onchange="ADMIN.setDefaultLang(this.value)"><option value="fa" ${fa()?"selected":""}>فارسی</option><option value="en" ${!fa()?"selected":""}>English</option></select>
        <div class="mt-2 switch-row"><label class="switch"><input type="checkbox" ${m.optimized?"checked":""} onchange="ADMIN.setOptimized(this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${T("performanceMode")} — ${T("performanceModeDesc")}</span></div>
        <div class="mt-2 switch-row"><label class="switch"><input type="checkbox" ${m.navFx!==false?"checked":""} onchange="ADMIN.setNavFx(this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${fa()?"شعله و رعد منوی بالا":"Nav flame & lightning"}</span></div>
        <div class="mt-2 switch-row"><label class="switch"><input type="checkbox" ${m.showProgress!==false?"checked":""} onchange="ADMIN.setFlag('showProgress',this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${fa()?"نوار پیشرفت اسکرول":"Scroll progress bar"}</span></div>
        <div class="mt-2 switch-row"><label class="switch"><input type="checkbox" ${m.showBackTop!==false?"checked":""} onchange="ADMIN.setFlag('showBackTop',this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${fa()?"دکمه بازگشت به بالا":"Back-to-top button"}</span></div>
        <div class="mt-2 switch-row"><label class="switch"><input type="checkbox" ${m.showLinkedin!==false?"checked":""} onchange="ADMIN.setFlag('showLinkedin',this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${fa()?"نمایش بخش لینکدین روی سایت":"Show LinkedIn section"}</span></div>
        <div class="mt-2 switch-row"><label class="switch"><input type="checkbox" ${m.heroShowStats!==false?"checked":""} onchange="ADMIN.setFlag('heroShowStats',this.checked)"><span class="slider"></span></label>
          <span class="switch-label">${fa()?"نمایش آمار هیرو":"Show hero stats"}</span></div>
      </div>

      <div class="glass card mt-3">
        <h4 class="sub-h">🎨 ${T("theme")}</h4>
        <div class="theme-grid">${themes}</div>
      </div>

      <div class="glass card mt-3">
        <h4 class="sub-h">🎨 ${T("theme")} Accent (${fa()?"رنگ مکمل":"accent"})</h4>
        <div class="theme-grid">${accents}</div>
      </div>

      <div class="glass card mt-3">
        <h4 class="sub-h">🖼 ${fa()?"رنگ بک‌گراند سفارشی":"Custom background colors"}</h4>
        <p class="hint">${fa()?"فقط روی پس‌زمینه اثر می‌گذارد (مثل رنگ مکمل ذخیره و اعمال می‌شود).":"Affects background only — saved and applied like accents."}</p>
        <p class="hint">${fa()?"فقط پنل ادمین و صفحه ورود. نمای سایت از تنظیمات خود سایت رنگ می‌گیرد.":"Only the admin panel and login. The public site uses its own settings colors."}</p>
        <div class="theme-grid">${(al.customBgs||[]).map(c =>
          `<div class="theme-tile accent-tile ${al.bg===c.hex?"active":""}" onclick="ADMIN.setCustomBg('${esc(c.hex)}')">
             <div class="theme-swatch" style="background:${esc(c.hex)}"></div>🖼 ${esc(c.name)}
             <div class="muted" dir="ltr" style="font-size:.72rem">${esc(c.hex)}</div>
             <div class="row" style="justify-content:center;gap:.3rem;margin-top:.4rem">
               <button class="btn sm ghost" onclick="event.stopPropagation();ADMIN.editCustomBg('${esc(c.id)}')">✏️</button>
               <button class="btn sm danger" onclick="event.stopPropagation();ADMIN.delCustomBg('${esc(c.id)}')">🗑️</button>
             </div>
           </div>`).join("") || `<p class="muted center" style="grid-column:1/-1">—</p>`}</div>
        <div class="color-maker mt-2">
          <div class="color-preview" id="adm-bg-prev" style="background:${esc(al.bg||"#0b120e")}"></div>
          <input id="bg-name" placeholder="${fa()?"نام بک‌گراند":"Background name"}">
          <input type="color" id="bg-color" value="${esc(al.bg||"#0b120e")}" oninput="ADMIN.previewHex('bg-color','bg-color-text','adm-bg-prev')">
          <input id="bg-color-text" dir="ltr" value="${esc(al.bg||"#0b120e")}" placeholder="#0b120e" oninput="ADMIN.previewHex('bg-color-text','bg-color','adm-bg-prev')">
          <button class="btn sm" onclick="ADMIN.addCustomBg()">＋ ${fa()?"اعمال و ذخیره":"Apply & save"}</button>
        </div>
      </div>

      <div class="glass card mt-3">
        <h4 class="sub-h">✦ ${T("customColors")}</h4>
        <div class="theme-grid">${customColors || `<p class="muted center" style="grid-column:1/-1">—</p>`}</div>
        <div class="custom-color-row mt-2" style="border-top:1px solid var(--border);padding-top:1rem">
          <label class="sub-h" style="margin-bottom:.4rem">${T("addColor")}</label>
          <div class="color-maker">
            <div class="color-preview" id="adm-acc-prev" style="background:${esc(currentAccentVal(m))}"></div>
            <input id="cus-name" placeholder="${T("colorName")}">
            <input type="color" id="cus-color" value="${esc(currentAccentVal(m))}" oninput="ADMIN.previewHex('cus-color','cus-color-text','adm-acc-prev')">
            <input id="cus-color-text" dir="ltr" value="${esc(currentAccentVal(m))}" placeholder="#ff6600" oninput="ADMIN.previewHex('cus-color-text','cus-color','adm-acc-prev')">
            <button class="btn sm" onclick="ADMIN.addCustomColor()">＋ ${fa()?"اعمال و ذخیره":"Apply & save"}</button>
          </div>
          <p class="hint">${fa()?"رنگ و نام را وارد کنید؛ ذخیره، در لیست نمایش داده و برای همهٔ کاربران سایت هم اعمال می‌شود.":"Enter a name and color; it is saved, listed, and applied for all site visitors."}</p>
        </div>
      </div>

      ${resetBar("theme", fa()?"بازنشانی تم و ظاهر":"Reset theme & look")}
      <div class="glass card mt-3" style="border-color:var(--accent)">
        <h4 class="sub-h">⚠️ ${T("resetAll")}</h4>
        <p class="hint">${T("backupBeforeReset")} (${T("downloadBackup")})</p>
        <button class="btn danger mt-2" onclick="ADMIN.resetAll()">♻️ ${T("resetAll")}</button>
        <button class="btn ghost mt-2" type="button" onclick="ADMIN.resetSection('theme')">${fa()?"بازنشانی فقط تم و ظاهر":"Reset theme only"}</button>
      </div>`;
  }
  function currentAccentVal(m){
    const n = window.THEMES.normalizeHex && window.THEMES.normalizeHex(m.accent);
    if (n) return n;
    return window.THEMES.accents[m.accent] || "#d4af37";
  }
  function readHex(typed, picker){
    return (window.THEMES.normalizeHex && (window.THEMES.normalizeHex(typed) || window.THEMES.normalizeHex(picker))) || null;
  }
  function commitAdminLook(patch){
    const al = Object.assign((window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || {}, patch || {});
    data.meta.adminLook = al;
    if (window.THEMES.saveAdminLook) window.THEMES.saveAdminLook(al);
    save(); persist();
    if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
    return al;
  }
  function paintLook(){
    if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
    document.body.classList.toggle("perf", !!data.meta.optimized);
    document.body.classList.toggle("nav-fx", data.meta.navFx !== false);
  }
  function swatch(id){ const t=window.THEMES.themes[id]; if(!t) return "#000"; return `linear-gradient(135deg,${t.vars["--bg"]},${t.vars["--accent"]} 90%)`; }


  function resumeAdminView() {
    const r = data.resume;
    const block = (key, title, fields) => {
      const arr = r[key]||[];
      const rows = arr.map((item,i)=>`<div class="glass card mt-1"><div class="form-grid">
        ${fields.map(f=>{
          if (f[0]==="logo") {
            const has = item.logo && String(item.logo).startsWith("data:");
            return `<div class="full"><label>${f[1]}</label>
              <input data-rs="${key}" data-i="${i}" data-f="logo" value="${esc(has?"":(item.logo||""))}" placeholder="https://...">
              <input type="file" accept="image/*" data-rs-logo="${key}" data-i="${i}" class="mt-1">
              ${has?`<p class="hint">${fa()?"لوگو آپلود شده":"Logo uploaded"}</p>`:""}</div>`;
          }
          return `<div class="${f[0].includes("desc")||f[0]==="url"?"full":""}"><label>${f[1]}</label><input data-rs="${key}" data-i="${i}" data-f="${f[0]}" value="${esc(item[f[0]]||"")}"></div>`;
        }).join("")}
        <div class="full"><button class="btn sm danger" type="button" onclick="ADMIN.delResumeItem('${key}',${i})">🗑️</button></div>
      </div></div>`).join("") || `<p class="muted">${fa()?"خالی":"Empty"}</p>`;
      return `<div class="glass card mt-3"><h3>${title}</h3>${rows}
        <button class="btn sm mt-2" type="button" onclick="ADMIN.addResumeItem('${key}')">＋ ${T("add")}</button></div>`;
    };
    const b = r.birth || {};
    return `<div class="admin-head"><h2 class="sec-title">📄 ${T("resume")}</h2>
      <button class="btn" onclick="ADMIN.saveResume()">💾 ${T("save")}</button>
      <button class="btn ghost" type="button" onclick="ADMIN.resetSection('resume')">${fa()?"بازنشانی رزومه":"Reset resume"}</button></div>
      <p class="hint">${fa()?"این لیست‌ها روی کادرهای سوابق / تحصیلات / گواهی سایت می‌نشینند. لینکدین فقط دکمه و معرفی کوتاه است.":"These lists fill the public resume cards. LinkedIn page stays name + button only."}</p>
      <div class="glass card mt-2">
        <h3>${fa()?"تاریخ تولد":"Birthday"}</h3>
        <div class="form-grid mt-2">
          <div><label>${fa()?"شمسی (مثال 1378/05/12)":"Jalali (e.g. 1378/05/12)"}</label>
            <input id="rs-birth-j" value="${esc(b.jalali||"")}" placeholder="1378/05/12" oninput="ADMIN.previewBirth()"></div>
          <div><label>${fa()?"میلادی (خودکار)":"Gregorian (auto)"}</label>
            <input id="rs-birth-g" value="${esc(b.gregorian||"")}" placeholder="1999-08-03" readonly></div>
        </div>
        <p class="hint" id="rs-birth-hint">${fa()?"فقط در بخش رزومه سایت دیده می‌شود.":"Shown only on the public resume."}</p>
      </div>
      ${block("experience", T("experience"), [["roleFa","سمت"],["orgFa","سازمان"],["start","شروع"],["end","پایان"],["type","نوع"],["url","لینک"],["logo","لوگو URL"],["descFa","توضیح"]])}
      ${block("education", T("education"), [["degFa","مدرک"],["instFa","مؤسسه"],["start","شروع"],["end","پایان"],["type","نوع دوره"],["url","لینک"],["logo","لوگو"],["descFa","توضیح"]])}
      ${block("certificates", T("certificates"), [["titleFa","عنوان"],["issuerFa","ارائه‌دهنده"],["start","شروع"],["end","پایان"],["type","نوع"],["url","مشاهده دوره"],["logo","لوگو"],["descFa","توضیح"]])}
      ${block("skills", T("skills"), [["nameFa","مهارت"],["level","سطح %"]])}
      ${block("languages", fa()?"زبان‌ها":"Languages", [["nameFa","زبان"],["level","سطح"]])}
      ${resetAllBar()}`;
  }

  /* ---------- LinkedIn ---------- */
  function linkedinView() {
    const lk = data.linkedin;
    return `<div class="admin-head"><h2 class="sec-title">💼 ${T("linkedin")}</h2></div>
      <div class="glass card">
        <div class="row" style="gap:.6rem;flex-wrap:wrap">
          <button class="btn" type="button" onclick="ADMIN.openLinkedin()">↗ ${T("openLinkedin")}</button>
          <button class="btn ghost" type="button" onclick="ADMIN.fetchLinkedin()">🔄 ${T("fetchLinkedin")}</button>
        </div>
        <p class="hint mt-2">${fa()?"این صفحه فقط لینک و معرفی کوتاه لینکدین است. رزومه را از منوی «رزومه» ویرایش کن. فایل JSON اگر باشد روی بخش رزومه می‌نشیند.":"Save your profile URL. Upload a resume JSON here to fill experience, education and certificates."}</p>
        <div class="row mt-2" style="gap:.5rem;flex-wrap:wrap">
          <input type="file" id="li-json-file" accept=".json,application/json">
          <button class="btn sm" type="button" onclick="ADMIN.importLiFile()">📥 ${fa()?"ورود از فایل JSON":"Import JSON"}</button>
        </div>
      </div>
      <div class="glass card mt-3"><div class="form-grid">
        <div class="full"><label>${T("resumeDownload")} URL</label><input id="li-resume" value="${esc(lk.resumeUrl)}" placeholder="https://..."></div>
        <div><label>LinkedIn Profile URL</label><input id="li-profile" value="${esc(lk.profileUrl)}" placeholder="https://linkedin.com/in/..."></div>
        <div><label>LinkedIn Username</label><input id="li-user" value="${esc(lk.username||"")}" placeholder="username"></div>
        <div class="full"><label>Headline</label><input id="li-headline" value="${esc(lk.headline||"")}"></div>
        <div class="full"><label>Summary</label><textarea id="li-summary" rows="3">${esc(lk.summary||"")}</textarea></div>
        <div class="full li-autosync">
          <div class="li-autosync-card">
            <div>
              <b>🔄 ${T("connectLinkedin")}</b>
              <p class="hint" style="margin:0.35rem 0 0;text-align:start">${fa()?"با روشن کردن، پروفایل لینکدین باز می‌شود و هر دادهٔ ذخیره‌شده (فایل JSON یا لیست زیر) روی بخش رزومه سایت می‌نشیند و ذخیره می‌شود.":"When on, your LinkedIn profile opens and saved data (JSON file or the lists below) is applied to the resume sections."}</p>
            </div>
            <label class="switch" title="${T("connectLinkedin")}">
              <input type="checkbox" ${lk.autoSync?"checked":""} onchange="ADMIN.setAutoSync(this.checked)">
              <span class="slider"></span>
            </label>
          </div>
        </div>
        <div class="full"><button class="btn" onclick="ADMIN.saveLinkedin()">💾 ${fa()?"تأیید و ذخیره روی رزومه سایت":"Confirm & save to resume"}</button>
          <button class="btn ghost" type="button" onclick="ADMIN.resetSection('linkedin')">${fa()?"بازنشانی لینکدین":"Reset LinkedIn"}</button></div>
      </div></div>
      <div class="glass card mt-3">
        <h3>${fa()?"رزومه سایت دیگر":"Other resume site"}</h3>
        <p class="hint">${fa()?"نام دکمه و لینک سایت رزومه. روی سایت در کادر جدا داخل بخش لینکدین دیده می‌شود.":"Button name + resume site URL. Shown as a separate card inside the LinkedIn section."}</p>
        ${(lk.otherResumes||[]).map((x,i)=>`<div class="form-grid mt-2">
          <div><label>${fa()?"نام سایت / دکمه":"Site / button name"}</label><input data-or="name" data-i="${i}" value="${esc(x.name||"")}"></div>
          <div><label>URL</label><input data-or="url" data-i="${i}" value="${esc(x.url||"")}" placeholder="https://..."></div>
          <div class="full"><button class="btn sm danger" type="button" onclick="ADMIN.delOtherResume(${i})">🗑️</button></div>
        </div>`).join("") || `<p class="muted">${fa()?"هنوز موردی نیست":"None yet"}</p>`}
        <button class="btn sm mt-2" type="button" onclick="ADMIN.addOtherResume()">＋ ${fa()?"افزودن رزومه سایت دیگر":"Add other resume site"}</button>
        <button class="btn ghost sm mt-2" type="button" onclick="ADMIN.saveOtherResumes()">💾 ${T("save")}</button>
      </div>
      ${liListCard("positions", fa()?"پیش‌نویس سوابق":"Draft experience", lk.positions||[], ["title","company","start","end"])}
      ${liListCard("education", fa()?"پیش‌نویس تحصیلات":"Draft education", lk.education||[], ["degree","school","year"])}
      ${liListCard("certificates", fa()?"پیش‌نویس گواهی":"Draft certificates", lk.certificates||[], ["title","issuer","year"])}
      ${resetAllBar()}`;
  }

  function liListCard(key, title, arr, fields){
    const rows = (arr||[]).map((item,i)=>`<div class="li-row">
      ${fields.map(f=>`<input data-li="${key}" data-i="${i}" data-f="${f}" value="${esc(item[f]||"")}" placeholder="${f}">`).join("")}
      <button class="btn sm danger" type="button" onclick="ADMIN.delLiItem('${key}',${i})">🗑️</button>
    </div>`).join("") || `<p class="muted">${fa()?"هنوز موردی نیست — از لینکدین کپی کن و اضافه کن":"Empty — add items from your LinkedIn"}</p>`;
    return `<div class="glass card mt-3"><h3>${title}</h3>
      <div class="mt-2">${rows}</div>
      <button class="btn sm mt-2" type="button" onclick="ADMIN.addLiItem('${key}')">＋ ${T("add")}</button>
      <button class="btn ghost sm mt-2" type="button" onclick="ADMIN.saveLiLists()">💾 ${T("save")}</button>
    </div>`;
  }

  /* ---------- Backup ---------- */
  function backupView() {
    return `<div class="admin-head"><h2 class="sec-title">📦 ${T("backup")}</h2></div>
      <div class="glass card">
        <h3>${T("downloadBackup")}</h3>
        <p class="hint mt-1">${fa()?"یک فایل JSON از همهٔ اطلاعات (محتوا، پروژه‌ها، کامنت‌ها، تنظیمات، تم) دانلود می‌کند. با آپلود آن روی هر سرور یا گیت‌هاب، سایت دقیقاً بازسازی می‌شود.":"Downloads a JSON of all data (content, projects, comments, settings, theme). Upload it on any server to fully restore the site."}</p>
        <button class="btn mt-2" onclick="ADMIN.publish()">📤 ${fa()?"ذخیره برای انتشار (data.json)":"Publish (data.json)"}</button>
        <button class="btn ghost mt-2" onclick="ADMIN.downloadBackup()">⬇️ ${T("downloadBackup")}</button>
      </div>
      <div class="glass card mt-3">
        <h3>${T("restore")}</h3>
        <input type="file" id="restore-file" accept=".json" class="mt-1">
        <button class="btn ghost mt-2" onclick="ADMIN.restoreBackup()">📂 ${T("restore")}</button>
        <button class="btn ghost mt-2" type="button" onclick="ADMIN.restoreLastAuto()">${fa()?"بارگذاری آخرین بکاپ خودکار":"Restore last auto backup"}</button>
      </div>
      ${resetBar("site", fa()?"بازنشانی محتوا (نه پروژه‌ها)":"Reset site content")}
      ${resetAllBar()}`;
  }

  /* ---------- GitHub ---------- */
  function githubView() {
    const cfg = window.DB.getGhConfig();
    const det = window.DB.detectRepo();
    const detected = det ? `${det.owner}/${det.repo}` : "";
    const stateIcon = cfg ? `<span style="color:var(--gold)">✔ ${T("ghConfigured")}</span>` : `<span class="muted">✖ ${T("ghNotConfigured")}</span>`;
    const repoVal = cfg ? cfg.repo : detected;
    return `<div class="admin-head"><h2 class="sec-title">${T("githubSync")}</h2><div>${stateIcon}</div></div>
      <div class="glass card"><p style="color:var(--muted);line-height:1.9">
        💾 ${fa()?"برای ذخیره‌سازی دائمی و Git‌based در GitHub Pages، یک <b>Personal Access Token</b> و نام مخزن (owner/repo) وارد کنید. هر تغییر به‌صورت خودکار به <code>data/data.json</code> کامیت و هنگام لود خوانده می‌شود. توکن فقط در localStorage شما می‌ماند.":"For permanent git-based persistence on GitHub Pages, enter a Personal Access Token and repo (owner/repo). Every change auto-commits to <code>data/data.json</code> and is read on load. Token stays in your browser's localStorage."}
      </p>
      ${detected?`<div class="glass card" style="margin-top:.6rem;padding:.7rem"><b style="color:var(--accent)">🌐 ${fa()?"مخزن شناسایی‌شده":"Detected repo"}</b>
        <div class="row mt-1" style="gap:.5rem"><button class="btn ghost sm" type="button" onclick="ADMIN.copyText('https://github.com/${esc(detected)}')">${fa()?"کپی آدرس مخزن":"Copy repo address"}</button></div></div>`:""}
      <div class="form-grid mt-2">
        <div><label>Repo (owner/repo)</label><input id="gh-repo" value="${esc(repoVal)}" placeholder="username/repo"></div>
        <div><label>data path</label><input id="gh-path" value="${cfg?esc(cfg.dataPath||"data/data.json"):"data/data.json"}"></div>
        <div class="full"><label>${fa()?"رمز اتصال گیت‌هاب (یک‌بار از GitHub کپی کن)":"GitHub connection key (paste once)"}</label><input id="gh-token" value="${cfg?esc(cfg.token):""}" type="password" autocomplete="off"></div>
        <div class="full"><button class="btn" onclick="ADMIN.saveGithub()">💾 ${T("save")}</button>
          <button class="btn ghost" onclick="ADMIN.pushGithub()">🚀 ${T("syncNow")}</button>
          <button class="btn ghost" type="button" onclick="ADMIN.copyText((document.getElementById('gh-repo')||{}).value||'')">${fa()?"کپی نام مخزن":"Copy repo name"}</button>
          <button class="btn ghost" type="button" onclick="ADMIN.resetSection('github')">${fa()?"بازنشانی همگام‌سازی":"Reset sync"}</button></div>
      </div></div>
      ${resetAllBar()}`;
  }

  /* ---------- Users ---------- */
  function usersView() {
    if(!can(sess.role)) return `<p class="center muted">No access</p>`;
    const isMain = u => u.main === true;
    const rows = data.users.map(u=>{
      const protectedUser = isMain(u);
      return `<tr>
        <td>${esc(u.username)} ${protectedUser?'<span class="role-chip" style="background:var(--accent)">★ '+ (fa()?"ادمین اصلی":"Main")+'</span>':""}</td>
        <td>
          ${protectedUser
            ? `<span class="role-chip">${T("role"+cap(u.role))}</span>`
            : `<select onchange="ADMIN.setRole('${u.id}', this.value)">
                 <option value="editor" ${u.role==="editor"?"selected":""}>${T("roleEditor")}</option>
                 <option value="viewer" ${u.role==="viewer"?"selected":""}>${T("roleViewer")}</option>
                 <option value="admin" ${u.role==="admin"?"selected":""}>${T("roleAdmin")}</option>
               </select>`}
        </td>
        <td><div class="row-actions">
          ${can(sess.role)?`<button class="btn sm danger" ${protectedUser?"disabled":""} onclick="ADMIN.delUser('${u.id}')">🗑️</button>`:""}
        </div></td>
      </tr>`;
    }).join("");
    return `<div class="admin-head"><h2 class="sec-title">${T("users")}</h2></div>
      <div class="glass card"><table><thead><tr><th>${T("username")}</th><th>${T("role")}</th><th>${T("actions")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="hint">${T("mainAdminProtected")}</p>
      <div class="glass card mt-3"><h3>${T("add")} ${T("users")}</h3>
        <div class="form-grid mt-2">
          <div><input id="nu-user" placeholder="${T("username")}"></div>
          <div><input id="nu-pass" placeholder="${T("password")}"></div>
          <div><select id="nu-role"><option value="editor">${T("roleEditor")}</option><option value="viewer">${T("roleViewer")}</option><option value="admin">${T("roleAdmin")}</option></select></div>
          <div class="full"><button class="btn" onclick="ADMIN.addUser()">＋ ${T("add")}</button></div>
        </div></div>
      <div class="mt-2"><button class="btn ghost" type="button" onclick="ADMIN.resetSection('users')">${fa()?"حذف کاربران غیر اصلی":"Remove extra users"}</button></div>
      ${resetAllBar()}`;
  }

  /* ---------- Account (username/password) ---------- */
  function accountView() {
    const me = data.users.find(x=>x.username===sess.username);
    return `<div class="admin-head"><h2 class="sec-title">🔑 ${T("accountSettings")}</h2></div>
      <div class="glass card auth-box" style="margin:0 auto;max-width:440px">
        <div class="field"><label>${T("currentUsername")}</label><input value="${esc(sess.username)}" disabled></div>
        <div class="field"><label>${T("newUsername")}</label><input id="acc-user" placeholder="${T("newUsername")}"></div>
        <div class="field"><label>${T("oldPass")}</label><span class="pass-line"><input id="acc-old" type="password" placeholder="${T("oldPass")}"><button type="button" class="pass-eye" onclick="ADMIN.togglePass('acc-old',this)">👁</button></span></div>
        <div class="field"><label>${T("newPass")}</label><span class="pass-line"><input id="acc-new" type="password" placeholder="${T("newPass")}"><button type="button" class="pass-eye" onclick="ADMIN.togglePass('acc-new',this)">👁</button></span></div>
        <div class="field"><label>${fa()?"تکرار رمز جدید":"Confirm new password"}</label><span class="pass-line"><input id="acc-confirm" type="password"><button type="button" class="pass-eye" onclick="ADMIN.togglePass('acc-confirm',this)">👁</button></span></div>
        <button class="btn" onclick="ADMIN.saveAccount()">💾 ${T("save")}</button>
      </div>
      ${resetAllBar()}`;
  }

  /* ---------- Actions ---------- */
  const ADMIN = {
    ensure,
    async login(){ await doLogin(document.getElementById("lg-user").value, document.getElementById("lg-pass").value); },
    togglePass(id, btn){
      const el = document.getElementById(id);
      if (!el) return;
      const show = el.type === "password";
      el.type = show ? "text" : "password";
      if (btn) btn.textContent = show ? "🙈" : "👁";
    },
    logout,
    view(v){ view=v; renderView(); },

    saveSite(){
      const m=data.meta, p=data.profile;
      m.siteName=val("s-name")||"Senpegino"; m.taglineFa=val("s-tagfa"); m.taglineEn=val("s-tagen");
      m.heroSubFa=val("s-subfa"); m.heroSubEn=val("s-suben");
      m.footerTextFa=val("s-footfa"); m.footerTextEn=val("s-footen");
      m.seoFa=val("s-seofa"); m.seoEn=val("s-seoen");
      m.availabilityFa=val("s-avfa"); m.availabilityEn=val("s-aven");
      data.links = data.links || {};
      data.links.github=val("s-lgh"); data.links.telegram=val("s-ltg");
      data.links.instagram=val("s-lig"); data.links.twitter=val("s-ltw");
      data.links.whatsapp=val("s-lwa");
      p.name=val("s-pname"); p.titleFa=val("s-ptfa"); p.titleEn=val("s-pten");
      p.email=val("s-pemail"); p.phone=val("s-pphone"); p.locationFa=val("s-plocfa"); p.locationEn=val("s-plocen");
      p.bioFa=val("s-pbiofa"); p.bioEn=val("s-pbioen");
      const fileInput = document.getElementById("s-pavatar-file");
      const urlInput = val("s-pavatar");
      if (fileInput && fileInput.files && fileInput.files[0]) {
        readFileAsDataURL(fileInput.files[0], dataURL => { p.avatar = dataURL; finishSave(); });
        return;
      } else if (urlInput && !urlInput.startsWith("[")) {
        p.avatar = urlInput;
      } else if (!urlInput) {
        p.avatar = "";
      }
      finishSave();
      function finishSave(){ save(); persist(); toast(T("changed")); }
    },
    previewHex(fromId, toId, prevId){
      if (window.APP && window.APP.previewHex) window.APP.previewHex(fromId, toId, prevId);
    },
    setCustomAccent(hex){
      hex = readHex(hex, hex);
      if(!hex) return;
      commitAdminLook({ accent: hex });
      renderView();
      toast("🎨 "+ (fa()?"رنگ اعمال و ذخیره شد ✔":"Color applied & saved ✔"));
    },
    addCustomColor(){
      const name = val("cus-name").trim();
      const hex = readHex(val("cus-color-text"), val("cus-color"));
      if (!name) { toast("⚠️ "+ (fa()?"نام رنگ را وارد کنید":"Enter a color name")); return; }
      if (!hex) { toast("⚠️ "+ (fa()?"رنگ نامعتبر (مثلاً #ff6600)":"Invalid color (e.g. #ff6600)")); return; }
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || { customColors:[] };
      al.customColors = al.customColors || [];
      if (al.customColors.some(c=>c.name.toLowerCase()===name.toLowerCase())) { toast("⚠️ "+ T("colorNameExists")); return; }
      if (al.customColors.some(c=>c.hex.toLowerCase()===hex.toLowerCase())) { toast("⚠️ "+ T("colorHexExists")); return; }
      al.customColors.push({ id: uid("col"), name, hex });
      al.accent = hex;
      commitAdminLook(al);
      renderView();
      toast("🎨 "+ T("colorSaved")+" ✔");
    },
    editCustomColor(id){
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || { customColors:[] };
      const c = (al.customColors||[]).find(x=>x.id===id); if(!c) return;
      const name = prompt(fa()?"نام جدید رنگ:":"New color name:", c.name); if(name==null) return;
      const raw = prompt(fa()?"کد رنگ جدید (hex):":"New color hex:", c.hex); if(raw==null) return;
      const hex = readHex(raw, c.hex);
      if(!hex) { toast("⚠️ "+ (fa()?"کد نامعتبر":"Invalid hex")); return; }
      c.name = name.trim(); c.hex = hex;
      al.accent = hex;
      commitAdminLook(al);
      renderView(); toast("🎨 "+ T("colorSaved"));
    },
    editCustomBg(id){
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || { customBgs:[] };
      const c = (al.customBgs||[]).find(x=>x.id===id); if(!c) return;
      const name = prompt(fa()?"نام جدید بک‌گراند:":"New background name:", c.name); if(name==null) return;
      const raw = prompt(fa()?"کد رنگ جدید (hex):":"New color hex:", c.hex); if(raw==null) return;
      const hex = readHex(raw, c.hex);
      if(!hex) { toast("⚠️ "+ (fa()?"کد نامعتبر":"Invalid hex")); return; }
      const was = al.bg === c.hex;
      c.name = name.trim(); c.hex = hex;
      if (was) al.bg = hex;
      commitAdminLook(al);
      renderView();
      toast("🎨 "+ (fa()?"بک‌گراند ویرایش شد ✔":"Background updated ✔"));
    },
    delCustomColor(id){
      if(!confirm(T("confirmDelete"))) return;
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || { customColors:[] };
      const c = (al.customColors||[]).find(x=>x.id===id);
      al.customColors = (al.customColors||[]).filter(x=>x.id!==id);
      if (c && al.accent === c.hex) al.accent = "theme";
      commitAdminLook(al);
      renderView();
      toast("🗑️ "+ T("colorDeleted"));
    },
    // Reset everything to default (auto-downloads backup first)
    copyText(s){
      s = String(s||"");
      if (!s) { toast(fa()?"چیزی برای کپی نیست":"Nothing to copy"); return; }
      try { navigator.clipboard.writeText(s); } catch(e) {}
      toast(fa()?"کپی شد ✔":"Copied ✔");
    },
    resetSection(which){
      if (!confirm(fa()?"فقط همین بخش به پیش‌فرض برگردد؟":"Reset only this section?")) return;
      const def = JSON.parse(JSON.stringify(window.SENPEGINO_DEFAULT));
      if (which==="site") {
        ["siteName","taglineFa","taglineEn","heroSubFa","heroSubEn","footerTextFa","footerTextEn","seoFa","seoEn","availabilityFa","availabilityEn"].forEach(k=>data.meta[k]=def.meta[k]);
        data.profile=def.profile; data.links=def.links;
      }
      else if (which==="projects") data.projects = def.projects;
      else if (which==="categories") data.categories = def.categories;
      else if (which==="comments") (data.projects||[]).forEach(p=>p.comments=[]);
      else if (which==="resume") data.resume = def.resume;
      else if (which==="linkedin") data.linkedin = def.linkedin;
      else if (which==="theme") {
        data.meta.optimized=false;
        data.meta.navFx=true;
        data.meta.showProgress=true;
        data.meta.showBackTop=true;
        data.meta.showLinkedin=true;
        data.meta.heroShowStats=true;
        const fresh = window.THEMES.resetAdminLook ? window.THEMES.resetAdminLook() : { theme:"emerald-gold", accent:"theme", bg:"", darkMode:true, customColors:[], customBgs:[] };
        data.meta.adminLook = fresh;
      }
      else if (which==="github") { try { localStorage.removeItem("senpegino_gh_config"); } catch(e){} }
      else if (which==="users") { data.users = (data.users||[]).filter(u=>u.main); }
      save(); persist();
      if (which==="theme") paintLook();
      renderView(); toast(fa()?"این بخش بازنشانی شد":"Section reset");
    },
    resetAll(){
      if(!confirm(T("resetAllConfirm"))) return;
      makeFullBackup(true);
      const def = JSON.parse(JSON.stringify(window.SENPEGINO_DEFAULT));
      def.users = data.users;
      def.security = data.security;
      data = def;
      try {
        localStorage.removeItem("senpegino_bg");
        localStorage.removeItem("senpegino_look_guest");
        Object.keys(localStorage).forEach(k => {
          if (k.indexOf("senpegino_look_") === 0) localStorage.removeItem(k);
        });
      } catch(e){}
      if (window.THEMES.resetLook) window.THEMES.resetLook();
      const freshAdm = window.THEMES.resetAdminLook ? window.THEMES.resetAdminLook() : { theme:"emerald-gold", accent:"theme", bg:"", darkMode:true, customColors:[], customBgs:[] };
      data.meta.adminLook = freshAdm;
      save(); persist();
      if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      if (window.ANIM && window.ANIM.initRoyalBranches) ANIM.initRoyalBranches();
      view="dashboard"; renderView();
      toast("♻️ "+ T("resetDone")+" — "+(fa()?"بکاپ کامل دانلود شد":"full backup downloaded"));
    },

    editProject(id){
      const p = id ? data.projects.find(x=>x.id===id) : null;
      const cats = data.categories.map(c=>`<option value="${c.id}" ${p&&p.categoryId===c.id?"selected":""}>${esc(c["name"+F])}</option>`).join("");
      document.getElementById("admin-main").innerHTML = `<div class="admin-head"><h2 class="sec-title">${p?T("edit"):T("add")} ${T("projects")}</h2></div>
        <div class="glass card"><div class="form-grid">
          <div><label>${T("title")} (فا)</label><input id="p-tfa" value="${p?esc(p["titleFa"]):""}"></div>
          <div><label>${T("title")} (EN)</label><input id="p-ten" value="${p?esc(p["titleEn"]):""}"></div>
          <div><label>${T("category")}</label><select id="p-cat">${cats}</select></div>
          <div><label>${T("url")}</label><input id="p-url" value="${p?esc(p.url||""):""}"></div>
          <div class="full"><label>Image URL ${fa()?"یا آپلود عکس":"or upload"}</label>
            <input id="p-img" value="${p?esc(p.image&&!String(p.image).startsWith("data:")?p.image:""):""}" placeholder="https://...">
            <input type="file" id="p-img-file" accept="image/*" class="mt-1"></div>
          <div class="full"><label>${T("description")} (فا)</label><textarea id="p-dfa" rows="2">${p?esc(p["descFa"]):""}</textarea></div>
          <div class="full"><label>${T("description")} (EN)</label><textarea id="p-den" rows="2">${p?esc(p["descEn"]):""}</textarea></div>
          <div class="full"><label>${T("tags")}</label><input id="p-tags" value="${p?esc((p.tags||[]).join(", ")):""}" placeholder="a, b, c"></div>
          <div class="full switch-row"><label class="switch"><input type="checkbox" id="p-feat" ${p&&p.featured?"checked":""}><span class="slider"></span></label>
            <span class="switch-label">${T("featuredLabel")} — ${fa()?"در صفحه اول ویژه دیده شود":"Show as featured"}</span></div>
          <div class="full"><label>${T("commentMode")} — ${T("commentModeHint")}</label>
            <select id="p-cmode"><option value="auto" ${!p||p.commentMode!=="manual"?"selected":""}>${T("autoApprove")}</option><option value="manual" ${p&&p.commentMode==="manual"?"selected":""}>${T("manualApprove")}</option></select></div>
          <div class="full switch-row"><label class="switch"><input type="checkbox" id="p-copen" ${!p||p.commentsOpen!==false?"checked":""}><span class="slider"></span></label>
            <span class="switch-label">${T("comments")} — ${fa()?"فعال":"Enabled"}</span></div>
          <div class="full"><button class="btn" onclick="ADMIN.saveProject('${p?p.id:""}')">💾 ${T("save")}</button>
            <button class="btn ghost" onclick="ADMIN.view('projects')">${T("cancel")}</button></div>
        </div></div>`;
    },
    saveProject(id){
      const fileInput = document.getElementById("p-img-file");
      if (fileInput && fileInput.files && fileInput.files[0]) {
        readFileAsDataURL(fileInput.files[0], function(dataURL){
          ADMIN._saveProjectNow(id, dataURL);
        });
        return;
      }
      const prev = id ? ((data.projects.find(x=>x.id===id)||{}).image||"") : "";
      const typed = val("p-img");
      ADMIN._saveProjectNow(id, typed || prev);
    },
    _saveProjectNow(id, imageVal){
      const p = { id:id||uid("prj"), titleFa:val("p-tfa"), titleEn:val("p-ten"),
        categoryId:val("p-cat"), url:val("p-url"), image:imageVal,
        descFa:val("p-dfa"), descEn:val("p-den"),
        tags:val("p-tags").split(",").map(s=>s.trim()).filter(Boolean),
        featured:document.getElementById("p-feat").checked,
        commentMode:val("p-cmode")||"auto",
        commentsOpen:document.getElementById("p-copen").checked,
        comments:(id?(data.projects.find(x=>x.id===id)||{}).comments||[]:[]),
        created:id?(data.projects.find(x=>x.id===id)||{}).created||Date.now():Date.now() };
      if (id) { const i=data.projects.findIndex(x=>x.id===id); data.projects[i]=p; } else data.projects.push(p);
      save(); persist(); toast(T("changed")); view="projects"; renderView();
    },
    delProject(id){ if(!confirm(T("confirmDelete")))return; data.projects=data.projects.filter(x=>x.id!==id); save(); persist(); toast(T("changed")); renderView(); },
    quickAdd(){
      if(!val("qa-title")) return;
      data.projects.push({ id:uid("prj"), titleFa:val("qa-title"), titleEn:val("qa-title"),
        categoryId:val("qa-cat")||(data.categories[0]||{id:""}).id, url:val("qa-url"),
        descFa:val("qa-desc"), descEn:val("qa-desc"), tags:[], featured:false,
        comments:[], commentMode:"auto", commentsOpen:true, created:Date.now() });
      save(); persist(); toast(T("changed")); view="projects"; renderView();
    },
    editCat(id){
      const c = data.categories.find(x=>x.id===id);
      const n = prompt(fa()?"نام جدید (فارسی):":"New name (Fa):", c["nameFa"]); if(n==null)return;
      const ne = prompt("English name:", c["nameEn"]); if(ne==null)return;
      c["nameFa"]=n; c["nameEn"]=ne; save(); persist(); renderView();
    },
    addCat(){
      if(!val("cat-fa")) return;
      data.categories.push({ id:uid("cat"), nameFa:val("cat-fa"), nameEn:val("cat-en")||val("cat-fa") });
      save(); persist(); toast(T("changed")); renderView();
    },
    delCat(id){ if(!confirm(T("confirmDelete")))return; data.categories=data.categories.filter(x=>x.id!==id); save(); persist(); toast(T("changed")); renderView(); },

    // Comments
    openProjectComments,
    setCommentMode(id, mode){ const p=data.projects.find(x=>x.id===id); if(p){ p.commentMode=mode; save(); persist(); openProjectComments(id); } },
    replyComment(pid,cid){
      const p=data.projects.find(x=>x.id===pid); const c=(p&&p.comments||[]).find(x=>x.id===cid); if(!c) return;
      const inp=document.getElementById("rp-"+pid+"-"+cid);
      c.reply = inp ? inp.value.trim() : "";
      c.approved = true; c.hidden = false;
      save(); persist(); toast(fa()?"پاسخ ذخیره شد ✔":"Reply saved ✔"); renderView();
    },
    approveComment(pid,cid){ const p=data.projects.find(x=>x.id===pid); const c=(p&&p.comments||[]).find(x=>x.id===cid); if(c){ c.approved=true; c.hidden=false; save(); persist(); toast(T("changed")); renderView(); } },
    toggleHideComment(pid,cid){ const p=data.projects.find(x=>x.id===pid); const c=(p&&p.comments||[]).find(x=>x.id===cid); if(c){ c.hidden=!c.hidden; save(); persist(); toast(T("changed")); renderView(); } },
    delComment(pid,cid){ if(!confirm(T("confirmDelete")))return; const p=data.projects.find(x=>x.id===pid); if(p){ p.comments=(p.comments||[]).filter(x=>x.id!==cid); save(); persist(); toast(T("changed")); renderView(); } },

    // Theme settings
    setDefaultLang(l){
      data.meta.langDefault=l; data.meta.accent = data.meta.accent || "gold";
      save(); persist(); window.I18N.setLang(l); window.location.reload();
    },
    setTheme(t){
      commitAdminLook({ theme:t, accent:"theme", bg:"" });
      renderView();
    },
    setAccent(a){
      commitAdminLook({ accent:a });
      renderView();
    },
    setCustomBg(hex){
      if(!window.THEMES.isHex(hex)) return;
      commitAdminLook({ bg: hex });
      renderView();
      toast("🎨 "+ (fa()?"بک‌گراند اعمال و ذخیره شد ✔":"Background applied & saved ✔"));
    },
    addCustomBg(){
      const name = val("bg-name").trim();
      const hex = readHex(val("bg-color-text"), val("bg-color"));
      if (!name) { toast("⚠️ "+ (fa()?"نام رنگ بک‌گراند را وارد کنید":"Enter a background name")); return; }
      if (!hex) { toast("⚠️ "+ (fa()?"رنگ نامعتبر":"Invalid color")); return; }
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || { customBgs:[] };
      al.customBgs = al.customBgs || [];
      if (al.customBgs.some(c=>c.name.toLowerCase()===name.toLowerCase() || c.hex.toLowerCase()===hex.toLowerCase())) {
        toast("⚠️ "+ (fa()?"این نام یا رنگ قبلاً ثبت شده":"Name or color already exists")); return;
      }
      al.customBgs.push({ id: uid("bg"), name, hex });
      al.bg = hex;
      commitAdminLook(al);
      renderView();
      toast("🎨 "+ (fa()?"بک‌گراند ذخیره شد ✔":"Background saved ✔"));
    },
    delCustomBg(id){
      if(!confirm(T("confirmDelete"))) return;
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || { customBgs:[] };
      const c = (al.customBgs||[]).find(x=>x.id===id);
      al.customBgs = (al.customBgs||[]).filter(x=>x.id!==id);
      if (c && al.bg === c.hex) al.bg = "";
      commitAdminLook(al);
      renderView();
    },
    setOptimized(o){
      o = !!o;
      data.meta.optimized = o;
      if (window.THEMES && window.THEMES.writeOptimized) window.THEMES.writeOptimized(o);
      else if (window.THEMES && window.THEMES.writePref) window.THEMES.writePref("optimized", o);
      save(); persist();
      try { if (window.APP && window.APP.state) window.APP.state().meta.optimized = o; } catch(e){}
      if (window.ANIM && window.ANIM.applyPerformance) window.ANIM.applyPerformance(o);
      else document.body.classList.toggle("perf", o);
      if (window.THEMES.restoreSkins) window.THEMES.restoreSkins();
      else if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
      if (window.APP && window.APP.refreshNeon) window.APP.refreshNeon();
    },
    syncOptimized(o){
      data.meta.optimized = !!o;
      const inp = document.querySelector('#admin-main input[onchange*="setOptimized"]');
      if (inp) inp.checked = !!o;
    },
    setNavFx(o){ data.meta.navFx=!!o; if (window.THEMES && window.THEMES.writePref) window.THEMES.writePref("navFx",!!o); save(); persist(); document.body.classList.toggle("nav-fx",!!o); },
    setFlag(k,v){ data.meta[k]=!!v; if (window.THEMES && window.THEMES.writePref && (k==="showProgress"||k==="showBackTop")) window.THEMES.writePref(k,!!v); save(); persist(); },
    toggleDarkMode(){
      const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || {};
      al.darkMode = al.darkMode === false;
      commitAdminLook(al);
      syncDarkIcon();
      if (window.ANIM && window.ANIM.initRoyalBranches) ANIM.initRoyalBranches();
    },
    syncDarkMode(v){
      void v;
      syncDarkIcon();
    },
    syncFromStore(){
      try {
        const fresh = window.DB.load();
        if (fresh) data = fresh;
      } catch(e){}
      syncDarkIcon();
    },

    addResumeItem(key){
      grabResumeFields();
      const blank = {id:uid(key.slice(0,2)), roleFa:"",orgFa:"",degFa:"",instFa:"",titleFa:"",issuerFa:"",nameFa:"",start:"",end:"",type:"",url:"",logo:"",descFa:"",level:70};
      data.resume[key]=data.resume[key]||[]; data.resume[key].push(blank); renderView();
    },
    delResumeItem(key,i){ grabResumeFields(); (data.resume[key]||[]).splice(i,1); save(); persist(); renderView(); },
    previewBirth(){
      const j = val("rs-birth-j");
      const gEl = document.getElementById("rs-birth-g");
      const h = document.getElementById("rs-birth-hint");
      const g = jalaliToG(j);
      if (gEl) gEl.value = g || "";
      if (h) h.textContent = g ? ((fa()?"میلادی: ":"Gregorian: ")+g) : (fa()?"تاریخ شمسی را کامل بنویس.":"Enter a full Jalali date.");
    },
    saveResume(){
      grabResumeFields();
      data.resume.birth = { jalali: val("rs-birth-j").trim(), gregorian: jalaliToG(val("rs-birth-j")) || val("rs-birth-g").trim() };
      const files = Array.from(document.querySelectorAll("[data-rs-logo]"));
      let left = files.filter(f => f.files && f.files[0]).length;
      if (!left) { save(); persist(); toast(T("changed")+" ✔"); renderView(); return; }
      files.forEach(inp => {
        if (!inp.files || !inp.files[0]) return;
        const k=inp.getAttribute("data-rs-logo"); const i=+inp.getAttribute("data-i");
        readFileAsDataURL(inp.files[0], url => {
          data.resume[k]=data.resume[k]||[]; data.resume[k][i]=data.resume[k][i]||{};
          data.resume[k][i].logo = url;
          left--;
          if (left<=0) { save(); persist(); toast(T("changed")+" ✔"); renderView(); }
        });
      });
    },
    importLiFile(){
      const input = document.getElementById("li-json-file");
      if (!input || !input.files || !input.files[0]) { toast(fa()?"اول فایل JSON را انتخاب کن":"Pick a JSON file first"); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          window.DB.applyLinkedinJson(data, JSON.parse(reader.result));
          save(); persist(); toast(fa()?"روی رزومه نشست ✔":"Applied to resume ✔"); renderView();
        } catch (e) { toast("⚠️ JSON"); }
      };
      reader.readAsText(input.files[0]);
    },
    // LinkedIn
    async setAutoSync(v){
      grabLiFields();
      data.linkedin.autoSync = !!v;
      save(); persist();
      if (v) {
        ADMIN.openLinkedin();
        await ADMIN.fetchLinkedin(true);
      }
    },
    addLiItem(key){
      grabLiFields();
      data.linkedin[key] = data.linkedin[key] || [];
      const blank = key==="positions" ? {title:"",company:"",start:"",end:""} : key==="education" ? {degree:"",school:"",year:""} : {title:"",issuer:"",year:""};
      data.linkedin[key].push(blank);
      renderView();
    },
    delLiItem(key,i){
      grabLiFields();
      (data.linkedin[key]||[]).splice(i,1);
      window.DB.mergeLinkedinIntoResume(data);
      save(); persist(); renderView();
    },
    saveLiLists(){
      grabLiFields();
      window.DB.mergeLinkedinIntoResume(data);
      save(); persist(); toast(T("changed")+" ✔"); renderView();
    },
    openLinkedin(){
      const raw = (document.getElementById("li-profile") ? val("li-profile") : "") || data.linkedin.profileUrl || data.linkedin.username;
      const p = window.DB.parseLiInput(raw);
      const url = p.url || window.DB.absUrl(raw);
      if (!url) { toast("💼 "+ (fa()?"اول لینک پروفایل را بنویس":"Enter a profile URL first")); return; }
      window.open(url, "_blank", "noopener");
    },
    addOtherResume(){
      grabOtherResumes();
      data.linkedin.otherResumes = data.linkedin.otherResumes || [];
      data.linkedin.otherResumes.push({ id: uid("or"), name:"", url:"" });
      renderView();
    },
    delOtherResume(i){
      grabOtherResumes();
      (data.linkedin.otherResumes||[]).splice(i,1);
      save(); persist(); renderView();
    },
    saveOtherResumes(){
      grabOtherResumes();
      save(); persist(); toast(T("changed")+" ✔"); renderView();
    },
    saveLinkedin(){
      grabLiFields();
      grabOtherResumes();
      data.linkedin.connected = !!(data.linkedin.summary || data.linkedin.headline || data.linkedin.profileUrl);
      data.linkedin.lastSync = Date.now();
      window.DB.mergeLinkedinIntoResume(data);
      save(); persist();
      toast(fa()?"تأیید شد — رزومه سایت به‌روز شد ✔":"Saved — public resume updated ✔");
      renderView();
    },
    async fetchLinkedin(quiet){
      grabLiFields();
      if (!quiet) toast(fa()?"در حال خواندن پروفایل…":"Reading profile…");
      const res = await window.DB.importLinkedin(data);
      data.linkedin.draft = true;
      save();
      view = "linkedin"; renderView();
      if (res && res.ok && (data.linkedin.positions||[]).length + (data.linkedin.education||[]).length + (data.linkedin.certificates||[]).length) {
        toast(fa()?"پیش‌نویس در پنل آمد. بررسی کن و ذخیره بزن تا روی رزومه سایت برود.":"Draft loaded. Review and Save to publish on resume.");
      } else {
        if (!quiet) ADMIN.openLinkedin();
        toast(fa()?"لینکدین جزئیات گواهی/تحصیل را به سایت نمی‌دهد. در همین پنل ویرایش کن و ذخیره بزن.":"LinkedIn does not send cert/education details. Edit here then Save.");
      }
    },

    // Backup
    publish(){ downloadPublishFile(); },
    downloadBackup(){ makeFullBackup(true); },
    restoreLastAuto(){
      try {
        const raw = localStorage.getItem("senpegino_last_autobackup");
        if (!raw) { toast(fa()?"بکاپ خودکاری نیست":"No auto backup"); return; }
        applyBackupPack(JSON.parse(raw));
      } catch(e){ toast("⚠️"); }
    },
    restoreBackup(){
      const input = document.getElementById("restore-file");
      if(!input || !input.files || !input.files[0]) { toast(fa()?"اول فایل را انتخاب کن":"Pick a file first"); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try { applyBackupPack(JSON.parse(reader.result)); }
        catch(e){ toast("⚠️ "+ (fa()?"فایل بکاپ نامعتبر است":"Invalid backup file")); }
      };
      reader.readAsText(input.files[0]);
    },

    // GitHub
    saveGithub(){
      const cfg = { repo:val("gh-repo"), dataPath:val("gh-path")||"data/data.json", token:val("gh-token") };
      if(!cfg.repo||!cfg.token){ toast(T("ghNotConfigured")); return; }
      window.DB.setGhConfig(cfg);
      toast(T("ghConfigured"));
      window.DB.pushToGithub(data).then(()=>toast("🚀 "+ (fa()?"الان روی گیت‌هاب ذخیره شد — بقیه همین را می‌بینند":"Saved to GitHub — visitors will see this"))).catch(e=>toast("GitHub ✖ "+(e.message||"")));
      renderView();
    },
    async pushGithub(){
      try { await window.DB.pushToGithub(data); toast("🚀 GitHub ✔"); }
      catch(e){ toast("GitHub ✖ "+(e.message||"")); }
    },

    // Users
    async addUser(){
      const u=val("nu-user"), p=val("nu-pass"), r=val("nu-role"); if(!u||!p)return;
      if(!/^[a-zA-Z0-9_\-]{1,32}$/.test(u)){ toast("⚠️ "+ (fa()?"نام کاربری نامعتبر":"Invalid username")); return; }
      if(data.users.some(x=>x.username.toLowerCase()===u.toLowerCase())){ toast("⚠️ "+ (fa()?"این نام کاربری موجود است":"Username taken")); return; }
      if(!window.SEC.strongPass(p)){ toast("⚠️ "+ (fa()?"رمز حداقل ۸ کاراکتر و شامل حرف و عدد باشد":"Weak password")); return; }
      const h = await window.SEC.hashPassword(p);
      data.users.push({ id:uid("u"), username:u, role:r, passHash:h.hash, salt:h.salt, iter:h.iter });
      save(); persist(); toast(T("changed")); renderView();
    },
    setRole(id, role){
      const u = data.users.find(x=>x.id===id); if(!u || u.main) return; // main admin protected
      if(!["admin","editor","viewer"].includes(role)) return;
      u.role = role;
      // if editing ourselves, update session role
      if (sess && u.username===sess.username) { sess.role = role; }
      save(); persist(); toast(T("changed")); renderView();
    },
    delUser(id){ if(!confirm(T("confirmDelete")))return; const u=data.users.find(x=>x.id===id); if(!u||u.main){ toast(T("mainAdminProtected")); return; } data.users=data.users.filter(x=>x.id!==id); save(); persist(); renderView(); },

    // Account (username + password)
    async saveAccount(){
      const me = data.users.find(x=>x.username===sess.username);
      const newUser = val("acc-user"), old=val("acc-old"), nu=val("acc-new"), conf=val("acc-confirm");
      if(!old){ toast("⚠️ "+ (fa()?"رمز فعلی را وارد کنید":"Enter current password")); return; }
      const ok = await window.SEC.verifyPassword(me.passHash, me.salt, me.iter, old);
      if(!ok){ toast(T("invalidLogin")); return; }
      if(newUser) {
        const taken = data.users.some(u=>u.username.toLowerCase()===newUser.toLowerCase() && u.username!==sess.username);
        if(taken){ toast("⚠️ "+ (fa()?"این نام کاربری موجود است":"Username taken")); return; }
        me.username = newUser; sess.username = newUser; sess = window.SEC.createSession(newUser, sess.role);
      }
      if(nu) {
        if(nu!==conf){ toast("⚠️ "+ (fa()?"تکرار رمز مطابقت ندارد":"Passwords don't match")); return; }
        if(!window.SEC.strongPass(nu)){ toast("⚠️ "+ (fa()?"رمز حداقل ۸ کاراکتر و شامل حرف و عدد باشد":"Weak password")); return; }
        const h = await window.SEC.hashPassword(nu);
        me.passHash=h.hash; me.salt=h.salt; me.iter=h.iter;
        bumpAuth();
      }
      if (me.main) {
        data.users = data.users.filter(u => u === me || u.username.toLowerCase() !== "admin" || u.main);
        if (me.username.toLowerCase() !== "admin") {
          data.users = data.users.filter(u => u.main || u.username.toLowerCase() !== "admin");
        }
      }
      window.SEC.endSession();
      sess = window.SEC.createSession(me.username, me.role || sess.role, (data.security&&data.security.authRev)||0);
      save(); persist(); toast(T("changed")+" ✔"); view="dashboard"; enterAdmin();
    }
  };

  function syncDarkIcon(){
    const al = (window.THEMES.loadAdminLook && window.THEMES.loadAdminLook()) || {};
    const btn = document.querySelector(".adm-mode-btn");
    if (btn) btn.textContent = al.darkMode !== false ? "🌙" : "☀️";
  }


  function jalaliToG(s){
    const m = String(s||"").match(/(\d{3,4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return "";
    const jy=+m[1], jm=+m[2], jd=+m[3];
    if (!(jy>1200 && jy<1600 && jm>=1 && jm<=12 && jd>=1 && jd<=31)) return "";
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
    const sal = [0,31,(leap?29:28),31,30,31,30,31,31,30,31,30,31];
    let gm=0;
    for (gm=1; gm<=12 && gd>=sal[gm]; gm++) gd -= sal[gm];
    return gy+"-"+String(gm).padStart(2,"0")+"-"+String(gd+1).padStart(2,"0");
  }

  function grabResumeFields(){
    document.querySelectorAll("[data-rs]").forEach(inp=>{
      const k=inp.getAttribute("data-rs"); const i=+inp.getAttribute("data-i"); const f=inp.getAttribute("data-f");
      data.resume[k]=data.resume[k]||[]; data.resume[k][i]=data.resume[k][i]||{id:uid("rs")};
      const v=inp.value; data.resume[k][i][f]= f==="level"?Number(v||0):v;
      if(f==="roleFa") data.resume[k][i].roleEn=v;
      if(f==="orgFa") data.resume[k][i].orgEn=v;
      if(f==="degFa") data.resume[k][i].degEn=v;
      if(f==="instFa") data.resume[k][i].instEn=v;
      if(f==="titleFa") data.resume[k][i].titleEn=v;
      if(f==="issuerFa") data.resume[k][i].issuerEn=v;
      if(f==="nameFa") data.resume[k][i].nameEn=v;
      if(f==="descFa") data.resume[k][i].descEn=v;
      const a=data.resume[k][i];
      a.periodFa=[a.start,a.end].filter(Boolean).join(" - ");
      a.periodEn=a.periodFa;
      a.year=a.end||a.start||a.year||"";
    });
  }

  function grabOtherResumes(){
    data.linkedin = data.linkedin || {};
    const arr = data.linkedin.otherResumes || [];
    document.querySelectorAll("[data-or]").forEach(inp => {
      const i = +inp.getAttribute("data-i");
      const f = inp.getAttribute("data-or");
      arr[i] = arr[i] || { id: uid("or"), name:"", url:"" };
      arr[i][f] = inp.value;
    });
    data.linkedin.otherResumes = arr;
  }
  function grabLiFields(){
    if (document.getElementById("li-profile")) {
      const parsed = window.DB.parseLiInput(val("li-profile") || val("li-user"));
      data.linkedin.resumeUrl = window.DB.absUrl(val("li-resume"));
      data.linkedin.profileUrl = parsed.url || window.DB.absUrl(val("li-profile"));
      data.linkedin.username = parsed.slug || val("li-user").trim().replace(/\s+/g,"-");
      data.linkedin.headline = val("li-headline");
      data.linkedin.summary = val("li-summary");
    }
    document.querySelectorAll("[data-li]").forEach(inp => {
      const k = inp.getAttribute("data-li");
      const i = +inp.getAttribute("data-i");
      const f = inp.getAttribute("data-f");
      data.linkedin[k] = data.linkedin[k] || [];
      data.linkedin[k][i] = data.linkedin[k][i] || {};
      data.linkedin[k][i][f] = inp.value;
    });
  }


  function makeFullBackup(download){
    const pack = JSON.parse(JSON.stringify(data));
    pack._backup = {
      v:2, at:Date.now(),
      projects:(pack.projects||[]).length,
      categories:(pack.categories||[]).length,
      comments:(pack.projects||[]).reduce((s,p)=>s+(p.comments||[]).length,0),
      users:(pack.users||[]).length
    };
    try { localStorage.setItem("senpegino_last_autobackup", JSON.stringify(pack)); } catch(e){}
    if (download) {
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type:"application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "senpegino-backup-"+Date.now()+".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 2000);
      toast(fa()?"بکاپ کامل آماده شد":"Full backup ready");
    }
    return pack;
  }
  function applyBackupPack(parsed){
    if (!parsed || typeof parsed !== "object") throw new Error("json");
    const def = JSON.parse(JSON.stringify(window.SENPEGINO_DEFAULT));
    if (parsed.meta) data.meta = Object.assign({}, def.meta, parsed.meta);
    if (parsed.profile) data.profile = Object.assign({}, def.profile, parsed.profile);
    if (parsed.links) data.links = Object.assign({}, def.links, parsed.links);
    if (parsed.linkedin) data.linkedin = Object.assign({}, def.linkedin, parsed.linkedin);
    if (parsed.resume) data.resume = parsed.resume;
    if (Array.isArray(parsed.projects)) data.projects = parsed.projects;
    if (Array.isArray(parsed.categories)) data.categories = parsed.categories;
    if (Array.isArray(parsed.users) && parsed.users.length) data.users = parsed.users;
    if (parsed.security) data.security = Object.assign({}, data.security||{}, parsed.security);
    save(); persist(); paintLook();
    toast((T("restored")||"OK")+" ✔  "+(data.projects||[]).length+" "+(fa()?"پروژه":"projects"));
    view="dashboard"; renderView();
  }

  function val(id){ const e=document.getElementById(id); return e?e.value:""; }
  function downloadPublishFile(){
    try {
      data._ts = Date.now();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type:"application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "data.json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 2000);
      toast(fa()?"دانلود شد: فایل را جایگزین data/data.json در گیت‌هاب کن":"Downloaded: replace data/data.json on GitHub");
    } catch(e){ toast("⚠️"); }
  }
  function downloadBackupNow(){
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type:"application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "senpegino-backup-"+Date.now()+".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 3000);
    } catch(e){ /* ignore */ }
  }
  function readFileAsDataURL(file, cb){
    const r = new FileReader();
    r.onload = () => cb(r.result);
    r.onerror = () => { toast("⚠️ "+ (fa()?"خواندن فایل ناموفق بود":"File read failed")); };
    r.readAsDataURL(file);
  }
  function deepMerge(base, override){
    if(Array.isArray(base)||Array.isArray(override)) return (override!==undefined&&override!==null)?JSON.parse(JSON.stringify(override)):JSON.parse(JSON.stringify(base));
    if(base&&typeof base==="object"&&override&&typeof override==="object"){ const out=JSON.parse(JSON.stringify(base)); for(const k in override){ if(k in out) out[k]=deepMerge(out[k],override[k]); else out[k]=JSON.parse(JSON.stringify(override[k])); } return out; }
    return (override!==undefined)?override:base;
  }

  // Persist + refresh public site + auto-push to GitHub
  function persist(){
    // Do not re-render the public site while it is hidden — that freezes
    // fade-up at opacity 0 and can leave a huge horizontal scroll.
    const cfg = window.DB.getGhConfig();
    if (cfg && cfg.token && cfg.repo) { window.DB.pushToGithub(data).catch(()=>{}); }
    if (window.DB.pushToHost) window.DB.pushToHost(data).catch(()=>{});
  }

  // File-based recovery: reset main admin username/password when forgotten.
  // Old password/username are invalidated because stored credentials are replaced.
  async function checkRecoveryFile() {
    try {
      const r = await fetch("data/password-request.json", { cache:"no-store" });
      if (!r.ok) return;
      const req = await r.json();
      let changed = false;
      // Target: the user named by req.username, else the main admin.
      let user = req && req.username ? data.users.find(u=>u.username===req.username) : null;
      if (!user) user = data.users.find(u=>u.main) || data.users.find(u=>u.role==="admin");
      if (user) {
        if (req && req.newUsername && req.newUsername !== user.username) {
          user.username = req.newUsername; changed = true;
        }
        if (req && req.password) {
          const h = await window.SEC.hashPassword(req.password);
          user.passHash=h.hash; user.salt=h.salt; user.iter=h.iter; changed = true;
        }
        user.username = (req && req.newUsername) ? req.newUsername : (user.username || "admin");
        user.main = true; user.role = "admin";
        bumpAuth();
        window.SEC.endSession();
      }
      if (changed) { save(); toast("🔑 "+ (fa()?"رمز قبلی باطل شد. ورود: admin / admin123 — فایل را حذف کن":"Old password revoked. Login admin / admin123 — then delete the file")); }
    } catch(e){ /* file absent — normal */ }
  }

  function initAdmin(){
    document.getElementById("admin-app").innerHTML = `<div class="center" style="padding:20vh">⏳</div>`;
    sess = window.SEC.getSession();
    if (sess) enterAdmin(); else showLogin();
    if (window.THEMES.paintAdmin) window.THEMES.paintAdmin();
    checkRecoveryFile();
  }

  window.ADMIN = ADMIN;
  document.addEventListener("DOMContentLoaded", initAdmin);
})();
