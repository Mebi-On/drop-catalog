/* =========================================================================
   Catalog game — app logic. Content lives in data.js.
   ========================================================================= */
(() => {
  const D = window.CATALOG;
  const CATS = [
    { key: "hat",    label: "HATS",    required: false },
    { key: "top",    label: "TOPS",    required: true  },
    { key: "bottom", label: "BOTTOMS", required: true  },
    { key: "shoes",  label: "SHOES",   required: false },
  ];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------------- state ---------------- */
  const state = {
    screen: "title",
    history: [],
    overlayOpen: false,
    overlayFocus: 0,
    modelIdx: null,
    picks: { hat: "none", top: "none", bottom: "none", shoes: "none" },
    activeRow: 0,
    presetIdx: null,
    fit: null, // { type: "custom" | "preset", picks, preset? }
  };
  const model = () => D.models[state.modelIdx];
  const presetsFor = (m) => (D.presets && D.presets[m.id]) || [];
  const pieceById = (cat, id) => (D.pieces[cat] || []).find((p) => p.id === id);

  /* ---------------- sound (WebAudio synth, no files) ---------------- */
  const Sound = {
    ctx: null,
    muted: true,
    enable() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
      this.muted = false;
      updateMuteLabel();
    },
    toggle() {
      if (this.muted) this.enable();
      else { this.muted = true; updateMuteLabel(); }
    },
    tone(freq, start, dur, type = "square", vol = 0.05) {
      const c = this.ctx, t = c.currentTime + start;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + dur + 0.02);
    },
    play(name) {
      if (this.muted || !this.ctx) return;
      const T = (f, s, d, ty, v) => this.tone(f, s, d, ty, v);
      switch (name) {
        case "move":    T(660, 0, 0.05, "square", 0.03); break;
        case "select":  T(880, 0, 0.06); T(1320, 0.05, 0.08); break;
        case "confirm": [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.06, 0.12, "square", 0.045)); break;
        case "back":    T(440, 0, 0.07); T(330, 0.06, 0.1); break;
        case "start":   [392, 523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.07, 0.16, "triangle", 0.08)); break;
        case "error":   T(140, 0, 0.18, "sawtooth", 0.05); break;
      }
    },
  };
  function updateMuteLabel() {
    $("#muteBtn").textContent = Sound.muted ? "SOUND: OFF" : "SOUND: ON";
  }

  /* ---------------- placeholders ---------------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function placeholder({ w, h, title, lines = [], foot = "", hue = 60 }) {
    const fs = Math.round(w / 9);
    const lineFs = Math.round(w / 26);
    const startY = h / 2 + fs * 0.6;
    const lineSvg = lines.map((l, i) =>
      `<text x="50%" y="${startY + lineFs * 1.9 * (i + 1)}" font-size="${lineFs}" fill="#b9b9c2" font-family="Menlo,monospace" text-anchor="middle">${esc(l)}</text>`
    ).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <pattern id="p" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="28" fill="hsl(${hue},30%,15%)"/>
        </pattern>
        <radialGradient id="g" cx="50%" cy="35%" r="70%">
          <stop offset="0" stop-color="hsl(${hue},45%,22%)" stop-opacity=".9"/>
          <stop offset="1" stop-color="#0d0d10" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="#101014"/>
      <rect width="100%" height="100%" fill="url(#p)"/>
      <rect width="100%" height="100%" fill="url(#g)"/>
      <text x="50%" y="${h / 2}" font-size="${fs}" font-weight="800" fill="#f2f2f2" font-family="Helvetica,Arial,sans-serif" text-anchor="middle" letter-spacing="2">${esc(title)}</text>
      ${lineSvg}
      ${foot ? `<text x="50%" y="${h - lineFs * 2}" font-size="${Math.round(lineFs * 0.8)}" fill="#6d6d78" font-family="Menlo,monospace" text-anchor="middle">${esc(foot)}</text>` : ""}
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  const modelHue = (i) => [48, 190, 330, 260, 20, 140][i % 6];

  // Load `src`; if it's empty or fails, show `fallback` instead.
  function setImg(img, src, fallback) {
    img.dataset.placeholder = "";
    if (!src) { img.dataset.placeholder = "1"; img.src = fallback; return; }
    img.onerror = () => { img.onerror = null; img.dataset.placeholder = "1"; img.src = fallback; };
    img.src = src;
  }

  function fitPath(m, picks) {
    const parts = [m.id, picks.hat, picks.top, picks.bottom, picks.shoes];
    return `${D.fitsFolder || "fits/"}${parts.join("_")}.${D.fitExtension || "jpg"}`;
  }
  function fitPlaceholder(m, picks, title, w = 900, h = 1200) {
    const lines = CATS.map((c) => {
      const p = pieceById(c.key, picks[c.key]);
      return `${c.label}: ${p ? p.name : "—"}`;
    });
    return placeholder({ w, h, title, lines, foot: fitPath(m, picks), hue: modelHue(state.modelIdx) });
  }
  const randomWobble = (el) => {
    el.style.setProperty("--delay", `${(-Math.random() * 3).toFixed(2)}s`);
    el.style.setProperty("--dur", `${(2.6 + Math.random() * 1.4).toFixed(2)}s`);
  };

  /* ---------------- navigation ---------------- */
  function show(screen) {
    state.screen = screen;
    $$(".screen").forEach((s) => s.classList.toggle("active", s.dataset.screen === screen));
    $("#backBtn").hidden = screen === "title";
    const w = $("#wipe");
    w.classList.remove("run"); void w.offsetWidth; w.classList.add("run");
    if (screen === "select") renderCharacters();
    if (screen === "pieces") renderPieces();
    if (screen === "presets") renderPresets();
    if (screen === "final") renderFinal();
    updateConfirm();
  }
  function go(screen) {
    state.history.push(state.screen);
    closeOverlay(true);
    show(screen);
  }
  function back() {
    if (state.overlayOpen) { closeOverlay(); Sound.play("back"); return; }
    if (!state.history.length) return;
    const from = state.screen;
    const to = state.history.pop();
    Sound.play("back");
    show(to);
    // stepping back from Pieces / Presets lands on the "how do you want to dress" card
    if (to === "select" && (from === "pieces" || from === "presets")) openOverlay(true);
  }

  /* ---------------- confirm button ---------------- */
  function canConfirm() {
    switch (state.screen) {
      case "select":  return state.modelIdx !== null && !state.overlayOpen;
      case "pieces":  return state.picks.top !== "none" && state.picks.bottom !== "none";
      case "presets": return state.presetIdx !== null;
      default: return false;
    }
  }
  function updateConfirm() {
    const btn = $("#confirmBtn");
    const ok = canConfirm();
    if (ok && btn.hidden) { btn.hidden = false; }
    else if (!ok) btn.hidden = true;
  }
  function confirm() {
    if (!canConfirm()) {
      Sound.play("error");
      if (state.screen === "pieces") {
        CATS.forEach((c, i) => {
          if (c.required && state.picks[c.key] === "none") {
            const row = $$(".row")[i];
            row.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], { duration: 260 });
          }
        });
      }
      return;
    }
    Sound.play("confirm");
    if (state.screen === "select") openOverlay();
    else if (state.screen === "pieces") {
      state.fit = { type: "custom", picks: { ...state.picks } };
      go("final");
    } else if (state.screen === "presets") {
      const p = presetsFor(model())[state.presetIdx];
      state.fit = { type: "preset", preset: p, picks: { hat: p.hat || "none", top: p.top, bottom: p.bottom, shoes: p.shoes || "none" } };
      go("final");
    }
  }

  /* ---------------- TITLE ---------------- */
  function startGame() {
    Sound.enable();
    Sound.play("start");
    go("select");
  }

  /* ---------------- CHARACTER SELECT ---------------- */
  function renderCharacters() {
    const row = $("#charRow");
    row.innerHTML = "";
    D.models.forEach((m, i) => {
      const b = document.createElement("button");
      b.className = "pick-card" + (state.modelIdx === i ? " selected" : "");
      b.setAttribute("role", "option");
      b.innerHTML = `<div class="frame wobble"><img alt="${esc(m.name)}"></div>
        <span class="label">${esc(m.name)}<small>PLAYER ${String(i + 1).padStart(2, "0")}</small></span>`;
      randomWobble($(".frame", b));
      setImg($("img", b), m.headshot, placeholder({ w: 600, h: 800, title: m.name, lines: ["headshot"], hue: modelHue(i) }));
      b.addEventListener("click", () => selectCharacter(i));
      b.addEventListener("dblclick", () => confirm());
      row.appendChild(b);
    });
  }
  function selectCharacter(i) {
    if (state.modelIdx !== i) {
      if (state.modelIdx !== null) state.presetIdx = null; // presets are per-model
      state.modelIdx = i;
      Sound.play("select");
    }
    $$("#charRow .pick-card").forEach((c, j) => c.classList.toggle("selected", j === i));
    $$("#charRow .pick-card")[i].scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    updateConfirm();
  }

  /* overlay: presets or pieces */
  function openOverlay(silent) {
    state.overlayOpen = true;
    state.overlayFocus = 0;
    $("#overlayModel").textContent = model().name;
    $("#modeOverlay").hidden = false;
    focusMode(0);
    if (!silent) Sound.play("select");
    updateConfirm();
  }
  function closeOverlay(silent) {
    state.overlayOpen = false;
    $("#modeOverlay").hidden = true;
    updateConfirm();
  }
  function focusMode(i) {
    state.overlayFocus = i;
    $$(".mode-btn").forEach((b, j) => b.classList.toggle("focus", j === i));
  }
  function chooseMode(mode) {
    Sound.play("confirm");
    if (mode === "presets") state.presetIdx = null;
    go(mode);
  }

  /* ---------------- PIECES ---------------- */
  function rowItems(cat) {
    return [{ id: "none", none: true }, ...(D.pieces[cat.key] || [])];
  }
  function renderPieces() {
    $("#piecesPlayer").textContent = `PLAYER: ${model().name}`;
    const wrap = $("#pieceRows");
    wrap.innerHTML = "";
    CATS.forEach((cat, r) => {
      const row = document.createElement("div");
      row.className = "row" + (r === state.activeRow ? " active" : "");
      row.innerHTML = `
        <div class="row-label">${cat.label} <span class="row-pick"></span>${cat.required ? '<span class="row-req">REQUIRED</span>' : ""}</div>
        <div class="row-body">
          <button class="arrow left" aria-label="Previous ${cat.label}">‹</button>
          <div class="viewport"><div class="track"></div></div>
          <button class="arrow right" aria-label="Next ${cat.label}">›</button>
        </div>`;
      const track = $(".track", row);
      rowItems(cat).forEach((p, i) => {
        const b = document.createElement("button");
        b.className = "piece" + (p.none ? " none-card" : "");
        if (p.none) {
          b.innerHTML = `<div class="frame wobble"><span>${cat.required ? "PICK<br>ONE" : "NONE"}</span></div>`;
        } else {
          b.innerHTML = `<div class="frame wobble"><img alt="${esc(p.name)}"></div>`;
          setImg($("img", b), p.image, placeholder({ w: 300, h: 400, title: cat.label.slice(0, -1), lines: p.name.split(" — "), hue: 40 + r * 70 + i * 12 }));
        }
        randomWobble($(".frame", b));
        b.addEventListener("click", () => { setActiveRow(r); setPick(r, i); });
        track.appendChild(b);
      });
      $(".left", row).addEventListener("click", () => { setActiveRow(r); step(r, -1); });
      $(".right", row).addEventListener("click", () => { setActiveRow(r); step(r, 1); });
      addSwipe($(".viewport", row), (dir) => { setActiveRow(r); step(r, dir); });
      wrap.appendChild(row);
    });
    // place without animation first
    $$(".track").forEach((t) => (t.style.transition = "none"));
    CATS.forEach((_, r) => refreshRow(r));
    requestAnimationFrame(() => {
      CATS.forEach((_, r) => refreshRow(r));
      $$(".track").forEach((t) => (t.style.transition = ""));
    });
  }
  function pickIndex(r) {
    const cat = CATS[r];
    const i = rowItems(cat).findIndex((p) => p.id === state.picks[cat.key]);
    return i < 0 ? 0 : i;
  }
  function refreshRow(r) {
    const row = $$("#pieceRows .row")[r];
    if (!row) return;
    const cat = CATS[r];
    const idx = pickIndex(r);
    const track = $(".track", row), vp = $(".viewport", row);
    const items = [...track.children];
    items.forEach((el, i) => el.classList.toggle("is-pick", i === idx));
    const it = items[idx];
    const x = vp.clientWidth / 2 - (it.offsetLeft + it.offsetWidth / 2);
    track.style.transform = `translateX(${x}px)`;
    const p = pieceById(cat.key, state.picks[cat.key]);
    $(".row-pick", row).textContent = p ? p.name : (cat.required ? "" : "None");
    const req = $(".row-req", row);
    if (req) req.style.visibility = p ? "hidden" : "visible";
  }
  function setPick(r, i) {
    const cat = CATS[r];
    const items = rowItems(cat);
    i = Math.max(0, Math.min(items.length - 1, i));
    if (items[i].id === state.picks[cat.key]) return;
    state.picks[cat.key] = items[i].id;
    Sound.play("move");
    refreshRow(r);
    updateConfirm();
  }
  function step(r, dir) {
    const len = rowItems(CATS[r]).length;
    setPick(r, (pickIndex(r) + dir + len) % len); // wraps around
  }
  function setActiveRow(r) {
    if (r === state.activeRow) return;
    state.activeRow = r;
    $$("#pieceRows .row").forEach((el, j) => el.classList.toggle("active", j === r));
  }
  function addSwipe(el, onDir) {
    let x0 = null, y0 = null;
    el.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; });
    el.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) onDir(dx < 0 ? 1 : -1);
    });
    let last = 0;
    el.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 15) return;
      e.preventDefault();
      const now = Date.now();
      if (now - last < 280) return;
      last = now;
      onDir(e.deltaX > 0 ? 1 : -1);
    }, { passive: false });
  }

  /* ---------------- PRESETS ---------------- */
  function renderPresets() {
    const m = model();
    $("#presetsPlayer").textContent = `PLAYER: ${m.name}`;
    const row = $("#presetRow");
    row.innerHTML = "";
    const list = presetsFor(m);
    if (!list.length) {
      row.innerHTML = `<p style="color:var(--muted);margin:auto">No presets for ${esc(m.name)} yet.</p>`;
      return;
    }
    list.forEach((p, i) => {
      const picks = { hat: p.hat || "none", top: p.top, bottom: p.bottom, shoes: p.shoes || "none" };
      const b = document.createElement("button");
      b.className = "pick-card" + (state.presetIdx === i ? " selected" : "");
      b.setAttribute("role", "option");
      const pieceCount = CATS.filter((c) => picks[c.key] !== "none").length;
      b.innerHTML = `<div class="frame wobble"><img alt="${esc(p.name)}"></div>
        <span class="label">${esc(p.name)}<small>${pieceCount} PIECES</small></span>`;
      randomWobble($(".frame", b));
      setImg($("img", b), p.image || fitPath(m, picks), fitPlaceholder(m, picks, p.name.toUpperCase(), 900, 1600));
      b.addEventListener("click", () => selectPreset(i));
      b.addEventListener("dblclick", () => confirm());
      row.appendChild(b);
    });
  }
  function selectPreset(i) {
    if (state.presetIdx !== i) { state.presetIdx = i; Sound.play("select"); }
    $$("#presetRow .pick-card").forEach((c, j) => c.classList.toggle("selected", j === i));
    $$("#presetRow .pick-card")[i].scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    updateConfirm();
  }

  /* ---------------- FINAL ---------------- */
  function renderFinal() {
    const m = model(), f = state.fit;
    $("#finalTitle").textContent = m.name;
    $("#finalSub").textContent = f.type === "preset" ? `PRESET · ${f.preset.name.toUpperCase()}` : "CUSTOM FIT";
    const img = $("#fitImg");
    const src = f.type === "preset" && f.preset.image ? f.preset.image : fitPath(m, f.picks);
    setImg(img, src, fitPlaceholder(m, f.picks, m.name));
    // restart reveal animation
    const fig = $(".final-figure");
    fig.style.animation = "none"; void fig.offsetWidth; fig.style.animation = "";

    const ul = $("#loadout");
    ul.innerHTML = "";
    CATS.forEach((c) => {
      const p = pieceById(c.key, f.picks[c.key]);
      const li = document.createElement("li");
      const action = !p ? "" : p.url
        ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">BUY →</a>`
        : `<span class="soon">COMING SOON</span>`;
      li.innerHTML = `<span class="slot">${c.label.slice(0, -1).replace("SHOE", "SHOES")}</span>
        <span class="name">${p ? esc(p.name) : '<span style="color:var(--muted)">—</span>'}</span>${action}`;
      ul.appendChild(li);
    });
  }
  function downloadFit() {
    const img = $("#fitImg"), m = model();
    const base = fitPath(m, state.fit.picks).split("/").pop().replace(/\.[^.]+$/, "");
    const save = (href, name) => {
      const a = document.createElement("a");
      a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    };
    try {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth || 900; c.height = img.naturalHeight || 1200;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      save(c.toDataURL("image/png"), base + ".png");
    } catch (e) {
      // canvas blocked (e.g. opened from file://) — save the original photo instead
      save(img.src, base + "." + (D.fitExtension || "jpg"));
    }
    Sound.play("confirm");
  }

  /* ---------------- keyboard ---------------- */
  document.addEventListener("keydown", (e) => {
    const k = e.key;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(k)) e.preventDefault();
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (state.screen === "title") { if (!e.repeat) startGame(); return; }
    if (k === "Escape") { back(); return; }

    switch (state.screen) {
      case "select": {
        if (state.overlayOpen) {
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(k)) { focusMode(1 - state.overlayFocus); Sound.play("move"); }
          if (k === "Enter") chooseMode(state.overlayFocus === 0 ? "presets" : "pieces");
          return;
        }
        const n = D.models.length;
        if (k === "ArrowRight") selectCharacter(state.modelIdx === null ? 0 : (state.modelIdx + 1) % n);
        if (k === "ArrowLeft")  selectCharacter(state.modelIdx === null ? n - 1 : (state.modelIdx - 1 + n) % n);
        if (k === "Enter") confirm();
        break;
      }
      case "pieces": {
        if (k === "ArrowUp")    { setActiveRow((state.activeRow - 1 + CATS.length) % CATS.length); Sound.play("move"); }
        if (k === "ArrowDown")  { setActiveRow((state.activeRow + 1) % CATS.length); Sound.play("move"); }
        if (k === "ArrowLeft")  step(state.activeRow, -1);
        if (k === "ArrowRight") step(state.activeRow, 1);
        if (k === "Enter") confirm();
        $$("#pieceRows .row")[state.activeRow].scrollIntoView({ block: "nearest", behavior: "smooth" });
        break;
      }
      case "presets": {
        const n = presetsFor(model()).length;
        if (!n) break;
        if (k === "ArrowRight") selectPreset(state.presetIdx === null ? 0 : (state.presetIdx + 1) % n);
        if (k === "ArrowLeft")  selectPreset(state.presetIdx === null ? n - 1 : (state.presetIdx - 1 + n) % n);
        if (k === "Enter") confirm();
        break;
      }
    }
  });

  /* ---------------- wiring ---------------- */
  function init() {
    document.title = `${D.dropName} — ${D.subtitle}`;
    $("#dropName").textContent = D.dropName;
    $("#dropSub").textContent = D.subtitle;

    $("#screen-title").addEventListener("click", startGame);
    $("#backBtn").addEventListener("click", back);
    $("#muteBtn").addEventListener("click", (e) => { e.stopPropagation(); Sound.toggle(); Sound.play("select"); });
    $("#confirmBtn").addEventListener("click", confirm);
    $$(".mode-btn").forEach((b, i) => {
      b.addEventListener("mouseenter", () => focusMode(i));
      b.addEventListener("click", () => chooseMode(b.dataset.mode));
    });
    $("#modeOverlay").addEventListener("click", (e) => { if (e.target.id === "modeOverlay") back(); });

    $("#editFitBtn").addEventListener("click", () => {
      state.picks = { ...state.fit.picks };   // load the current fit into the builder
      state.history = ["title", "select"];
      Sound.play("select");
      show("pieces");
    });
    $("#changeCharBtn").addEventListener("click", () => {
      state.history = ["title"];
      Sound.play("back");
      show("select");
    });
    $("#playAgainBtn").addEventListener("click", () => {
      Object.assign(state, {
        history: [], modelIdx: null, presetIdx: null, fit: null, activeRow: 0,
        picks: { hat: "none", top: "none", bottom: "none", shoes: "none" },
      });
      Sound.play("start");
      show("title");
    });
    $("#downloadBtn").addEventListener("click", downloadFit);

    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (state.screen === "pieces") CATS.forEach((_, r) => refreshRow(r)); }, 80);
    });

    updateMuteLabel();
    show("title");
  }
  init();
})();
