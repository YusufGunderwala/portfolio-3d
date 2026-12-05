import {button} from './apps.js?v=7';

// Descriptions from Yusuf's earlier portfolio and the linked public listings.
export const projects = [
  {title:'Craft Studio',category:'Websites',mark:'CS',description:'A website for handcrafted gifts, wedding trousseau and custom hampers, with collection browsing, a product gallery and WhatsApp enquiries.',url:'https://github.com/YusufGunderwala/craft-studio',web:'https://craft-studio-pi.vercel.app/'},
  {title:'MyGCET website',category:'Websites',mark:'GC',description:'The public MyGCET landing page: feature walkthroughs, a weekly timetable preview, app screenshots and Android / Web access. Credited to Abdullah Kapadia and Yusuf Gundarwala.',url:'https://mygcetofficial53.github.io/mygcet/',linkLabel:'Visit live website'},
  {title:'MyGCET',category:'Apps',slug:'mygcet',screens:12,description:'A student companion for GCET: attendance tracking, class timetables and exam results.',url:'https://play.google.com/store/apps/details?id=com.gcet.gcet_student_tracker',web:'https://mygcet.vercel.app/'},
  {title:'FMB Management',category:'Apps',slug:'fmb',screens:11,description:'Community meal management with a menu calendar, meal RSVPs and announcements.',url:'https://play.google.com/store/apps/details?id=com.fmb.management.fmb_management',web:'https://fmb-management.vercel.app/'},
  {title:'Google Gemini using Python',category:'Python',mark:'AI',description:'An earlier Python exploration of the Google Generative AI API: ask questions and format generated responses as Markdown.',url:'https://github.com/YusufGunderwala/Google-Gemini-Using-Python-'},
  {title:'Hotel Management System',category:'Python',mark:'HM',description:'A Python application for room management, guest check-in and check-out, and guest summary reports.',url:'https://github.com/YusufGunderwala/-Hotel-Management-System-in-Python'},
  {title:'Jarvis voice assistant',category:'Python',mark:'JV',description:'A Python voice assistant combining speech recognition and text-to-speech to open websites, launch applications and fetch news.',url:'https://github.com/YusufGunderwala/Jarvis'},
  {title:'WhatsApp Bot',category:'Python',mark:'WA',description:'A Python experiment using PyAutoGUI and the Groq API to automate WhatsApp Web replies in Hindi and English based on message context.',url:'https://github.com/YusufGunderwala/Whatsapp_Bot'}
];

const projectKey = project => project.slug || project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');

