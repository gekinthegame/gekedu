(() => {
  const btn = document.getElementById('printSheetBtn');
  if (btn) btn.addEventListener('click', () => window.print());
})();
