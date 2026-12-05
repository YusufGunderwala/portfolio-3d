import {films,shorts,shortThumbnails,landscape,quickLook,frameShortCover} from './finder.js?v=11';
import {button} from './apps.js?v=8';
const resume='./Yusuf-Gundarwala-Resume.pdf';
function link(text,url,download=false){
  const a=document.createElement('a');a.href=url;a.textContent=text;
  if(download)a.download='Yusuf-Gundarwala-Resume.pdf';
  else{a.target='_blank';a.rel='noopener'}
  return a;
}
export function Photos(root){
  root.innerHTML='<div class="album-tools" aria-label="Albums"></div><div class="photo-wall"></div>';
  const toolbar=root.firstElementChild, grid=root.lastElementChild;
  function show(album){
    for(const b of toolbar.children)b.setAttribute('aria-pressed',String(b.textContent===album));
    const portrait=album==='Shorts';
    const entries=portrait?shortThumbnails:landscape;
    grid.classList.toggle('portrait-wall',portrait);grid.replaceChildren();grid.scrollTop=0;
    entries.forEach(([key,title],i)=>{
      const tile=button('',()=>quickLook(root,entries,i,album,tile));
      tile.setAttribute('aria-label',title);tile.title=title;
      const image=new Image(320,portrait?568:180);
      image.alt=title;image.loading=i<6?'eager':'lazy';image.decoding='async';
      image.src='./work/grid/'+key+'.webp';tile.append(image);grid.append(tile);
    });
  }
  for(const name of ['Long form','Shorts'])toolbar.append(button(name,()=>show(name)));
  show('Long form');
}
const episodes=[['maria','Maria Ezzy'],['fdx','Fdx Artist'],['maria-short','Maria Ezzy · The Biggest Challenges'],['cg-explained','CG Generalist Explained!']];
export function QuickTime(root){
  root.innerHTML='<div class="qt-layout"><aside aria-label="Video library"></aside><section class="qt-stage"><h2></h2><div></div><footer></footer></section></div>';
  const list=root.querySelector('aside'), title=root.querySelector('h2'),stage=root.querySelector('.qt-stage div'),foot=root.querySelector('footer');
  function select(entry,trigger){
    const [key,name,id]=entry;
    for(const b of list.querySelectorAll('button'))b.setAttribute('aria-current',String(b===trigger));
    title.textContent=name;stage.replaceChildren();foot.replaceChildren();
    if(!id){
      const video=document.createElement('video');video.controls=true;video.preload='none';video.playsInline=true;
      video.poster='./work/'+key+'.webp';video.src='./media/'+key+'.mp4';video.setAttribute('aria-label',name);stage.append(video);return;
    }
    const play=button('▶  Play',()=>{
      const frame=document.createElement('iframe');frame.title=name;frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';frame.allowFullscreen=true;
      const params=new URLSearchParams({autoplay:'1',playsinline:'1',origin:location.origin});
      frame.src='https://www.youtube-nocookie.com/embed/'+id+'?'+params;stage.replaceChildren(frame);
      const retry=button('Retry with standard YouTube player',()=>{frame.src='https://www.youtube.com/embed/'+id+'?'+params;retry.remove();});foot.prepend(retry);
    });
    const image=new Image();image.src='./work/'+key+'.webp';image.alt=name;frameShortCover(image,key);stage.append(image,play);
    foot.append(link('Watch on YouTube ↗','https://youtu.be/'+id));
  }
  for(const [group,items] of [['Films',films],['Podcasts',episodes.slice(0,2)],['Shorts',[...episodes.slice(2),...shorts]]]){
    const heading=document.createElement('h3');heading.textContent=group;list.append(heading);
    for(const entry of items){
      const item=button(entry[1],()=>select(entry,item));list.append(item);
      if(entry===films[0])select(entry,item);
    }
  }
}
const projects=[
  ['MyGCET','College app','I made this product film to introduce my college app.','Watch product film','https://youtu.be/av3O66M1BN0'],
  ['Jarvis','Python','A voice assistant for opening apps, browsing websites, and reading news.','View repository','https://github.com/YusufGunderwala/Jarvis'],
  ['Movie Guide','JavaScript','Search a movie catalog and see its poster, rating, and synopsis.','View repository','https://github.com/YusufGunderwala/Movie-Information'],
  ['Hotel Management System','Python','A room and guest management project with check-in, checkout, and reporting.','View repository','https://github.com/YusufGunderwala/-Hotel-Management-System-in-Python'],
  ['Google Gemini in Python','Python','An interactive Python script that sends questions to Gemini and formats the responses.','View repository','https://github.com/YusufGunderwala/Google-Gemini-Using-Python-'],
  ['Random Password Generator','JavaScript','A browser tool for adjusting password length and character types.','View repository','https://github.com/YusufGunderwala/RandPassGenerator']
];
export function Safari(root){
  root.innerHTML='<div class="browser-tools"><button aria-label="Back to project bookmarks">‹</button><input type="search" aria-label="Search project bookmarks" placeholder="Search project bookmarks"></div><div class="bookmark-page"></div>';
  const page=root.lastElementChild,search=root.querySelector('input'),back=root.querySelector('button');
  function bookmarks(){
    back.disabled=true;page.innerHTML='<h2>Project bookmarks</h2>';
    const matches=projects.filter(p=>(p[0]+' '+p[1]).toLowerCase().includes(search.value.trim().toLowerCase()));
    for(const p of matches)page.append(button(p[0],()=>open(p),'bookmark'));
    if(!matches.length)page.append('No matching projects.');
  }
  function open(p){
    back.disabled=false;page.replaceChildren();const tag=document.createElement('small'),h=document.createElement('h2'),desc=document.createElement('p');
    tag.textContent=p[1];h.textContent=p[0];desc.textContent=p[2];page.append(tag,h,desc);
    if(p===projects[0]){const im=new Image();im.src='./work/mygcet.webp';im.alt='MyGCET app promo';page.append(im)}
    page.append(link(p[3]+' ↗',p[4]));
  }
  search.oninput=back.onclick=bookmarks;bookmarks();
}
export function Mail(root){
  const recipient='yusufgunderwala0@gmail.com';
  root.innerHTML='<form class="compose"><label>To<input readonly></label><label>Inquiry<select><option>Video editing</option><option>Thumbnail design</option><option>App development</option><option>General inquiry</option></select></label><label>Subject<input required placeholder="Project inquiry"></label><textarea required aria-label="Your message" placeholder="Tell Yusuf about your project…"></textarea><footer><button>Open in my email app ↗</button></footer></form>';
  const form=root.firstChild,[to,subject]=form.querySelectorAll('input'),type=form.querySelector('select'),body=form.querySelector('textarea');
  to.value=recipient;subject.value='Video editing inquiry';
  try{const saved=JSON.parse(localStorage.getItem('studio-mail-draft'));if(saved){type.value=saved.type;subject.value=saved.subject;body.value=saved.body}}catch{}
  type.onchange=()=>{subject.value=type.value+' inquiry';persist()};
  function persist(){try{localStorage.setItem('studio-mail-draft',JSON.stringify({type:type.value,subject:subject.value,body:body.value}))}catch{}}
  form.oninput=persist;form.onsubmit=e=>{e.preventDefault();location.href='mailto:'+recipient+'?subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(body.value)};
}
export function Preview(root){
  root.innerHTML='<section class="resume-viewer" aria-label="Résumé viewer">' +
    '<div class="resume-toolbar"><div class="resume-title"><strong>Résumé</strong><span>Yusuf Gundarwala</span></div><div class="resume-actions"></div></div>' +
    '<div class="resume-paper"><img src="./resume-page.png?v=20261205" width="1323" height="1871" decoding="async" alt="Yusuf Gundarwala’s résumé. Download the PDF for selectable text."></div></section>';
  const toolbar = root.querySelector('.resume-actions');
  const print = parent === window
    ? link('Print', './print.html?v=20261205')
    : button('Print at desk', () => parent.postMessage('print-resume', location.origin));
  const download = link('Download PDF', resume, true);
  download.className = 'resume-download';
  toolbar.append(download, print);
}
