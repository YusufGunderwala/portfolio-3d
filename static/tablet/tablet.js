import {createPortfolioApp,profiles} from './content.js';
import {Notes,Calendar,Calculator} from '../laptop/apps.js?v=7';
const $=s=>document.querySelector(s),inRoom=parent!==window;
const send=message=>{if(inRoom)parent.postMessage(message,location.origin)};
const panes=new Map(),handlers=new Map();let current=null,lastTrigger=null;
const apps=[
  {id:'work',name:'Photos',subtitle:'Thumbnails, films & shorts',icon:'photos.png',make:root=>createPortfolioApp(root,'work')},
  {id:'connect',name:'Connect',subtitle:'Profiles & contact',glyph:'↗',color:'blue',make:root=>createPortfolioApp(root,'connect')},
  {id:'resume',name:'Résumé',subtitle:'View, download & print',icon:'preview.svg',make:root=>createPortfolioApp(root,'resume')},
  {id:'notes',name:'Notes',subtitle:'Your personal notebook',icon:'../tablet/icon-1110145109.png',make:Notes},
  {id:'calendar',name:'Calendar',subtitle:'Your local date',icon:'calendar.png',make:Calendar},
  {id:'calculator',name:'Calculator',subtitle:'Quick calculations',icon:'calculator.png',make:Calculator},
  {id:'settings',name:'Settings',subtitle:'Appearance & display',icon:'../tablet/settings.png',make:settings}
];
const officialIcons={linkedin:288429040,instagram:389801252,youtube:544007664,github:1477376905};
for(const [name,handle,url,brand,path] of profiles)apps.push({id:brand,name,subtitle:handle,url,brand,path,icon:officialIcons[brand]?'../tablet/icon-'+officialIcons[brand]+'.png':undefined});
function icon(app){
  const span=document.createElement('span');span.className='app-icon '+(app.color||app.brand||'');
  if(app.id==='calendar'){span.classList.add('live-calendar');const now=new Date();span.innerHTML='<small></small><b></b>';span.querySelector('small').textContent=now.toLocaleDateString(undefined,{weekday:'short'});span.querySelector('b').textContent=now.getDate();}
  else if(app.icon){const img=new Image();img.src='../laptop/'+app.icon;img.alt='';span.append(img);}
  else if(app.path)span.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+app.path+'</svg>';
  else span.textContent=app.glyph;
  return span;
}
function appButton(app,compact=false){
  const el=document.createElement(app.url?'a':'button');if(!app.url)el.type='button';
  el.className='app-tile';el.title=app.name;el.setAttribute('aria-label',app.name+(app.url?' (opens in a new tab)':''));el.append(icon(app));
  if(app.url){el.href=app.url;el.target='_blank';el.rel='noopener noreferrer';}
  else el.onclick=()=>openApp(app.id,el);
  if(!compact){const label=document.createElement('span');label.className='app-label';label.textContent=app.name;el.append(label);}
  return el;
}
function openApp(id,trigger){
  const app=apps.find(a=>a.id===id);if(!app||!app.make)return;
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  lastTrigger=trigger||lastTrigger;current=id;
  if(!panes.has(id)){
    const pane=document.createElement('section');pane.className='app-panel '+id;pane.tabIndex=-1;pane.setAttribute('aria-label',app.name);
    $('#app-panels').append(pane);panes.set(id,pane);const handler=app.make(pane);if(typeof handler==='function')handlers.set(id,handler);
  }
  for(const [key,pane] of panes)pane.hidden=key!==id;
  $('#home').hidden=true;$('#app-window').hidden=false;$('#app-title').textContent=app.name;
  document.body.classList.add('in-app');panes.get(id).focus({preventScroll:true});updateDock();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)panes.get(id).animate([{opacity:.4,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
}
function home(){
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  current=null;$('#home').hidden=false;$('#app-window').hidden=true;document.body.classList.remove('in-app');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#home').animate([{opacity:.6,transform:'scale(.99)'},{opacity:1,transform:'scale(1)'}],{duration:160,easing:'ease-out'});
  updateDock();(lastTrigger?.isConnected?lastTrigger:$('#search-open')).focus({preventScroll:true});
}
function updateDock(){
  for(const button of $('#dock').children){const id=button.dataset.app;button.classList.toggle('running',panes.has(id));button.setAttribute('aria-current',String(id===current));}
}
// Social profiles lead the iPad; creative work lives on the MacBook.
const socialOrder=['linkedin','instagram','github','codepen','youtube','connect','resume','notes','calendar','settings'];
for(const id of socialOrder)$('#app-grid').append(appButton(apps.find(app=>app.id===id)));
for(const id of ['linkedin','instagram','github','codepen','youtube','connect']){
  const button=appButton(apps.find(app=>app.id===id),true);button.dataset.app=id;$('#dock').append(button);
}
for(const el of document.querySelectorAll('.widget[data-app]'))el.onclick=()=>openApp(el.dataset.app,el);
$('#back-home').onclick=home;$('#home-button').onclick=home;
$('#leave').onclick=()=>inRoom?send('tablet-exit'):location.assign('../');
$('#switcher').onclick=()=>{
  const list=$('#recent-apps');list.replaceChildren();
  for(const [id,pane] of panes){
    const card=document.createElement('div');card.className='recent-card';const app=apps.find(a=>a.id===id);
    const close=document.createElement('button');close.type='button';close.textContent='Close';close.setAttribute('aria-label','Close '+app.name);
    close.onclick=()=>{pane.remove();panes.delete(id);handlers.delete(id);card.remove();if(current===id)home();updateDock();};
    card.append(appButton(app),close);list.append(card);
  }
  $('#recent-dialog').showModal();
};
$('#recent-close').onclick=()=>$('#recent-dialog').close();
function results(){
  const query=$('#app-search').value.trim().toLocaleLowerCase(),list=$('#search-results');list.replaceChildren();
  for(const app of apps.filter(a=>(a.name+' '+a.subtitle).toLocaleLowerCase().includes(query)))list.append(appButton(app));
  if(!list.children.length){const p=document.createElement('p');p.textContent='No matching apps or profiles.';list.append(p);}
}
$('#search-open').onclick=()=>{$('#app-search').value='';results();$('#search-dialog').showModal();$('#app-search').focus();};
$('#app-search').oninput=results;
document.addEventListener('pointerdown',()=>send('tablet-focus'));
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){e.preventDefault();if(current)home();else send('tablet-exit');return;}
  if(current==='calculator')handlers.get(current)?.(e);
});
let lastDate='';
let clockTimer;
function clock(){
  clearTimeout(clockTimer);
  if(document.hidden)return;
  clockTimer=setTimeout(clock,60000-Date.now()%60000+15);
  const now=new Date();$('#clock').dateTime=now.toISOString();
  $('#clock').textContent=now.toLocaleString(undefined,{hour:'numeric',minute:'2-digit',weekday:'short',month:'short',day:'numeric'});
  $('.hour-hand').style.transform=`rotate(${now.getHours()*30+now.getMinutes()/2}deg)`;
  $('.minute-hand').style.transform=`rotate(${now.getMinutes()*6}deg)`;
  const key=now.toDateString();if(key===lastDate)return;lastDate=key;
  document.querySelectorAll('.live-calendar').forEach(face=>{face.querySelector('small').textContent=now.toLocaleDateString(undefined,{weekday:'short'});face.querySelector('b').textContent=now.getDate();});
  $('#local-date').textContent=now.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
  $('#month-name').textContent=now.toLocaleDateString(undefined,{month:'long'});
  const mini=$('#mini-month');mini.replaceChildren();
  for(const d of ['S','M','T','W','T','F','S']){const span=document.createElement('small');span.textContent=d;mini.append(span);}
  const first=new Date(now.getFullYear(),now.getMonth(),1).getDay(),days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
  for(let i=0;i<first+days;i++){const day=i-first+1,span=document.createElement('span');span.textContent=day>0?day:'';if(day===now.getDate())span.className='today';mini.append(span);}
  panes.get('calendar')?.dispatchEvent(new Event('calendar-tick'));
}
let preferences={appearance:'system',wallpaper:'ribbon',brightness:100};
try{const saved=JSON.parse(localStorage.getItem('studio-ipad-settings'));if(saved&&typeof saved==='object')preferences={...preferences,...saved};}catch{}
function applySettings(){
  document.documentElement.dataset.theme=preferences.appearance==='system'?(document.documentElement.dataset.roomTheme||'light'):preferences.appearance;
  document.body.dataset.wallpaper=preferences.wallpaper==='coast'?'coast':'ribbon';
  $('#brightness-shade').style.opacity=String((100-Math.max(45,Math.min(100,Number(preferences.brightness)||100)))/100);
}
function saveSettings(){try{localStorage.setItem('studio-ipad-settings',JSON.stringify(preferences));}catch{}applySettings();}
function settings(root){
  root.innerHTML='<h2>Make it yours.</h2><p class="intro">Choose how this iPad looks in your studio.</p><div class="setting-list"></div>';
  const list=root.querySelector('.setting-list');
  for(const [key,title,options] of [['appearance','Appearance',[['system','Follow studio lighting'],['light','Light'],['dark','Dark']]],['wallpaper','Wallpaper',[['ribbon','Prismatic ribbons'],['coast','Golden Gate coast']]]]){
    const row=document.createElement('label'),name=document.createElement('span'),select=document.createElement('select');name.textContent=title;
    for(const [value,label] of options){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}
    select.value=preferences[key];select.onchange=()=>{preferences[key]=select.value;saveSettings();};row.append(name,select);list.append(row);
  }
  const row=document.createElement('label');row.innerHTML='<span>Screen brightness</span><input aria-label="Screen brightness" type="range" min="45" max="100">';
  const slider=row.querySelector('input');slider.value=preferences.brightness;slider.oninput=()=>{preferences.brightness=Number(slider.value);saveSettings();};list.append(row);
  const note=document.createElement('p');note.className='intro';note.textContent='Notes and display preferences are saved in this browser. Date and time follow your device. Motion follows your accessibility settings.';root.append(note);
}
new MutationObserver(applySettings).observe(document.documentElement,{attributes:true,attributeFilter:['data-room-theme']});
applySettings();clock();document.addEventListener('visibilitychange',clock);
if (parent !== window) parent.postMessage('studio-workspace-ready', location.origin);
