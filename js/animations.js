/* =========================================================================
   SENPEGINO — Animations
   1) Digital network background (canvas): floating nodes that connect/disconnect
      like cells on a circuit, in accent/gold tones.
   2) Royal ornamental branches along top & bottom edges (SVG) with snowball
      orbs that glide along the branch while spinning.
   ========================================================================= */
(function () {
  let netAnimRunning = false;
  let rafId = 0;
  let resizeBound = false;
  let netApi = null;

  function startNetworkBg() {
    const canvas = document.getElementById("net-bg");
    if (!canvas) return;
    canvas.style.display = "";
    if (!netApi) initNetworkBg();
    else { netApi.resize(); if (!netAnimRunning) { netAnimRunning = true; netApi.step(); } }
  }

  function stopNetworkBg() {
    netAnimRunning = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    const canvas = document.getElementById("net-bg");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.display = "none";
    }
  }

  function applyPerformance(on) {
    document.body.classList.toggle("perf", !!on);
    if (on) stopNetworkBg();
    else {
      startNetworkBg();
      initRoyalBranches();
    }
  }

  function initNetworkBg() {
    const canvas = document.getElementById("net-bg");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W, H, nodes = [];
    const lite = window.matchMedia("(max-width:760px), (pointer:coarse)").matches;
    const DPR = lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    let tick = 0;

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const count = lite
        ? Math.max(10, Math.min(22, Math.floor((W*H)/70000)))
        : Math.max(26, Math.min(80, Math.floor((W*H)/26000)));
      nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({ x:Math.random()*W, y:Math.random()*H, vx:(Math.random()-0.5)*0.45, vy:(Math.random()-0.5)*0.45, r:1.4+Math.random()*2.2 });
      }
    }

    function step() {
      if (lite) { tick++; if (tick % 2) { if (netAnimRunning) rafId = requestAnimationFrame(step); return; } }
      ctx.clearRect(0,0,W,H);
      const colors = netColors();
      const accent = colors.accent;
      const conn = colors.line;
      const nodeFill = colors.node;
      for (const n of nodes) { n.x+=n.vx; n.y+=n.vy; if(n.x<0||n.x>W)n.vx*=-1; if(n.y<0||n.y>H)n.vy*=-1; }
      for (let i=0;i<nodes.length;i++) for (let j=i+1;j<nodes.length;j++) {
        const dx=nodes[i].x-nodes[j].x, dy=nodes[i].y-nodes[j].y, dist=Math.hypot(dx,dy), maxD=lite?110:160;
        if(dist<maxD){ const a=0.28+(1-dist/maxD)*0.55; ctx.strokeStyle=hexToRgba(conn,a); ctx.lineWidth=1.35; ctx.beginPath(); ctx.moveTo(nodes[i].x,nodes[i].y); ctx.lineTo(nodes[j].x,nodes[j].y); ctx.stroke(); }
      }
      for (const n of nodes) {
        ctx.fillStyle=hexToRgba(nodeFill,0.95); ctx.beginPath(); ctx.arc(n.x,n.y,n.r,0,Math.PI*2); ctx.fill();
        ctx.fillStyle=hexToRgba(nodeFill,0.3); ctx.beginPath(); ctx.arc(n.x,n.y,n.r*3,0,Math.PI*2); ctx.fill();
      }
      if (netAnimRunning) rafId = requestAnimationFrame(step);
    }
    // Theme-aware net colors: guaranteed visible on ANY background.
    // We pick the line color with maximum contrast against the theme bg,
    // while staying in the accent hue family so it matches the theme.
    function netColors(){
      const src = document.body.classList.contains("admin-mode")
        ? (document.getElementById("admin-app") || document.documentElement)
        : document.documentElement;
      const cs = getComputedStyle(src);
      const accent = (cs.getPropertyValue("--accent").trim() || "#d4af37");
      const bg = (cs.getPropertyValue("--bg").trim() || "#0b120e");
      const text = (cs.getPropertyValue("--text").trim() || "#eef3ee");
      // Fallback to a per-theme net color if defined.
      const themeNet = cs.getPropertyValue("--net").trim();
      const accentLum = lum(accent), bgLum = lum(bg);
      let line = accent || themeNet || "#d4af37";
      if (Math.abs(lum(line) - bgLum) < 0.22) {
        line = (bgLum > 0.5) ? mixHex(line, "#000000", 0.45) : mixHex(line, "#ffffff", 0.45);
      }
      return { accent: accent || line, line, node: accent || line };
    }
    function lum(hex){ const {r,g,b}=parseHex(hex); return (0.2126*r+0.7152*g+0.0722*b)/255; }
    function mixHex(a,b,t){
      const A=parseHex(a), B=parseHex(b);
      const m = function(x,y){ return Math.round(x+(y-x)*t); };
      return `rgb(${m(A.r,B.r)},${m(A.g,B.g)},${m(A.b,B.b)})`;
    }
    function parseHex(c){
      c = String(c||"").trim();
      const rgb = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (rgb) return { r:+rgb[1], g:+rgb[2], b:+rgb[3] };
      c = c.replace("#","");
      if (c.length===3) c=c.split("").map(x=>x+x).join("");
      const n = parseInt(c,16);
      if (isNaN(n)) return { r:212, g:175, b:55 };
      return { r:(n>>16)&255, g:(n>>8)&255, b:n&255 };
    }
    function hexToRgba(hex,a){ const {r,g,b}=parseHex(hex); return `rgba(${r},${g},${b},${a})`; }

    if (!resizeBound) { window.addEventListener("resize", () => { if (netApi) netApi.resize(); }); resizeBound = true; }
    netApi = { resize, step };
    resize();
    if (!netAnimRunning) { netAnimRunning = true; step(); }
  }

  function initRoyalBranches() {
    const top = document.getElementById("royal-top");
    const bottom = document.getElementById("royal-bottom");
    if (!top || !bottom) return;
    const src = document.body.classList.contains("admin-mode")
      ? (document.getElementById("admin-app") || document.documentElement)
      : document.documentElement;
    const accent = getComputedStyle(src).getPropertyValue("--royal").trim() || "#d4af37";
    top.innerHTML = royalSVG(accent, false);
    bottom.innerHTML = royalSVG(accent, true);
  }

  // A single branch path shared (id used by animateMotion)
  const BRANCH_PATH = "M0,58 C60,20 120,10 180,34 C220,50 260,58 300,44 C340,30 380,8 430,30 C480,52 520,56 560,38 C600,20 640,14 690,34 C740,54 780,52 820,30 C860,8 900,24 940,44 C980,64 1040,20 1080,10 C1120,4 1160,30 1200,58";

  function royalSVG(color, flip) {
    // (Static leaf/ellipse shapes removed per design — keeps the branch clean.)
    // Snowball orbs: glide along the branch and spin around themselves.
    const orbConfig = [
      { dur:"7s", begin:"0s",  r:4,  c:color },
      { dur:"9s", begin:"1.2s", r:3,  c:color },
      { dur:"11s",begin:"2.5s", r:5,  c:color },
      { dur:"8s", begin:"0.8s", r:3.5,c:color },
      { dur:"10s",begin:"3s",  r:4,  c:color },
      { dur:"6.5s",begin:"4s", r:2.5,c:color },
      { dur:"12s",begin:"5s",  r:4.5,c:color }
    ];
    const orbs = orbConfig.map((o,i) => `
      <g>
        <circle r="${o.r}" fill="none" stroke="${o.c}" stroke-width="1.2" opacity="0.9">
          <animateMotion dur="${o.dur}" begin="${o.begin}" repeatCount="indefinite"
            rotate="auto" keyPoints="0;0.5;1" keyTimes="0;0.5;1">
            <mpath xlink:href="#rb${flip?1:0}"/>
          </animateMotion>
          <animateTransform attributeName="transform" type="rotate"
            from="0" to="360" dur="${o.dur}" begin="${o.begin}" repeatCount="indefinite" additive="sum"/>
        </circle>
        <circle r="${o.r*0.4}" fill="${o.c}" opacity="0.95">
          <animateMotion dur="${o.dur}" begin="${o.begin}" repeatCount="indefinite" rotate="auto">
            <mpath xlink:href="#rb${flip?1:0}"/>
          </animateMotion>
          <animateTransform attributeName="transform" type="rotate"
            from="0" to="360" dur="${o.dur}" begin="${o.begin}" repeatCount="indefinite" additive="sum"/>
        </circle>
      </g>`).join("");

    return `<svg class="royal-svg" viewBox="0 0 1200 60" preserveAspectRatio="none" ${flip?'style="transform:rotate(180deg)"':""}>
      <defs>
        <path id="rb${flip?1:0}" d="${BRANCH_PATH}"/>
      </defs>
      <path d="${BRANCH_PATH}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" class="royal-path" opacity="0.8"/>
      <path d="${BRANCH_PATH}" fill="none" stroke="${color}" stroke-width="0.8" opacity="0.35" transform="translate(0,3)"/>
      ${orbs}
    </svg>`;
  }

  document.addEventListener("visibilitychange", function(){
    if (document.hidden) stopNetworkBg();
    else if (!document.body.classList.contains("perf")) startNetworkBg();
  });

  window.ANIM = { initNetworkBg: startNetworkBg, initRoyalBranches, applyPerformance, startNetworkBg, stopNetworkBg };
})();
