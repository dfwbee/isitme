/* ============================================
   ISITME? v2 — SCRIPT.JS
   ============================================ */

const CONFIG = {
  maxChars: 2000,
  maxChatChars: 3000,

  loadingMessages: [
    "Reading the situation...",
    "Consulting the council of truth...",
    "Removing bias filters...",
    "Weighing both sides...",
    "Running the drama algorithm...",
    "Preparing your verdict...",
    "Cross-examining the evidence...",
    "The AI judge is deliberating...",
  ],

  verdictLabels: {
    NTA: "Not The A**hole",
    YTA: "You're The A**hole",
    ESH: "Everyone Sucks Here",
    NAH: "No A**holes Here",
    INFO: "Need More Info",
  },

  verdictClasses: {
    NTA: "nta", YTA: "yta", ESH: "esh", NAH: "nah", INFO: "info",
  },

  avatarsByRel: {
    romantic:   ["💑", "💔"],
    friendship: ["🧑", "👤"],
    family:     ["👨‍👩‍👧", "🏠"],
    workplace:  ["💼", "🗂️"],
    roommates:  ["🛋️", "🚪"],
  },

  severityLevels: {
    miscommunication: { label: "Miscommunication", pct: 15 },
    immaturity:       { label: "Immaturity",       pct: 40 },
    toxicity:         { label: "Toxicity",          pct: 72 },
    abuse:            { label: "Abuse",             pct: 95 },
  },
};

// ── STATE ──
let state = {
  currentScreen: "hero",
  mode: "standard",         // standard | courtroom | chat
  selectedTone: "brutal",
  selectedRel: "romantic",
  lastResult: null,
  perspectiveRevealed: false,
};

// ── DOM ──
const screens = {
  hero:       document.getElementById("screen-hero"),
  input:      document.getElementById("screen-input"),
  loading:    document.getElementById("screen-loading"),
  result:     document.getElementById("screen-result"),
  courtroom:  document.getElementById("screen-courtroom"),
  chat:       document.getElementById("screen-chat"),
};

const els = {
  // hero
  modeStandard:   document.getElementById("mode-standard"),
  modeCourtroom:  document.getElementById("mode-courtroom"),
  modeChat:       document.getElementById("mode-chat"),
  // input
  backBtnInput:   document.getElementById("back-btn-input"),
  inputStepTag:   document.getElementById("input-step-tag"),
  inputTitle:     document.getElementById("input-title"),
  inputSubtitle:  document.getElementById("input-subtitle"),
  conflictInput:  document.getElementById("conflict-input"),
  charCount:      document.getElementById("char-count"),
  toneOptions:    document.getElementById("tone-options"),
  analyzeBtn:     document.getElementById("analyze-btn"),
  // loading
  loadingText:    document.getElementById("loading-text"),
  loadingFill:    document.getElementById("loading-fill"),
  // result
  avatarYou:      document.getElementById("avatar-you"),
  avatarThem:     document.getElementById("avatar-them"),
  verdictBadge:   document.getElementById("verdict-badge"),
  verdictTitle:   document.getElementById("verdict-title"),
  confidenceFill: document.getElementById("confidence-fill"),
  confidenceVal:  document.getElementById("confidence-value"),
  blameYouFill:   document.getElementById("blame-you-fill"),
  blameThmFill:   document.getElementById("blame-them-fill"),
  blameYouVal:    document.getElementById("blame-you-val"),
  blameThmVal:    document.getElementById("blame-them-val"),
  verdictText:    document.getElementById("verdict-text"),
  flagsGrid:      document.getElementById("flags-grid"),
  perspectiveCard:document.getElementById("perspective-card"),
  perspectiveText:document.getElementById("perspective-text"),
  flipBtn:        document.getElementById("flip-btn"),
  altText:        document.getElementById("alt-text"),
  nextText:       document.getElementById("next-text"),
  severityFill:   document.getElementById("severity-fill"),
  severityTag:    document.getElementById("severity-tag"),
  shareImgBtn:    document.getElementById("share-img-btn"),
  retryBtn:       document.getElementById("retry-btn"),
  // courtroom
  courtVerdictBadge: document.getElementById("court-verdict-badge"),
  courtTitle:        document.getElementById("court-title"),
  courtProsecution:  document.getElementById("court-prosecution"),
  courtDefense:      document.getElementById("court-defense"),
  courtJudgment:     document.getElementById("court-judgment"),
  courtSentence:     document.getElementById("court-sentence"),
  courtBlameYouFill: document.getElementById("court-blame-you-fill"),
  courtBlameThmFill: document.getElementById("court-blame-them-fill"),
  courtBlameYouVal:  document.getElementById("court-blame-you-val"),
  courtBlameThmVal:  document.getElementById("court-blame-them-val"),
  courtShareBtn:     document.getElementById("court-share-btn"),
  courtRetryBtn:     document.getElementById("court-retry-btn"),
  // chat
  backBtnChat:      document.getElementById("back-btn-chat"),
  uploadZone:       document.getElementById("upload-zone"),
  chatImageInput:   document.getElementById("chat-image-input"),
  uploadPlaceholder:document.getElementById("upload-placeholder"),
  uploadPreview:    document.getElementById("upload-preview"),
  previewImg:       document.getElementById("preview-img"),
  uploadRemove:     document.getElementById("upload-remove"),
  analyzeChatBtn:   document.getElementById("analyze-chat-btn"),
  chatToneOptions:  document.getElementById("chat-tone-options"),
  // misc
  toast:          document.getElementById("toast"),
  cursor:         document.getElementById("cursor"),
  cursorTrail:    document.getElementById("cursor-trail"),
  shareCanvas:    document.getElementById("share-canvas"),
};

