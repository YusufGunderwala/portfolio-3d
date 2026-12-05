import {mountWeather} from './weather.js?v=3';
import {mountWorldClock} from './world-clock.js';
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

  mountWorldClock(board);

  mountWeather(board.querySelector('.mini-weather'));
  board.hidden=!read('studio-show-widgets',true);
  return () => [
    [board.hidden?'Show Widgets':'Hide Widgets', () => {board.hidden=!board.hidden;save('studio-show-widgets',!board.hidden)}]
  ];
}
