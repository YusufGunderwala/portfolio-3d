import {searchCities} from './weather.js?v=3';

const storageKey = 'studio-clock-cities-v1';
const cityLimit = 3;

function timeFormat(timeZone) {
  return new Intl.DateTimeFormat('en', {
    timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
}

function savedCities() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(saved)) return [];
    return saved.filter(city => {
      if (!city || typeof city.name !== 'string' || typeof city.timeZone !== 'string') return false;
      try { timeFormat(city.timeZone); return true; } catch { return false; }
    }).slice(0, cityLimit);
  } catch { return []; }
}

export function mountWorldClock(board) {
  let cities = savedCities();
  let visibleClocks = [];
  let searchVersion = 0;
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'mini-clock';
  tile.setAttribute('aria-haspopup', 'dialog');
  tile.innerHTML = '<strong>World Clock</strong><span class="clock-faces" aria-hidden="true"></span>';
  board.append(tile);
  const faces = tile.querySelector('.clock-faces');

  const dialog = document.createElement('dialog');
  dialog.className = 'clock-sheet';
  dialog.setAttribute('aria-labelledby', 'world-clock-title');
  dialog.innerHTML = '<header><h2 id="world-clock-title">World Clock</h2><form method="dialog"><button aria-label="Close World Clock">Done</button></form></header>' +
    '<form class="clock-search"><input type="search" aria-label="City name" placeholder="Search for a city" minlength="2" required><button>Search</button></form>' +
    '<p role="status"></p><ul class="clock-results" aria-label="City matches"></ul><ul class="clock-selected" aria-label="Saved cities"></ul>';
  document.body.append(dialog);
  const search = dialog.querySelector('.clock-search');
  const input = search.querySelector('input');
  const searchButton = search.querySelector('button');
  const status = dialog.querySelector('[role=status]');
  const results = dialog.querySelector('.clock-results');
  const selected = dialog.querySelector('.clock-selected');

  function updateFaces() {
    const now = new Date();
    const labels = visibleClocks.map(({ dial, city, format }) => {
      const time = format.format(now);
      const [hour, minute] = time.split(':').map(Number);
      dial.style.setProperty('--hour-angle', (hour % 12) * 30 + minute / 2 + 'deg');
      dial.style.setProperty('--minute-angle', minute * 6 + 'deg');
      const label = city.name + ' ' + time;
      dial.title = label;
      return label;
    });
    tile.setAttribute('aria-label', 'World Clock. ' + labels.join(', ') + '. Edit cities.');
  }

  function render() {
    const activeCities = cities.length ? cities : [{ name: 'Local time', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }];
    faces.replaceChildren();
    visibleClocks = activeCities.map(city => {
      const item = document.createElement('span');
      item.className = 'clock-city';
      item.innerHTML = '<span class="clock-dial"><i class="clock-hour"></i><i class="clock-minute"></i></span><span class="clock-name"></span>';
      item.querySelector('.clock-name').textContent = city.name;
      faces.append(item);
      return { city, dial: item.firstElementChild, format: timeFormat(city.timeZone) };
    });
    updateFaces();
    selected.replaceChildren();
    for (const city of cities) {
      const row = document.createElement('li');
      const name = document.createElement('span');
      const remove = document.createElement('button');
      name.textContent = city.name;
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', 'Remove ' + city.name);
      remove.onclick = () => {
        cities = cities.filter(item => item !== city);
        save();
        input.focus();
      };
      row.append(name, remove);
      selected.append(row);
    }
    const full = cities.length === cityLimit;
    input.disabled = searchButton.disabled = full;
    status.textContent = full ? 'Remove a city to add another.' : 'Choose up to three cities.';
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(cities)); } catch {}
    render();
  }

  tile.onclick = () => dialog.showModal();
  dialog.addEventListener('close', () => {
    ++searchVersion;
    results.replaceChildren();
    search.reset();
    status.textContent = cities.length === cityLimit ? 'Remove a city to add another.' : 'Choose up to three cities.';
    tile.focus({ preventScroll: true });
  });

  search.onsubmit = async event => {
    event.preventDefault();
    const term = input.value.trim();
    if (term.length < 2 || cities.length >= cityLimit) return;
    const request = ++searchVersion;
    results.replaceChildren();
    status.textContent = 'Searching…';
    try {
      const matches = await searchCities(term);
      if (request !== searchVersion) return;
      for (const city of matches) {
        if (!city.timezone) continue;
        try { timeFormat(city.timezone); } catch { continue; }
        const match = document.createElement('li');
        const button = document.createElement('button');
        const label = [...new Set([city.name, city.admin1, city.country].filter(Boolean))].join(', ');
        button.type = 'button';
        button.textContent = label;
        button.disabled = cities.some(saved => saved.id === city.id);
        button.onclick = () => {
          if (cities.length >= cityLimit) return;
          cities.push({ id: city.id, name: city.name, timeZone: city.timezone });
          results.replaceChildren();
          search.reset();
          save();
          (input.disabled ? selected.querySelector('button') : input)?.focus();
        };
        match.append(button);
        results.append(match);
      }
      status.textContent = results.childElementCount ? 'Select a city.' : 'No matching cities.';
    } catch {
      if (request === searchVersion) status.textContent = 'City search is unavailable. Try again.';
    }
  };
  window.addEventListener('studio-time-change', updateFaces);
  render();
}
