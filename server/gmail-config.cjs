const fs=require('node:fs');
const path=require('node:path');
const authFile=path.resolve(__dirname,'../private/gmail-auth.json');
const keys=['GMAIL_CLIENT_ID','GMAIL_CLIENT_SECRET','GMAIL_REFRESH_TOKEN'];
function gmailConfig(){
 if(keys.every(key=>process.env[key]))return Object.fromEntries(keys.map(key=>[key,process.env[key]]));
 // Hosted deployments must use environment secrets; never bundle owner credential files.
 if(process.env.VERCEL || process.env.NODE_ENV==='production')return null;
 try{
  const value=JSON.parse(fs.readFileSync(authFile,'utf8'));
  if(value.owner!=='yusufgunderwala0@gmail.com'||!keys.every(key=>typeof value[key]==='string'&&value[key]))return null;
  return Object.fromEntries(keys.map(key=>[key,value[key]]));
 }catch{return null;}
}
module.exports={gmailConfig,authFile};
