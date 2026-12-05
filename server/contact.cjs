const express=require('express');
const MailComposer=require('nodemailer/lib/mail-composer');
const {gmailConfig}=require('./gmail-config.cjs');
const {contactEmail}=require('./contact-email.cjs');
const owner='yusufgunderwala0@gmail.com';
const services=['General message','Video editing','Thumbnail design','Website development','Mobile app development','Python / automation'];
const production = process.env.NODE_ENV === 'production';
const contactOrigin = process.env.CONTACT_ORIGIN;
const allowedOrigins = contactOrigin ? contactOrigin.split(',').map(value => value.trim()).filter(Boolean) : [];
const ready = () => Boolean(gmailConfig() && (!production || contactOrigin));
const singleMailbox = /^[a-z0-9.!#$%&'*+/=?^_{}|~-]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const parseJson = express.json({limit:4400000});
function contactJson(req, res, next) {
    parseJson(req, res, error => {
        if (!error) { next(); return; }
        const tooLarge = error.status === 413;
        res.status(tooLarge ? 413 : 400).json({
            message: tooLarge ? 'The message is too large.' : 'Please check your form and try again.',
        });
    });
}
module.exports=function contact(app){
 const attempts=new Map();
 app.get('/api/contact/status',(_req,res)=>{res.set?.('Cache-Control','no-store');res.json({ready:ready()});});
 app.post('/api/contact',contactJson,async(req,res)=>{
  res.set?.('Cache-Control','no-store');
  if(production&&!contactOrigin)return res.status(503).json({message:'Please email Yusuf directly.'});
  const origin=req.get('origin');if(!origin||!(allowedOrigins.length?allowedOrigins:[`${req.protocol}://${req.get('host')}`]).includes(origin))return res.status(403).json({message:'Please send from the portfolio contact form.'});
  const config=gmailConfig();
  if(!config)return res.status(503).json({message:'The form is not connected yet. Please email Yusuf directly.'});
  const now=Date.now();for(const [ip,value] of attempts)if(now-value.start>3600000)attempts.delete(ip);
  const rate=attempts.get(req.ip)||{start:now,count:0};rate.count++;attempts.set(req.ip,rate);if(rate.count>5)return res.status(429).json({message:'Too many requests. Please try again in an hour.'});
  const {name,email,service,message,website,attachments=[]}=req.body||{};
  if(website||typeof name!=='string'||!name.trim()||name.length>100||typeof email!=='string'||email.length>254||!singleMailbox.test(email)||typeof message!=='string'||message.trim().length<10||message.length>10000||!services.includes(service)||!Array.isArray(attachments)||attachments.length>3||service==='General message'&&attachments.length)return res.status(400).json({message:'Please check your name, email, service and message.'});
  let total=0;const files=[];
  for(const file of attachments){
   if(!file||typeof file!=='object'||typeof file.data!=='string'||! /^[A-Za-z0-9+/]*={0,2}$/.test(file.data)||!['application/pdf','image/png','image/jpeg'].includes(file.type))return res.status(400).json({message:'Please attach only PNG, JPEG or PDF files.'});
   const content=Buffer.from(file.data,'base64');total+=content.length;
   const valid=file.type==='application/pdf'?content.subarray(0,5).toString()==='%PDF-':file.type==='image/png'?content.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):content[0]===255&&content[1]===216&&content[2]===255;
   if(!valid||total>3*1024*1024)return res.status(400).json({message:'Invalid file or attachments exceed 3 MB.'});
   files.push({filename:(typeof file.name==='string'&&file.name?file.name:'reference').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,100),content,contentType:file.type});
  }
  try{
   const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:config.GMAIL_CLIENT_ID,client_secret:config.GMAIL_CLIENT_SECRET,refresh_token:config.GMAIL_REFRESH_TOKEN,grant_type:'refresh_token'}),signal:AbortSignal.timeout(15000)});
   const token=await tokenResponse.json();if(!tokenResponse.ok||!token.access_token)throw Error('Authorization failed');
   async function send(options){const raw=await new MailComposer({disableFileAccess:true,disableUrlAccess:true,from:{name:"Yusuf Gundarwala",address:owner},...options}).compile().build();const response=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:'Bearer '+token.access_token,'Content-Type':'application/json'},body:JSON.stringify({raw:raw.toString('base64url')}),signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Delivery failed');}
   const enquiry = { name, email, service, message, attachmentCount: files.length };
   await send({
    to: owner, replyTo: { address: email }, subject: 'Portfolio enquiry: ' + service,
    ...contactEmail(enquiry), attachments: files,
   });
   let copySent = true;
   try {
    await send({
     to: { address: email }, replyTo: owner, subject: 'Your message to Yusuf Gundarwala',
     ...contactEmail({ ...enquiry, receipt: true }),
    });
   } catch { copySent = false; }
   res.json({success:true,copySent});
  }catch{res.status(502).json({message:'Delivery could not be confirmed. Please email Yusuf directly before retrying.'});}
 });
};
