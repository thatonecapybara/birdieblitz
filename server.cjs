'use strict';
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto'),http=require('node:http'),fs=require('node:fs'),{courses,hit}=require('./physics.cjs');
const html=fs.readFileSync(__dirname+'/index.html','utf8').replace('<html lang="en">','<html lang="en" data-tour="1">');
const db=new DatabaseSync(process.env.DB_PATH||'blitz.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS profile(id TEXT PRIMARY KEY, data TEXT, rating INTEGER DEFAULT 800, games INTEGER DEFAULT 0, rev INTEGER DEFAULT 0)');
const account=k=>crypto.createHash('sha256').update(k).digest('hex'),token=()=>crypto.randomBytes(24).toString('hex'),get=id=>db.prepare('SELECT data,rating,games,rev FROM profile WHERE id=?').get(id);
const rooms=new Map(),rates=new Map(),bad=m=>{throw Error(m)},clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9 _-]/g,'').trim().slice(0,13)||'PLAYER';
const googleReady=!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&process.env.PUBLIC_URL);
db.exec('CREATE TABLE IF NOT EXISTS google_users(sub TEXT PRIMARY KEY, id TEXT); CREATE TABLE IF NOT EXISTS google_sessions(key TEXT PRIMARY KEY,id TEXT,expires INTEGER)');
const pending=new Map(),random=()=>crypto.randomBytes(32).toString('base64url');
const cookie=(req,n)=>String(req.headers.cookie||'').split('; ').find(v=>v.startsWith(n+'='))?.slice(n.length+1);
const origin=()=>process.env.PUBLIC_URL.replace(/\/$/,'');
const secure=()=>origin().startsWith('https:')?'; Secure':'';
function googleStart(req,res){
 if(!googleReady){res.writeHead(503);return res.end('Google sign-in is not configured.')}
 for(const [k,v] of pending)if(v.exp<Date.now())pending.delete(k);
 if(pending.size>5000){res.writeHead(503);return res.end()}
 const state=random(),verifier=random();pending.set(state,{verifier,exp:Date.now()+600000});
 const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 u.search=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:origin()+'/auth/google/callback',response_type:'code',scope:'openid email profile',state,code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
 res.writeHead(302,{'Location':u.href,'Set-Cookie':'bb_oauth='+state+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=600'+secure(),'Cache-Control':'no-store'});res.end()
}
async function googleCallback(req,res,url){
 try{
 const state=url.searchParams.get('state'),p=pending.get(state);
 if(!googleReady||!p||p.exp<Date.now()||cookie(req,'bb_oauth')!==state)throw Error();
 pending.delete(state);
 const tokenRes=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({code:url.searchParams.get('code')||'',client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,redirect_uri:origin()+'/auth/google/callback',grant_type:'authorization_code',code_verifier:p.verifier}),signal:AbortSignal.timeout(10000)});
 const t=await tokenRes.json();if(!tokenRes.ok||!t.access_token)throw Error();
 const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+t.access_token},signal:AbortSignal.timeout(10000)});
 const u=await info.json();if(!info.ok||!u.sub||u.email_verified!==true)throw Error();
 let row=db.prepare('SELECT id FROM google_users WHERE sub=?').get(u.sub),id=row?.id;
 if(!id){
 id=account(token());let data={coins:300,xp:0,holes:0,wins:0,claimed:[],own:['s0','p0','c0','b0','k0'],eq:{s:'s0',p:'p0',c:'c0',b:'b0',k:'k0'},name:clean(u.name)};
 db.prepare('INSERT INTO profile(id,data) VALUES (?,?)').run(id,JSON.stringify(data));
 db.prepare('INSERT INTO google_users VALUES (?,?)').run(u.sub,id)
 }
 const key=random();db.prepare('DELETE FROM google_sessions WHERE expires<?').run(Date.now());
 db.prepare('INSERT INTO google_sessions VALUES (?,?,?)').run(account(key),id,Date.now()+30*86400000);
 res.writeHead(302,{'Location':'/','Set-Cookie':['bb_oauth=; HttpOnly; Path=/; Max-Age=0'+secure(),'bb_google='+key+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000'+secure()],'Cache-Control':'no-store'});res.end()
 }catch{res.writeHead(302,{'Location':'/?google_error=1','Cache-Control':'no-store'});res.end()}
}
function googleSession(req,res){
 const key=cookie(req,'bb_google'),row=key&&db.prepare('SELECT id FROM google_sessions WHERE key=? AND expires>?').get(account(key),Date.now());
 const p=row&&get(row.id);
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
 res.end(JSON.stringify(p?{data:JSON.parse(p.data),rating:p.rating,games:p.games,rev:p.rev}:{ready:googleReady}))
}

function score(r){
 if(!r.ranked||r.rated)return;
 const [a,b]=r.members,ra=get(a.id).rating,rb=get(b.id).rating;
 const actual=a.left?0:b.left?1:a.score===b.score?.5:a.score<b.score?1:0;
 let d=Math.round(32*(actual-1/(1+10**((rb-ra)/400))));
 db.exec('BEGIN');
 try{for(const [u,v] of [[a,d],[b,-d]])db.prepare('UPDATE profile SET rating=max(0,rating+?),games=games+1 WHERE id=?').run(v,u.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 r.rated=true
}
function reset(r){r.turn=((r.first||0)+r.hi)%r.members.length;for(let u of r.members)Object.assign(u,{st:0,pos:null,done:false})}
function step(r,q){
 let u=r.members[r.turn],h=courses[r.ci].holes[r.hi];
 let result=q?hit({...h,wind:{s:Math.min(16,Math.max(0,h.wind.s+1.8*Math.sin(u.st*1.93))),a:h.wind.a+.29*Math.sin(u.st*2.4)}},u.pos,q):null;
 u.pos=result?.end.toArray()||u.pos||[0,.27,0];u.st=q?Math.min(h.par+4,u.st+(result.reason?2:1)):h.par+4;
 if(result?.holed||u.st>=h.par+4){u.done=true;u.card.push(u.st);u.score+=u.st-h.par}
 const event={q,seat:r.turn,st:u.st,pos:u.pos,done:u.done,score:u.score,card:[...u.card]};
 r.log.push(event);r.since=Date.now();
 if(r.members.every(p=>p.done)){
 if(++r.hi===r.count){r.end=true;score(r)}
 else reset(r)
 }else do{r.turn=(r.turn+1)%r.members.length}while(r.members[r.turn].done)
}
function tick(r){
 if(!r.started){r.members=r.members.filter(u=>!u.left&&Date.now()-u.last<50000);return}
 if(r.end)return;
 for(const u of r.members)if(Date.now()-u.last>65000)u.left=true;
 if(r.ranked&&r.members.some(u=>u.left)){r.end=true;r.forfeit=true;score(r);return}
 if(r.members.every(u=>u.left)){r.end=true;return}
 if(Date.now()-r.since>150000)step(r,null);
 while(!r.end&&r.members[r.turn].left)step(r,null)
}
setInterval(()=>{rates.clear();for(const [code,r] of rooms){tick(r);if(!r.members.length||r.members.every(u=>Date.now()-u.last>180000)||Date.now()-r.created>86400000)rooms.delete(code)}},30000).unref();
db.exec('CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,id TEXT UNIQUE,salt TEXT,hash TEXT)');
const derive=require('node:util').promisify(crypto.scrypt),attempts=new Map();
setInterval(()=>attempts.clear(),60000).unref();
function session(req){
 const k=cookie(req,'bb_google');
 return k&&db.prepare('SELECT id FROM google_sessions WHERE key=? AND expires>?').get(account(k),Date.now())?.id
}
async function credentials(x,req,res){
 const name=clean(x.username),pass=x.password;
 if(!/^[A-Za-z0-9_]{3,13}$/.test(x.username||'')||typeof x.username!=='string')bad('Use 3–13 letters, numbers or underscores.');
 if(typeof pass!=='string'||pass.length<8||pass.length>128)bad('Use 8–128 characters for your password.');
 const addr=req.socket.remoteAddress+':'+name;
 attempts.set(addr,(attempts.get(addr)||0)+1);if(attempts.get(addr)>10)bad('Try again in a minute.');
 const user=db.prepare('SELECT * FROM users WHERE name=?').get(name);
 const salt=user?.salt||random(),hash=await derive(pass,salt,64,{N:32768,r:8,p:3,maxmem:67108864});
 let id=user?.id;
 if(x.action==='signup'){
 if(user||db.prepare('SELECT id FROM users WHERE name=?').get(name))bad('Username taken. Try another.');
 id=random();
 const data={name,coins:300,xp:0,holes:0,wins:0,claimed:[],own:['s0','p0','c0','b0','k0','z0'],eq:{s:'s0',p:'p0',c:'c0',b:'b0',k:'k0',z:'z0'}};
 db.exec('BEGIN');
 try{db.prepare('INSERT INTO profile(id,data) VALUES (?,?)').run(id,JSON.stringify(data));db.prepare('INSERT INTO users VALUES (?,?,?,?)').run(name,id,salt,hash.toString('hex'));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }else if(!user||!crypto.timingSafeEqual(hash,Buffer.from(user.hash,'hex')))bad('Incorrect username or password.');
 const k=random();db.prepare('DELETE FROM google_sessions WHERE expires<?').run(Date.now());
 db.prepare('INSERT INTO google_sessions VALUES (?,?,?)').run(account(k),id,Date.now()+2592000000);
 res.setHeader('Set-Cookie','bb_google='+k+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000'+(process.env.RENDER||req.headers['x-forwarded-proto']==='https'?'; Secure':''));
 return {ok:true}
}
function api(x,id){
 let {action,code}=x,profile=id&&get(id);
 if(action==='save'){
 if(!profile)bad('Sign in again.');
 if(!x.data||typeof x.data!=='object'||Array.isArray(x.data))bad('Invalid save');
 if(!db.prepare('UPDATE profile SET data=?,rev=rev+1 WHERE id=? AND rev=?').run(JSON.stringify(x.data),id,x.rev).changes)bad('Newer save found. Sign in again.');
 return {rev:x.rev+1}
 }
 if(action==='queue'){
 if(!profile)bad('Sign in to play ranked.');
 let waiting=[];
 for(const [k,v] of rooms){
 if(!v.ranked||v.end)continue;
 if(!v.started&&(!v.members.length||Date.now()-v.members[0].last>12000)){rooms.delete(k);continue}
 if(v.members.some(m=>m.id===id))bad('Already playing or searching in another tab.');
 if(!v.started&&v.members.length===1)waiting.push(k)
 }
 const u={id,name:clean(x.name),eq:x.eq,avatar:x.avatar,token:token(),score:0,card:[],last:Date.now()};
 if(waiting.length){
 code=waiting[crypto.randomInt(waiting.length)];
 const room=rooms.get(code);
 if(room.members[0].name===u.name)u.name=u.name.slice(0,10)+' P2';
 room.members.push(u);room.started=true;room.since=Date.now();reset(room);room.turn=crypto.randomInt(2);
 room.first=room.turn
 }else{
 if(rooms.size>=400)bad('Server busy');
 code=token();rooms.set(code,{created:Date.now(),members:[u],ci:crypto.randomInt(4),count:3,ranked:true,log:[],hi:0})
 }
 return {token:u.token,code}
 }
 let r=rooms.get(code);
 if((action==='create'||action==='join')&&(x.ranked||r?.ranked))bad('Use ranked matchmaking.');
 if(r?.ranked&&['config','start'].includes(action))bad('Automatic matches only.');
 if(action==='create'||action==='join'){
 if(action==='create'){
 if(rooms.size>=400)bad('Server busy');
 do{code=Array.from({length:6},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('')}while(rooms.has(code));
 r={created:Date.now(),members:[],ci:0,count:x.ranked?3:1,ranked:!!x.ranked,log:[],hi:0};
 }else if(!r||r.started)bad('Room closed or code invalid');
 if(r.members.length>=(r.ranked?2:8))bad('Room is full');
 if(r.ranked&&(!profile||r.members.some(u=>u.id===id)))bad('Ranked requires separate player accounts');
 if(r.ranked&&[...rooms.values()].some(v=>v.ranked&&!v.end&&v.members.some(u=>u.id===id)))bad('Already in a ranked match');
 let u={id:profile?id:null,token:token(),last:Date.now(),name:clean(x.name),eq:x.eq,avatar:x.avatar,score:0,card:[]};
 if(r.members.some(v=>v.name===u.name)){let i=2;while(r.members.some(v=>v.name===u.name.slice(0,9)+' '+i))i++;u.name=u.name.slice(0,9)+' '+i}
 r.members.push(u);rooms.set(code,r);return {token:u.token,code}
 }
 if(!r)bad('Room expired');
 let u=r.members.find(v=>v.token===x.token);if(!u||u.left)bad('Seat expired');
 u.last=Date.now();if(action==='leave')u.left=true;tick(r);
 if(action==='leave')return {};
 let seat=r.members.indexOf(u);
 if(!r.started&&seat===0){
 if(action==='config'&&[0,1,2,3].includes(x.ci)&&[1,3,9,18].includes(x.count)){r.ci=x.ci;r.count=r.ranked?3:x.count}
 if(action==='start'){if(r.members.length<2)bad('Invite another player first');r.started=true;r.since=Date.now();reset(r)}
 }
 if(action==='shot'&&r.started&&!r.end&&seat===r.turn&&x.seq===r.log.length&&x.q){step(r,x.q);tick(r)}
 return {seat,first:r.first,started:r.started,ci:r.ci,count:r.count,ranked:r.ranked,forfeit:r.forfeit,rating:r.ranked&&r.end?get(u.id).rating:undefined,members:r.members.map(({name,eq,avatar,left})=>({name,eq,avatar,left})),event:r.log[x.seq|0],seq:x.seq|0}
}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/auth/google')return googleStart(req,res);
 if(req.method==='GET'&&url.pathname==='/auth/google/callback')return googleCallback(req,res,url);
 if(req.method==='GET'&&url.pathname==='/auth/session')return googleSession(req,res);
 if(req.method==='POST'&&url.pathname==='/auth/logout'){
 let key=cookie(req,'bb_google');if(key)db.prepare('DELETE FROM google_sessions WHERE key=?').run(account(key));
 res.writeHead(200,{'Set-Cookie':'bb_google=; HttpOnly; Path=/; Max-Age=0'+(googleReady?secure():''),'Content-Type':'application/json'});return res.end('{}')
 }

 const reply=(s,b,t='application/json')=>{res.writeHead(s,{'Content-Type':t,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(b)};
 if(req.method==='GET'&&req.url.split('?')[0]==='/')return reply(200,html,'text/html; charset=utf-8');
 if(req.method!=='POST'||req.url!='/api'||req.headers['content-type']!=='application/json')return reply(404,'{}');
 try{
 let addr=req.socket.remoteAddress;rates.set(addr,(rates.get(addr)||0)+1);if(rates.get(addr)>3000)bad('Slow down');
 let data='';req.setEncoding('utf8');for await(const p of req){data+=p;if(data.length>24000)bad('Request too large')}
 const x=JSON.parse(data);reply(200,JSON.stringify(['signup','signin'].includes(x.action)?await credentials(x,req,res):api(x,session(req))))
 }catch(e){reply(400,JSON.stringify({error:e.constructor===Error&&!e.code?e.message:'Request rejected'}))}
}).listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('Birdie Blitz ready on port '+(process.env.PORT||8080)));
