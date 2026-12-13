(async function () {
  const cfg = window.WEDDING_CONFIG;
  let state = loadState();
  let isAdmin = false;
  let activePhotoKey = null;

  await window.PartialsLoader.loadAll();

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(cfg.defaults));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return Object.assign(cloneDefaults(), parsed, {
        texts: Object.assign({}, cfg.defaults.texts, parsed.texts || {}),
        photos: Object.assign({}, cfg.defaults.photos, parsed.photos || {}),
        textStyles: Object.assign({}, cfg.defaults.textStyles, parsed.textStyles || {}),
        frames: Object.assign({}, cfg.defaults.frames, parsed.frames || {}),
        audio: Object.assign({}, cfg.defaults.audio, parsed.audio || {})
      });
    } catch (_) {
      return cloneDefaults();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(cfg.storageKey, JSON.stringify(state));
    } catch (_) {
      // Ignore quota exceeded on large local audio data URLs
    }
    window.Renderer.applyAll(state, isAdmin);
  }

  function showToast(msg) {
    const bar = document.getElementById("toast-bar");
    if (!bar) return;
    bar.textContent = msg;
    bar.classList.remove("opacity-0", "pointer-events-none");
    bar.classList.add("opacity-100");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      bar.classList.remove("opacity-100");
      bar.classList.add("opacity-0", "pointer-events-none");
    }, 2200);
  }

  // Guest name from URL ?to=
  const params = new URLSearchParams(window.location.search);
  const toParam = params.get("to");
  if (toParam && toParam.trim()) {
    state.texts.cover_guest_name = toParam.trim();
  }

  window.Renderer.applyAll(state, isAdmin);
  window.AudioManager.applyAudioState(state.audio, false);
  window.AdminEditor.init(() => state, saveState);

  // Open Invitation Button
  document.getElementById("btn-open-invitation")?.addEventListener("click", () => {
    const cover = document.getElementById("cover-page");
    const main = document.getElementById("invitation-main");
    const nav = document.getElementById("floating-nav");
    cover?.classList.add("opacity-0", "pointer-events-none");
    setTimeout(() => {
      cover?.classList.add("hidden");
      main?.classList.remove("hidden");
      nav?.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 450);
    window.AudioManager.applyAudioState(state.audio, true);
  });

  // Auto-highlight floating nav on scroll
  const sections = Array.from(document.querySelectorAll("main section[id^='frame-']"));
  const navPills = Array.from(document.querySelectorAll("#floating-nav .nav-pill"));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navPills.forEach((pill) => {
            pill.classList.toggle("is-active", pill.getAttribute("data-nav-target") === id);
          });
        }
      });
    },
    { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
  );
  sections.forEach((sec) => observer.observe(sec));

  // Countdown Timer (12 Dec 2026)
  function updateCountdown() {
    const target = new Date(cfg.weddingDateISO).getTime();
    const now = Date.now();
    const diff = Math.max(0, target - now);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(v).padStart(2, "0");
    };
    setVal("cd-days", days);
    setVal("cd-hours", hours);
    setVal("cd-mins", mins);
    setVal("cd-secs", secs);
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // Copy BRI Account
  document.getElementById("btn-copy-bri")?.addEventListener("click", () => {
    const num = (state.texts.bri_number || "").trim();
    if (!num) return;
    navigator.clipboard?.writeText(num).catch(() => {});
    showToast("Nomor rekening BRI disalin: " + num);
  });

  // Wish Form Submit (no attendance field)
  document.getElementById("wish-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("wish-name");
    const msgInput = document.getElementById("wish-message");
    const name = nameInput?.value.trim();
    const message = msgInput?.value.trim();
    if (!name || !message) return;

    const today = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    state.wishes = state.wishes || [];
    state.wishes.unshift({ name, message, time: today });
    saveState();
    nameInput.value = "";
    msgInput.value = "";
    showToast("Ucapan & doa restu berhasil dikirim");
  });

  // Audio Toggle Button
  document.getElementById("btn-audio-toggle")?.addEventListener("click", () => {
    const playing = window.AudioManager.togglePlay(state.audio);
    showToast(playing ? "Musik latar diputar" : "Musik latar dijeda");
  });

  // Photo Replacement in Admin Mode
  const photoInput = document.getElementById("photo-file-input");
  document.addEventListener("click", (e) => {
    if (!isAdmin) return;
    const photoEl = e.target.closest("[data-photo]") || e.target.closest(".photo-edit-overlay");
    if (!photoEl) return;
    const container = photoEl.closest("[data-photo]") ? photoEl : photoEl.parentElement.querySelector("[data-photo]");
    if (!container) return;
    activePhotoKey = container.getAttribute("data-photo");
    photoInput.value = "";
    photoInput.click();
  });

  photoInput?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !activePhotoKey) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target.result === "string") {
        state.photos[activePhotoKey] = ev.target.result;
        saveState();
        showToast("Foto berhasil diperbarui");
      }
    };
    reader.readAsDataURL(file);
  });

  // Admin Login & Toolbar
  const loginModal = document.getElementById("admin-login-modal");
  const topBar = document.getElementById("admin-top-bar");

  function enableAdminMode() {
    isAdmin = true;
    document.body.classList.add("is-admin-editing");
    topBar?.classList.remove("hidden");
    loginModal?.classList.add("hidden");
    window.Renderer.applyAll(state, isAdmin);
    showToast("Mode Admin aktif");
  }

  function disableAdminMode() {
    isAdmin = false;
    document.body.classList.remove("is-admin-editing");
    topBar?.classList.add("hidden");
    window.AdminEditor.clearAdminSelection();
    window.Renderer.applyAll(state, isAdmin);
    showToast("Keluar dari Mode Admin");
  }

  document.getElementById("btn-admin-lock")?.addEventListener("click", () => {
    if (isAdmin) {
      disableAdminMode();
    } else {
      document.getElementById("admin-pass-input").value = "";
      document.getElementById("admin-login-error")?.classList.add("hidden");
      loginModal?.classList.remove("hidden");
    }
  });

  document.getElementById("btn-close-login")?.addEventListener("click", () => {
    loginModal?.classList.add("hidden");
  });

  document.getElementById("admin-login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("admin-pass-input")?.value || "";
    if (pass === cfg.adminPass) {
      enableAdminMode();
    } else {
      document.getElementById("admin-login-error")?.classList.remove("hidden");
    }
  });

  document.getElementById("btn-exit-admin")?.addEventListener("click", disableAdminMode);

  // Auto-open admin if ?edit=yusman1212
  if (params.get("edit") === cfg.adminPass) {
    setTimeout(() => {
      document.getElementById("cover-page")?.classList.add("hidden");
      document.getElementById("invitation-main")?.classList.remove("hidden");
      document.getElementById("floating-nav")?.classList.remove("hidden");
      enableAdminMode();
    }, 150);
  }

  // Backsound Music Modal Controls
  const bgmModal = document.getElementById("bgm-modal");
  document.getElementById("btn-open-bgm-modal")?.addEventListener("click", () => {
    document.getElementById("bgm-url-input").value = state.audio.url || "";
    const volPct = Math.round((state.audio.volume ?? 0.65) * 100);
    document.getElementById("bgm-volume-slider").value = volPct;
    document.getElementById("bgm-volume-label").textContent = volPct + "%";
    bgmModal?.classList.remove("hidden");
  });
  document.getElementById("btn-close-bgm")?.addEventListener("click", () => bgmModal?.classList.add("hidden"));
  document.getElementById("btn-done-bgm")?.addEventListener("click", () => bgmModal?.classList.add("hidden"));

  document.querySelectorAll(".bgm-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-preset");
      const pr = window.AudioManager.presets[key];
      state.audio.mode = "preset";
      state.audio.presetKey = key;
      state.audio.title = pr ? pr.title : "Melodi Bawaan";
      saveState();
      window.AudioManager.applyAudioState(state.audio, true);
      showToast("Backsound aktif: " + state.audio.title);
    });
  });

  const localAudioInput = document.getElementById("bgm-local-file-input");
  document.getElementById("btn-trigger-local-audio")?.addEventListener("click", () => {
    localAudioInput.value = "";
    localAudioInput.click();
  });

  localAudioInput?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    window.AudioManager.setLocalObjectUrl(file, state.audio, () => {
      saveState();
    });
    showToast("Audio lokal dimuat: " + file.name);
  });

  document.getElementById("btn-apply-bgm-url")?.addEventListener("click", () => {
    const url = (document.getElementById("bgm-url-input")?.value || "").trim();
    if (!url) return;
    state.audio.mode = "url";
    state.audio.url = url;
    state.audio.title = "Audio Tautan Eksternal";
    saveState();
    window.AudioManager.applyAudioState(state.audio, true);
    showToast("Tautan musik diaktifkan");
  });

  document.getElementById("bgm-volume-slider")?.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    state.audio.volume = pct / 100;
    document.getElementById("bgm-volume-label").textContent = pct + "%";
    const audioEl = document.getElementById("bg-music");
    if (audioEl) audioEl.volume = state.audio.volume;
    saveState();
  });

  document.getElementById("btn-preview-bgm")?.addEventListener("click", () => {
    window.AudioManager.togglePlay(state.audio);
  });

  // Reset All
  document.getElementById("btn-reset-all")?.addEventListener("click", () => {
    if (!confirm("Kembalikan semua teks, foto, tata letak, dan musik ke setelan awal v1.0?")) return;
    localStorage.removeItem(cfg.storageKey);
    state = cloneDefaults();
    window.Renderer.applyAll(state, isAdmin);
    window.AudioManager.applyAudioState(state.audio, false);
    showToast("Seluruh pengaturan direset");
  });

  // Export Standalone index.html
  document.getElementById("btn-export-html")?.addEventListener("click", () => {
    const embeddedScript = "<script>window.__EXPORTED_STATE__ = " + JSON.stringify(state) + ";<\/script>";
    const htmlDoc = "<!DOCTYPE html>\n" + document.documentElement.outerHTML.replace("</body>", embeddedScript + "\n</body>");
    const blob = new Blob([htmlDoc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
    showToast("File index.html berhasil diekspor");
  });
})();
