import {setLocalZone} from './local-time.js';
import { clearWeatherLocation, initialWeatherLocation, requestWeatherLocation } from '../weather-location.js';

async function json(url, params) {
  const response = await fetch(url + '?' + new URLSearchParams(params), {signal:AbortSignal.timeout(12000), referrerPolicy:"no-referrer"});
  if (!response.ok) throw new Error('Service unavailable');
  return response.json();
}

export async function searchCities(name) {
  const data = await json('https://geocoding-api.open-meteo.com/v1/search', {
    name, count: 5, language: navigator.language.split('-')[0],
  });
  return data.results || [];
}

function condition(code) {
  if (code <= 3) return ['Clear sky','Mostly clear','Partly cloudy','Overcast'][code];
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorms';
}

export function mountWeather(tile) {
  const dialog = document.createElement('dialog');
  dialog.className = 'weather-sheet';
  dialog.setAttribute('aria-labelledby', 'weather-title');
  dialog.innerHTML = `
    <header class="weather-header">
      <h2 id="weather-title">Weather</h2>
      <form method="dialog"><button aria-label="Close weather">×</button></form>
    </header>
    <section class="weather-current" aria-label="Current conditions">
      <div><h3>Local weather</h3><p class="weather-condition">Choose a location</p></div>
      <strong class="weather-temperature">—</strong>
      <small class="weather-range"></small>
    </section>
    <form class="city-search">
      <input type="search" required placeholder="Search for a city" aria-label="City name">
      <button>Search</button>
    </form>
    <div class="city-results"></div>
    <div class="weather-actions">
      <button class="locate" type="button">Use my location</button>
      <label>Units <select><option>°C</option><option>°F</option></select></label>
    </div>
    <p role="status"></p>
    <footer class="weather-footer">
      <button class="refresh" type="button">Refresh</button>
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo ↗</a>
    </footer>
    <p class="weather-privacy">The forecast uses your approximate location or the city you choose.</p>`;
  document.body.append(dialog);
  const units = dialog.querySelector('select');
  try { if (JSON.parse(localStorage.getItem('studio-weather-unit')) === '°F') units.value = '°F'; } catch {}
  const results = dialog.querySelector('.city-results');
  const status = dialog.querySelector('[role=status]');
  const locate = dialog.querySelector('.locate');
  const refresh = dialog.querySelector('.refresh');
  const current = dialog.querySelector('.weather-current');
  let place = null, reading = null, message = '', summary = 'Choose location';
  let request = 0, searchId = 0, fromDevice = false;
  const projected = parent !== window && new URLSearchParams(location.search).get('workspace') !== 'compact';
  let active = !projected, initialLocationStarted = false;
  function render() {
    const [name, temperature, description, range] = tile.children;
    const temp = n => Math.round(units.value === '°F' ? n * 9 / 5 + 32 : n) + '°';
    name.textContent = place?.name || 'Local weather';
    temperature.textContent = reading ? temp(reading.temp) : '—';
    description.textContent = reading ? condition(reading.code) : summary;
    range.textContent = reading ? 'H ' + temp(reading.high) + '  L ' + temp(reading.low) : '';
    status.textContent = message || (reading ? name.textContent + ' · ' + description.textContent + ' · ' + temp(reading.temp) : 'Use your location or search for your city.');
    current.querySelector('h3').textContent = name.textContent;
    current.querySelector('.weather-temperature').textContent = temperature.textContent;
    current.querySelector('.weather-condition').textContent = description.textContent;
    current.querySelector('.weather-range').textContent = range.textContent;
    refresh.disabled = !place;
  }
  async function forecast(id) {
    const {latitude, longitude} = place;
    try {
      const data = await json('https://api.open-meteo.com/v1/forecast', {
        latitude, longitude, timezone:'auto', current:'temperature_2m,weather_code',
        daily:'temperature_2m_max,temperature_2m_min',forecast_days:'1'
      });
      if (id !== request) return;
      const next = {temp:data.current.temperature_2m,code:data.current.weather_code,
        high:data.daily.temperature_2m_max[0],low:data.daily.temperature_2m_min[0]};
      if (!Object.values(next).every(Number.isFinite)) throw new Error();
      reading = next;
      setLocalZone(data.timezone);
      message = '';
    } catch {
      if (id !== request) return;
      summary = 'Forecast unavailable';
      message = reading ? 'Showing the last forecast. Refresh to try again.' : 'Weather is unavailable. Refresh to try again.';
    }
    render();
  }
  function usePlace(next, device) {
    ++searchId;
    results.replaceChildren();
    fromDevice = device;
    place = next;
    reading = null;
    summary = 'Updating…';
    message = 'Getting the local forecast…';
    setLocalZone(next.timezone);
    const id = ++request;
    locate.disabled = false;
    render();

    forecast(id);
  }
  async function findMe(initial = false) {
    if (!navigator.geolocation) { message = 'Location is unavailable here. Search for your city.'; render(); return; }
    const id = ++request;
    locate.disabled = true;
    message = 'Finding your location…';
    render();
    let result;
    try {
      result = await (initial ? initialWeatherLocation() : requestWeatherLocation());
    } catch { result = { code: 0 }; }
    if (id !== request) return;
    if (result.place) { usePlace(result.place, true); return; }
    locate.disabled = false;
    if (fromDevice) { place = null; reading = null; fromDevice = false; setLocalZone(undefined); summary = 'Choose location'; }
    message = result.code === 1 ? 'Location access is off. Search for your city below.' : 'Couldn’t locate this device. Retry or search for your city.';
    render();
  }
  locate.onclick = () => findMe();
  tile.onclick = () => dialog.showModal();
  units.onchange = () => {
    try { localStorage.setItem('studio-weather-unit', JSON.stringify(units.value)); } catch {}
    render();
  };
  refresh.onclick = () => { if (place && !locate.disabled) void forecast(++request); };
  dialog.querySelector('.city-search').onsubmit = async event => {
    event.preventDefault();
    const term = dialog.querySelector('input').value.trim();
    if (!term) return;
    const id = ++searchId;
    results.replaceChildren(); message = 'Searching…'; render();
    try {
      const cities = await searchCities(term);
      if (id !== searchId) return;
      for (const city of cities) {
        const choose = document.createElement('button');
        choose.textContent = [city.name,city.admin1,city.country].filter(Boolean).join(', ');
        choose.onclick = () => usePlace(city, false);
        results.append(choose);
      }
      message = results.childElementCount ? 'Select your city.' : 'No matching city found.';
    } catch { if (id !== searchId) return; message = 'City search is unavailable. Try again.'; }
    render();
  };
  render();
  function startLocation() {
    if (!active || initialLocationStarted || !navigator.geolocation) return;
    initialLocationStarted = true;
    void findMe(true);
  }
  if (projected) window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin || event.data?.type !== 'room-screen-activity') return;
    active = event.data.active === true;
    startLocation();
  });
  startLocation();
  navigator.permissions?.query({name:'geolocation'}).then(permission => {

    permission.onchange = () => {
      if (active && permission.state === 'granted' && !locate.disabled && !place) findMe();
      if (permission.state !== 'granted') clearWeatherLocation();
      if (permission.state !== 'granted' && fromDevice) {
        ++request; fromDevice = false; place = null; reading = null; locate.disabled = false;
        setLocalZone(undefined); summary = 'Choose location'; message = ''; render();
      }
    };
  }).catch(() => {});
  const update = () => { if (active && !document.hidden && place && !locate.disabled) refresh.click(); };
  window.addEventListener('online', update);
  setInterval(update, 900000);
}
