const films = [
  ['mygcet','MyGCET App Promo','av3O66M1BN0'], ['gcet-alumni','GCET Alumni 2025','V4QfTuCvSGs'],
  ['luggage','Praan Protect · Luggage Safety','KmRI5HB3llg'], ['accident','Praan Protect · Accident Response','Sy3MbZP-ybE'],
  ['bees','The Vital Role of Honey Bees','zHtGJ7SJsr4'], ['chandipura','Chandipura Virus Explained','_KGVVvLw618'],
  ['pakistan-burning','Why Pakistan Is Becoming One of the Hottest Countries','rxFlbfpAPs4'],
  ['peepal','Why the Peepal Tree Is Special','8Sc7TjdXb-E'],
  ['firecrackers','Firecrackers: A Gift or Curse?','4kZMij99kAE'],
  ['election-ink','India’s Election Ink','q8Eae-kkwFM']
];
// Thumbnail-only commissions must not imply a video-editing credit.
const thumbnailOnlyShorts = [
  ['shortest-war','Shortest War in History','syXRuQQM1Bk'],
  ['boiling-river','The Boiling River','qAzOBgosZjs']
];
const sharedShorts = [
  ['black-box','Inside a Black Box','3LOnxNtwXPU'],
  ['sun-disappeared','What If the Sun Disappeared?','wdoeAwbKb6I'],
  ['richest-village','India’s Richest Village','wC_KZFt_yAs'],
  ['auto-rickshaw','The Auto Rickshaw Story','KdfiPdsO17w'],
  ['nestle','Nestlé’s Infant Formula','s1nr3qulalM'],
  ['pincode','What Does Your PIN Code Mean?','20_eBTe0wMM'],
  ['congress-grass','The Truth About Congress Grass','qmuzTy5V5So']
];
// These three editing credits are recorded in the original portfolio.
// Published video previews are not added to the thumbnail-design collection.
const paddedShorts = [
  ['national-anthem','India’s National Anthem','QE0eN-mpo5U'],
  ['village-names','India’s Village Names','EOyvGaddCec'],
  ['sugar-reality','Alia Bhatt and Sugar: A Reality Check','jhRSySAX9FA']
];
const shorts = [...sharedShorts, ...paddedShorts];
const paddedShortKeys = new Set(paddedShorts.map(([key]) => key));

