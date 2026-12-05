// Run locally only. OAuth credentials and tokens never enter public/ or browser code.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {randomBytes,timingSafeEqual}=require('node:crypto');
const {OAuth2Client}=require('google-auth-library');
const {authFile}=require('../server/gmail-config.cjs');
const OWNER='yusufgunderwala0@gmail.com',PORT=4196;
const REDIRECT='http://127.0.0.1:4196/oauth2/callback';
const SCOPE='https://www.googleapis.com/auth/gmail.send';
function validState(expected,received){
 if(typeof received!=='string')return false;
 const a=Buffer.from(expected),b=Buffer.from(received);
 return a.length===b.length&&timingSafeEqual(a,b);
}
async function main(){
 const filename=path.resolve(process.argv[2]||path.join(__dirname,'../private/gmail-client.json'));
 if(!fs.existsSync(filename)){console.log('Save the downloaded Google OAuth web-client JSON as private/gmail-client.json, then run npm run gmail:connect.');return;}
 const config=JSON.parse(fs.readFileSync(filename,'utf8')).web;
 if(!config?.client_id||!config.client_secret||!config.redirect_uris?.includes(REDIRECT))throw Error('Use a Web application OAuth client with redirect URI '+REDIRECT);
 const client=new OAuth2Client(config.client_id,config.client_secret,REDIRECT);
 const {codeVerifier,codeChallenge}=await client.generateCodeVerifierAsync();
 const state=randomBytes(32).toString('hex'),launch=randomBytes(24).toString('hex');
 let consumed=false;
 const url=client.generateAuthUrl({access_type:'offline',prompt:'consent',login_hint:OWNER,scope:['openid','email',SCOPE],state,code_challenge:codeChallenge,code_challenge_method:'S256'});
 const page=(res,code,title,message)=>{
  res.writeHead(code,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><title>'+title+'</title><style>body{font:18px/1.65 system-ui;max-width:650px;margin:12vh auto;padding:24px;color:#273b35;background:#f2f1eb}h1{line-height:1.2}a{color:#29483c}</style><h1>'+title+'</h1><p>'+message+'</p>');
 };
 const server=http.createServer(async(req,res)=>{
  if(req.headers.host!==`127.0.0.1:${PORT}`||req.method!=='GET')return page(res,403,'Request rejected','Use the local setup link from your terminal.');
  const request=new URL(req.url,'http://127.0.0.1:'+PORT);
  if(request.pathname==='/connect'&&validState(launch,request.searchParams.get('key'))&&!consumed){
   res.writeHead(302,{Location:url,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end();return;
  }
  if(request.pathname!=='/oauth2/callback')return page(res,404,'Not found','Use the setup link printed in your terminal.');
  if(consumed||!validState(state,request.searchParams.get('state')))return page(res,400,'Authorization rejected','The authorization session is invalid or already used. Run the setup again.');
  consumed=true;
  if(request.searchParams.has('error'))return page(res,400,'Connection cancelled','No account was connected. Close this tab and run the setup again when ready.');
  try{
   const code=request.searchParams.get('code');if(!code)throw Error('Missing authorization code');
   const {tokens}=await client.getToken({code,codeVerifier});
   if(!tokens.id_token||!tokens.refresh_token||!tokens.scope?.split(' ').includes(SCOPE))throw Error('Required authorization missing');
   const ticket=await client.verifyIdToken({idToken:tokens.id_token,audience:config.client_id});
   const identity=ticket.getPayload();
   if(identity.email!==OWNER||!identity.email_verified)throw Error('Wrong owner account');
   fs.mkdirSync(path.dirname(authFile),{recursive:true});
   const payload={owner:OWNER,GMAIL_CLIENT_ID:config.client_id,GMAIL_CLIENT_SECRET:config.client_secret,GMAIL_REFRESH_TOKEN:tokens.refresh_token};
   fs.writeFileSync(authFile+'.tmp',JSON.stringify(payload),{mode:0o600});fs.renameSync(authFile+'.tmp',authFile);
   page(res,200,'Gmail connected','The portfolio can now send enquiries using your authorized Gmail account. Return to the portfolio contact page for the delivery test.');
   console.log('Owner Gmail authorization saved privately. No email has been sent yet.');
   clearTimeout(expiry);server.close();
  }catch{
   page(res,400,'Gmail was not connected','Use the portfolio owner account, approve email sending, and check that Gmail API is enabled. Run the setup again. No credentials were printed or saved from this attempt.');
   clearTimeout(expiry);server.close();
  }
 });
 const expiry=setTimeout(()=>{console.log('Setup expired. Run npm run gmail:connect again.');server.close();},10*60*1000);
 server.on('error',()=>{clearTimeout(expiry);console.error('Local setup could not start; check whether port 4196 is already in use.');process.exitCode=1;});
 server.listen(PORT,'127.0.0.1',()=>console.log('Authorize the portfolio owner in your browser: http://127.0.0.1:'+PORT+'/connect?key='+launch));
}
module.exports={validState};
if(require.main===module)main().catch(error=>{console.error(error.message.startsWith('Use a Web application')?error.message:'Could not read Google OAuth credentials. Check the local JSON file.');process.exitCode=1;});
