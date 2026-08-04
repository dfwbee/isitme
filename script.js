/* ============================================
   ISITME? — SCRIPT.JS
   No API key needed — calls /api/analyze
   ============================================ */

const CONFIG = {
  maxChars: 1000,

  loadingMessages: [
    "Reading the situation...",
    "Consulting the council of truth...",
    "Removing bias filters...",
    "Weighing both sides...",
    "Running the drama algorithm...",
    "Preparing your verdict...",
  ],

  verdictLabels: {
    NTA: "Not The A**hole",
    YTA: "You're The A**hole",
    ESH: "Everyone Sucks Here",
    NAH: "No A**holes Here",
    INFO: "Need More Info",
  },

  verdictClasses: {
    NTA: "nta",
    YTA: "yta",
    ESH: "esh",
    NAH: "nah",
    INFO: "info",
  },
};

// ── STATE ────────────────────────────────────────
let state = {
  currentScreen: "hero",
  selectedTone: "brutal",
  lastResult: null,
};

// ── DOM REFS ─────────────────────────────────────
const screens = {
  hero: document.getElementById("screen-hero"),
  input: document.getElementById("screen-input"),
  loading: document.getElementById("screen-loading"),
  result: document.getElementById("screen-result"),
};

const els = {
  startBtn: document.getElementById("start-btn"),
  backBtn: document.getElementById("back-btn"),
  analyzeBtn: document.getElementById("analyze-btn"),
  conflictInput: document.getElementById("conflict-input"),
  charCount: document.getElementById("char-count"),
  toneOptions: document.getElementById("tone-options"),
  loadingText: document.getElementById("loading-text"),
  loadingFill: document.getElementById("loading-fill"),
  verdictBadge: document.getElementById("verdict-badge"),
  verdictTitle: document.getElementById("verdict-title"),
  verdictText: document.getElementById("verdict-text"),
  dramaFill: document.getElementById("drama-fill"),
  dramaValue: document.getElementById("drama-value"),
  breakdownGrid: document.getElementById("breakdown-grid"),
  shareBtn: document.getElementById("share-btn"),
  retryBtn: document.getElementById("retry-btn"),
  shareVerdictText: document.getElementById("share-verdict-text"),
  shareDramaVal: document.getElementById("share-drama-val"),
  toast: document.getElementById("toast"),
  cursor: document.getElementById("cursor"),
  cursorTrail: document.getElementById("cursor-trail"),
};

// ── INIT ─────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initCursor();
  initCanvas();
  initEvents();
  goTo("hero");
});

