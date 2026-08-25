# ✦ SENPEGINO — Professional Resume & Portfolio

A luxury, glassmorphic, bilingual (Farsi/English) personal resume & portfolio
website with a full **admin panel**, **3 user roles**, **git-based persistence**
(GitHub Pages), **premium themes** (matte green & gold, Rolls-Royce black & gold,
Achaemenid terracotta, royal blue, ivory), **royal ornamental branch animations**,
an animated **digital-network background**, **professional search & filtering**,
**LinkedIn** integration, **security hardening**, **performance mode**, and full
responsiveness for **phone / monitor / TV**.

---

## ▶ Auto run (no install needed)

It is a **zero-dependency static app**. Just start a local static server:

- **Windows:** double-click `setup.bat`
- **Linux / macOS:** run `./setup.sh`

Then open **http://localhost:8000** in your browser.

> You can also deploy the whole folder as-is to **GitHub Pages** — everything works
> out of the box. See *Deploy to GitHub Pages* below.

### Default admin login
```
username: admin
password: admin123
```
⚠️ Change it immediately from the admin panel (and see `ADMIN_README.txt`).

---

## ✨ Features

- 🌍 **Bilingual** — first visit uses the admin default language if set; otherwise a chooser; RTL/LTR.
- 🎨 **10 Luxury themes** — matte green+gold, Rolls-Royce black+gold, Achaemenid terracotta, royal blue, ivory light, royal amethyst, crimson lux, teal, ocean night, slate minimal + **11 accent colors**.
- 🏛️ **Royal ornamental branches** animated along top & bottom edges, with **spinning snowball orbs** gliding along them.
- 🌐 **Edit everything from the panel** — site logo/name, tagline, home text, full profile (name, title, bio, email, phone, location, avatar), all persisted instantly like a real CMS.
- 🧬 **Animated digital network background** (nodes/cells connecting like circuits).
- 🖼️ **Portfolio / Projects** — add, edit, delete, feature; assign to categories; professional search + category filter.
- 🗂️ **Categories** — add/edit/delete and group projects.
- 🔎 **Professional search** across titles, categories and tags.
- 💼 **LinkedIn section** — resume URL, profile, headline & summary rendered in a polished UI.
- 👥 **3 user roles**: admin / editor / viewer.
- 🔐 **Security** — PBKDF2-SHA256 hashing + salt, brute-force lockout, session tokens,
  right-click & DevTools hotkey lockdown, hidden login (only at `/#admin`).
- 🧭 **Fully separated site & admin** — the admin panel loads only at `/#admin` with a
  "Back to Site" button; nothing of the admin UI leaks into the public site.
- 🎨 **10 themes + 11 accents with live color preview** in the admin panel.
- 🖼️ **Per-project comments** with auto-approve / manual-approve mode, and full
  moderation (approve / hide / show / delete).
- 📦 **Backup & Restore** — download a full JSON backup and restore it on any server
  (content, projects, comments, settings, theme all come back).
- 🔑 **Change admin username & password** from the panel, plus **file-based recovery**
  (`data/password-request.json`) when you forget them.
- 💼 **LinkedIn auto-connect** — opens your profile and auto-imports a
  `linkedin-data.json` you place in the repo (works on GitHub Pages).
- 🔎 **Bilingual search** across project names, categories and tags (Fa + En).
- 🖼️ **Profile avatar persists on GitHub** — upload a photo in the panel; it is embedded
  as base64 into the data, so every visitor on any device sees the same image.
- 🎨 **Custom personal color** — define your own accent color in the panel (saved & applied),
  and it's offered to site visitors as a theme option too.
- 🏛️ **Glass section ornaments** — each section title has a chic glass badge with a
  left-pointing triangle; the hero & stats are centered on the page in both languages.
- ⚡ **Performance mode keeps content** — it only disables background/effects (network,
  branches), never removes the hero stats or any content.
- 🛡️ **Hardened login** — brute-force slow-down delay, username sanitization, escalating
  lockout tiers (15m → 1h+), hidden credentials, and full right-click/devtools lockdown.
- 🌙 **Dark / Light mode** — one-tap day/night toggle in both the site navbar and the
  admin top bar; it switches the whole UI without breaking theme/accent colors, and it persists.
- 🖼️ **Rotating avatar ring** — an animated decorative ring spins around the profile photo
  (disabled automatically in performance mode).
- 🧬 **Always-visible network lines** — the animated background picks a line/node color with
  maximum contrast for every theme/accent combination, so the connections are always visible.
- 💼 **LinkedIn auto-connect (GitHub Pages)** — fetches `linkedin-data.json` automatically
  (or on demand), opens your profile to verify, and polls periodically for resume changes.
- 💾 **Git-based persistence** — optional auto-commit of every change to `data/data.json`
  via the GitHub API (real persistence on GitHub Pages).
- 🔑 **Password change via file** — drop `data/password-request.json`, it applies, delete it.
- ⚡ **Performance mode** — disables heavy graphics for max speed.
- 📱 **Responsive** — phones, desktops, and 4K TVs (fluid scaling).
- 🔎 **SEO + Open Graph** — site description from the panel, title/theme-color update live.
- 🔗 **Social buttons without showing URLs** — GitHub / Telegram / Instagram / X / WhatsApp.
- ⬆️ **Scroll progress + back-to-top** (off in performance mode; saved in JSON).
- 🖨️ **Print resume** and copy email/phone from Contact.
- ⭐ **Featured-only** portfolio filter.
- ♻️ **Per-section reset** in every admin page + full reset.
- 🚫 **Right-click / text-select / drag locked** — nothing opens, no inspect.

---

## 🚀 Deploy to GitHub Pages

1. Create a GitHub repo and push this whole folder.
2. GitHub → repo **Settings → Pages** → Build & deployment → source **Deploy from a branch** → select `main` / root.
3. Your site is live at `https://<user>.github.io/<repo>/`.
4. For **git-based save** (so admin edits persist to the repo), go to
   **Admin → GitHub Sync**, enter your repo `owner/repo` and a Personal Access Token
   with **repo** scope. Every change then commits to `data/data.json` automatically.

---

## 🔧 Customize your content

Everything (profile, resume, experience, education, skills, certificates,
projects, categories, LinkedIn, theme, language, password, SEO, socials) is
editable from the **Admin Panel** — no code needed. See `ADMIN_README.txt`.
Forgot login on GitHub Pages: `reset-admin.cmd` + `RESET_ADMIN.txt`.

---

## 📁 Structure

```
senpegino/
├── index.html             # SPA shell
├── 404.html               # GitHub Pages fallback
├── robots.txt
├── setup.bat / setup.sh   # auto run
├── README.md / ADMIN_README.txt
├── css/styles.css         # luxury glass UI
├── js/
│   ├── i18n.js            # Farsi/English
│   ├── themes.js          # theme engine
│   ├── security.js        # hashing + lockdown
│   ├── data.js            # storage + GitHub sync
│   ├── animations.js      # network bg + royal branches
│   ├── app.js             # public site
│   └── admin.js           # admin panel
├── data/
│   ├── default-data.js    # seed content + default admin
│   └── (password-request.json)  # optional password-change file
└── assets/
```

---

File count is kept under 100 for GitHub web upload limits.

Made with ♥ — Senpegino.
