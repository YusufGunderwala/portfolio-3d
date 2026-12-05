export function Contact(root){
  root.innerHTML=`<div class="contact-layout"><section class="contact-intro"><h1>Start a <br>conversation.</h1><p class="contact-lead">A website, an app, or something creative?<br>Tell me what you have in mind.</p><div class="contact-person"><img src="./portraits/profile-web.jpg" alt="Yusuf Gundarwala" class="contact-portrait" draggable="false"><div><strong>Yusuf Gundarwala</strong><span>Developer &amp; creative professional</span></div></div><div class="contact-direct"><span>Prefer email?</span><a href="mailto:yusufgunderwala0@gmail.com">yusufgunderwala0@gmail.com</a><small>Dahod, Gujarat, India</small></div><div class="contact-social-wrap"><h2>Find me elsewhere</h2></div></section><form class="dev-compose"><div class="compose-heading"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg><div>New message<span>Send a project enquiry or just say hello.</span></div></div><div class="contact-fields"><label>Your name<input name="name" autocomplete="name" required maxlength="100" placeholder="Your full name"></label><label>Email address<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></label></div><fieldset><legend>What can I help with?</legend><div class="service-options"></div></fieldset><label>Your message<textarea name="message" required minlength="10" maxlength="10000" rows="5" placeholder="A little about your idea, what you need, and any timeline you have in mind."></textarea></label><label class="attachment-field">Reference files <span class="optional">Optional</span><input name="files" type="file" multiple accept="image/png,image/jpeg,application/pdf"><small>Up to 3 images or PDFs, 3 MB total.</small></label><label class="contact-honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><div class="contact-send"><button type="submit" disabled>Send message <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 18-8-8 18-2-8-8-2Zm8 2 10-10"/></svg></button><span>I will reply to your email.</span></div><p role="status" aria-live="polite" class="contact-status">Checking message delivery...</p></form></div>`;
  const form=root.querySelector('form'),status=form.querySelector('[role=status]'),submit=form.querySelector('[type=submit]'),files=form.elements.files;
  root.classList.add('contact-workspace');
  const socials=document.createElement('nav');socials.className='contact-socials';socials.setAttribute('aria-label','Social profiles');
  const icons={GitHub:'<path d="M9 20c-5 1-5-3-7-3m14 4v-4c0-1-.3-2-1-2 4-.5 6-2 6-6 0-2-.6-3-1.5-4 .2-1 .2-2-.4-3-2 0-3 1-4 1a14 14 0 0 0-6 0C8 2 7 2 5 2c-.6 1-.6 2-.4 3C3.6 6 3 7 3 9c0 4 2 5.5 6 6-.7.5-1 1-1 2v4"/>',LinkedIn:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 10v7M11 17v-7m0 3c0-4 6-4 6 0v4"/><circle cx="7" cy="7" r=".7"/>',CodePen:'<path d="m12 2 10 7v6l-10 7L2 15V9zM12 2v6m0 8v6M2 9l10 7 10-7M2 15l10-7 10 7"/>',Instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7"/>',YouTube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 6 3-6 3z"/>'};
  for(const [name,url] of [['GitHub','https://github.com/YusufGunderwala'],['LinkedIn','https://www.linkedin.com/in/yusuf-gundarwala-617a06197/'],['CodePen','https://codepen.io/Yusufgunderwala'],['Instagram','https://www.instagram.com/__yusuf.g__/'],['YouTube','https://www.youtube.com/@jigyasaa./videos']]){
    const a=document.createElement('a');a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg><span>'+name+'</span>';a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',name+' (opens in a new tab)');socials.append(a);
  }root.querySelector('.contact-social-wrap').append(socials);
  for(const [i,service] of ['General message','Video editing','Thumbnail design','Website development','Mobile app development','Python / automation'].entries()){
    const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name='service';input.value=service;input.checked=i===0;label.append(input,service);form.querySelector('.service-options').append(label);
  }
  const attachmentField = form.querySelector('.attachment-field');

  function update() {
    const general = form.elements.service.value === 'General message';
    attachmentField.hidden = general;
    if (general) files.value = '';
  }
  form.addEventListener('change', update);
  update();

  if (location.hostname.endsWith('.github.io')) {
    const link = document.createElement('a');
    link.href = 'https://portfolio.yusuf-g.online/laptop/?device=studio-display&workspace=compact&section=contact';
    link.className = 'contact-live-link';
    link.textContent = 'Open the live contact form';
    form.querySelector('.contact-send').replaceChildren(link);
    status.textContent = 'Use the live portfolio to send your message.';
    form.onsubmit = event => event.preventDefault();
    return;
  }

  submit.disabled = false;
  status.textContent = '';

  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled || !form.reportValidity()) return;
    const selected=[...files.files];if(selected.length>3||selected.reduce((sum,f)=>sum+f.size,0)>3*1024*1024){status.textContent='Choose up to 3 files with a combined size under 3 MB.';return;}
    submit.disabled=true;status.textContent='Sending your message...';
    try{
      const attachments=await Promise.all(selected.map(file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve({name:file.name,type:file.type,data:String(reader.result).split(',')[1]});reader.readAsDataURL(file);}))); 
      const response=await fetch('/api/contact',{signal:AbortSignal.timeout(60000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:form.elements.name.value,email:form.elements.email.value,service:form.elements.service.value,message:form.elements.message.value,website:form.elements.website.value,attachments})});
      const result=await response.json().catch(()=>({message:response.status===429?"Too many requests. Please wait a minute before trying again.":response.status===413?"The attachments are too large. Please keep the total under 3 MB.":"Message could not be sent. Please try again later."}));
      if(!response.ok || result.success !== true) throw new Error(result.message || 'Delivery could not be confirmed.');
      form.reset();update();status.textContent=result.copySent?'Message sent. A copy is on its way to your inbox. I will get back to you soon.':'Message sent. I will get back to you soon. The confirmation copy could not be delivered.';
    }catch(error){status.textContent=(error.message || 'Connection failed.')+' Your message is still here.';}finally{submit.disabled=false;}
  };
}
