const seatRate=require("./public/pricing.js");
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const envFile=path.join(__dirname,'.env');
if(fs.existsSync(envFile))process.loadEnvFile(envFile);
const {DatabaseSync}=require('node:sqlite');
const {randomBytes,randomInt,createHmac,scryptSync,timingSafeEqual}=require('node:crypto');
const db=new DatabaseSync(process.env.DB_FILE || 'shows.sqlite');
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,role TEXT,salt TEXT,hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS shows(id INTEGER PRIMARY KEY,title TEXT,kind TEXT,venue TEXT,city TEXT,starts TEXT,price INTEGER,owner INTEGER);
CREATE TABLE IF NOT EXISTS tickets(ref TEXT PRIMARY KEY,user INTEGER,show INTEGER,total INTEGER);
CREATE TABLE IF NOT EXISTS seats(show INTEGER,seat TEXT,ref TEXT,PRIMARY KEY(show,seat));
CREATE TABLE IF NOT EXISTS pending_signups(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,salt TEXT,hash TEXT,code_hash TEXT,expires INTEGER,attempts INTEGER,sent_at INTEGER);
CREATE TABLE IF NOT EXISTS signup_limits(key TEXT PRIMARY KEY,window_start INTEGER,count INTEGER);`);
process.once('SIGINT', () => {
 db.close();
 process.exit(0);
});
const add=db.prepare('INSERT INTO shows(title,kind,venue,city,starts,price,owner) VALUES(?,?,?,?,?,?,?)');
const kinds=['Cricket','Football','Cinema','Auditorium'];
if(!db.prepare('SELECT id FROM shows LIMIT 1').get()){
 const rows=[['India vs Australia','Cricket','Wankhede Stadium','Mumbai',1499],['Mumbai City vs Bengaluru','Football','Mumbai Football Arena','Mumbai',499],['Interstellar','Cinema','PVR ICON, Andheri','Mumbai',350],['After Hours Live','Auditorium','NCPA, Nariman Point','Mumbai',999]];
 for(const [i,r] of rows.entries()){const date=new Date(Date.now()+(7+i)*86400000).toISOString().slice(0,10);add.run(...r.slice(0,4),date+'T19:00',r[4],null)}
}
const all=(sql,...p)=>db.prepare(sql).all(...p), one=(sql,...p)=>db.prepare(sql).get(...p);
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
const validText=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const sessionCookie=(token,seconds)=>'sid='+token+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+seconds+(process.env.COOKIE_SECURE==='1'?'; Secure':'');
function limit(key,max,windowMs){
 const now=Date.now(), row=one('SELECT * FROM signup_limits WHERE key=?',key);
 if(!row||now-row.window_start>=windowMs)db.prepare('INSERT OR REPLACE INTO signup_limits VALUES(?,?,1)').run(key,now);
 else {if(row.count>=max)fail('Too many attempts. Please try again later.',429);db.prepare('UPDATE signup_limits SET count=count+1 WHERE key=?').run(key)}
}
function codeHash(id,code){return createHmac('sha256',process.env.OTP_SECRET).update(id+':'+code).digest('hex')}
async function sendCode(email,code){
 if(!process.env.RESEND_API_KEY||!process.env.RESEND_FROM||!process.env.OTP_SECRET)fail('Email verification is not configured. Please try again later.',503);
 let response;
 try{response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESEND_FROM,to:[email],subject:'Your BookMyShow verification code',text:'Your verification code is '+code+'. It expires in 10 minutes.'})})}catch{fail('Could not send the verification email. Please try again.',503)}
 if(!response.ok){
   const error=await response.json().catch(()=>({}));
   console.error('Resend delivery failed',response.status,error.name);
   if(/only send testing emails/i.test(error.message||''))fail('Email delivery is in test mode. Use the Resend account email or ask the administrator to configure a verified sender domain.',503);
   if(/domain.*not verified/i.test(error.message||''))fail('The sending domain needs verification. Please contact the portal administrator.',503);
   if(response.status===401)fail('Email delivery credentials need attention. Please contact the portal administrator.',503);
   fail('Could not send the verification email. Please try again.',503);
 }
}
function startSession(res,account){const sid=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sid,account.id,Date.now()+604800000);res.setHeader('Set-Cookie',sessionCookie(sid,604800));return {id:account.id,name:account.name,role:account.role}}
http.createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 try{
 if(!pathname.startsWith('/api/')){
 const file=path.join(__dirname,'public',pathname==='/'?'index.html':pathname);
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())fail('Page unavailable',404);
 res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream');return fs.createReadStream(file).pipe(res)
 }
 res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
 const token=(req.headers.cookie||'').match(/(?:^|; )sid=([a-f0-9]+)/)?.[1]||'';
 let user=one('SELECT u.id,name,role FROM users u JOIN sessions s ON s.user=u.id WHERE token=? AND expires>?',token,Date.now());
 let data={},result;
 if(req.method==='POST'){let body='';for await(const chunk of req){body+=chunk;if(body.length>10000)fail('Request too large')}try{data=JSON.parse(body)}catch{fail('Invalid request')}}
 const route=req.method+' '+pathname;
 if(route==='GET /api/home')result={user:user||null,shows:all('SELECT * FROM shows WHERE starts>? ORDER BY starts',new Date(Date.now()+19800000).toISOString().slice(0,16))};
 else if(['POST /api/login','POST /api/signup'].includes(route)){
 const {name,password,role}=data,email=String(data.email||'').trim().toLowerCase();
 if(!['owner','user'].includes(role)||!/^\S+@\S+\.\S+$/.test(email)||!validText(password,256))fail('Enter a valid email and password');
 if(route.endsWith('signup')){
 if(!validText(name,80)||password.length<8)fail('Enter your name and a password of at least 8 characters');
 if(email.length>254)fail('Enter a valid email');
 if(one('SELECT id FROM users WHERE email=?',email))fail('Email already registered');
 if(!process.env.RESEND_API_KEY||!process.env.RESEND_FROM||!process.env.OTP_SECRET)fail('Email verification is not configured. Please try again later.',503);
 const previous=one('SELECT * FROM pending_signups WHERE email=?',email);
 if(previous && Date.now()-previous.sent_at<60000){
   if(previous.role!==role || previous.name!==name.trim() ||
      !timingSafeEqual(Buffer.from(previous.hash,'hex'),scryptSync(password,previous.salt,64)))
     fail('Please wait a minute before requesting another code.',429);
   result={signupId:previous.id,email};
 }else{
 limit('ip:'+req.socket.remoteAddress,20,3600000);limit('email:'+email,5,3600000);
 const id=randomBytes(32).toString('hex'),salt=randomBytes(16).toString('hex'),code=String(randomInt(1000000)).padStart(6,'0'),now=Date.now();
 db.prepare('INSERT OR REPLACE INTO pending_signups VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,email,name.trim(),role,salt,scryptSync(password,salt,64).toString('hex'),codeHash(id,code),now+600000,0,now);
 try{await sendCode(email,code)}catch(e){db.prepare('DELETE FROM pending_signups WHERE id=?').run(id);throw e}
 result={signupId:id,email};
 }
 }else{
 const account=one('SELECT * FROM users WHERE email=? AND role=?',email,role);
 if(!account||!timingSafeEqual(Buffer.from(account.hash,'hex'),scryptSync(password,account.salt,64)))fail('Email, password or account type is incorrect',401);
 result=startSession(res,account)}
 }else if(route==='POST /api/signup/resend'){
 const pending=one('SELECT * FROM pending_signups WHERE id=?',String(data.signupId||''));if(!pending)fail('Signup expired. Please start again.');
 if(Date.now()-pending.sent_at<60000)fail('Please wait a minute before requesting another code.',429);
 limit('ip:'+req.socket.remoteAddress,20,3600000);limit('email:'+pending.email,5,3600000);
 const code=String(randomInt(1000000)).padStart(6,'0'),now=Date.now();
 db.prepare('UPDATE pending_signups SET code_hash=?,expires=?,sent_at=? WHERE id=?').run(codeHash(pending.id,code),now+600000,now,pending.id);
 await sendCode(pending.email,code);result={};
 }else if(route==='POST /api/signup/verify'){
 const pending=one('SELECT * FROM pending_signups WHERE id=?',String(data.signupId||''));
 if(!pending)fail('Signup expired. Please start again.');
 if(pending.expires<=Date.now())fail('Code expired. Request a new code.');
 if(pending.attempts>=5)fail('Too many incorrect attempts. Please start again.',429);
 limit('verify-ip:'+req.socket.remoteAddress,50,3600000);
 db.prepare('UPDATE pending_signups SET attempts=attempts+1 WHERE id=?').run(pending.id);
 if(typeof data.code!=='string'||!/^\d{6}$/.test(data.code)||!timingSafeEqual(Buffer.from(pending.code_hash,'hex'),Buffer.from(codeHash(pending.id,data.code),'hex')))fail('Incorrect code. Please try again.');
 db.exec('BEGIN IMMEDIATE');try{
 const inserted=db.prepare('INSERT INTO users(name,email,role,salt,hash) VALUES(?,?,?,?,?)').run(pending.name,pending.email,pending.role,pending.salt,pending.hash);
 db.prepare('DELETE FROM pending_signups WHERE id=?').run(pending.id);
 result=startSession(res,{id:Number(inserted.lastInsertRowid),name:pending.name,role:pending.role});db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');if(e.message.includes('UNIQUE'))fail('Email already registered');throw e}
 }else if(route==='POST /api/logout'){db.prepare('DELETE FROM sessions WHERE token=?').run(token);res.setHeader('Set-Cookie',sessionCookie('',0));result={}}
 else if(route==='POST /api/shows'){
 if(user?.role!=='owner')fail('Owner login required',403);
 const {title,kind,venue,city,starts,price}=data;
 if(![title,venue,city].every(v=>validText(v,100))||!kinds.includes(kind)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(starts)||!(Date.parse(starts+'+05:30')>Date.now())||!Number.isInteger(price)||price<1||price>100000)fail('Check show details, future date and ticket price');
 add.run(title,kind,venue,city,starts,price,user.id);result={}
 }else if(req.method==='GET'&&/^\/api\/seats\/\d+$/.test(pathname))result=all('SELECT seat FROM seats WHERE show=?',Number(pathname.split('/').pop())).map(r=>r.seat);
 else if(route==='POST /api/book'){
 if(user?.role!=='user')fail('Ticket buyer login required',403);
 const show=one('SELECT * FROM shows WHERE id=?',data.id), seats=data.seats;
 if(!show||Date.parse(show.starts+'+05:30')<=Date.now()||!Array.isArray(seats)||!seats.length||seats.length>8||new Set(seats).size!==seats.length||!seats.every(s=>(['Football','Cricket'].includes(show.kind)?/^[1-4]-[A-K]([1-9]|[12][0-9]|30)$/:/^[1-4]-[A-F]([1-9]|10)$/).test(s)))fail('Choose up to eight available seats');
 const ref=randomBytes(6).toString('hex').toUpperCase();db.exec('BEGIN IMMEDIATE');try{
 db.prepare('INSERT INTO tickets VALUES(?,?,?,?)').run(ref,user.id,show.id,seats.reduce((sum,id)=>sum+seatRate(show,id),0));
 for(const seat of seats)db.prepare('INSERT INTO seats VALUES(?,?,?)').run(show.id,seat,ref);
 db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');if(e.message.includes('UNIQUE'))fail('A seat was just booked. Choose again.',409);throw e}result={ref}
 }else if(route==='GET /api/tickets'){if(!user)fail('Sign in first',403);result=all('SELECT t.ref,t.total,s.*,group_concat(b.seat) seats FROM tickets t JOIN shows s ON s.id=t.show JOIN seats b ON b.ref=t.ref WHERE t.user=? GROUP BY t.ref ORDER BY t.rowid DESC',user.id)}
 else fail('Page unavailable',404);
 res.end(JSON.stringify(result))
 }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.status?e.message:'Something went wrong'}))}
}).listen(Number(process.env.PORT||process.argv.find((v,i)=>process.argv[i-1]==='--port')||3000),'0.0.0.0');
