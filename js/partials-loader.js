window.PartialsLoader = {
  async loadAll() {
    const slots = Array.from(document.querySelectorAll("[data-partial]"));
    await Promise.all(
      slots.map(async (slot) => {
        const path = slot.getAttribute("data-partial");
        try {
          const res = await fetch(path);
          if (!res.ok) throw new Error("HTTP " + res.status);
          slot.innerHTML = await res.text();
        } catch (err) {
          slot.innerHTML =
            '<div class="p-4 m-3 rounded-xl bg-slateCard border border-gold/40 text-xs text-goldLight">' +
            "Partial gagal dimuat (" + path + "). Jalankan melalui web server / GitHub Pages agar fetch() bekerja." +
            "</div>";
        }
      })
    );
  }
};