// These YouTube covers wrap the original 9:16 artwork in a wider image.
export function frameShortCover(image, key) {
  if (paddedShortKeys.has(key)) image.classList.add('crop-short-cover');
}
const landscape = [
  ['laundry','Laundry Empire'], ['bees','Honey Bees Need Help!'], ['air-crisis','Pakistan’s Air Crisis'],
  ['diamond','Diamond Scam?'], ['antarctic','Antarctic Hell'], ['climate-change','Climate Change in Pakistan'],
  ['mohak','Mohak Mangal / ANI'], ['plastic-crisis','Plastic Crisis!'], ['deep-sea','Deep Sea Mystery'],
  ['water-crisis','Water Crisis!'], ['chandipura','Chandipura Virus'], ['pakistan-burning','Pakistan Is Burning'],
  ['maria','Maria Ezzy'], ['fdx','Fdx Artist']
];
export const shortThumbnails=[...thumbnailOnlyShorts,...sharedShorts,
  ['maria-short','Maria Ezzy · The Biggest Challenges'],
  ['cg-explained','CG Generalist Explained!']
];
// Each collection has its own aspect ratio and playback behaviour.
export const externalEdits=[];
export const collections=[
  {name:'Shorts thumbnails',kind:'Shorts',entries:shortThumbnails,portrait:true},
  {name:'Long video thumbnails',kind:'Long form',entries:landscape},
  {name:'Long video edits',kind:'Films',entries:films.filter(p=>['bees','chandipura','pakistan-burning','peepal','firecrackers','election-ink'].includes(p[0]))},
  {name:'Advertisements',kind:'Films',entries:films.filter(p=>['luggage','accident'].includes(p[0]))},
  {name:'GCET Alumni',kind:'Films',entries:films.filter(p=>p[0]==='gcet-alumni')},
  {name:'Product Films',kind:'Films',entries:films.filter(p=>p[0]==='mygcet')},
  {name:'YouTube Shorts',kind:'Films',entries:shorts,portrait:true},
  {name:'Podcasts & interviews',kind:'Local films',entries:[['maria','Maria Ezzy'],['fdx','Fdx Artist'],['maria-short','Maria Ezzy · The Biggest Challenges'],['cg-explained','CG Generalist Explained!']]},
  ...(externalEdits.length?[{name:'External screenings',kind:'External',entries:externalEdits}]:[])
];
const icons = {
  Portfolio:'<path d="M3 7.5h6l1.8 2H21v9H3z"/><path d="M3 8V6h6l1.5 1.5H20v2"/>',
  Films:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  Thumbnails:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.3"/><path d="m4 18 6-6 4 3 3-4 4 5"/>',
  back:'<path d="m14 5-7 7 7 7"/>', next:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
function icon(name){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+icons[name]+'</svg>';
}
function control(label, action, glyph){
  const b=document.createElement('button');
  b.type='button'; b.onclick=action;
  if(glyph){b.innerHTML=icon(glyph);b.setAttribute('aria-label',label);b.title=label}
  else b.textContent=label;
  return b;
}
function external(label, url){
  const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener';return a;
}
export function quickLook(root, entries, index, kind, trigger){
  const dialog=document.createElement('dialog');
  dialog.className='quick-look';dialog.setAttribute('aria-label','Quick Look');
  dialog.innerHTML='<div class="ql-bar"><strong></strong><span></span></div><div class="ql-stage"></div><div class="ql-foot"></div>';
  const bar=dialog.querySelector('.ql-bar'), stage=dialog.querySelector('.ql-stage'), foot=dialog.querySelector('.ql-foot');
  const previous=control('Previous artwork',()=>show(index-1),'back');
  const next=control('Next artwork',()=>show(index+1),'next');
  const close=control('Close preview',()=>dialog.close(),'close');
  bar.prepend(close);bar.append(previous,next);
  function show(position){
    index=position;
    const [key,title,id]=entries[index];bar.querySelector('strong').textContent=title;
    bar.querySelector('span').textContent=(index+1)+' / '+entries.length;
    previous.disabled=index===0;next.disabled=index===entries.length-1;
    const art=new Image();art.src='./work/'+key+'.webp?v=cover2';art.alt=title;frameShortCover(art,key);
    stage.replaceChildren(art);foot.replaceChildren();
    if(kind==='Local films'){
      const play=control('Play video',()=>{
        const video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='none';
        video.poster=art.src;video.src='./media/'+key+'.mp4';video.setAttribute('aria-label',title);stage.replaceChildren(video);video.play().catch(()=>{});play.remove();
      });foot.append(play);
    }else if(kind==='External'){
      const note=document.createElement('span');note.textContent='Original release · Opens on the publisher’s site';
      foot.append(note,external('Watch original release ↗',id));
    }else if(kind==='Films'){
      const play=control('Play film',()=>{
        const player=document.createElement('iframe');
        player.title=title;player.referrerPolicy='strict-origin-when-cross-origin';
        player.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';player.allowFullscreen=true;
        const params=new URLSearchParams({autoplay:'1',playsinline:'1',origin:location.origin});
        player.src='https://www.youtube-nocookie.com/embed/'+id+'?'+params;
        const retry=control('Retry with standard YouTube player',()=>{player.src='https://www.youtube.com/embed/'+id+'?'+params;retry.remove();});
        stage.replaceChildren(player);play.replaceWith(retry);
      });
      foot.append(play,external('Watch on YouTube ↗','https://youtu.be/'+id));
    }else{
      const info=document.createElement('span');
      info.textContent=kind==='Shorts'?'Shorts thumbnail':'Long-form thumbnail';foot.append(info);
      if(kind==='Shorts'&&id)foot.append(external('View Short ↗','https://www.youtube.com/shorts/'+id));
    }
  }
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.key==='ArrowLeft'&&!previous.disabled){event.preventDefault();show(index-1)}
    if(event.key==='ArrowRight'&&!next.disabled){event.preventDefault();show(index+1)}
  });
  dialog.addEventListener('close',()=>{dialog.remove();trigger.focus({preventScroll:true})},{once:true});
  root.append(dialog);show(index);dialog.showModal();close.focus();
}

