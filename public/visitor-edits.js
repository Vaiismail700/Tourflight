'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sponsors=require('./sponsors');
const secret=process.env.TOURFLIGHT_REVIEW_KEY||'';
let dir=(process.env.TOURFLIGHT_EDITS_DIR||'').trim();
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const sign=(...parts)=>crypto.createHmac('sha256',secret).update(JSON.stringify(parts)).digest('hex');
const eq=(a,b)=>crypto.timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));
const escape=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function decode(s){
 return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|rsquo|lsquo|ndash|mdash);/gi,(m,k)=>{
  if(k.startsWith('#')){const n=Number(k.slice(1).replace(/^x/i,'0x'));return n>0&&n<=1114111?String.fromCodePoint(n):m;}
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',rsquo:'’',lsquo:'‘',ndash:'–',mdash:'—'})[k]||m;
 });
}
let db,opening,stage='KEY';
function setup(){
 if(secret.length<24||!/^[\x21-\x7e]+$/.test(secret))throw Error();
 stage='SQLITE_MODULE';
 const {DatabaseSync}=require('node:sqlite');
 if(typeof DatabaseSync!=='function')throw Error();
 stage='DIRECTORY';
 const pub=fs.realpathSync(path.join(__dirname,'public'));
 let expected;
 if(dir==='HOSTINGER_AUTO'){
  stage='PRIVATE_HOME';
  const app=fs.realpathSync(__dirname);
  const inside=(p,r)=>p===r||p.startsWith(r+path.sep);
  const marker='/domains/tourflight.fly';
  const at=(app+'/').indexOf(marker+'/');
  if(at>=0){
   expected=path.join(app.slice(0,at+marker.length),'tourflight-private');
  }else{
   const home=fs.realpathSync(require('node:os').homedir());
   if(home==='/'||inside(home,app)||inside(home,pub)||home==='/tmp'||home.split('/').some(x=>['public_html','www','htdocs','hbuilds','public'].includes(x)))throw Error();
   expected=path.join(home,'.tourflight.fly-private');
  }
  if(inside(expected,app)||inside(app,expected))throw Error();
  dir=expected;
 }
 if(!dir||!path.isAbsolute(dir))throw Error();
 const unsafe=p=>p===pub||p.startsWith(pub+path.sep)||p.split(path.sep).includes('public_html');
 stage='PRIVATE_PATH';
 if(unsafe(path.resolve(dir)))throw Error();
 stage='CREATE_DIR';
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const root=fs.realpathSync(dir);
 stage='PRIVATE_PATH';
 if(unsafe(root)||(expected&&root!==expected))throw Error();
 if(expected){
  stage='PRIVATE_ACCESS';
  const st=fs.statSync(root);
  if((st.mode&0o077)!==0||st.uid!==process.getuid())throw Error();
 }
 const file=path.join(root,'reviews.sqlite');
 if(fs.existsSync(file)&&fs.lstatSync(file).isSymbolicLink())throw Error();
 stage='OPEN_DB';
 const store=opening=new DatabaseSync(file);
 stage='JOURNAL';
 store.exec('PRAGMA busy_timeout=4000');
 let mode=store.prepare('PRAGMA journal_mode').get().journal_mode;
 if(mode!=='wal'){
  try{store.exec('PRAGMA journal_mode=WAL')}catch(err){
   if(![1,10,14].includes(err.errcode))throw err;
   store.exec('PRAGMA journal_mode=DELETE');
  }
 }
 stage='SCHEMA';
 store.exec(`
 CREATE TABLE IF NOT EXISTS edits(id INTEGER PRIMARY KEY,page TEXT,block TEXT,base INTEGER,original TEXT,proposed TEXT,note TEXT,status TEXT,created INTEGER,decided INTEGER);
 CREATE INDEX IF NOT EXISTS queue ON edits(status,id);
 CREATE INDEX IF NOT EXISTS lookup ON edits(page,block,status);
 CREATE TABLE IF NOT EXISTS live(page TEXT,block TEXT,id INTEGER,PRIMARY KEY(page,block));`);
 stage="SPONSORS";
 sponsors.init(store);initStudio(store);
 db=store;
 // Invalidate sessions from PIN-based versions once, including on an upgrade.
 store.exec('BEGIN IMMEDIATE');
 try{
  const account=sign('owner-login-v108',owner);
  if(store.prepare('INSERT OR IGNORE INTO owner_login(account) VALUES(?)').run(account).changes){
   store.prepare('DELETE FROM sessions WHERE name=?').run(owner);
   store.exec('DROP TABLE IF EXISTS owner_pin');
  }
  store.exec('COMMIT');
 }catch(err){store.exec('ROLLBACK');db=null;throw err;}
}
const owner=(process.env.TOURFLIGHT_ADMIN_USER||'admin').trim().toLowerCase();
const roles=['editor','moderator'];
const powers=['write','allPosts','publish','guides','review','approve','ads','users','activity'];
const defaultsFor=r=>r==='editor'?['write','guides']:['review'];
function rights(n){
 if(n===owner)return powers;
 const s=read('SELECT role,rights FROM staff WHERE name=? AND enabled=1',n);
 return s?(s.rights?JSON.parse(s.rights):defaultsFor(s.role)):[];
}
let catalog;
function directory(){
 if(catalog)return catalog;
 const root=path.join(__dirname,'hotel-heritage'),items=[];
 for(const r of fs.readdirSync(root,{withFileTypes:true})){
  if(!r.isDirectory()||['features','localized'].includes(r.name))continue;
  for(const c of fs.readdirSync(path.join(root,r.name),{withFileTypes:true})){
   if(!c.isDirectory())continue;
   for(const f of fs.readdirSync(path.join(root,r.name,c.name))){
    if(!f.endsWith('.json'))continue;
    const d=JSON.parse(fs.readFileSync(path.join(root,r.name,c.name,f),'utf8'));
    if(d.city&&d.history)items.push([d.city+' · '+c.name.toUpperCase(),'/hotels/'+r.name+'/'+c.name+'/'+encodeURIComponent(d.city)+'.html']);
   }
  }
 }
 const region=new Map(Object.entries(require('./hotel-heritage/regions.json')).flatMap(([k,v])=>v.countries.split(' ').map(c=>[c,k])));
 const existing=new Set(items.map(x=>x[1].replaceAll("'",'%27')));
 const {cities}=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync(path.join(__dirname,'hotel-data/cities.json.gz'))));
 for(const it of items)it[1]=it[1].replaceAll("'",'%27');
 for(const [city,c] of cities){
  const url='/hotels/'+region.get(c)+'/'+c.toLowerCase()+'/'+encodeURIComponent(city).replaceAll("'",'%27')+'.html';
  if(!existing.has(url)&&!(c==='NZ'&&city==='Hamilton, Illinois'))items.push([city+' · '+c+' · Directory',url]);
 }
 return catalog=items.sort((a,b)=>a[0].localeCompare(b[0]));
}
function initStudio(store){
 store.exec(`
 CREATE TABLE IF NOT EXISTS story_images(id TEXT PRIMARY KEY,bytes BLOB,added INTEGER);
 CREATE TABLE IF NOT EXISTS reset_requests(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS owner_login(account TEXT PRIMARY KEY,salt TEXT,digest TEXT,tries INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS staff(name TEXT PRIMARY KEY,role TEXT,salt TEXT,digest TEXT,enabled INTEGER);
 CREATE TABLE IF NOT EXISTS mail_tokens(id TEXT PRIMARY KEY,name TEXT,email TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS resend_wait(address TEXT PRIMARY KEY,until_ms INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS otp_codes(name TEXT PRIMARY KEY,email TEXT,id TEXT,expires INTEGER,tries INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,slug TEXT UNIQUE,author TEXT,title TEXT,summary TEXT,body TEXT,rev INTEGER,updated INTEGER,published TEXT);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,name TEXT,event TEXT,target TEXT,at INTEGER);
 CREATE TABLE IF NOT EXISTS first_submission(id INTEGER PRIMARY KEY,submitted TEXT);
 CREATE TABLE IF NOT EXISTS flags(id INTEGER PRIMARY KEY,name TEXT,flag TEXT);
 `);
 if(!store.prepare('PRAGMA table_info(posts)').all().some(x=>x.name==='seo'))store.exec('ALTER TABLE posts ADD COLUMN seo TEXT');
 if(!store.prepare('PRAGMA table_info(staff)').all().some(x=>x.name==='rights'))store.exec('ALTER TABLE staff ADD COLUMN rights TEXT');
 for(const column of ['display','email'])if(!store.prepare('PRAGMA table_info(staff)').all().some(x=>x.name===column))store.exec('ALTER TABLE staff ADD COLUMN '+column+' TEXT');
 store.exec('CREATE UNIQUE INDEX IF NOT EXISTS staff_email ON staff(email COLLATE NOCASE) WHERE email IS NOT NULL');

}
const all=(sql,...a)=>db.prepare(sql).all(...a);
const audit=(name,event,target='')=>run('INSERT INTO events(name,event,target,at) VALUES(?,?,?,?)',name,event,String(target),Date.now());
const random=()=>crypto.randomBytes(32).toString('hex');
const derive=(p,s)=>require('node:util').promisify(crypto.scrypt)(p,s,64,{N:32768,r:8,p:3,maxmem:67108864}).then(b=>b.toString('hex'));
function field(s,n,min=1){
 if(typeof s!=='string'||s.trim().length<min||s.length>n||s.includes('\0'))fail(400,'Check field length and content.');
 return s.trim();
}
let busy=0;
const ownerMail=(process.env.TOURFLIGHT_ADMIN_EMAIL||'').trim().toLowerCase();
const validMail=v=>typeof v==='string'&&v.length<=254&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(v);
function issueSession(name){
 const token=random(),now=Date.now();
 run('DELETE FROM sessions WHERE expires<=?',now);
 run('INSERT INTO sessions VALUES(?,?,?)',sign(owner,token),name,now+8*3600000);
 audit(name,'login');
 return {token,name,rights:rights(name),role:name===owner?'owner':read('SELECT role FROM staff WHERE name=?',name).role};
}
function validatePassword(p){
 if(typeof p!=='string'||p.trim()!==p||p.length<8||p.length>128||p.includes('\0')||!/[a-zA-Z]/.test(p)||!/[0-9]/.test(p)||!/[!-/:-@[-`{-~]/.test(p))fail(400,'Use 8+ characters including a letter, digit and symbol.');
}
async function ownerLogin(password,change=null){
 const account=sign('owner-login-v108',owner);
 const load=()=>read('SELECT * FROM owner_login WHERE account=?',account);
 const before=load();
 const wait=()=>fail(429,'Too many attempts. Please wait 30 minutes.');
 if(before.blocked>Date.now())wait();
 if(busy>=4)fail(429,'Please retry shortly.');
 busy++;
 try{
  const proof=(value,salt)=>derive(sign('owner-password-v108',owner,value),salt);
  const digest=await proof(password,before.salt||account);
  const valid=before.digest?eq(digest,before.digest):eq(secret,password);
  const salt=valid&&change?random():null;
  const next=salt?await proof(change.password,salt):null;
  const result=transaction(()=>{
   const current=load();
   if(current.blocked>Date.now())wait();
   if(current.salt!==before.salt)fail(409,'Please sign in again.');
   if(!valid){
    const tries=current.tries+1;
    run('UPDATE owner_login SET tries=?,blocked=? WHERE account=?',tries>=5?0:tries,tries>=5?Date.now()+1800000:0,account);
    return {failed:true,locked:tries>=5};
   }
   if(change){
    if(!read('SELECT 1 FROM sessions WHERE id=? AND name=? AND expires>?',change.sid,owner,Date.now()))fail(401,'Please sign in again.');
    run('UPDATE owner_login SET salt=?,digest=? WHERE account=?',salt,next,account);
    run('DELETE FROM sessions WHERE name=?',owner);
    audit(owner,'changed own password');
   }
   run('UPDATE owner_login SET tries=0,blocked=0 WHERE account=?',account);
   return change?{ok:true}:issueSession(owner);
  });
  if(result.locked)wait();
  if(result.failed)fail(401,'Incorrect username or password.');
  return result;
 }finally{busy--}
}
async function studio(req,res,o){
 const action=o.action, now=Date.now();
 const send=x=>json(res,200,x);
 if(action==='forgot'){
  limit(req,'forgot',12);
  const target=field(o.name,48).toLowerCase();
  if(target!==owner)run('INSERT OR IGNORE INTO reset_requests(name,created) SELECT name,? FROM staff WHERE enabled=1 AND name=?',now,target);
  return send({ok:true});
 }
 if(action==='login'){
  limit(req,'login',30);
  const name=field(o.name,48).toLowerCase();
  if(name===owner)return send(await ownerLogin(field(o.password,3000000)));
  const pw=field(o.password,256);
  const staff=read('SELECT * FROM staff WHERE name=?',name);
  if(busy>=4)fail(429,'Please retry shortly.');
  busy++;
  let ok;
  try{
   const digest=await derive(pw,staff?.salt||hash(secret));
   ok=staff?.enabled&&eq(digest,staff.digest)&&read('SELECT 1 FROM staff WHERE name=? AND enabled=1 AND digest=?',name,digest);
  }finally{busy--}
  if(!ok)fail(401,'Incorrect username or password.');
  return send(issueSession(name));
 }
 const sid=sign(owner,(req.headers.authorization||'').replace(/^Bearer /,''));
 const session=read('SELECT name FROM sessions WHERE id=? AND expires>?',sid,now);
 if(!session)fail(401,'Please sign in again.');
 const name=session.name,isOwner=name===owner,role=isOwner?'owner':read('SELECT role FROM staff WHERE name=? AND enabled=1',name)?.role;
 const allow=b=>{if(!b)fail(403,'Permission denied.')};
 allow(role);
 const grants=rights(name),can=k=>grants.includes(k);
 if(action==='changeOwnerPassword'){
  allow(isOwner);
  limit(req,'changeOwnerPassword',15);
  const password=field(o.password,3000000);
  if(password!==o.password||Array.from(password).length<4||/[\r\n]/.test(password))fail(400,'Use at least 4 characters without leading or trailing spaces.');
  const result=await ownerLogin(field(o.current,3000000),{sid,password});
  res.setHeader('Set-Cookie','__Host-tfDevice=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
  return send(result);
 }
 if(action==='logout'){run('DELETE FROM sessions WHERE id=?',sid);return send({ok:true})}
 if(action==='home'){
  return send({resetCount:isOwner?read('SELECT count(*) n FROM reset_requests').n:0,posts:!can('write')&&!can('publish')?[]:all('SELECT id,title,slug,author,rev,updated,published IS NOT NULL AS online, json_extract(published,\'$.rev\') AS liveRev FROM posts WHERE author=? OR ? ORDER BY updated DESC',name,+(can('allPosts')||can('publish'))),
  pending:!can('review')&&!can('approve')?0:read("SELECT count(*) n FROM edits WHERE status='pending'").n});
 }
 // Bind confirmation to the owner session and the exact account shown.
 const deletionKey=u=>sign('delete-staff-109',sid,u.name,u.salt,u.display,u.email,u.role,u.enabled,u.rights);
 if(action==='deleteStaff'){
  allow(isOwner);
  const target=field(o.name,32,3);
  allow(target!==owner);
  if(o.confirm!==target)fail(400,'Confirm the exact user ID.');
  return send(transaction(()=>{
   const row=read('SELECT * FROM staff WHERE name=?',target);
   if(!row||typeof o.key!=='string'||!eq(deletionKey(row),o.key))fail(409,'Refresh team.');
   // The prefix cannot be registered as a login. Reusing an ID cannot claim old drafts.
   const archived='[deleted] @'+target;
   run('UPDATE posts SET author=? WHERE author=?',archived,target);
   run('UPDATE flags SET name=? WHERE name=?',archived,target);
   for(const table of ['sessions','reset_requests','mail_tokens','otp_codes','staff']){
    run('DELETE FROM '+table+' WHERE name=?',target);
   }
   audit(name,'deleted employee',target);
   return {ok:true};
  }));
 }
 if(action==='team'){
  allow(can('users')||can('activity'));
  return send({requests:isOwner?all('SELECT id,name,created FROM reset_requests ORDER BY created'):[],users:can('users')?all('SELECT name,role,enabled,rights,display,email,salt FROM staff ORDER BY name').map(({salt,...u})=>({...u,deleteKey:isOwner?deletionKey({...u,salt}):undefined,rights:u.rights?JSON.parse(u.rights):defaultsFor(u.role)})):[],events:can('activity')?all('SELECT * FROM events ORDER BY id DESC LIMIT 100'):[]});
 }
 if(action==='resolveReset'){
  allow(isOwner);
  if(!Number.isSafeInteger(o.id))fail(400,'Invalid request.');
  const current=()=>read('SELECT * FROM reset_requests WHERE id=? AND name<>?',o.id,owner);
  const reqRow=current();
  if(!reqRow)fail(409,'Refresh team.');
  const target=reqRow.name;
  const prior=read('SELECT * FROM staff WHERE name=? AND enabled=1',target);
  const reject=o.reject===true;
  let salt,digest;
  if(!reject){
   if(!prior)fail(409,'Refresh team.');
   validatePassword(o.password);
   salt=random();digest=await derive(o.password,salt);
  }
  return send(transaction(()=>{
   allow(read('SELECT 1 FROM sessions WHERE id=? AND name=? AND expires>?',sid,owner,Date.now()));
   if(current()?.name!==target||JSON.stringify(prior)!==JSON.stringify(read('SELECT * FROM staff WHERE name=? AND enabled=1',target)))fail(409,'Refresh team.');
   if(!reject){
    run('UPDATE staff SET salt=?, digest=? WHERE name=?',salt,digest,target);
    run('DELETE FROM sessions WHERE name=?',target);
   }
   run('DELETE FROM reset_requests WHERE id=?',o.id);
   audit(name,reject?'denied reset':'approved reset',target);
   return {ok:true};
  }));
 }
 if(action==='staff'){
  allow(can('users'));
  const user=field(o.name,32,3).toLowerCase();
  if(!/^[a-z0-9._-]+$/.test(user)||user===owner||!roles.includes(o.role)||typeof o.enabled!=='boolean')fail(400,'Choose a valid staff name and role.');
  const original=o.original?field(o.original,32,3).toLowerCase():user;
  allow(original!==owner);
  const prev=read('SELECT * FROM staff WHERE name=?',original);
  if(o.original&&!prev)fail(409,'Refresh team.');
  if(!o.original&&prev)fail(409,'Username taken');
  allow(isOwner||(prev&&original===user&&!o.password));
  const display=field(o.display??prev?.display??(prev?user:''),100);
  const email=field(o.email??prev?.email??(prev?'legacy':''),254).toLowerCase();
  allow(isOwner||email===(prev.email||'legacy'));
  const legacy=prev&&!prev.email&&email==='legacy';
  if(!legacy&&(!validMail(email)||email===ownerMail))fail(400,'Enter a valid staff email.');
  if(o.password)validatePassword(o.password);
  const grants=o.rights??(prev?.rights?JSON.parse(prev.rights):defaultsFor(o.role));
  if(!Array.isArray(grants)||grants.some(x=>!powers.includes(x)))fail(400,'Invalid access');
  const permitted=()=>{
   const mine=rights(name);
   const old=prev?(prev.rights?JSON.parse(prev.rights):defaultsFor(prev.role)):[];
   allow(isOwner||(user!==name&&mine.includes('users')&&[...old,...grants].every(x=>x!=='users'&&mine.includes(x))));
  };
  permitted();
  if(!prev&&!o.password)fail(400,'Password required.');
  const salt=o.password?random():prev.salt;
  const digest=o.password?await derive(field(o.password,128,8),salt):prev.digest;
  return send(transaction(()=>{
   allow(read('SELECT 1 FROM sessions WHERE id=? AND expires>?',sid,Date.now()));
   if(JSON.stringify(prev)!==JSON.stringify(read('SELECT * FROM staff WHERE name=?',original)))fail(409,'Refresh team.');
   permitted();
   if(!legacy&&read('SELECT 1 FROM staff WHERE email=? AND name<>?',email,original))fail(409,'Email already assigned.');
   if(user!==original){
    if(read('SELECT 1 FROM staff WHERE name=?',user))fail(409,'Username taken');
    run('UPDATE posts SET author=? WHERE author=?',user,original);
    run('UPDATE flags SET name=? WHERE name=?',user,original);
    run('DELETE FROM staff WHERE name=?',original);
    run('DELETE FROM sessions WHERE name=?',original);
    audit(name,'renamed '+original,user);
   }
   if(user!==original||o.password||!o.enabled||prev?.email!==email)run('DELETE FROM reset_requests WHERE name=?',original);
   if(o.password)audit(name,'set password',user);
   run('INSERT OR REPLACE INTO staff(name,role,salt,digest,enabled,rights,display,email) VALUES(?,?,?,?,?,?,?,?)',user,o.role,salt,digest,+o.enabled,JSON.stringify(grants),display,legacy?null:email);
   run('DELETE FROM otp_codes WHERE name=?',user);
   run('DELETE FROM mail_tokens WHERE name=?',user);
   run('DELETE FROM sessions WHERE name=?',user);
   audit(name,o.enabled?'set '+o.role+' '+grants.join(','):'disabled',user);return {ok:true};
  }));
 }
 if(action==='directory'){allow(can('guides'));return send(directory())}
 if(action==='guide'){
  allow(can('guides')&&o.label==='document');
  return send(transaction(()=>{const result=submit(o);audit(name,'submitted guide',o.page);return result}));
 }
 if(['get','save','publish','unpublish'].includes(action)){
  allow(action==='save'?can('write'):can('write')||can('publish'));
  if(action==='publish'||action==='unpublish')allow(can('publish'));
  return send(transaction(()=>{
   const post=o.id?read('SELECT * FROM posts WHERE id=?',o.id):null;
   if(o.id&&!post)fail(404,'Article missing.');
   allow(can('allPosts')||(action!=='save'&&can('publish'))||!post||post.author===name);
   if(action==='get'&&post)return post;
   if(post&&post.rev!==o.rev)fail(409,'Changed elsewhere. Reopen this article.');
   let id=post?.id;
   if(action==='save'){
    const seo=JSON.stringify(metadata(o.seo??JSON.parse(post?.seo||'{}')));
    const title=field(o.title,180),summary=field(o.summary,350),body=field(o.body,100000),slug=post?.slug||field(o.slug,100);
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))fail(400,'Use lowercase letters, numbers and hyphens for the URL.');
    if(post)run('UPDATE posts SET title=?,summary=?,body=?,updated=?,rev=rev+1 WHERE id=?',title,summary,body,now,id);
    else{
     if(read('SELECT id FROM posts WHERE slug=?',slug))fail(409,'URL already used.');
     id=run('INSERT INTO posts(slug,author,title,summary,body,rev,updated) VALUES(?,?,?,?,?,1,?)',slug,name,title,summary,body,now).lastInsertRowid;
    }
    run('UPDATE posts SET seo=? WHERE id=?',seo,id);
   }else{
    allow(can('publish')&&post&&['publish','unpublish'].includes(action));
    const {title,summary,body,rev}=post;
    run('UPDATE posts SET published=? WHERE id=?',action==='publish'?JSON.stringify({title,summary,body,rev,seo:JSON.parse(post.seo||'{}')}):null,id);
   }
   audit(name,action,id);return {id};
  }));
 }
 if(action==='ads'){
  allow(can('ads'));return send(transaction(()=>{const data=sponsors.manage(db,o,fail);if(o.op)audit(name,'ad '+o.op,o.id);return data}));
 }
 allow(can('review')||can('approve'));
 if(action==='flag'){
  allow(['Recommend','Needs work'].includes(o.flag)&&Number.isSafeInteger(o.id));
  run('INSERT OR REPLACE INTO flags VALUES(?,?,?)',o.id,name,o.flag);audit(name,o.flag,o.id);return send({ok:true});
 }
 if(action==='list'){
  const tab=o.tab==='active'?'l.id=e.id':o.tab==='history'?"e.status!='pending'":"e.status='pending'";
  const before=Number.isSafeInteger(o.before)?o.before:Number.MAX_SAFE_INTEGER;
  const items=all('SELECT e.*,s.submitted,f.name reviewer,f.flag FROM edits e LEFT JOIN first_submission s ON e.id=s.id LEFT JOIN flags f ON e.id=f.id LEFT JOIN live l ON e.id=l.id WHERE '+tab+' AND e.id<? ORDER BY e.id DESC LIMIT 21',before);
  for(const item of items){
    item.version=hash(item.proposed);
    if(!isOwner){delete item.note;delete item.submitted}
   }
  return send({items:items.slice(0,20),more:items.length>20,pending:read("SELECT count(*) AS n FROM edits WHERE status='pending'").n});
 }
 if(action==='revise'){
  allow(isOwner);
  return send(transaction(()=>{
   const r=read("SELECT * FROM edits WHERE id=? AND status='pending'",o.id);
   const b=o.source;
   if(!r||hash(r.proposed)!==o.version||!b||r.block!==b.block||r.original!==b.text||r.base!==b.base)fail(409,'Refresh pending requests.');
   const proposed=r.block==='new'?newStory(o,r):submit({...b,page:r.page,proposed:o.proposed},true);
   run('INSERT OR IGNORE INTO first_submission VALUES(?,?)',r.id,r.proposed);
   run('UPDATE edits SET proposed=? WHERE id=?',proposed,r.id);
   run('DELETE FROM flags WHERE id=?',r.id);
   audit(name,'revised suggestion',r.id);return {ok:true};
  }));
 }
 allow(can('approve')&&['approve','reject','undo'].includes(action));
 if(o.seo!==undefined)allow(isOwner);
 return send(transaction(()=>{const result=decide(o);audit(name,action,o.id);return result}));
}
function safeLink(v){
 try{
  if(typeof v!=='string'||v.length>2000||/[\s"'<>\\()]/.test(v)||!/^https?:\/\//i.test(v))return false;
  const u=new URL(v);return !u.username&&!u.password&&u.href;
 }catch{return false}
}
function media(req,res,u){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
 res.setHeader('X-Robots-Tag','noindex');
 const id=u.pathname.split('/').pop();
 const row=db&&/^[a-f0-9]{64}$/.test(id)&&read('SELECT bytes FROM story_images WHERE id=?',id);
 if(!row){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'private,max-age=86400'});res.end(row.bytes)
}
function storePhoto(o){
 const bytes=Buffer.from(field(o.photo,1080000),'base64');
 if(bytes.length<32||bytes.length>800000||bytes.readUIntBE(0,3)!==0xffd8ff||bytes.readUInt16BE(bytes.length-2)!==0xffd9)fail(400,'Use a JPEG image under 800 KB.');
 const id=random();
 if(read('SELECT count(*) n FROM story_images WHERE added>?',Date.now()-86400000).n>=500)fail(429,'Photo limit reached.');
 run('INSERT INTO story_images VALUES(?,?,?)',id,bytes,Date.now());return {id};
}
function parsePhoto(v){
 if(!v.startsWith('!photo:'))return null;
 try{
  const [id,align,width,alt,caption]=JSON.parse(decodeURIComponent(v.slice(7)));
  if(!/^[a-f0-9]{64}$/.test(id)||!['left','center','right'].includes(align)||![35,50,75,100].includes(width)||typeof alt!=='string'||typeof caption!=='string'||alt.length>250||caption.length>500)return null;
  return {id,align,width,alt,caption};
 }catch{return null}
}
function photoHTML(p){
 const margin=p.align==='left'?'0 auto 0 0':p.align==='right'?'0 0 0 auto':'auto';
 return '<span style="display:block;width:'+p.width+'%;margin:'+margin+';text-align:center"><img loading="lazy" src="/story-photo/'+p.id+'" alt="'+escape(p.alt).replaceAll('"','&quot;')+'" style="display:block;width:100%;height:auto;border-radius:10px"><small>'+escape(p.caption)+'</small></span>';
}
function styled(v){return escape(v).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/__([^_\n]+)__/g,'<em>$1</em>')}
function rich(v){
 const photo=parsePhoto(v);
 if(photo)return photoHTML(photo);

 let out='',i=0;
 for(const m of v.matchAll(/\[([^\[\]\n]{1,200})\]\(([^()\n]{1,2000})\)/g)){
  const url=safeLink(m[2]);if(!url)continue;
  out+=styled(v.slice(i,m.index))+'<a href="'+escape(url).replaceAll('"','&quot;')+'" rel="ugc nofollow noopener noreferrer" target="_blank">'+escape(m[1])+'</a>';
  i=m.index+m[0].length;
 }
 return out+styled(v.slice(i));
}
const emptyDoc=JSON.stringify({fingerprint:'new',rows:[[0,'h1',''],[1,'p','']]});
function newStory(o,existing){
 let b;try{b=JSON.parse(o.proposed)}catch{fail(400,'Check article.')}
 if(!b||typeof b.slug!=='string'||b.slug.length>90||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(b.slug))fail(400,'Choose a short English URL slug.');
 const page='/articles/'+b.slug;
 if(existing&&existing.page!==page)fail(400,'URL cannot change.');
 if(read('SELECT id FROM posts WHERE slug=?',b.slug)||(!existing&&read("SELECT id FROM edits WHERE page=? AND block='new' AND status='pending'",page)))fail(409,'Choose another URL.');
 if(!Array.isArray(b.rows)||!b.rows.some(r=>Array.isArray(r)&&r[1]==='p')||b.rows.some(r=>!Array.isArray(r)||typeof r[2]!=='string'||/[\r\n]/.test(r[2]))||!b.summary?.trim?.()||b.summary.length>350||b.rows[0]?.[2]?.length>180||b.rows.map(r=>r[2]).join('').length>95000)fail(400,'Add title, summary and paragraphs. Use a separate block for each paragraph.');
 const proposed=JSON.stringify({fingerprint:'new',slug:b.slug,summary:b.summary,seo:metadata(b.seo),rows:b.rows,backlinks:b.backlinks||[]});
 const note=String(o.note||'').trim();
 submit({page,block:'new',base:0,text:emptyDoc,label:'document',proof:sign('article98',page,'new',0,emptyDoc,'document'),proposed,note},true);
 if(existing)return proposed;
 if(read("SELECT count(*) n FROM edits WHERE status='pending'").n>=3000)fail(429,'Queue full.');
 run("INSERT INTO edits(page,block,base,original,proposed,note,status,created) VALUES(?,'new',0,?,?,?,'pending',?)",page,emptyDoc,proposed,note,Date.now());
 return {ok:true};
}
function launchStory(r){
 const {slug,summary,rows,seo={}}=JSON.parse(r.proposed);
 if(read('SELECT id FROM posts WHERE slug=?',slug))fail(409,'URL in use.');
 const title=rows[0][2],body=rows.slice(1).map(([,t,v])=>t==='p'?v.replace(/^##/,' ##'):'#'.repeat(Number(t[1]))+' '+v).join('\n');
 run('INSERT INTO posts(slug,author,title,summary,body,rev,updated,published,seo) VALUES(?,?,?,?,?,1,?,?,?)',slug,'visitor #'+r.id,title,summary,body,Date.now(),JSON.stringify({title,summary,body,rev:1,seo}),JSON.stringify(seo));
}
function journal(req,res,u){
 if(!db){res.writeHead(503);return res.end('Temporarily unavailable')}
 const slug=u.pathname.slice('/articles/'.length);
 const p=slug?read('SELECT published FROM posts WHERE slug=? AND published IS NOT NULL',slug):null;
 if(slug&&!p){res.writeHead(404);return res.end('Article unavailable')}
 const article=p?JSON.parse(p.published):null;
 const title=escape(article?.title||'Travel articles'),desc=escape(article?.summary||'Travel stories from Tourflight').replaceAll('"','&quot;');
 const body=article?article.body.split(/\n+/).filter(Boolean).map(line=>(()=>{const h=line.match(/^(#{2,6}) /),tag=h?'h'+h[1].length:'p';return '<'+tag+'>'+escape(h?line.slice(h[0].length):line)+'</'+tag+'>'})()).join(''):all('SELECT slug,published FROM posts WHERE published IS NOT NULL ORDER BY id DESC').map(row=>{
 const a=JSON.parse(row.published);return '<h2><a href="/articles/'+row.slug+'">'+escape(a.title)+'</a></h2><p>'+escape(a.summary)+'</p>'}).join('')||'No articles yet.';
 const result=render(req,res,u,`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Tourflight</title><meta name="description" content="${desc}"><link rel="canonical" href="https://tourflight.fly/articles/${slug}"><style>body{max-width:720px;margin:auto;padding:6vw;font:18px/1.75 system-ui;color:#142f40;overflow-wrap:anywhere}a{color:#08665e}h1,h2{line-height:1.2}</style></head><body><nav><a href="/">Tourflight</a> / <a href="/articles/">Articles</a></nav><main><h1>${title}</h1>${body}</main></body></html>`,article?.seo);
 if(result!==null){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(result)}
}

try{
 setup();
 console.log('TF_REVIEW READY v114',process.version);
}catch(err){
 try{opening?.close()}catch{}
 console.error('TF_REVIEW DISABLED v114 stage='+stage+' code='+(err.code||'CHECK_CONFIG')+' sqlite='+(err.errcode??'-')+' node='+process.version);
}
const read=(sql,...args)=>db.prepare(sql).get(...args);
const run=(sql,...args)=>db.prepare(sql).run(...args);
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
function transaction(fn){
 db.exec('BEGIN IMMEDIATE');
 try{const value=fn();db.exec('COMMIT');return value;}catch(e){db.exec('ROLLBACK');throw e;}
}
function current(page,block){return read('SELECT id FROM live WHERE page=? AND block=?',page,block)?.id||0;}
function json(res,status,data){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex'});
 res.end(JSON.stringify(data));
}
function metadata(value={}){
 const result={};
 for(const [key,limit] of [['title',180],['description',350]]){
  const v=value?.[key]??'';
  if(typeof v!=='string'||v.length>limit||/[\x00-\x1f\u202a-\u202e]/.test(v))fail(400,'Check SEO title and meta description.');
  if(v.trim())result[key]=v.trim();
 }
 return result;
}
function applyMeta(html,seo){
 if(!seo)return html;
 return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i,head=>{
  for(const key of ['title','description']){
   if(!seo[key])continue;
   const value=escape(seo[key]).replaceAll('"','&quot;');
   const tag=key==='title'?'<title>'+value+'</title>':'<meta name="description" content="'+value+'">';
   const re=key==='title'?/<title\b[^>]*>[\s\S]*?<\/title>/gi:/<meta\s+(?=[^>]*?\bname\s*=\s*(?:"description"|'description'|description(?=[\s/>])))[^>]*>/gi;
   let found=false;
   head=head.replace(re,()=>{if(found)return '';found=true;return tag});
   if(!found)head=head.replace(/<\/head>/i,()=>tag+'</head>');
  }
  return head;
 });
}
function render(req,res,u,body,postSEO){
 let source=String(body).replace(/<\/body>/i,'<script src="/tf-theme.js?v=114" defer></script></body>');
 if(db && source.includes('pagead2.googlesyndication.com') && !sponsors.allowGoogle(db))
  source=source.replace(/<script async src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d+" crossorigin="anonymous"><\/script>/g,'');
 if(!db)return source;
 if(u.pathname==='/'&&read('SELECT 1 FROM posts WHERE published IS NOT NULL LIMIT 1'))source=source.replace(/<\/body>/i,'<nav style="padding:20px;text-align:center"><a href="/articles/">Tourflight travel articles</a></nav></body>');
 const page=u.pathname+(/^([2-9]|[1-9]\d+)$/.test(u.searchParams.get('page')||'')?'?page='+u.searchParams.get('page'):'');
 const slot=/^\/hotels\/[^/]+\/[a-z]{2}\/[^/]+\.html$/.test(page)&&source.includes('<section id="places-to-stay">')&&!source.includes('<article class="heritage">');
 if(slot&&(req.headers['x-tourflight-editor']==='1'||current(page,'document'))){
  source=source.replace('<section id="places-to-stay">','<article class="heritage"><p>Write your article here</p></article><section id="places-to-stay">');
 }
 const article=(!page.includes('?')&&(
  (u.pathname.startsWith('/hotels/')&&source.includes('<article class="heritage">'))||
  /^\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(u.pathname)||
  /^\/flights\/[a-z0-9-]+-flights\.html$/.test(u.pathname)
 ));
 if(!article){
  if(req.headers['x-tourflight-editor']==='1'){json(res,403,{error:'Only individual articles accept suggestions.'});return null}
  return source;
 }
 const editor=req.headers['x-tourflight-editor']==='1';
 res.setHeader('Vary',[res.getHeader('Vary'),'X-Tourflight-Editor'].filter(Boolean).join(', '));
 const live=new Map(db.prepare('SELECT l.block,l.id,e.proposed FROM live l JOIN edits e ON e.id=l.id WHERE l.page=?').all(page).map(r=>[r.block,r]));
 let output=source;
 const blocks=[],counts=new Map();
 if(editor||live.size){
  // Never replace markup or text controlled by a script, form, or translation key.
  output=source.replace(/<!--[\s\S]*?-->|<(script|style|textarea|template|noscript|form|svg|select)\b[^>]*>[\s\S]*?<\/\1\s*>|<(h[1-6]|p)(\s[^<>]*?)?>([^<>]+)<\/\2\s*>/gi,(full,skip,tag,attrs='',raw)=>{
   if(!tag||/data-i18n|contenteditable|aria-live|\bhidden\b/i.test(attrs))return full;
   const original=decode(raw.trim());
   if(!original||original.length>6000||original.includes('\u0000'))return full;
   const key=hash(tag+'|'+original),n=counts.get(key)||0;counts.set(key,n+1);
   const block=key+'.'+n,entry=live.get(block),base=entry?.id||0,text=entry?.proposed||original;
   if(editor){const label=tag.toLowerCase();blocks.push({block,base,text,label,proof:sign("article98",page,block,base,text,label)});}
   return entry?'<'+tag+attrs+'>'+escape(text)+'</'+tag+'>':full;
  });
 }
 const doc=live.get('document');
 const journalPage=u.pathname.startsWith('/articles/');
 const flight=u.pathname.startsWith('/flights/');
 const start=journalPage?output.indexOf('<main>'):flight?output.indexOf('<article>'):output.indexOf('<article class="heritage">');
 const end=start<0?-1:output.indexOf(journalPage?'</main>':'</article>',start);
 if((journalPage||editor||doc)&&start>=0&&end>start){
  const matches=[],tags=/<(h[1-6]|p)(\s[^<>]*?)?>([^<>]+)<\/\1\s*>/gi;
  const titleAt=output.indexOf('<h1>');
  for(const m of output.matchAll(tags)){
   if(m.index>=end)break;
   if(m.index<start&&(titleAt<0||m.index<titleAt||matches.length>=2))continue;
   if(/data-i18n|aria-live|hidden|context-link/.test(m[2]||'')||!m[3].trim())continue;
   matches.push(m);
  }
  const saved=doc?JSON.parse(doc.proposed):null;
  const signature=()=>hash(slot?'slot:'+page:JSON.stringify(matches.map(m=>m[0])));
  // Keep old anchor numbers for previously approved documents.
  if(!saved||saved.fingerprint!==signature()){
   const fixed=[...output.matchAll(/<(nav|footer|details|aside|script|style|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi)].map(m=>[m.index,m.index+m[0].length]);
   for(let j=matches.length-1;j>=0;j--){
    const at=matches[j].index;
    if(at<titleAt||fixed.some(([from,to])=>at>=from&&at<to))matches.splice(j,1);
   }
  }
  const fingerprint=signature();
  const rows=saved?.fingerprint===fingerprint?saved.rows:matches.map((m,i)=>[i,m[1].toLowerCase(),decode(m[3].trim())]);
  if(editor){
   const seo=metadata(saved?.fingerprint===fingerprint?saved.seo??postSEO:postSEO);
   const text=JSON.stringify({fingerprint,rows,...(Object.keys(seo).length?{seo}:{})}),base=doc?.id||0;
   json(res,200,{page,blocks,directorySlot:slot,slot:slot&&!saved,hotel:u.pathname.startsWith('/hotels/'),document:{block:'document',label:'document',base,text,proof:sign("article98",page,'document',base,text,'document')}});return null;
  }
  if(journalPage||saved?.fingerprint===fingerprint){
   const groups=matches.map(()=>[]);
   for(const [i,tag,value] of rows)groups[i].push([tag,value]);
   let pos=0,html='';
   matches.forEach((m,i)=>{
    html+=output.slice(pos,m.index);
    html+=groups[i].map(([tag,value],j)=>'<'+tag+(j?'':m[2]||'')+'>'+rich(value)+'</'+tag+'>').join('');
    pos=m.index+m[0].length;
   });
   output=html+output.slice(pos);
   if(saved&&u.pathname.startsWith('/hotels/')){
    const title=escape(rows[0][2]),summary=rows.find(r=>r[0]===1&&r[1]==='p'&&!parsePhoto(r[2]));
    output=output.replace(/<title>[^<]*<\/title>/,()=>'<title>'+title+' | Tourflight</title>');
    if(summary)output=output.replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+escape(summary[2]).replaceAll('"','&quot;')+'">');
   }
   output=applyMeta(output,saved?.fingerprint===fingerprint?saved.seo??postSEO:postSEO);
  }
 }
 if(editor){json(res,200,{page,blocks});return null;}
 const widget='<div id="tf-contribute" lang="en" translate="no" class="notranslate" style="display:block;clear:both;text-align:center;padding:12px"><button type="button" style="font:600 15px system-ui;background:#075c59;color:white;border:0;border-radius:24px;padding:11px 20px;cursor:pointer">✎ Suggest an edit</button> <button type="button" id="tf-new-story" style="border:1px solid #075c59;border-radius:24px;padding:11px 20px;background:white;color:#075c59;cursor:pointer">+ Write an article</button></div>';
 const insert=/<main\b[^>]*>/i;
 output=output.includes('<main id="res">')?output.replace('<footer>',widget+'<footer>'):insert.test(output)?output.replace(insert,m=>m+widget):output.replace(/<\/body>/i,widget+'</body>');
 return output.replace(/<\/body>/i,'<script src="/tf-feedback.js?v=114" defer></script></body>');
}
const hits=new Map();
function limit(req,type,max){
 const now=Date.now(),k=type+req.socket.remoteAddress;
 for(const [id,v] of hits)if(v.until<=now)hits.delete(id);
 const v=hits.get(k)||{until:now+600000,count:0};
 if(++v.count>max||hits.size>10000)fail(429,'Please try again later.');
 hits.set(k,v);
}
async function payload(req,max=60000){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'JSON required.');
 let size=0,parts=[];
 for await(const part of req){size+=part.length;if(size>max)fail(413,'Request too large.');parts.push(part);}
 try{const o=JSON.parse(Buffer.concat(parts));if(o&&typeof o==='object')return o;}catch{}
 fail(400,'Invalid request.');
}
function submit(o,validateOnly=false){
 const {page,block,base,text,label,proof}=o;
 if(typeof page!=='string'||page.length>2000||!/^\/(?!\/)/.test(page)||typeof text!=='string'||typeof block!=='string'||!Number.isSafeInteger(base)||typeof proof!=='string'||!eq(sign("article98",page,block,base,text,label),proof))fail(400,'Reload the page before editing.');
 const proposed=typeof o.proposed==='string'?o.proposed.trim():'',note=typeof o.note==='string'?o.note.trim():'';
 if(label==='document'){
  let a,b;try{a=JSON.parse(text);b=JSON.parse(proposed)}catch{fail(400,'Invalid article.')}
  if(!b||a.fingerprint!==b.fingerprint||!Array.isArray(b.rows)||b.rows.length>1200||!b.rows.length||b.rows.length>a.rows.length+200||((!b.backlinks||!b.backlinks.length)&&JSON.stringify(metadata(b.seo))===JSON.stringify(metadata(a.seo))&&JSON.stringify(b.rows)===JSON.stringify(a.rows)))fail(400,'Change the article before submitting.');
  if(b.backlinks!==undefined&&(!Array.isArray(b.backlinks)||b.backlinks.length>15||b.backlinks.some(l=>!l||!safeLink(l.from)||!safeLink(l.to)||new URL(l.to).hostname!=='tourflight.fly'||typeof l.anchor!=='string'||!l.anchor.trim()||l.anchor.length>200)))fail(400,'Check backlink source, target and link text.');
  metadata(b.seo);
  let last=-1;
  const max=a.rows.at(-1)[0];
  for(const row of b.rows){
   if(!Array.isArray(row)||row.length!==3)fail(400,'Invalid paragraph.');
   const [i,tag,v]=row;
   if(!Number.isInteger(i)||i<last||i>max||i<0||!['p','h1','h2','h3','h4','h5','h6'].includes(tag)||typeof v!=='string'||!v.trim()||v.length>(tag==='p'?12000:500)||/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e]/.test(v))fail(400,'Invalid paragraph or heading.');
   for(const m of v.matchAll(/\[([^\[\]\n]{1,200})\]\(([^)\n]*)\)/g))if(!safeLink(m[2]))fail(400,'Links must use http or https.');
   if(v.startsWith('!photo:')){
    const p=parsePhoto(v);
    if(tag!=='p'||!p||!read('SELECT 1 FROM story_images WHERE id=?',p.id))fail(400,'Invalid photo');
   }
   last=i;
  }
  if(a.fingerprint===hash('slot:'+page)&&(!b.rows.some(r=>r[0]===2&&r[1]==='p'&&!parsePhoto(r[2])&&r[2]!=='Write your article here')||!b.rows.some(r=>r[0]===1&&r[1]==='p'&&!parsePhoto(r[2]))))fail(400,'Write a description and article before submitting.');
  if(b.rows[0][0]!==0||b.rows[0][1]!=='h1'||b.rows.slice(1).some(r=>r[1]==='h1'))fail(400,'Keep one main title.');
 }
 if(!proposed||proposed===text.trim()||proposed.length>(label==='document'?450000:label==='p'?6000:300)||note.length>700||/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e]/.test(proposed+note))fail(400,'Please enter a different, valid text.');
 if(current(page,block)!==base)fail(409,'This text changed. Refresh and try again.');
 if(validateOnly)return proposed;
 if(read("SELECT id FROM edits WHERE page=? AND block=? AND proposed=? AND status='pending'",page,block,proposed))fail(409,'Already awaiting review.');
 if(read("SELECT count(*) AS n FROM edits WHERE status='pending'").n>=3000)fail(429,'Review queue full.');
 run("INSERT INTO edits(page,block,base,original,proposed,note,status,created) VALUES(?,?,?,?,?,?,'pending',?)",page,block,base,text,proposed,note,Date.now());
 return {ok:true};
}
function decide(o){
 if(!Number.isSafeInteger(o.id))fail(400,'Select a request.');
 const r=read('SELECT * FROM edits WHERE id=?',o.id);
 if(!r)fail(404,'Not found.');
 if(o.action==='approve'&&o.version!==hash(r.proposed))fail(409,'Suggestion changed. Refresh before approving.');
 const {id,page,block,base}=r;
 if(o.action==='approve'&&r.status==='pending'&&o.seo!==undefined&&['new','document'].includes(block)){
  const data=JSON.parse(r.proposed),seo=metadata(o.seo);
  if(JSON.stringify(metadata(data.seo))!==JSON.stringify(seo)){
   run('INSERT OR IGNORE INTO first_submission VALUES(?,?)',id,r.proposed);
   r.proposed=JSON.stringify({...data,seo});
   run('UPDATE edits SET proposed=? WHERE id=?',r.proposed,id);
  }
 }
 const active=current(page,block);
 if(block==='new'&&o.action==='approve'&&r.status==='pending'&&!active)launchStory(r);
 if(block==='new'&&o.action==='undo'&&active===id){
  const post=read('SELECT * FROM posts WHERE slug=?',page.slice(10));
  if(!post||post.rev!==1)fail(409,'Use Unpublish in Articles for a modified post.');
  run('UPDATE posts SET published=NULL WHERE id=?',post.id);
 }
 let status;
 if(o.action==='undo'&&r.status==='approved'&&active===id){
  run('DELETE FROM live WHERE page=? AND block=?',page,block);
  if(base)run('INSERT INTO live VALUES(?,?,?)',page,block,base);
  status='reverted';
 }else if(o.action==='reject'&&r.status==='pending')status='rejected';
 else if(o.action==='approve'&&r.status==='pending'&&active===base){
  run('INSERT OR REPLACE INTO live VALUES(?,?,?)',page,block,id);
  run("UPDATE edits SET status='superseded',decided=? WHERE page=? AND block=? AND status='pending' AND id<>?",Date.now(),page,block,id);
  status='approved';
 }else fail(409,'This request has changed. Refresh your queue.');
 run('UPDATE edits SET status=?,decided=? WHERE id=?',status,Date.now(),id);
 return {ok:true};
}
async function handle(req,res,u){
 try{
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  if(!db)fail(503,'Tourflight v114: Please check TF_REVIEW in Hostinger Runtime Logs.');
  if(u.pathname==='/admin'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
   return res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tourflight | Admin</title></head><body style="margin:0;background:#f4f7f7"><main id="tf-review"></main><script src="/tf-theme.js?v=114"></script><script src="/tf-studio.js?v=114"></script></body></html>');
  }
  if(req.method!=='POST')fail(405,'POST required.');
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')fail(403,'Same origin required.');
  if(u.pathname==='/api/suggest-edit'){
   const o=await payload(req,1200000);if(o.photo){limit(req,'photos',40);return json(res,201,transaction(()=>storePhoto(o)))}limit(req,'write',20);return json(res,201,transaction(()=>o.newStory===true?newStory(o):submit(o)));
  }
  return await studio(req,res,await payload(req,3000000));
 }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Storage unavailable.'});}
}
module.exports={media,journal,handle,render,serveAds:(req,res,u)=>sponsors.serve(db,req,res,u)};
