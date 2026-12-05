export function powerControls(){
 const BOOT_MS=5200,STOP_MS=2200;
 const key='studio-mac-power';let timer,current={state:'on'},previousState;
 const overlay=document.createElement('section');overlay.className='power-screen';overlay.hidden=true;overlay.setAttribute('aria-label','Mac power');
 overlay.innerHTML='<div class="boot-mark"><img src="../images/apple-mark.svg" alt="Apple"><div class="boot-track" aria-hidden="true"><span></span></div></div><p role="status"></p><button type="button">Power on MacBook</button>';document.body.append(overlay);
 function read(){try{const value=JSON.parse(localStorage.getItem(key));return value&&['on','off','stopping','restarting','starting'].includes(value.state)&&(!['stopping','restarting','starting'].includes(value.state)||Number.isFinite(value.until))?value:{state:'on'};}catch{return current;}}
 function write(state,reopen=current.reopen!==false,next,at=Date.now()){
  const value={state,reopen,next,until:state==='stopping'?at+STOP_MS:['restarting','starting'].includes(state)?at+BOOT_MS:0};
  try{localStorage.setItem(key,JSON.stringify(value));}catch{}apply(value);
 }
 function apply(value){
  clearTimeout(timer);const booting=['restarting','starting'].includes(value.state),finished=['restarting','starting'].includes(previousState)&&value.state==='on';
  current=value;previousState=value.state;if(finished&&value.reopen===false)window.dispatchEvent(new Event('mac-session-reset'));
  overlay.hidden=value.state==='on';overlay.dataset.state=value.state;document.body.classList.toggle('mac-powered-off',!overlay.hidden);
  overlay.querySelector('button').hidden=value.state!=='off'||parent!==window;
  overlay.querySelector('p').textContent=value.state==='stopping'?'Shutting down...':booting?'Starting up…':(parent===window?'MacBook is shut down':'');
  for(const el of document.body.children)if(el!==overlay&&el instanceof HTMLElement)el.inert=!overlay.hidden;
  if(parent!==window)parent.postMessage({type:'mac-power-state',state:value.state},location.origin);
  if(!overlay.hidden)document.querySelectorAll('video,audio').forEach(media=>media.pause());
  if(value.state==='stopping')timer=setTimeout(()=>write(value.next==='restarting'?'restarting':'off',value.reopen,undefined,value.until),Math.max(0,value.until-Date.now()));
  overlay.style.setProperty('--boot-duration',BOOT_MS+'ms');
  if(booting){const remaining=Math.max(0,value.until-Date.now());overlay.style.setProperty('--boot-elapsed',Math.max(0,Math.min(BOOT_MS,BOOT_MS-remaining))+'ms');timer=setTimeout(()=>write('on',value.reopen),remaining);}
 }
 new MutationObserver(()=>{if(!overlay.hidden)for(const el of document.body.children)if(el!==overlay&&el instanceof HTMLElement)el.inert=true;}).observe(document.body,{childList:true});
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data==='mac-power-key'&&current.state==='off')write('starting');});
 overlay.querySelector('button').onclick=()=>{if(current.state==='off')write('starting');};
 window.addEventListener('storage',e=>{if(e.key===key)apply(read());});apply(read());
 function confirm(action){
  if(current.state!=='on'||document.querySelector('.power-confirm'))return;
  const shutdown=action==='off',dialog=document.createElement('dialog');dialog.className='power-confirm';dialog.setAttribute('aria-labelledby','power-title');
  dialog.innerHTML='<svg class="power-computer" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="8" width="48" height="34" rx="3" fill="#d3d5da" stroke="#92969e"/><rect x="11" y="11" width="42" height="27" rx="1" fill="#527b9f"/><path d="M12 35L34 12H52V37H12Z" fill="#8db7cf"/><path d="M27 43V50H21V53H43V50H37V43" fill="#b5b8bf"/></svg><h2 id="power-title"></h2><label class="power-reopen"><input type="checkbox" checked> Reopen windows when logging back in</label><div class="power-actions"><button type="button">Cancel</button><button type="button" class="power-primary"></button></div>';
  dialog.querySelector('h2').textContent=shutdown?'Are you sure you want to shut down your computer now?':'Are you sure you want to restart your computer now?';
  const [cancel,proceed]=dialog.querySelectorAll('button');cancel.onclick=()=>dialog.close();proceed.textContent=shutdown?'Shut Down':'Restart';
  proceed.onclick=()=>{const reopen=dialog.querySelector('input').checked;dialog.close();write('stopping',reopen,action);};
  dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();cancel.focus();
 }
 return [['Restart…',()=>confirm('restarting')],['Shut Down…',()=>confirm('off')]];
}