export function Finder(root){
  const history=['Creative Library'];let position=0;
  const win=root.closest('.win'), header=win.querySelector('header');
  header.querySelector('strong').remove();
  const back=control('Back',()=>{position--;render()},'back');
  const forward=control('Forward',()=>{position++;render()},'next');
  const title=document.createElement('h2');
  const search=document.createElement('input');search.type='search';search.placeholder='Search this folder';search.setAttribute('aria-label','Search creative work');search.className='finder-search';search.oninput=render;
  header.append(back,forward,title,search);
  root.innerHTML='<div class="finder-layout"><aside aria-label="Favorites"><small>Favorites</small></aside><section class="finder-pane" aria-label="Files"><div class="finder-grid"></div></section></div><footer class="finder-path"><span></span><small></small></footer>';
  const side=root.querySelector('aside'), grid=root.querySelector('.finder-grid');
  for(const name of ['Creative Library',...collections.map(c=>c.name)]){
    const link=control(name,()=>navigate(name));
    link.innerHTML=icon(name==='Creative Library'?'Portfolio':name.includes('thumbnail')?'Thumbnails':'Films')+'<span>'+name+'</span>';link.title=name;link.setAttribute('aria-label',name);side.append(link);
  }
  function navigate(name){
    if(name===history[position])return;
    search.value='';
    history.splice(position+1,history.length,name);position++;render();
  }
  function render(){
    const folder=history[position],home=folder==='Creative Library',collection=collections.find(c=>c.name===folder);
    const query=search.value.trim().toLowerCase();
    const entries=(home?collections.map(c=>[c.name,c.name]):collection.entries).filter(p=>p[1].toLowerCase().includes(query));
    title.textContent=folder;back.disabled=position===0;forward.disabled=position===history.length-1;
    for(const b of side.querySelectorAll('button'))b.setAttribute('aria-current',String(b.title===folder));
    grid.className='finder-grid '+(home?'directories':collection.portrait?'portraits':'landscapes');
    grid.replaceChildren();
    for(const [i,[key,label]] of entries.entries()){
      const file=control(label,()=>home?navigate(key):quickLook(root,entries,i,collection.kind,file));
      file.className='finder-file';
      if(home){
        const collection=collections.find(c=>c.name===key);
        const folderIcon=document.createElement('span');
        folderIcon.className='folder-symbol';
        folderIcon.setAttribute('aria-hidden','true');
        folderIcon.innerHTML=icon(collection.kind==='Shorts'||collection.kind==='Long form'?'Thumbnails':'Films');
        file.prepend(folderIcon);
        const count=document.createElement('small');
        count.textContent=(collection.kind==='Shorts'||collection.kind==='Long form'?'Artwork':'Videos')+' · '+collection.entries.length+(collection.entries.length===1?' work':' works');
        file.append(count);
      }
      else {
        const art=new Image();art.loading=i<6?'eager':'lazy';art.decoding='async';art.src='./work/grid/'+key+'.webp';art.alt='';frameShortCover(art,key);
        file.prepend(art);
      }
      grid.append(file);
    }
    grid.parentElement.scrollTop=0;
    if(!entries.length){const empty=document.createElement('p');empty.className='finder-empty';empty.textContent=query?'No matching work. Try another search.':'No releases in this collection yet.';grid.append(empty);}
    root.querySelector('footer span').textContent=home?'Creative Library':'Creative Library  ›  '+folder;
    root.querySelector('footer small').textContent=entries.length+' items';
  }
  render();
}

export { films, shorts, landscape };