// ── INIT ──
document.addEventListener("DOMContentLoaded", () => {
  initCursor();
  initCanvas();
  initEvents();
  goTo("hero");
});

// ── NAV ──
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

// ── EVENTS ──
function initEvents() {
  // Mode selection
  els.modeStandard.addEventListener("click", () => {
    state.mode = "standard";
    els.inputStepTag.textContent = "Standard Verdict";
    els.inputTitle.textContent = "What happened?";
    els.inputSubtitle.textContent = "Describe the situation honestly. Context matters.";
    els.analyzeBtn.textContent = "Get My Verdict →";
    goTo("input");
  });

  els.modeCourtroom.addEventListener("click", () => {
    state.mode = "courtroom";
    els.inputStepTag.textContent = "Courtroom Mode";
    els.inputTitle.textContent = "State Your Case";
    els.inputSubtitle.textContent = "Tell the court what happened. Prosecution and Defense will both argue your case.";
    els.analyzeBtn.textContent = "Enter the Courtroom →";
    goTo("input");
  });

  els.modeChat.addEventListener("click", () => {
    state.mode = "chat";
    goTo("chat");
  });

  // Back buttons
  els.backBtnInput.addEventListener("click", () => goTo("hero"));
  els.backBtnChat.addEventListener("click", () => goTo("hero"));

  // Char counter
  els.conflictInput.addEventListener("input", () => {
    const len = els.conflictInput.value.length;
    if (len > CONFIG.maxChars) els.conflictInput.value = els.conflictInput.value.slice(0, CONFIG.maxChars);
    els.charCount.textContent = Math.min(len, CONFIG.maxChars);
  });

  // Upload zone — click to open file picker
  els.uploadZone.addEventListener("click", () => els.chatImageInput.click());
  els.chatImageInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) showImagePreview(file);
  });

  // Drag and drop
  els.uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    els.uploadZone.classList.add("dragover");
  });
  els.uploadZone.addEventListener("dragleave", () => els.uploadZone.classList.remove("dragover"));
  els.uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    els.uploadZone.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) showImagePreview(file);
  });

  // Remove image
  els.uploadRemove.addEventListener("click", (e) => {
    e.stopPropagation();
    clearImagePreview();
  });

  // Chat tone buttons
  els.chatToneOptions.addEventListener("click", (e) => {
    const btn = e.target.closest(".tone-btn");
    if (!btn) return;
    document.querySelectorAll("#chat-tone-options .tone-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.selectedTone = btn.dataset.tone;
  });

  // Tone buttons
  els.toneOptions.addEventListener("click", (e) => {
    const btn = e.target.closest(".tone-btn");
    if (!btn) return;
    document.querySelectorAll(".tone-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.selectedTone = btn.dataset.tone;
  });

  // Relationship buttons (input screen)
  document.querySelector("#rel-select .rel-options").addEventListener("click", (e) => {
    const btn = e.target.closest(".rel-btn");
    if (!btn) return;
    document.querySelectorAll("#rel-select .rel-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.selectedRel = btn.dataset.rel;
  });

  // Chat rel buttons
  document.getElementById("chat-rel-options").addEventListener("click", (e) => {
    const btn = e.target.closest(".rel-btn");
    if (!btn) return;
    document.querySelectorAll("#chat-rel-options .rel-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.selectedRel = btn.dataset.rel;
  });

  // Analyze
  els.analyzeBtn.addEventListener("click", handleAnalyze);
  els.analyzeChatBtn.addEventListener("click", handleChatAnalyze);

  // Flip perspective
  els.flipBtn.addEventListener("click", () => {
    if (!state.lastResult?.otherPerspective) return;
    if (state.perspectiveRevealed) {
      els.perspectiveText.classList.add("hidden");
      els.flipBtn.textContent = "What would they say?";
      state.perspectiveRevealed = false;
    } else {
      els.perspectiveText.textContent = state.lastResult.otherPerspective;
      els.perspectiveText.classList.remove("hidden");
      els.flipBtn.textContent = "Hide";
      state.perspectiveRevealed = true;
    }
  });

  // Share buttons
  els.shareImgBtn.addEventListener("click", () => generateShareImage("standard"));
  els.courtShareBtn.addEventListener("click", () => generateShareImage("courtroom"));

  // Retry
  els.retryBtn.addEventListener("click", resetToHero);
  els.courtRetryBtn.addEventListener("click", resetToHero);
}

function resetToHero() {
  els.conflictInput.value = "";
  els.charCount.textContent = "0";
  clearImagePreview();
  state.lastResult = null;
  state.perspectiveRevealed = false;
  goTo("hero");
}

// ── ANALYZE (Standard + Courtroom) ──
async function handleAnalyze() {
  const text = els.conflictInput.value.trim();
  if (!text || text.length < 20) {
    flashTextarea(els.conflictInput, "Tell us a bit more — at least a sentence or two.");
    return;
  }
  goTo("loading");
  startLoadingAnimation();
  try {
    const endpoint = state.mode === "courtroom" ? "/api/courtroom" : "/api/analyze";
    const result = await callAPI(endpoint, {
      situation: text,
      tone: state.selectedTone,
      relationship: state.selectedRel,
    });
    state.lastResult = result;
    if (state.mode === "courtroom") {
      renderCourtroom(result);
      goTo("courtroom");
    } else {
      renderResult(result);
      goTo("result");
    }
  } catch (err) {
    console.error("Error:", err);
    goTo("input");
    flashTextarea(els.conflictInput, "Something went wrong. Try again.");
  }
}

// ── IMAGE PREVIEW ──
function showImagePreview(file) {
  state.chatImageFile = file;
  const url = URL.createObjectURL(file);
  els.previewImg.src = url;
  els.uploadPlaceholder.classList.add("hidden");
  els.uploadPreview.classList.remove("hidden");
}

function clearImagePreview() {
  state.chatImageFile = null;
  els.chatImageInput.value = "";
  els.previewImg.src = "";
  els.uploadPreview.classList.add("hidden");
  els.uploadPlaceholder.classList.remove("hidden");
}

// ── ANALYZE (Chat / Image) ──
async function handleChatAnalyze() {
  if (!state.chatImageFile) {
    els.uploadZone.style.borderColor = "rgba(224,92,92,0.6)";
    setTimeout(() => els.uploadZone.style.borderColor = "", 3000);
    return;
  }

  goTo("loading");
  startLoadingAnimation();

  try {
    const base64 = await fileToResizedBase64(state.chatImageFile, 1200);
    const result = await callAPI("/api/chat", {
      imageBase64: base64,
      mimeType: "image/jpeg",
      tone: state.selectedTone,
      relationship: state.selectedRel,
    });
    state.lastResult = result;
    renderResult(result);
    goTo("result");
  } catch (err) {
    console.error("Chat analyze error:", err);
    console.error("Full error:", JSON.stringify(err));
    goTo("chat");
    showToast("Error: " + (err.message || "Something went wrong. Try again."));
  }
}

function fileToResizedBase64(file, maxWidth) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width  = img.width  * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        resolve(dataUrl.split(",")[1]);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function callAPI(endpoint, body) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${response.status}`);
  }
  return await response.json();
}

// ── RENDER STANDARD ──
function renderResult(data) {
  // Avatars
  const avatars = CONFIG.avatarsByRel[state.selectedRel] || ["🧍", "🧍"];
  els.avatarYou.textContent = avatars[0];
  els.avatarThem.textContent = avatars[1];

  // Verdict
  const verdict = (data.verdict || "INFO").toUpperCase();
  const label = CONFIG.verdictLabels[verdict] || verdict;
  const cls = CONFIG.verdictClasses[verdict] || "info";
  els.verdictBadge.textContent = label;
  els.verdictBadge.className = `verdict-badge ${cls}`;
  els.verdictTitle.textContent = data.title || "The Jury Has Spoken";
  els.verdictText.textContent = data.analysis || "";

  // Confidence
  const conf = Math.min(100, Math.max(0, parseInt(data.confidenceScore) || 75));
  setTimeout(() => {
    els.confidenceFill.style.width = conf + "%";
    els.confidenceVal.textContent = conf + "%";
  }, 400);

  // Blame split
  const youFault = Math.min(100, Math.max(0, parseInt(data.faultSplit?.you) || 50));
  const thmFault = 100 - youFault;
  setTimeout(() => {
    els.blameYouFill.style.width = youFault + "%";
    els.blameThmFill.style.width = thmFault + "%";
    els.blameYouVal.textContent = youFault + "%";
    els.blameThmVal.textContent = thmFault + "%";
  }, 500);

  // Flags
  els.flagsGrid.innerHTML = "";
  if (data.greenFlags?.length || data.redFlags?.length) {
    if (data.greenFlags?.length) {
      const card = document.createElement("div");
      card.className = "flag-card green";
      card.innerHTML = `<div class="flag-card-header">✅ Green Flags</div>` +
        data.greenFlags.map(f => `<div class="flag-item">${f}</div>`).join("");
      els.flagsGrid.appendChild(card);
    }
    if (data.redFlags?.length) {
      const card = document.createElement("div");
      card.className = "flag-card red";
      card.innerHTML = `<div class="flag-card-header">🚩 Red Flags</div>` +
        data.redFlags.map(f => `<div class="flag-item">${f}</div>`).join("");
      els.flagsGrid.appendChild(card);
    }
  }

  // Other perspective
  state.perspectiveRevealed = false;
  els.perspectiveText.classList.add("hidden");
  els.flipBtn.textContent = "What would they say?";

  // Alt perspective + next
  els.altText.textContent = data.alternativePerspective || "";
  els.nextText.textContent = data.whatNext || "";

  // Severity
  const sevKey = (data.severity || "miscommunication").toLowerCase();
  const sevData = CONFIG.severityLevels[sevKey] || CONFIG.severityLevels.miscommunication;
  els.severityTag.textContent = sevData.label;
  setTimeout(() => { els.severityFill.style.width = sevData.pct + "%"; }, 600);
}

// ── RENDER COURTROOM ──
function renderCourtroom(data) {
  const verdict = (data.verdict || "ESH").toUpperCase();
  const label = CONFIG.verdictLabels[verdict] || verdict;
  const cls = CONFIG.verdictClasses[verdict] || "esh";

  els.courtVerdictBadge.textContent = label;
  els.courtVerdictBadge.className = `verdict-badge ${cls}`;
  els.courtTitle.textContent = data.title || "Court Has Reached a Verdict";
  els.courtProsecution.textContent = data.prosecution || "";
  els.courtDefense.textContent = data.defense || "";
  els.courtJudgment.textContent = data.judgment || "";
  els.courtSentence.textContent = data.sentence || "";

  const youFault = Math.min(100, Math.max(0, parseInt(data.faultSplit?.you) || 50));
  const thmFault = 100 - youFault;
  setTimeout(() => {
    els.courtBlameYouFill.style.width = youFault + "%";
    els.courtBlameThmFill.style.width = thmFault + "%";
    els.courtBlameYouVal.textContent = youFault + "%";
    els.courtBlameThmVal.textContent = thmFault + "%";
  }, 500);
}

// ── SHARE IMAGE ──
function generateShareImage(mode) {
  const canvas = els.shareCanvas;
  const ctx = canvas.getContext("2d");
  const W = 1080, H = 1080;
  canvas.width = W; canvas.height = H;

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0a0e1a");
  bg.addColorStop(1, "#1a2235");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Glow
  const glow = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, 500);
  glow.addColorStop(0, "rgba(201,145,122,0.08)");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Border
  ctx.strokeStyle = "rgba(201,145,122,0.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W-80, H-80);

  const d = state.lastResult;
  if (!d) return;

  const verdict = (d.verdict || "INFO").toUpperCase();
  const label = CONFIG.verdictLabels[verdict] || verdict;

  // Logo
  ctx.font = "bold 36px sans-serif";
  ctx.fillStyle = "#c9917a";
  ctx.textAlign = "center";
  ctx.fillText("IsItMe?", W/2, 120);

  // Verdict label
  ctx.font = "bold 28px sans-serif";
  ctx.fillStyle = "#f5f0e8";
  ctx.fillText(label, W/2, 200);

  // Title
  if (d.title) {
    ctx.font = "italic 38px serif";
    ctx.fillStyle = "#f5f0e8";
    wrapText(ctx, d.title, W/2, 280, W-160, 48);
  }

  // Analysis snippet
  if (d.analysis) {
    ctx.font = "22px serif";
    ctx.fillStyle = "rgba(245,240,232,0.8)";
    const snippet = d.analysis.slice(0, 200) + (d.analysis.length > 200 ? "…" : "");
    wrapText(ctx, snippet, W/2, 420, W-200, 34);
  }

  // Fault split bar
  if (mode === "standard" && d.faultSplit) {
    const youPct = parseInt(d.faultSplit.you) || 50;
    const barY = 750, barH = 20, barW = 700, barX = (W - barW) / 2;

    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, barX, barY, barW, barH, 10);
    ctx.fill();

    ctx.fillStyle = "#e05c5c";
    roundRect(ctx, barX, barY, barW * (youPct/100), barH, 10);
    ctx.fill();

    ctx.font = "20px monospace";
    ctx.fillStyle = "#e05c5c";
    ctx.textAlign = "left";
    ctx.fillText(`You ${youPct}%`, barX, barY - 12);
    ctx.fillStyle = "#5ce0a0";
    ctx.textAlign = "right";
    ctx.fillText(`Them ${100 - youPct}%`, barX + barW, barY - 12);
  }

  // URL
  ctx.font = "20px monospace";
  ctx.fillStyle = "rgba(212,207,199,0.4)";
  ctx.textAlign = "center";
  ctx.fillText("isitme.app", W/2, H - 80);

  // Download
  const link = document.createElement("a");
  link.download = "isitme-verdict.png";
  link.href = canvas.toDataURL("image/png");
  link.click();

  showToast("Image downloaded! 🎉");
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line + word + " ";
    if (ctx.measureText(test).width > maxW && line !== "") {
      ctx.fillText(line.trim(), x, cy);
      line = word + " ";
      cy += lineH;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, cy);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ── LOADING ──
function startLoadingAnimation() {
  let msgIndex = 0, progress = 0;
  els.loadingFill.style.width = "0%";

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

// ── TOAST ──
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("hidden");
  els.toast.classList.add("show");
  setTimeout(() => {
    els.toast.classList.remove("show");
    setTimeout(() => els.toast.classList.add("hidden"), 400);
  }, 3000);
}

function flashTextarea(el, msg) {
  el.style.borderColor = "rgba(224,92,92,0.6)";
  const orig = el.placeholder;
  el.placeholder = msg;
  setTimeout(() => { el.style.borderColor = ""; el.placeholder = orig; }, 3000);
}

// ── CURSOR ──
function initCursor() {
  document.addEventListener("mousemove", (e) => {
    els.cursor.style.left = e.clientX + "px";
    els.cursor.style.top  = e.clientY + "px";
    els.cursorTrail.style.left = e.clientX + "px";
    els.cursorTrail.style.top  = e.clientY + "px";
  });
}

// ── BACKGROUND CANVAS ──
function initCanvas() {
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  let w, h, particles;

  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  function createParticles() {
    particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.4 + 0.05,
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(w*.3, h*.4, 0, w*.3, h*.4, w*.5);
    grad.addColorStop(0, "rgba(201,145,122,0.04)");
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(201,145,122,${p.opacity})`; ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  resize(); createParticles(); draw();
  window.addEventListener("resize", () => { resize(); createParticles(); });
}