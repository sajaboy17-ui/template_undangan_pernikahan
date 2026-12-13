window.Renderer = (function () {
  function applyAll(state, isAdmin) {
    // 1. Texts
    document.querySelectorAll("[data-editable]").forEach((el) => {
      const key = el.getAttribute("data-editable");
      if (state.texts && Object.prototype.hasOwnProperty.call(state.texts, key)) {
        el.textContent = state.texts[key];
      }
      el.setAttribute("contenteditable", isAdmin ? "true" : "false");
    });

    // 2. Photos
    document.querySelectorAll("[data-photo]").forEach((img) => {
      const key = img.getAttribute("data-photo");
      if (state.photos && state.photos[key]) {
        img.src = state.photos[key];
      }
    });

    // 3. Text Styles & RGB
    if (state.textStyles) {
      Object.entries(state.textStyles).forEach(([key, st]) => {
        const el = document.querySelector('[data-editable="' + key + '"]');
        if (!el || !st) return;
        el.style.fontFamily = st.fontFamily || "";
        el.style.fontSize = st.fontSize ? st.fontSize + "px" : "";
        el.style.color = st.color || "";
        el.style.fontWeight = st.bold ? "700" : "";
        el.style.fontStyle = st.italic ? "italic" : "";
        if (typeof st.r === "number" && typeof st.g === "number" && typeof st.b === "number") {
          el.style.backgroundColor = "rgba(" + st.r + ", " + st.g + ", " + st.b + ", 0.75)";
        } else {
          el.style.backgroundColor = "";
        }
      });
    }

    // 4. Frames Position & Size
    if (state.frames) {
      Object.entries(state.frames).forEach(([frameId, fr]) => {
        const el = document.querySelector('[data-frame="' + frameId + '"]');
        if (!el || !fr) return;
        const tx = fr.x || 0;
        const ty = fr.y || 0;
        el.style.transform = tx || ty ? "translate(" + tx + "px, " + ty + "px)" : "";
        el.style.width = fr.width ? fr.width + "px" : "";
        el.style.height = fr.height ? fr.height + "px" : "";
      });
    }

    // 5. Wishes
    renderWishes(state.wishes || []);
  }

  function renderWishes(wishes) {
    const listEl = document.getElementById("wishes-list");
    if (!listEl) return;
    if (!wishes.length) {
      listEl.innerHTML = '<p class="text-center text-xs text-creamWhite/60 py-4">Belum ada ucapan. Jadilah yang pertama mengirimkan doa restu.</p>';
      return;
    }
    listEl.innerHTML = wishes
      .map(
        (w) =>
          '<div class="rounded-xl bg-slateCard/70 border border-gold/20 p-3.5">' +
          '<div class="flex items-center justify-between gap-2 mb-1">' +
          '<span class="font-semibold text-xs sm:text-sm text-goldLight">' + escapeHtml(w.name) + "</span>" +
          '<span class="text-[10px] text-creamWhite/50">' + escapeHtml(w.time || "") + "</span>" +
          "</div>" +
          '<p class="text-xs text-creamWhite/85 leading-relaxed">' + escapeHtml(w.message) + "</p>" +
          "</div>"
      )
      .join("");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return { applyAll, renderWishes };
})();
