import {films,shorts,landscape} from '../laptop/finder.js?v=7';

// Restored from Yusuf's original portfolio backup, not inferred from his name.
export const profiles=[
  ['LinkedIn','yusuf-gundarwala-617a06197','https://www.linkedin.com/in/yusuf-gundarwala-617a06197/','linkedin','<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 10v7M11 17v-7m0 3c0-4 6-4 6 0v4"/><circle cx="7" cy="7" r=".8"/>'],
  ['Instagram','@__yusuf.g__','https://www.instagram.com/__yusuf.g__/','instagram','<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7"/>'],
  ['GitHub','YusufGunderwala','https://github.com/YusufGunderwala','github','<path d="M9 20c-5 1-5-3-7-3m14 4v-4c0-1-.3-2-1-2 4-.5 6-2 6-6 0-2-.6-3-1.5-4 .2-1 .2-2-.4-3-2 0-3 1-4 1a14 14 0 0 0-6 0C8 2 7 2 5 2c-.6 1-.6 2-.4 3C3.6 6 3 7 3 9c0 4 2 5.5 6 6-.7.5-1 1-1 2v4"/>'],
  ['CodePen','Yusufgunderwala','https://codepen.io/Yusufgunderwala','codepen','<path d="m12 2 10 7v6l-10 7L2 15V9zM12 2v6m0 8v6M2 9l10 7 10-7M2 15l10-7 10 7"/>'],
  ['YouTube','Jigyasaa · @jigyasaa.','https://www.youtube.com/@jigyasaa./videos','youtube','<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 6 3-6 3z"/>']
];
const inRoom=parent!==window;
const send=message=>{if(inRoom)parent.postMessage(message,location.origin)};
const button=(text,action,className='action')=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.className=className;b.onclick=action;return b};
function link(text,url,className='action',download=false){const a=document.createElement('a');a.textContent=text;a.href=url;a.className=className;if(download)a.download='Yusuf-Gundarwala-Resume.pdf';else{a.target='_blank';a.rel='noopener noreferrer'}return a}
export function createPortfolioApp(panel,kind){
function heading(title,description){panel.replaceChildren();const h=document.createElement('h2'),p=document.createElement('p');h.textContent=title;p.textContent=description;p.className='intro';panel.append(h,p)}
function connect(){
  heading('Let’s stay connected.','Find my work, follow along, or talk about your next project.');
  const list=document.createElement('div');list.className='profiles';
  for(const [name,handle,url,brand,path] of profiles){
    const a=link('',url,'profile');a.setAttribute('aria-label',name+' · '+handle+' (opens in a new tab)');
    a.innerHTML='<span class="brand '+brand+'"><svg aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg></span><span><strong></strong><small></small></span>';
    a.querySelector('strong').textContent=name;a.querySelector('small').textContent=handle;list.append(a);
  }
  const contact=document.createElement('div');contact.className='contact';
  contact.innerHTML='<p>Have a project in mind?</p><div class="actions"></div><p id="feedback" role="status"></p>';
  const email='yusufgunderwala0@gmail.com',actions=contact.querySelector('.actions');
  actions.append(link('Email Yusuf','mailto:'+email,'action primary'),button('Copy email',async()=>{
    const feedback=contact.querySelector('#feedback');
    try{await navigator.clipboard.writeText(email);feedback.textContent='Email address copied.'}
    catch{feedback.textContent='Select and copy the email address below.';if(!contact.querySelector('input')){const input=document.createElement('input');input.value=email;input.readOnly=true;input.className='email-fallback';input.setAttribute('aria-label','Email address');contact.append(input)}const input=contact.querySelector('input');input.focus();input.select()}
  }));
  panel.append(list,contact);
}
function preview(entry,type,trigger){
  const [key,title,id]=entry,dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML='<div class="preview-head"><strong></strong></div><div class="preview-media"></div><div class="preview-footer"></div>';
  dialog.querySelector('strong').textContent=title;
  const close=button('×',()=>dialog.close(),'');close.setAttribute('aria-label','Close preview');dialog.firstChild.append(close);
  const media=dialog.querySelector('.preview-media'),footer=dialog.lastChild,img=new Image();
  img.src='../laptop/work/'+key+'.webp';img.alt=title;media.append(img);
  if(id){
    const url=type==='Shorts'?'https://www.youtube.com/shorts/'+id:'https://www.youtube.com/watch?v='+id;
    footer.append(button('Play '+(type==='Shorts'?'Short':'film'),()=>{
      const frame=document.createElement('iframe');frame.title=title;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';frame.allowFullscreen=true;frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1';media.replaceChildren(frame);
    },'action primary'),link('Watch on YouTube',url,''));
  }else{const note=document.createElement('span');note.textContent='Thumbnail design · Yusuf Gundarwala';footer.append(note)}
  dialog.addEventListener('close',()=>{dialog.remove();trigger.focus()},{once:true});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  document.body.append(dialog);dialog.showModal();close.focus();
}
function work(){
  heading('Creative work.','Browse the collection. Tap any piece for a closer look.');
  const filters=document.createElement('div');filters.className='filters';filters.setAttribute('aria-label','Work categories');
  const gallery=document.createElement('div');gallery.className='gallery';
  function select(name,entries){
    for(const b of filters.children)b.setAttribute('aria-pressed',String(b.textContent===name));
    gallery.classList.toggle('portrait',name==='Shorts');gallery.replaceChildren();
    for(const entry of entries){
      const tile=button('',()=>preview(entry,name,tile),'artwork'),img=new Image(),title=document.createElement('span');
      img.src='../laptop/work/'+entry[0]+'.webp';img.alt='';img.loading='lazy';title.textContent=entry[1];tile.append(img,title);gallery.append(tile);
    }
  }
  for(const [name,entries] of [['Thumbnails',landscape],['Films',films],['Shorts',shorts]])filters.append(button(name,()=>select(name,entries),''));
  panel.append(filters,gallery);select('Thumbnails',landscape);
}
function resume(){
  heading('A little more about me.','View my résumé here, download a copy, or print it at the studio desk.');
  const actions=document.createElement('div');actions.className='actions';
  actions.append(link('Download PDF','../laptop/Yusuf-Gundarwala-Resume.pdf','action primary',true));
  if(inRoom)actions.append(button('Print in colour at desk',()=>send('print-resume')));
  else actions.append(link('Open printable PDF','../laptop/Yusuf-Gundarwala-Resume.pdf'));
  const img=new Image();img.src='../laptop/resume-page.png';img.alt='Yusuf Gundarwala’s résumé';img.className='resume-image';panel.append(actions,img);
}

({connect,work,resume})[kind]();
}
