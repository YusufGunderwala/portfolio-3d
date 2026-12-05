let zone;
export function setLocalZone(value) {
  if (value === zone) return;
  if (value) {
    try { new Intl.DateTimeFormat(undefined, {timeZone:value}); } catch { return; }
  }
  zone = value;
  window.dispatchEvent(new Event('studio-time-change'));
}
export function localFormat(instant, options) {
  return instant.toLocaleString(undefined, {...options, timeZone: zone});
}
// A calendar-only Date avoids doing month arithmetic in the forecast's time zone.
export function localDay(instant = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: zone, calendar:'gregory', year:'numeric', month:'numeric', day:'numeric'
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return new Date(+values.year, +values.month - 1, +values.day, 12);
}
let timer;
function notify() {
  clearTimeout(timer);
  window.dispatchEvent(new Event('studio-time-change'));
  if (!document.hidden) timer = setTimeout(notify, 60000 - Date.now() % 60000 + 15);
}
document.addEventListener('visibilitychange', notify);
notify();
