export function liveWallpaper() {
  const video = document.createElement('video');
  video.id = 'live-coast';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'none';
  video.setAttribute('aria-hidden', 'true');
  document.body.prepend(video);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = true;
  try { enabled = localStorage.getItem('studio-live-wallpaper') !== 'off'; } catch {}
  let visible = true;
  let deviceActive = parent === window;
  function sync() {
    const active = enabled && visible && deviceActive && !motion.matches && !document.hidden && !document.body.classList.contains('mac-powered-off')
      && document.body.dataset.wallpaper === 'bridge';
    if (!active) {
      video.pause();
      video.hidden = true;
      return;
    }
    if (!video.src) video.src = './golden-gate-live.mp4';
    video.hidden = false;
    video.play().catch(() => { if (video.paused) video.hidden = true; });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); })
      .observe(document.documentElement);
  }
  motion.addEventListener('change', sync);
  window.addEventListener('message', event => {
    if(event.source!==parent || event.origin!==location.origin || event.data?.type!=='room-screen-activity')return;
    deviceActive=event.data.active===true;sync();
  });
  document.addEventListener('visibilitychange', sync);
  return {
    sync,
    menuItem() {
      if (document.body.dataset.wallpaper !== 'bridge' || motion.matches) return [];
      return [[enabled ? 'Pause live wallpaper' : 'Play live wallpaper', () => {
        enabled = !enabled;
        try { localStorage.setItem('studio-live-wallpaper', enabled ? 'on' : 'off'); } catch {}
        sync();
      }]];
    }
  };
}
