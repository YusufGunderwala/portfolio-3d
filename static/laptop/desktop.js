import {localFormat,localDay} from './local-time.js';
import {Finder} from './finder.js?v=10';
import {Notes,Calendar,Calculator,button} from './apps.js?v=8';
import {mountWidgets} from './widgets.js?v=10';
import {Photos,QuickTime,Mail,Preview} from './portfolio-apps.js?v=5';
import {Development} from './development.js?v=6';
import {mountIsland} from './island.js';
import {powerControls} from './power.js';
const parameters = new URLSearchParams(location.search);
const studioDisplay = parameters.get('device') === 'studio-display';
const compactWorkspace = parameters.get('workspace') === 'compact';
document.body.classList.toggle('compact-workspace', compactWorkspace);
if(!studioDisplay&&!compactWorkspace)mountIsland();
const apps=studioDisplay?{Portfolio:Development,Mail,Preview,Notes,Calendar,Calculator}:{Finder,Photos,'QuickTime Player':QuickTime,Preview,Mail,Notes,Calendar,Calculator};
const windows=new Map(), desktop=document.querySelector('#desktop'), dock=document.querySelector('#dock');
const menu=document.querySelector('#menu'), appMenu=document.querySelector('#app-menu');
let active=null, menuOwner=null, sequence=0;
const inRoom=parent!==window;
const powerMenu=powerControls();
window.addEventListener('mac-session-reset',()=>{for(const name of [...windows.keys()])hideWindow(name,true);});
const leaveStudio=()=>parent.postMessage(studioDisplay?'desktop-exit':'laptop-exit',location.origin);
if(studioDisplay){
  document.body.classList.add('studio-display-desktop');
  document.title='Yusuf’s Studio Display';
  document.querySelector('#about h2').textContent='Studio Display';
  document.querySelector('#about p').textContent='Extended MacBook workspace · Yusuf’s studio';
}
function updateFront(name) {
  active=name;
  appMenu.textContent=name||(studioDisplay?'Portfolio':'Finder');
  for(const [key,win] of windows) win.el.classList.toggle('front',key===active);
  if(name)windows.get(name).el.style.zIndex=++sequence;
}
function nextFront(){
  const visible=[...windows].filter(([,win])=>!win.el.hidden);
  visible.sort((a,b)=>Number(b[1].el.style.zIndex)-Number(a[1].el.style.zIndex));
  updateFront(visible[0]?.[0]||null);
}
function hideWindow(name,close=false){
  const win=windows.get(name);if(!win)return;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!win.closing){win.closing=true;const animation=win.el.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.97) translateY(10px)'}],{duration:140,easing:'ease-in',fill:'forwards'});win.animation=animation;animation.onfinish=()=>{animation.cancel();hideWindow(name,close);};return;}
  win.closing=false;
  if(close){
    win.el.remove();windows.delete(name);dock.querySelector('[data-name="'+name+'"]').classList.remove('running');
  }else win.el.hidden=true;
  syncMinimized();nextFront();
}
function syncMinimized(){
  dock.querySelectorAll('.dock-minimized,.dock-divider').forEach(el=>el.remove());
  const minimized=[...windows].filter(([,win])=>win.el.hidden);
  if(!minimized.length)return;
  const divider=document.createElement('span');divider.className='dock-divider';divider.setAttribute('aria-hidden','true');dock.append(divider);
  for(const [name] of minimized){const tile=button('',()=>openApp(name));tile.className='dock-minimized';tile.dataset.name='Restore '+name;tile.setAttribute('aria-label','Restore '+name+' window');const icon=dock.querySelector('[data-name="'+name+'"] img').cloneNode(true);const frame=document.createElement('span');frame.className='mini-window';frame.textContent=name;tile.append(frame,icon);dock.append(tile);}
}
function toggleZoom(el){el.classList.toggle('zoom')}
function openApp(name){
  if(!apps[name]){if(studioDisplay&&inRoom)parent.postMessage('laptop-focus',location.origin);return;}
  closeMenu();
  if(!windows.has(name)){
    const launcher=dock.querySelector('[data-name="'+name+'"]');launcher.classList.add('launching');launcher.addEventListener('animationend',()=>launcher.classList.remove('launching'),{once:true});
    const el=document.createElement('section');el.className='win';el.dataset.app=name;el.setAttribute('aria-label',name+' window');
    el.innerHTML='<header><div class="lights"></div><strong></strong></header><div class="content"></div>';
    const header=el.querySelector('header');header.querySelector('strong').textContent=name;
    for(const [label,glyph,action] of [['Close','×',()=>hideWindow(name,true)],['Minimize','−',()=>hideWindow(name)],['Zoom','+',()=>toggleZoom(el)]]){
      const control=button('',action);control.setAttribute('aria-label',label+' '+name);
      const symbol=document.createElement('span');symbol.textContent=glyph;control.append(symbol);header.querySelector('.lights').append(control);
    }
    header.ondblclick=e=>{if(!e.target.closest('button'))toggleZoom(el)};
    header.onpointerdown=e=>{
      if(e.target.closest('button')||el.classList.contains('zoom'))return;
      const offsetX=e.clientX-el.offsetLeft,offsetY=e.clientY-el.offsetTop;
      header.setPointerCapture(e.pointerId);
      header.onpointermove=move=>{
        el.style.left=Math.max(0,Math.min(desktop.clientWidth-el.offsetWidth,move.clientX-offsetX))+'px';
        el.style.top=Math.max(0,Math.min(desktop.clientHeight-header.offsetHeight,move.clientY-offsetY))+'px';
      };
      header.onlostpointercapture=()=>{header.onpointermove=null};
    };
    el.addEventListener('pointerdown',()=>updateFront(name));
    el.addEventListener('focusin',()=>{if(active!==name) updateFront(name)});
    desktop.append(el);
    windows.set(name,{el,keys:apps[name](el.querySelector('.content'))});
  }
  const win=windows.get(name);win.el.hidden=false;updateFront(name);
  if(win.animation){win.animation.onfinish=null;win.animation.cancel();win.closing=false;}
  syncMinimized();
  dock.querySelector('[data-name="'+name+'"]').classList.add('running');
}
for(const name of Object.keys(apps)){
  const launcher=button('',()=>openApp(name));
  launcher.dataset.name=name;launcher.setAttribute('aria-label','Open '+name);
  const icon=new Image();icon.src=({Portfolio:'safari.png',Finder:'finder.svg','QuickTime Player':'quicktime.svg',Preview:'preview.svg'})[name] || name.toLowerCase()+'.png';icon.alt='';
  launcher.append(icon);
  dock.append(launcher);
}
function closeMenu(){
  menu.hidden=true;menuOwner?.setAttribute('aria-expanded','false');menuOwner=null;
}
function bindMenu(owner,items){
  owner.setAttribute('aria-expanded','false');
  owner.onclick=()=>{
    if(menuOwner===owner){closeMenu();return}
    closeMenu();menuOwner=owner;menu.replaceChildren();
    for(const [name,run] of items())menu.append(button(name,()=>{closeMenu();run()}));
    menu.style.left=owner.offsetLeft+'px';menu.hidden=false;owner.setAttribute('aria-expanded','true');menu.querySelector('button')?.focus();
  };
}
const launchers=()=>Object.keys(apps).map(name=>[name,()=>openApp(name)]);
bindMenu(document.querySelector('#apple'),()=>[
  ['About This Mac',()=>document.querySelector('#about').showModal()],
  ...powerMenu,
  ['Show Desktop',showDesktop],...(inRoom?[['Return to studio',leaveStudio]]:[])
]);
bindMenu(appMenu,()=>{const name=active||(studioDisplay?'Portfolio':'Finder');return [['Open '+name,()=>openApp(name)],...(active?[['Close '+name,()=>hideWindow(name,true)]]:[])]});
bindMenu(document.querySelector('#go'),launchers);
bindMenu(document.querySelector('#view-menu'),mountWidgets(openApp));
bindMenu(document.querySelector('#window-menu'),()=>[['Show Desktop',showDesktop],...[...windows.keys()].map(name=>[name,()=>openApp(name)])]);
function showDesktop(){for(const {el} of windows.values())el.hidden=true;syncMinimized();updateFront(null)}
document.addEventListener('pointerdown',e=>{
  if(inRoom&&!compactWorkspace)parent.postMessage(studioDisplay?'desktop-focus':'laptop-focus',location.origin);
  if(!menu.contains(e.target)&&!e.target.closest('#menubar'))closeMenu();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(document.querySelector('dialog[open]'))return;
    if(!menu.hidden){const owner=menuOwner;closeMenu();owner?.focus();return}
    if(inRoom)leaveStudio();
  }else if(active&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&menu.hidden&&!document.querySelector('#about').open){
    windows.get(active)?.keys?.(e);
  }
});
const clock=document.querySelector('#clock');
let dockDate='';
function tick(){
  const now=new Date();
  // One scalable image: labels and date cannot overflow when the Dock shrinks.
  const weekday=localFormat(now,{weekday:'short'}).toUpperCase().replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const day=String(localDay(now).getDate());
  const dateKey=weekday+day;
  if(dateKey!==dockDate){
    dockDate=dateKey;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#eeeff3"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#paper)"/><text x="32" y="17" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="700" fill="#d83e37">${weekday}</text><text x="32" y="53" text-anchor="middle" font-family="Arial,sans-serif" font-size="37" font-weight="400" fill="#24242a">${day}</text></svg>`;
    dock.querySelector('[data-name="Calendar"] img').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  clock.textContent=localFormat(now,{weekday:'short',month:'short',day:'numeric'})+'  '+localFormat(now,{hour:'numeric',minute:'2-digit'});
}
clock.onclick=()=>openApp('Calendar');
tick();
openApp(studioDisplay?'Portfolio':'Finder');
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data!=='open-creative-library'||studioDisplay||document.body.classList.contains('mac-powered-off'))return;
  openApp('Finder');
});
window.addEventListener('studio-time-change',()=>{
  tick();
  windows.get('Calendar')?.el.querySelector('.content').dispatchEvent(new Event('calendar-tick'));
});
