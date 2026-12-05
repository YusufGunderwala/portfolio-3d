import {mountWeather} from './weather.js?v=2';
import {localDay} from './local-time.js';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
export function mountWidgets(openApp){
  const board=document.createElement('section');
  board.className='widgets';board.setAttribute('aria-label','Desktop widgets');
  board.innerHTML='<button class="mini-calendar" aria-label="Open monthly calendar"><strong></strong><span class="dates"></span></button><button class="mini-weather" aria-label="Weather details"><strong></strong><b></b><span></span><small></small></button>';
  document.querySelector('#desktop').prepend(board);
  const cal=board.querySelector('.mini-calendar');
  cal.onclick=()=>openApp('Calendar');
  let renderedDay='';
  function calendar(){
    const now=localDay();
    const dayKey=now.toDateString();
    if(dayKey===renderedDay)return;
    renderedDay=dayKey;
    const first=new Date(now.getFullYear(),now.getMonth(),1),last=new Date(now.getFullYear(),now.getMonth()+1,0);
    cal.querySelector('strong').textContent=now.toLocaleDateString(undefined,{month:'long'});
    const grid=cal.querySelector('.dates');grid.replaceChildren();
    for(const label of ['S','M','T','W','T','F','S']){const cell=document.createElement('small');cell.textContent=label;grid.append(cell)}
    for(let i=0;i<first.getDay()+last.getDate();i++){
      const day=i-first.getDay()+1,cell=document.createElement('span');
      if(day>0)cell.textContent=day;if(day===now.getDate())cell.className='today';grid.append(cell);
    }
  }
  calendar();window.addEventListener('studio-time-change', calendar);

  const clock = document.createElement('section');
  clock.className = 'mini-clock';
  clock.setAttribute('aria-label', 'World Clock');
  clock.innerHTML = '<strong>World Clock</strong>';
  const times = [
    ['India', 'Asia/Kolkata'],
    ['London', 'Europe/London'],
    ['New York', 'America/New_York'],
  ].map(([city, timeZone]) => {
    const row = document.createElement('div');
    const label = document.createElement('span');
    const time = document.createElement('time');
    label.textContent = city;
    row.append(label, time);
    clock.append(row);
    const format = new Intl.DateTimeFormat(undefined, {
      timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
    return { time, format };
  });
  function updateClock() {
    const now = new Date();
    for (const { time, format } of times) time.textContent = format.format(now);
  }
  board.append(clock);
  updateClock();
  window.addEventListener('studio-time-change', updateClock);

  mountWeather(board.querySelector('.mini-weather'));
  board.hidden=!read('studio-show-widgets',true);
  return () => [
    [board.hidden?'Show Widgets':'Hide Widgets', () => {board.hidden=!board.hidden;save('studio-show-widgets',!board.hidden)}]
  ];
}
