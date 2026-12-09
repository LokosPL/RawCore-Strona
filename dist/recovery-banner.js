{
  const banner = document.getElementById('recovery-banner');
  const countdown = banner?.querySelector('time');
  const end = Number(banner?.dataset.recoveryEnd);
  if (countdown && Number.isSafeInteger(end)) {
    let timer;
    const update = () => {
      const seconds = Math.ceil((end - Date.now()) / 1000);
      if (seconds <= 0) {
        clearInterval(timer);
        banner.remove();
        return;
      }
      const minutes = Math.floor(seconds / 60);
      countdown.textContent = `Zostało ${minutes} min ${String(seconds % 60).padStart(2, '0')} s`;
    };
    timer = setInterval(update, 1000);
    update();
  }
}
