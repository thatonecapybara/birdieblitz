'use strict';
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto'),http=require('node:http'),fs=require('node:fs'),{courses,hit}=require('./physics.cjs');
const html=fs.readFileSync(__dirname+'/index.html','utf8').replace('<html lang="en">','<html lang="en" data-tour="1">');
const db=new DatabaseSync(process.env.DB_PATH||'blitz.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS profile(id TEXT PRIMARY KEY, data TEXT, rating INTEGER DEFAULT 800, games INTEGER DEFAULT 0, rev INTEGER DEFAULT 0)');
const account=k=>crypto.createHash('sha256').update(k).digest('hex'),token=()=>crypto.randomBytes(24).toString('hex'),get=id=>db.prepare('SELECT data,rating,games,rev FROM profile WHERE id=?').get(id);
const rooms=new Map(),rates=new Map(),bad=m=>{throw Error(m)},clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9 _-]/g,'').trim().slice(0,13)||'PLAYER';
function score(r){
 if(!r.ranked||r.rated)return;
 const [a,b]=r.members,ra=get(a.id).rating,rb=get(b.id).rating;
 const actual=a.left?0:b.left?1:a.score===b.score?.5:a.score<b.score?1:0;
 let d=Math.round(32*(actual-1/(1+10**((rb-ra)/400))));
 db.exec('BEGIN');
 try{for(const [u,v] of [[a,d],[b,-d]])db.prepare('UPDATE profile SET rating=max(0,rating+?),games=games+1 WHERE id=?').run(v,u.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 r.rated=true
}
function reset(r){r.turn=r.hi%r.members.length;for(let u of r.members)Object.assign(u,{st:0,pos:null,done:false})}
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
function api(x){
 let {action,key,code}=x,id=key&&typeof key==='string'?account(key):'',profile=id&&get(id);
 if(['register','save'].includes(action)&&(!x.data||typeof x.data!=='object'||Array.isArray(x.data)))bad('Invalid profile');
 if(action==='register'){
 key=token();id=account(key);db.prepare('INSERT INTO profile(id,data) VALUES (?,?)').run(id,JSON.stringify(x.data));profile=get(id)
 }
 if(['register','login','save'].includes(action)){
 if(!profile)bad('Unknown player key');
 if(action==='save'){
 if(!db.prepare('UPDATE profile SET data=?,rev=rev+1 WHERE id=? AND rev=?').run(JSON.stringify(x.data),id,x.rev).changes)bad('Newer save found. Sign in again.');
 return {rev:x.rev+1}
 }
 return {key,data:JSON.parse(profile.data),rating:profile.rating,games:profile.games,rev:profile.rev}
 }
 let r=rooms.get(code);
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
 return {seat,started:r.started,ci:r.ci,count:r.count,ranked:r.ranked,forfeit:r.forfeit,rating:r.ranked&&r.end?get(u.id).rating:undefined,members:r.members.map(({name,eq,avatar,left})=>({name,eq,avatar,left})),event:r.log[x.seq|0],seq:x.seq|0}
}
http.createServer(async(req,res)=>{
 const reply=(s,b,t='application/json')=>{res.writeHead(s,{'Content-Type':t,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(b)};
 if(req.method==='GET'&&req.url.split('?')[0]==='/')return reply(200,html,'text/html; charset=utf-8');
 if(req.method!=='POST'||req.url!='/api'||req.headers['content-type']!=='application/json')return reply(404,'{}');
 try{
 let addr=req.socket.remoteAddress;rates.set(addr,(rates.get(addr)||0)+1);if(rates.get(addr)>3000)bad('Slow down');
 let data='';req.setEncoding('utf8');for await(const p of req){data+=p;if(data.length>24000)bad('Request too large')}
 reply(200,JSON.stringify(api(JSON.parse(data))))
 }catch(e){reply(400,JSON.stringify({error:e.constructor===Error&&!e.code?e.message:'Request rejected'}))}
}).listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('Birdie Blitz ready on port '+(process.env.PORT||8080)));