export function ProjectShowcase(root){
  root.innerHTML='<h1>Selected projects.</h1><p>Websites, community apps and experiments built with Python.</p><div class="project-filters" role="group" aria-label="Filter projects"></div><div class="project-list"></div>';
  const filters=root.querySelector('.project-filters'),list=root.querySelector('.project-list');
  const requestedProject = new URLSearchParams(location.search).get('project');
  let initialProjectButton;
  const link=(label,url)=>{const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
  function render(filter){
    filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===filter)));
    list.replaceChildren();
    for(const p of projects.filter(p=>filter==='All'||p.category===filter)){
      const card=document.createElement('section');card.className='project-card';
      const header=document.createElement('header'),heading=document.createElement('h2'),description=document.createElement('p');heading.textContent=p.title;description.textContent=p.description;
      const logos={'Craft Studio':'logos/craft-studio.svg','MyGCET website':'mygcet/icon.webp','Google Gemini using Python':'logos/gemini.svg','Hotel Management System':'logos/hotel.svg','Jarvis voice assistant':'logos/jarvis.svg','WhatsApp Bot':'logos/whatsapp.svg'};
      const icon=new Image();icon.src='./projects/'+(p.slug?p.slug+'/icon.webp':logos[p.title]);icon.alt='';icon.width=56;icon.height=56;icon.loading='lazy';icon.decoding='async';icon.className=p.title==='Craft Studio'?'project-logo project-logo-wide':'project-logo';header.append(icon);
      header.append(heading);card.append(header,description);
      const detail=document.createElement('dialog');detail.className='project-detail';detail.setAttribute('aria-label',p.title);
      const close=button('Close project',()=>detail.close()),detailTitle=document.createElement('h2'),detailDescription=document.createElement('p');detailTitle.textContent=p.title;detailDescription.textContent=p.description;detail.append(close,detailTitle,detailDescription);
      const launch=button('View project',()=>{document.body.append(detail);detail.showModal();});launch.className='project-open';
      if (projectKey(p) === requestedProject) initialProjectButton = launch;
      detail.addEventListener('close',()=>{detail.remove();launch.focus();});detail.addEventListener('click',event=>{if(event.target===detail)detail.close();});
      const category=document.createElement('span');category.className='project-category';category.textContent=p.category;card.append(category,launch);
      if(p.screens){
        let index=0;
        const gallery=document.createElement('div');gallery.className='project-gallery';
        const image=new Image();image.loading='lazy';image.decoding='async';image.width=360;image.height=720;
        const enlarge=button('',()=>{const dialog=document.createElement('dialog');dialog.className='project-lightbox';const full=new Image();full.src=image.src;full.alt=image.alt;const close=button('Close screenshot',()=>dialog.close());dialog.append(close,full);dialog.addEventListener('close',()=>{dialog.remove();enlarge.focus();},{once:true});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});document.body.append(dialog);dialog.showModal();});enlarge.className='project-screen';enlarge.append(image);
        const controls=document.createElement('div');controls.className='project-gallery-controls';const count=document.createElement('span');count.setAttribute('aria-live','polite');
        const thumbs=document.createElement('div');thumbs.className='project-thumbnails';thumbs.setAttribute('role','group');thumbs.setAttribute('aria-label',p.title+' screenshots');
        const change=n=>{index=(n+p.screens)%p.screens;image.src='./projects/'+p.slug+'/screen-'+(index+1)+'.webp';image.alt=p.title+' — Play Store screenshot '+(index+1);count.textContent=(index+1)+' / '+p.screens;enlarge.setAttribute('aria-label','Enlarge '+image.alt);Array.from(thumbs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));};
        for(let i=0;i<p.screens;i++){const thumb=button('',()=>change(i));thumb.setAttribute('aria-label','Show '+p.title+' screenshot '+(i+1));const pic=new Image();pic.src='./projects/'+p.slug+'/screen-'+(i+1)+'.webp';pic.alt='';pic.loading='lazy';pic.decoding='async';pic.width=64;pic.height=128;thumb.append(pic);thumbs.append(thumb);}
        const prev=button('←',()=>change(index-1)),next=button('→',()=>change(index+1));prev.setAttribute('aria-label','Previous '+p.title+' screenshot');next.setAttribute('aria-label','Next '+p.title+' screenshot');controls.append(prev,count,next);gallery.append(enlarge,controls,thumbs);detail.append(gallery);change(0);
        const note=document.createElement('p');note.className='project-access';note.textContent='Interactive preview requires an account; screenshots are provided.';detail.append(note);
      }
      const actions=document.createElement('div');actions.className='project-actions';actions.append(link(p.linkLabel||(p.slug?'Google Play':'View source code'),p.url));if(p.web)actions.append(link(p.category==='Websites'?'Visit live website':'Open web version',p.web));
      const shareUrl = new URL('./', location.href);
      shareUrl.search = new URLSearchParams({device:'studio-display', workspace:'compact', project:projectKey(p)}).toString();
      actions.append(link('Open shareable project link ↗',shareUrl.href));
      detail.append(actions);list.append(card);
    }
  }
  for(const name of ['All','Websites','Apps','Python'])filters.append(button(name,()=>render(name)));
  render('All');
  if(initialProjectButton) {
    const launch = initialProjectButton;
    queueMicrotask(() => { if(launch.isConnected) launch.click(); });
  }
}
