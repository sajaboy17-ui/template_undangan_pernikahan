window.AudioManager = (function () {
  let audioCtx = null;
  let synthTimer = null;
  let isPlaying = false;
  let objectUrlCache = null;

  const presets = {
    romantic: {
      title: "Melodi Romantis Akustik",
      notes: [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66]
    },
    piano: {
      title: "Piano Klasik Lembut",
      notes: [220.0, 277.18, 329.63, 440.0, 329.63, 277.18, 246.94, 329.63]
    },
    harp: {
      title: "Harpa & Senar Hangat",
      notes: [293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 293.66]
    }
  };

  function getAudioEl() {
    return document.getElementById("bg-music");
  }

  function stopSynth() {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
  }

  function startSynth(presetKey, volume) {
    stopSynth();
    const preset = presets[presetKey] || presets.romantic;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    let step = 0;
    const playStep = () => {
      if (!isPlaying || !audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = presetKey === "piano" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(preset.notes[step % preset.notes.length], now);

      const peak = Math.max(0.005, Math.min(0.14, volume * 0.14));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
      step++;
    };

    playStep();
    synthTimer = setInterval(playStep, 900);
  }

  function applyAudioState(audioState, autoPlay) {
    const audioEl = getAudioEl();
    const vol = typeof audioState.volume === "number" ? audioState.volume : 0.65;
    if (audioEl) audioEl.volume = vol;

    stopSynth();
    if (audioEl) {
      audioEl.pause();
      audioEl.removeAttribute("src");
    }

    if (audioState.mode === "url" && audioState.url) {
      if (audioEl) {
        audioEl.src = audioState.url;
        if (autoPlay || isPlaying) {
          audioEl.play().then(() => {
            isPlaying = true;
            updateUI(audioState, true);
          }).catch(() => {
            isPlaying = false;
            updateUI(audioState, false);
          });
          return;
        }
      }
      updateUI(audioState, false);
      return;
    }

    if (audioState.mode === "local") {
      const srcToUse = objectUrlCache || audioState.localDataUrl;
      if (srcToUse && audioEl) {
        audioEl.src = srcToUse;
        if (autoPlay || isPlaying) {
          audioEl.play().then(() => {
            isPlaying = true;
            updateUI(audioState, true);
          }).catch(() => {
            isPlaying = false;
            updateUI(audioState, false);
          });
          return;
        }
      }
      updateUI(audioState, false);
      return;
    }

    // Preset synth fallback
    if (autoPlay || isPlaying) {
      isPlaying = true;
      startSynth(audioState.presetKey || "romantic", vol);
      updateUI(audioState, true);
    } else {
      isPlaying = false;
      updateUI(audioState, false);
    }
  }

  function togglePlay(audioState) {
    const audioEl = getAudioEl();
    const vol = typeof audioState.volume === "number" ? audioState.volume : 0.65;

    if (isPlaying) {
      isPlaying = false;
      stopSynth();
      if (audioEl) audioEl.pause();
      updateUI(audioState, false);
      return false;
    } else {
      isPlaying = true;
      if ((audioState.mode === "url" && audioState.url) || (audioState.mode === "local" && (objectUrlCache || audioState.localDataUrl))) {
        if (audioEl) {
          audioEl.volume = vol;
          audioEl.play().catch(() => {});
        }
      } else {
        startSynth(audioState.presetKey || "romantic", vol);
      }
      updateUI(audioState, true);
      return true;
    }
  }

  function setLocalObjectUrl(file, audioState, onEncodedCallback) {
    if (objectUrlCache) {
      URL.revokeObjectURL(objectUrlCache);
    }
    objectUrlCache = URL.createObjectURL(file);
    audioState.mode = "local";
    audioState.title = file.name;
    audioState.localFileName = file.name;

    isPlaying = true;
    applyAudioState(audioState, true);

    const reader = new FileReader();
    reader.onload = function (ev) {
      if (typeof ev.target.result === "string" && ev.target.result.length < 3800000) {
        audioState.localDataUrl = ev.target.result;
      }
      if (typeof onEncodedCallback === "function") onEncodedCallback();
    };
    reader.readAsDataURL(file);
  }

  function updateUI(audioState, playing) {
    const titleEl = document.getElementById("bgm-active-title");
    const statusEl = document.getElementById("bgm-active-status");
    const toggleBtn = document.getElementById("btn-audio-toggle");
    const localNameEl = document.getElementById("bgm-local-filename");

    if (titleEl) titleEl.textContent = audioState.title || "Melodi Romantis Akustik";
    if (statusEl) statusEl.textContent = playing ? "Sedang diputar" : "Dijeda / Siap diputar";
    if (toggleBtn) toggleBtn.classList.toggle("ring-2", playing);
    if (localNameEl && audioState.localFileName) {
      localNameEl.textContent = "File terpilih: " + audioState.localFileName;
    }
  }

  return {
    applyAudioState,
    togglePlay,
    setLocalObjectUrl,
    presets
  };
})();