// ── SCREEN NAV ───────────────────────────────────
function goTo(name) {
  const current = screens[state.currentScreen];
  const next = screens[name];
  if (!next) return;

  if (current && current !== next) {
    current.classList.add("exit");
    setTimeout(() => current.classList.remove("active", "exit"), 700);
  }

  setTimeout(() => {
    next.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, current && current !== next ? 200 : 0);

  state.currentScreen = name;
}

// ── EVENTS ───────────────────────────────────────
function initEvents() {
  els.startBtn.addEventListener("click", () => goTo("input"));
  els.backBtn.addEventListener("click", () => goTo("hero"));

  els.conflictInput.addEventListener("input", () => {
    const len = els.conflictInput.value.length;
    if (len > CONFIG.maxChars) {
      els.conflictInput.value = els.conflictInput.value.slice(0, CONFIG.maxChars);
    }
    els.charCount.textContent = Math.min(len, CONFIG.maxChars);
  });

  els.toneOptions.addEventListener("click", (e) => {
    const btn = e.target.closest(".tone-btn");
    if (!btn) return;
    document.querySelectorAll(".tone-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.selectedTone = btn.dataset.tone;
  });

  els.analyzeBtn.addEventListener("click", handleAnalyze);
  els.shareBtn.addEventListener("click", handleShare);

  els.retryBtn.addEventListener("click", () => {
    els.conflictInput.value = "";
    els.charCount.textContent = "0";
    goTo("input");
  });
}

// ── ANALYZE ──────────────────────────────────────
async function handleAnalyze() {
  const text = els.conflictInput.value.trim();
  if (!text || text.length < 20) {
    flashTextarea("Tell us a bit more — at least a sentence or two.");
    return;
  }

  goTo("loading");
  startLoadingAnimation();

  try {
    const result = await callAnalyzeAPI(text, state.selectedTone);
    state.lastResult = result;
    renderResult(result);
    goTo("result");
  } catch (err) {
    console.error("Error:", err);
    goTo("input");
    flashTextarea("Something went wrong. Try again in a moment.");
  }
}

async function callAnalyzeAPI(situation, tone) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ situation, tone }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Server error ${response.status}`);
  }

  return await response.json();
}

// ── RENDER RESULT ────────────────────────────────
function renderResult(data) {
  const verdict = (data.verdict || "INFO").toUpperCase();
  const label = CONFIG.verdictLabels[verdict] || verdict;
  const cls = CONFIG.verdictClasses[verdict] || "info";

  els.verdictBadge.textContent = label;
  els.verdictBadge.className = `verdict-badge ${cls}`;
  els.verdictTitle.textContent = data.title || "The Jury Has Spoken";
  els.verdictText.textContent = data.analysis || "No analysis available.";

  const drama = Math.min(100, Math.max(0, parseInt(data.dramaScore) || 50));
  setTimeout(() => {
    els.dramaFill.style.width = drama + "%";
    els.dramaValue.textContent = drama + "%";
  }, 400);

  els.breakdownGrid.innerHTML = "";
  const bd = data.breakdown || {};
  const bdItems = [
    { label: "Who Started It", value: bd.whoStartedIt },
    { label: "Red Flag", value: bd.redFlag },
    { label: "My Advice", value: bd.advice },
  ];

  bdItems.forEach(({ label, value }) => {
    if (!value) return;
    const card = document.createElement("div");
    card.className = "breakdown-card";
    card.innerHTML = `<span class="bc-label">${label}</span><span class="bc-value">${value}</span>`;
    els.breakdownGrid.appendChild(card);
  });

  if (els.shareVerdictText) els.shareVerdictText.textContent = data.analysis || "";
  if (els.shareDramaVal) els.shareDramaVal.textContent = drama + "%";
}

// ── LOADING ANIMATION ────────────────────────────
function startLoadingAnimation() {
  let msgIndex = 0;
  let progress = 0;

  const msgInterval = setInterval(() => {
    msgIndex = (msgIndex + 1) % CONFIG.loadingMessages.length;
    els.loadingText.style.opacity = 0;
    setTimeout(() => {
      els.loadingText.textContent = CONFIG.loadingMessages[msgIndex];
      els.loadingText.style.opacity = 1;
    }, 300);
  }, 2000);

  const progressInterval = setInterval(() => {
    progress = Math.min(progress + Math.random() * 8, 90);
    els.loadingFill.style.width = progress + "%";
    if (progress >= 90) clearInterval(progressInterval);
  }, 400);
}

// ── SHARE ─────────────────────────────────────────
function handleShare() {
  if (!state.lastResult) return;

  const verdict = (state.lastResult.verdict || "").toUpperCase();
  const label = CONFIG.verdictLabels[verdict] || verdict;
  const drama = Math.min(100, Math.max(0, parseInt(state.lastResult.dramaScore) || 50));
  const analysis = state.lastResult.analysis || "";

  const text = `🎯 IsItMe? Verdict: ${label}\n\n"${analysis.slice(0, 150)}${analysis.length > 150 ? "..." : ""}"\n\nDrama Score: ${drama}%\n\nFind out if it's you 👉 isitme.app`;

  navigator.clipboard.writeText(text)
    .then(() => showToast("Copied to clipboard! 🎉"))
    .catch(() => {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("Copied to clipboard! 🎉");
    });
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("hidden");
  els.toast.classList.add("show");
  setTimeout(() => {
    els.toast.classList.remove("show");
    setTimeout(() => els.toast.classList.add("hidden"), 400);
  }, 3000);
}

function flashTextarea(msg) {
  els.conflictInput.style.borderColor = "rgba(224, 92, 92, 0.6)";
  const original = els.conflictInput.placeholder;
  els.conflictInput.placeholder = msg;
  setTimeout(() => {
    els.conflictInput.style.borderColor = "";
    els.conflictInput.placeholder = original;
  }, 3000);
}

// ── CURSOR ────────────────────────────────────────
function initCursor() {
  document.addEventListener("mousemove", (e) => {
    els.cursor.style.left = e.clientX + "px";
    els.cursor.style.top = e.clientY + "px";
    els.cursorTrail.style.left = e.clientX + "px";
    els.cursorTrail.style.top = e.clientY + "px";
  });
}

// ── BACKGROUND CANVAS ────────────────────────────
function initCanvas() {
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  let w, h, particles;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }

  function createParticles() {
    particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.4 + 0.05,
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(w * 0.3, h * 0.4, 0, w * 0.3, h * 0.4, w * 0.5);
    grad.addColorStop(0, "rgba(201,145,122,0.04)");
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201,145,122,${p.opacity})`;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  resize();
  createParticles();
  draw();
  window.addEventListener("resize", () => { resize(); createParticles(); });
}