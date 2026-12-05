// Event-driven controls for actual local media; no idle animation loop.
export function mountIsland(){
 const island=document.createElement('section');island.className='activity-island';island.setAttribute('aria-label','Media island');
 island.innerHTML='<button class="island-toggle" aria-expanded="false" aria-controls="island-panel" aria-label="Open media controls" disabled><span class="island-lens"></span><span class="island-indicator" hidden>Playing</span></button><div id="island-panel" hidden><div class="island-track"><img alt="" hidden><div><strong>Creative studio</strong><small>Play a local video to control it here.</small></div></div><input type="range" min="0" max="100" value="0" aria-label="Playback position" disabled><div class="island-controls"><button aria-label="Rewind 10 seconds" disabled>−10</button><button aria-label="Play or pause" disabled>Play</button><button aria-label="Forward 10 seconds" disabled>+10</button></div></div>';
 document.body.append(island);const toggle=island.querySelector('.island-toggle'),panel=island.querySelector('#island-panel'),range=island.querySelector('input'),buttons=[...island.querySelectorAll('.island-controls button')];let media=null;
 const expanded=value=>{toggle.setAttribute('aria-expanded',String(value));panel.hidden=!value;island.classList.toggle('expanded',value);};toggle.onclick=()=>{if(media?.isConnected)expanded(panel.hidden);};
 let hold=null, held=false;
 const cancelHold=()=>{clearTimeout(hold);hold=null;};
 toggle.addEventListener('pointerdown',()=>{held=false;cancelHold();hold=setTimeout(()=>{
  if(media?.isConnected){held=true;expanded(true);}
 },420);});
 for(const event of ['pointerup','pointerleave','pointercancel'])toggle.addEventListener(event,cancelHold);
 toggle.addEventListener('click',e=>{if(held){held=false;e.stopImmediatePropagation();}},true);
 document.addEventListener('pointerdown',e=>{if(!island.contains(e.target))expanded(false);});island.addEventListener('keydown',e=>{if(e.key==='Escape'){expanded(false);toggle.focus();e.stopPropagation();}});
 function sync(){const valid=media&&media.isConnected&&!media.ended;toggle.disabled=!valid;buttons.forEach(b=>b.disabled=!valid);range.disabled=!valid||!Number.isFinite(media.duration);island.querySelector('.island-indicator').hidden=!valid||media.paused;
 if(!valid){expanded(false);media=null;island.querySelector('strong').textContent='Creative studio';island.querySelector('small').textContent='Play a local video to control it here.';island.querySelector('img').hidden=true;range.value='0';return;}
 island.querySelector('strong').textContent=media.getAttribute('aria-label')||'Video preview';island.querySelector('small').textContent=media.paused?'Paused':'Now playing';buttons[1].textContent=media.paused?'Play':'Pause';range.value=Number.isFinite(media.duration)?String(media.currentTime/media.duration*100):'0';const art=island.querySelector('img');art.hidden=!media.poster;if(media.poster)art.src=media.poster;}
 for(const event of ['play','pause','timeupdate','loadedmetadata','ended'])document.addEventListener(event,e=>{if(e.target instanceof HTMLMediaElement&&!e.target.matches('#live-coast,[aria-hidden="true"]')){if(event==='play')media=e.target;if(media===e.target)sync();}},true);
 buttons[0].onclick=()=>{if(media)media.currentTime=Math.max(0,media.currentTime-10);};buttons[1].onclick=()=>{if(media)media.paused?media.play().catch(()=>{}):media.pause();};buttons[2].onclick=()=>{if(media&&Number.isFinite(media.duration))media.currentTime=Math.min(media.duration,media.currentTime+10);};range.oninput=()=>{if(media&&Number.isFinite(media.duration))media.currentTime=Number(range.value)/100*media.duration;};
 new MutationObserver(()=>{if(media&&!media.isConnected)sync();}).observe(document.querySelector('#desktop'),{childList:true,subtree:true});
}
