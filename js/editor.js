window.AdminEditor = (function () {
  let activeFrameId = null;
  let activeTextKey = null;
  let resizeHandleEl = null;
  let saveCallback = null;

  function init(getStateFn, onSaveFn) {
    saveCallback = onSaveFn;

    // 1. Frame corner trigger ONLY (non-sensitive frame editing)
    document.addEventListener("click", (e) => {
      if (!document.body.classList.contains("is-admin-editing")) return;

      const trigger = e.target.closest("[data-frame-trigger]");
      if (trigger) {
        e.stopPropagation();
        const frameId = trigger.getAttribute("data-frame-trigger");
        selectFrame(frameId, getStateFn);
      }
    });

    // 2. Text selection OR text element double/selection open popover
    document.addEventListener("mouseup", () => {
      if (!document.body.classList.contains("is-admin-editing")) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      const anchorNode = sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
      const editable = anchorNode ? anchorNode.closest("[data-editable]") : null;
      if (editable) {
        openTextPopover(editable.getAttribute("data-editable"), getStateFn);
      }
    });

    // Save edited text on blur
    document.addEventListener(
      "blur",
      (e) => {
        if (!document.body.classList.contains("is-admin-editing")) return;
        const editable = e.target.closest("[data-editable]");
        if (editable) {
          const key = editable.getAttribute("data-editable");
          const state = getStateFn();
          state.texts[key] = editable.textContent.trim();
          saveCallback();
        }
      },
      true
    );

    // Text style popover controls
    document.getElementById("btn-close-text-pop")?.addEventListener("click", () => {
      document.getElementById("text-style-popover")?.classList.add("hidden");
    });

    document.getElementById("edit-font-family")?.addEventListener("change", (e) => {
      updateActiveTextStyle(getStateFn, (st) => (st.fontFamily = e.target.value));
    });
    document.getElementById("edit-font-size")?.addEventListener("input", (e) => {
      updateActiveTextStyle(getStateFn, (st) => (st.fontSize = e.target.value ? Number(e.target.value) : ""));
    });
    document.getElementById("edit-text-color")?.addEventListener("input", (e) => {
      updateActiveTextStyle(getStateFn, (st) => (st.color = e.target.value));
    });
    ["rgb-r", "rgb-g", "rgb-b"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        const r = Number(document.getElementById("rgb-r").value);
        const g = Number(document.getElementById("rgb-g").value);
        const b = Number(document.getElementById("rgb-b").value);
        updateActiveTextStyle(getStateFn, (st) => {
          if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
            st.r = r;
            st.g = g;
            st.b = b;
          }
        });
      });
    });
    document.getElementById("btn-toggle-bold")?.addEventListener("click", () => {
      updateActiveTextStyle(getStateFn, (st) => (st.bold = !st.bold));
    });
    document.getElementById("btn-toggle-italic")?.addEventListener("click", () => {
      updateActiveTextStyle(getStateFn, (st) => (st.italic = !st.italic));
    });
    document.getElementById("btn-clear-text-style")?.addEventListener("click", () => {
      if (!activeTextKey) return;
      const state = getStateFn();
      delete state.textStyles[activeTextKey];
      saveCallback();
      openTextPopover(activeTextKey, getStateFn);
    });

    // Frame inspector inputs
    document.getElementById("btn-close-frame-pop")?.addEventListener("click", () => {
      document.getElementById("frame-inspector-popover")?.classList.add("hidden");
    });

    ["frame-pos-x", "frame-pos-y", "frame-width-px", "frame-height-px"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        if (!activeFrameId) return;
        const state = getStateFn();
        if (!state.frames[activeFrameId]) state.frames[activeFrameId] = {};
        state.frames[activeFrameId].x = Number(document.getElementById("frame-pos-x").value || 0);
        state.frames[activeFrameId].y = Number(document.getElementById("frame-pos-y").value || 0);
        const w = Number(document.getElementById("frame-width-px").value);
        const h = Number(document.getElementById("frame-height-px").value);
        if (w > 0) state.frames[activeFrameId].width = w;
        if (h > 0) state.frames[activeFrameId].height = h;
        saveCallback();
      });
    });

    document.getElementById("btn-reset-single-frame")?.addEventListener("click", () => {
      if (!activeFrameId) return;
      const state = getStateFn();
      delete state.frames[activeFrameId];
      const el = document.querySelector('[data-frame="' + activeFrameId + '"]');
      if (el) {
        el.style.transform = "";
        el.style.width = "";
        el.style.height = "";
      }
      selectFrame(activeFrameId, getStateFn);
      saveCallback();
    });
  }

  function selectFrame(frameId, getStateFn) {
    document.querySelectorAll("[data-frame]").forEach((el) => el.classList.remove("is-frame-selected"));
    if (resizeHandleEl && resizeHandleEl.parentNode) {
      resizeHandleEl.parentNode.removeChild(resizeHandleEl);
      resizeHandleEl = null;
    }

    activeFrameId = frameId;
    const frameEl = document.querySelector('[data-frame="' + frameId + '"]');
    if (!frameEl) return;

    frameEl.classList.add("is-frame-selected");

    // Excel-style "+" corner resize handle
    resizeHandleEl = document.createElement("button");
    resizeHandleEl.type = "button";
    resizeHandleEl.className = "excel-plus-resize-handle";
    resizeHandleEl.title = "Tarik (+) untuk mengubah ukuran frame";
    resizeHandleEl.textContent = "+";
    frameEl.appendChild(resizeHandleEl);

    resizeHandleEl.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const startX = ev.clientX;
      const startY = ev.clientY;
      const rect = frameEl.getBoundingClientRect();
      const startW = rect.width;
      const startH = rect.height;

      const onMove = (mv) => {
        const nextW = Math.max(160, Math.round(startW + (mv.clientX - startX)));
        const nextH = Math.max(90, Math.round(startH + (mv.clientY - startY)));
        frameEl.style.width = nextW + "px";
        frameEl.style.height = nextH + "px";
        document.getElementById("frame-width-px").value = nextW;
        document.getElementById("frame-height-px").value = nextH;
      };

      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        const state = getStateFn();
        if (!state.frames[frameId]) state.frames[frameId] = {};
        state.frames[frameId].width = parseInt(frameEl.style.width, 10) || undefined;
        state.frames[frameId].height = parseInt(frameEl.style.height, 10) || undefined;
        saveCallback();
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });

    const fr = (getStateFn().frames && getStateFn().frames[frameId]) || {};
    document.getElementById("frame-inspector-title").textContent = "Frame: " + frameId;
    document.getElementById("frame-pos-x").value = fr.x || 0;
    document.getElementById("frame-pos-y").value = fr.y || 0;
    document.getElementById("frame-width-px").value = fr.width || Math.round(frameEl.getBoundingClientRect().width);
    document.getElementById("frame-height-px").value = fr.height || Math.round(frameEl.getBoundingClientRect().height);
    document.getElementById("frame-inspector-popover")?.classList.remove("hidden");
  }

  function openTextPopover(textKey, getStateFn) {
    activeTextKey = textKey;
    const state = getStateFn();
    const st = state.textStyles[textKey] || {};
    document.getElementById("edit-font-family").value = st.fontFamily || "";
    document.getElementById("edit-font-size").value = st.fontSize || "";
    document.getElementById("edit-text-color").value = st.color || "#F8F9FA";
    document.getElementById("rgb-r").value = typeof st.r === "number" ? st.r : "";
    document.getElementById("rgb-g").value = typeof st.g === "number" ? st.g : "";
    document.getElementById("rgb-b").value = typeof st.b === "number" ? st.b : "";
    document.getElementById("text-style-popover")?.classList.remove("hidden");
  }

  function updateActiveTextStyle(getStateFn, mutator) {
    if (!activeTextKey) return;
    const state = getStateFn();
    if (!state.textStyles[activeTextKey]) state.textStyles[activeTextKey] = {};
    mutator(state.textStyles[activeTextKey]);
    saveCallback();
  }

  function clearAdminSelection() {
    activeFrameId = null;
    activeTextKey = null;
    document.querySelectorAll("[data-frame]").forEach((el) => el.classList.remove("is-frame-selected"));
    if (resizeHandleEl && resizeHandleEl.parentNode) {
      resizeHandleEl.parentNode.removeChild(resizeHandleEl);
      resizeHandleEl = null;
    }
    document.getElementById("text-style-popover")?.classList.add("hidden");
    document.getElementById("frame-inspector-popover")?.classList.add("hidden");
  }

  return { init, clearAdminSelection };
})();
