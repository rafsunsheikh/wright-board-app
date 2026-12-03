// Wright Board's website: the live board, the scroll motion, copy buttons and the
// download button that knows the visitor's computer. It sends nothing anywhere;
// visits are counted by GoatCounter, loaded separately in index.html.
(() => {
  "use strict";
  const root = document.documentElement;
  root.classList.add("js");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---- the headline's words rise one after another ----
  const h1 = $(".reveal-words");
  if (h1 && !calm) {
    const words = h1.textContent.split(" ");
    h1.textContent = "";
    words.forEach((w, i) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = w;
      span.style.setProperty("--i", i);
      h1.append(span, i < words.length - 1 ? " " : "");
    });
  }

  // ---- the live board ----
  const STEPS = [
    { what: "Title", detail: "Sign-up steps", at: [210, 40] },
    { what: "Box", detail: "Enter email", at: [150, 132] },
    { what: "Question", detail: "Email known?", at: [350, 132] },
    { what: "Yes way", detail: "Sign in", at: [575, 132] },
    { what: "No way", detail: "Send a code, Enter the code", at: [160, 270] },
    { what: "Arrow", detail: "to Welcome, and back", at: [575, 360] },
    { what: "Note", detail: "Codes last ten minutes", at: [545, 266] },
  ];
  const board = $(".board");
  const list = $("[data-changes]");
  const cursor = $(".cursor");
  const ask = $("[data-ask]");
  const fullAsk = ask ? ask.textContent : "";
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function item(n) { return board.querySelector(`[data-step="${n}"]`); }

  function addRow(n) {
    const s = STEPS[n - 1];
    const li = document.createElement("li");
    li.className = "change";
    const num = document.createElement("span");
    num.className = "change-n";
    num.textContent = n;
    const what = document.createElement("span");
    what.className = "change-what";
    const b = document.createElement("b");
    b.textContent = s.what;
    const d = document.createElement("span");
    d.textContent = s.detail;
    what.append(b, d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Undo";
    btn.setAttribute("aria-label", `Undo change ${n}, ${s.what}`);
    btn.addEventListener("click", () => {
      const it = item(n);
      const undone = li.classList.toggle("undone");
      it.classList.toggle("on", !undone);
      btn.textContent = undone ? "Redo" : "Undo";
      btn.setAttribute("aria-label", `${undone ? "Redo" : "Undo"} change ${n}, ${s.what}`);
      if (!undone && !calm) { it.classList.add("flash"); setTimeout(() => it.classList.remove("flash"), 600); }
    });
    li.append(num, what, btn);
    list.append(li);
  }

  function moveCursor([x, y]) {
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    // near the right edge the name tag sits on the left of the arrow, so it is never cut off
    cursor.classList.toggle("flip", x + 150 > 640);
  }

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    $$(".it", board).forEach((el) => el.classList.remove("on", "flash"));
    list.textContent = "";
    cursor.classList.remove("on");
  }

  function drawAll() {
    reset();
    if (ask) { ask.textContent = fullAsk; ask.classList.remove("typing"); }
    STEPS.forEach((_, i) => { item(i + 1).classList.add("on"); addRow(i + 1); });
  }

  function play() {
    if (!board) return;
    if (calm) return drawAll();
    reset();
    let t = 0;
    if (ask) {
      ask.textContent = "";
      ask.classList.add("typing");
      [...fullAsk].forEach((ch, i) => later(() => { ask.textContent += ch; }, 300 + i * 28));
      t = 300 + fullAsk.length * 28 + 350;
      later(() => ask.classList.remove("typing"), t);
    }
    later(() => { cursor.classList.add("on"); moveCursor([600, 380]); }, t);
    STEPS.forEach((s, i) => {
      const at = t + 250 + i * 950;
      later(() => moveCursor(s.at), at);
      later(() => {
        const it = item(i + 1);
        it.classList.add("on", "flash");
        setTimeout(() => it.classList.remove("flash"), 700);
        addRow(i + 1);
      }, at + 520);
    });
    later(() => cursor.classList.remove("on"), t + 250 + STEPS.length * 950 + 1400);
  }

  if (board) {
    $("[data-replay]").addEventListener("click", play);
    // start when the board is on screen, once
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
    }, { threshold: 0.3 });
    io.observe(board);
  }

  // ---- things arrive as they scroll into view ----
  const groups = [
    [".watch-text", ".watch-film"],
    [".signed-pic", ".signed-text"],
    [".tour h2", ".tour-card"],
    [".notes h2", ".note"],
    [".install h2", ".install-sub", ".path-box", ".path-arrow", ".commands"],
    [".download-head", ".system", ".download-foot"],
    [".name"],
    [".counts p"],
  ];
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  if (!calm) {
    groups.forEach((sels) => {
      let d = 0;
      sels.forEach((sel) => $$(sel).forEach((el) => {
        if (!el.classList.contains("name")) el.classList.add("rise");
        el.style.setProperty("--d", d++ % 6);
        seen.observe(el);
      }));
    });
  } else {
    $$(".name").forEach((el) => el.classList.add("seen"));
  }

  // ---- numbers count up once ----
  const counted = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      counted.unobserve(e.target);
      const end = Number(e.target.dataset.count);
      const t0 = performance.now();
      const dur = 1100;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        e.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  if (!calm) $$("[data-count]").forEach((el) => { el.textContent = "0"; counted.observe(el); });

  // ---- the arrows between sections draw with the scroll ----
  const joints = $$(".joint-line");
  const top = $(".top");
  let ticking = false;
  function onScroll() {
    ticking = false;
    top.classList.toggle("scrolled", scrollY > 8);
    if (calm) return;
    const vh = innerHeight;
    joints.forEach((p) => {
      const r = p.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.45)));
      p.parentNode.style.setProperty("--draw", (1 - k).toFixed(3));
    });
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---- copy buttons ----
  $$("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
    const code = document.getElementById(btn.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent);
      btn.textContent = "Copied";
      btn.classList.add("copied");
    } catch {
      getSelection().selectAllChildren(code);
      btn.textContent = "Selected, press copy";
    }
    setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 2000);
  }));

  // ---- the visitor's computer ----
  const ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "";
  const phone = /android|iphone|ipad|ipod/i.test(navigator.userAgent);
  const os = phone ? "" : /mac/i.test(ua) ? "mac" : /win/i.test(ua) ? "windows" : /linux|x11/i.test(ua) ? "linux" : "";
  const NAMES = { mac: "Mac", windows: "Windows", linux: "Linux" };
  if (os) {
    const label = $("[data-os-label]");
    if (label) label.textContent = `Download for ${NAMES[os]}`;
    const card = $(`.system[data-os="${os}"]`);
    if (card) card.classList.add("mine");
  }
})();
