(function () {
  const cornerSvgMarkup = `
    <svg viewBox="0 0 32 32" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 30V12C2 6.477 6.477 2 12 2H30" stroke="#D4AF37" stroke-width="2" />
      <path d="M6 26V14C6 9.582 9.582 6 14 6H26" stroke="#F6EFE0" stroke-width="1.2" stroke-dasharray="2 2" />
      <polygon points="10,4 16,10 10,16 4,10" fill="#9E3B24" stroke="#F3E5AB" stroke-width="1.2" />
      <circle cx="10" cy="10" r="2.2" fill="#F3E5AB" />
    </svg>
  `;

  document.querySelectorAll('[data-motif="corner"]').forEach((el) => {
    el.innerHTML = cornerSvgMarkup;
  });
})();
