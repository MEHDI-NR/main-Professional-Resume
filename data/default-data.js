/* =========================================================================
   SENPEGINO — Default data (embedded so the site runs with zero setup).
   Persistence: localStorage (primary) + data/data.json on GitHub Pages / host.
   New flags (seo*, availability*, showProgress, showBackTop, showLinkedin, links.whatsapp)
   must stay in this object so deepMerge + admin JSON publish keep them.
   ========================================================================= */

window.SENPEGINO_DEFAULT = {
  meta: {
    siteName: "Senpegino",
    taglineFa: "رزومه و نمونه‌کارهای حرفه‌ای",
    taglineEn: "Professional Resume & Portfolio",
    heroSubFa: "من [نام شما] هستم؛ طراح و توسعه‌دهنده وب. اینجاست آخرین پروژه‌ها و تجربه‌های من.",
    heroSubEn: "I'm [Your Name], a web designer & developer. Here are my latest projects and experience.",
    footerTextFa: "ساخته‌شده با عشق",
    footerTextEn: "Crafted with love",
    langDefault: "fa",        // fa | en  (site language)
    theme: "emerald-gold",    // default theme id
    accent: "theme",          // native theme accent (green+gold) until the user changes it
    customAccent: "",          // user-defined custom accent hex (e.g. "#ff6600")
    customColors: [],          // list of user-defined named colors: [{id,name,hex}]
    customBgs: [],             // named background colors: [{id,name,hex}]
    accountLooks: {},          // per-admin-user palettes { username: {colors,bgs,accent,bg,theme} }
    bgColor: "",               // active custom background hex (persists like accent)
    darkMode: true,            // dark/light mode toggle (keeps accent/theme colors)
    optimized: false,          // performance mode (disables heavy graphics)
    navFx: true,               // flame hover + lightning click on public nav
    commentsOpen: true,        // global: allow comments
    commentDefaultMode: "auto", // auto | manual (global default for new projects)
    seoFa: "رزومه و نمونه‌کارهای حرفه‌ای",
    seoEn: "Professional resume and portfolio",
    availabilityFa: "",
    availabilityEn: "",
    showProgress: true,
    showBackTop: true,
    showLinkedin: true,
    heroShowStats: true,
    adminLook: { theme:"emerald-gold", accent:"theme", bg:"", darkMode:true, customColors:[], customBgs:[] }
  },

  profile: {
    name: "Your Name",
    titleFa: "طراح و توسعه‌دهنده وب",
    titleEn: "Web Designer & Developer",
    email: "you@email.com",
    phone: "+98 900 000 0000",
    locationFa: "تهران، ایران",
    locationEn: "Tehran, Iran",
    bioFa: "متن معرفی کوتاه شما در اینجا قرار می‌گیرد. از پنل مدیریت می‌توانید آن را ویرایش کنید.",
    bioEn: "Your short introduction goes here. You can edit it from the admin panel.",
    avatar: "" // optional data URI / url
  },

  links: {
    github: "",
    telegram: "",
    instagram: "",
    twitter: "",
    whatsapp: ""
  },

  linkedin: {
    profileUrl: "",       // your LinkedIn profile url
    username: "",         // LinkedIn public username (for auto-connect)
    resumeUrl: "",        // url to your online resume
    autoSync: false,      // auto fetch LinkedIn public data
    connected: false,
    lastSync: null,
    headline: "",
    summary: "",
    firstName: "",
    lastName: "",
    positions: [],
    education: [],
    certificates: [],
    otherResumes: []
  },

  resume: {
    experience: [
      { id: "exp1", roleFa: "توسعه‌دهنده ارشد وب", roleEn: "Senior Web Developer",
        orgFa: "شرکت نمونه", orgEn: "Example Company",
        periodFa: "۱۴۰۰ - اکنون", periodEn: "2021 - Present",
        descFa: "توضیحات سمت و دستاوردها…", descEn: "Role description and achievements…" }
    ],
    education: [
      { id: "edu1", degFa: "کارشناسی مهندسی کامپیوتر", degEn: "B.Sc. Computer Engineering",
        instFa: "دانشگاه نمونه", instEn: "Example University",
        periodFa: "۱۳۹۴ - ۱۳۹۸", periodEn: "2015 - 2019" }
    ],
    skills: [
      { id: "sk1", nameFa: "طراحی رابط کاربری", nameEn: "UI/UX Design", level: 90 },
      { id: "sk2", nameFa: "توسعه فرانت‌اند", nameEn: "Frontend Development", level: 85 }
    ],
    certificates: [
      { id: "c1", titleFa: "گواهی طراحی وب", titleEn: "Web Design Certificate", issuerFa: "موسسه نمونه", issuerEn: "Example Institute", year: "2022" }
    ],
    languages: [
      { id: "l1", nameFa: "فارسی", nameEn: "Persian", level: "native" },
      { id: "l2", nameFa: "انگلیسی", nameEn: "English", level: "B2" }
    ]
  },

  categories: [
    { id: "cat_web", nameFa: "وب‌سایت", nameEn: "Websites" },
    { id: "cat_design", nameFa: "طراحی", nameEn: "Design" },
    { id: "cat_app", nameFa: "اپلیکیشن", nameEn: "Applications" }
  ],

  projects: [
    { id: "prj1", titleFa: "پروژه نمونه ۱", titleEn: "Sample Project 1",
      categoryId: "cat_web", url: "https://example.com",
      image: "", 
      descFa: "توضیحات کوتاه این پروژه…", descEn: "Short description of this project…",
      tags: ["html", "css", "js"], featured: true, created: Date.now(),
      comments: [], commentMode: "auto", commentsOpen: true }
  ],

  users: [
    // Role hierarchy: admin > editor > viewer
    // Default admin credentials are set by init from the ADMIN hash below.
  ],

  security: {
    loginAttempts: 0,
    lockUntil: null,
    version: 1
  }
};

// Default admin account — password is stored as SHA-256 hash of "admin123".
// Strong hashing (PBKDF2) is applied on change via the admin panel.
window.SENPEGINO_ADMIN = {
  username: "admin",
  passHash: "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9", // admin123
  role: "admin"
};
