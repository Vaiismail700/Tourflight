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
 return catalog=items.sort((a,b)=>a[0].localeCompare(b[0]));
}
function initStudio(store){
 store.exec(`
 CREATE TABLE IF NOT EXISTS staff(name TEXT PRIMARY KEY,role TEXT,salt TEXT,digest TEXT,enabled INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,name TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,slug TEXT UNIQUE,author TEXT,title TEXT,summary TEXT,body TEXT,rev INTEGER,updated INTEGER,published TEXT);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,name TEXT,event TEXT,target TEXT,at INTEGER);
 CREATE TABLE IF NOT EXISTS first_submission(id INTEGER PRIMARY KEY,submitted TEXT);
 CREATE TABLE IF NOT EXISTS flags(id INTEGER PRIMARY KEY,name TEXT,flag TEXT);
 `);
 if(!store.prepare('PRAGMA table_info(staff)').all().some(x=>x.name==='rights'))store.exec('ALTER TABLE staff ADD COLUMN rights TEXT');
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
async function studio(req,res,o){
 const action=o.action, now=Date.now();
 const send=x=>json(res,200,x);
 if(action==='login'){
  limit(req,'login',30);
  const name=field(o.name,48).toLowerCase(),pw=field(o.password,256);
  const staff=read('SELECT * FROM staff WHERE name=?',name);
  if(busy>=4)fail(429,'Please retry shortly.');
  busy++;
  let ok;
  try{
   const digest=await derive(pw,staff?.salt||hash(secret));
   ok=name===owner?eq(secret,pw):staff?.enabled&&eq(digest,staff.digest)&&read('SELECT 1 FROM staff WHERE name=? AND enabled=1 AND digest=?',name,digest);
  }finally{busy--}
  if(!ok)fail(401,'Incorrect username or password.');
  const token=random();
  run('DELETE FROM sessions WHERE expires<=?',now);
  run('INSERT INTO sessions VALUES(?,?,?)',sign(owner,token),name,now+8*3600000);
  audit(name,'login');
  return send({token,name,rights:rights(name),role:name===owner?'owner':staff.role});
 }
 const sid=sign(owner,(req.headers.authorization||'').replace(/^Bearer /,''));
 const session=read('SELECT name FROM sessions WHERE id=? AND expires>?',sid,now);
 if(!session)fail(401,'Please sign in again.');
 const name=session.name,isOwner=name===owner,role=isOwner?'owner':read('SELECT role FROM staff WHERE name=? AND enabled=1',name)?.role;
 const allow=b=>{if(!b)fail(403,'Permission denied.')};
 allow(role);
 const grants=rights(name),can=k=>grants.includes(k);
 if(action==='logout'){run('DELETE FROM sessions WHERE id=?',sid);return send({ok:true})}
 if(action==='home'){
  return send({posts:!can('write')&&!can('publish')?[]:all('SELECT id,title,slug,author,rev,updated,published IS NOT NULL AS online, json_extract(published,\'$.rev\') AS liveRev FROM posts WHERE author=? OR ? ORDER BY updated DESC',name,+(can('allPosts')||can('publish'))),
  pending:!can('review')&&!can('approve')?0:read("SELECT count(*) n FROM edits WHERE status='pending'").n});
 }
 if(action==='team'){
  allow(can('users')||can('activity'));
  return send({users:can('users')?all('SELECT name,role,enabled,rights FROM staff ORDER BY name').map(u=>({...u,rights:u.rights?JSON.parse(u.rights):defaultsFor(u.role)})):[],events:can('activity')?all('SELECT * FROM events ORDER BY id DESC LIMIT 100'):[]});
 }
 if(action==='staff'){
  allow(can('users'));
  const user=field(o.name,32,3).toLowerCase();
  if(!/^[a-z0-9._-]+$/.test(user)||user===owner||!roles.includes(o.role)||typeof o.enabled!=='boolean')fail(400,'Choose a valid staff name and role.');
  const prev=read('SELECT * FROM staff WHERE name=?',user);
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
  const digest=o.password?await derive(field(o.password,128,12),salt):prev.digest;
  return send(transaction(()=>{
   allow(read('SELECT 1 FROM sessions WHERE id=? AND expires>?',sid,Date.now()));
   if(JSON.stringify(prev)!==JSON.stringify(read('SELECT * FROM staff WHERE name=?',user)))fail(409,'Refresh team.');
   permitted();
   run('INSERT OR REPLACE INTO staff(name,role,salt,digest,enabled,rights) VALUES(?,?,?,?,?,?)',user,o.role,salt,digest,+o.enabled,JSON.stringify(grants));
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
    const title=field(o.title,180),summary=field(o.summary,350),body=field(o.body,100000),slug=post?.slug||field(o.slug,100);
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))fail(400,'Use lowercase letters, numbers and hyphens for the URL.');
    if(post)run('UPDATE posts SET title=?,summary=?,body=?,updated=?,rev=rev+1 WHERE id=?',title,summary,body,now,id);
    else{
     if(read('SELECT id FROM posts WHERE slug=?',slug))fail(409,'URL already used.');
     id=run('INSERT INTO posts(slug,author,title,summary,body,rev,updated) VALUES(?,?,?,?,?,1,?)',slug,name,title,summary,body,now).lastInsertRowid;
    }
   }else{
    allow(can('publish')&&post&&['publish','unpublish'].includes(action));
    const {title,summary,body,rev}=post;
    run('UPDATE posts SET published=? WHERE id=?',action==='publish'?JSON.stringify({title,summary,body,rev}):null,id);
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
   const proposed=submit({...b,page:r.page,proposed:o.proposed},true);
   run('INSERT OR IGNORE INTO first_submission VALUES(?,?)',r.id,r.proposed);
   run('UPDATE edits SET proposed=? WHERE id=?',proposed,r.id);
   run('DELETE FROM flags WHERE id=?',r.id);
   audit(name,'revised suggestion',r.id);return {ok:true};
  }));
 }
 allow(can('approve')&&['approve','reject','undo'].includes(action));
 return send(transaction(()=>{const result=decide(o);audit(name,action,o.id);return result}));
}
function journal(req,res,u){
 if(!db){res.writeHead(503);return res.end('Temporarily unavailable')}
 const slug=u.pathname.slice('/articles/'.length);
 const p=slug?read('SELECT published FROM posts WHERE slug=? AND published IS NOT NULL',slug):null;
 if(slug&&!p){res.writeHead(404);return res.end('Article unavailable')}
 const article=p?JSON.parse(p.published):null;
 const title=escape(article?.title||'Travel articles'),desc=escape(article?.summary||'Travel stories from Tourflight').replaceAll('"','&quot;');
 const body=article?article.body.split(/\n+/).filter(Boolean).map(line=>line.startsWith('## ')?'<h2>'+escape(line.slice(3))+'</h2>':'<p>'+escape(line)+'</p>').join(''):all('SELECT slug,published FROM posts WHERE published IS NOT NULL ORDER BY id DESC').map(row=>{
 const a=JSON.parse(row.published);return '<h2><a href="/articles/'+row.slug+'">'+escape(a.title)+'</a></h2><p>'+escape(a.summary)+'</p>'}).join('')||'No articles yet.';
 const result=render(req,res,u,`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Tourflight</title><meta name="description" content="${desc}"><link rel="canonical" href="https://tourflight.fly/articles/${slug}"><style>body{max-width:720px;margin:auto;padding:6vw;font:18px/1.75 system-ui;color:#142f40;overflow-wrap:anywhere}a{color:#08665e}h1,h2{line-height:1.2}</style></head><body><nav><a href="/">Tourflight</a> / <a href="/articles/">Articles</a></nav><main><h1>${title}</h1>${body}</main></body></html>`);
 if(result!==null){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(result)}
}

try{
 setup();
 console.log('TF_REVIEW READY v98',process.version);
}catch(err){
 try{opening?.close()}catch{}
 console.error('TF_REVIEW DISABLED v98 stage='+stage+' code='+(err.code||'CHECK_CONFIG')+' sqlite='+(err.errcode??'-')+' node='+process.version);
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
function render(req,res,u,body){
 let source=String(body);
 if(db && source.includes('pagead2.googlesyndication.com') && !sponsors.allowGoogle(db))
  source=source.replace(/<script async src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d+" crossorigin="anonymous"><\/script>/g,'');
 if(!db)return source;
 if(u.pathname==='/'&&read('SELECT 1 FROM posts WHERE published IS NOT NULL LIMIT 1'))source=source.replace(/<\/body>/i,'<nav style="padding:20px;text-align:center"><a href="/articles/">Tourflight travel articles</a></nav></body>');
 const page=u.pathname+(/^([2-9]|[1-9]\d+)$/.test(u.searchParams.get('page')||'')?'?page='+u.searchParams.get('page'):'');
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
  output=source.replace(/<!--[\s\S]*?-->|<(script|style|textarea|template|noscript|form|svg|select)\b[^>]*>[\s\S]*?<\/\1\s*>|<(h[1-4]|p)(\s[^<>]*?)?>([^<>]+)<\/\2\s*>/gi,(full,skip,tag,attrs='',raw)=>{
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
 const start=output.indexOf('<article class="heritage">');
 const end=start<0?-1:output.indexOf('</article>',start);
 if((editor||doc)&&start>=0&&end>start){
  const matches=[],tags=/<(h[1-4]|p)(\s[^<>]*?)?>([^<>]+)<\/\1\s*>/gi;
  const titleAt=output.indexOf('<h1>');
  for(const m of output.matchAll(tags)){
   if(m.index>=end)break;
   if(m.index<start&&(titleAt<0||m.index<titleAt||matches.length>=2))continue;
   if(/data-i18n|aria-live|hidden|context-link/.test(m[2]||'')||!m[3].trim())continue;
   matches.push(m);
  }
  const fingerprint=hash(JSON.stringify(matches.map(m=>m[0])));
  const saved=doc?JSON.parse(doc.proposed):null;
  const rows=saved?.fingerprint===fingerprint?saved.rows:matches.map((m,i)=>[i,m[1].toLowerCase(),decode(m[3].trim())]);
  if(editor){
   const text=JSON.stringify({fingerprint,rows}),base=doc?.id||0;
   json(res,200,{page,blocks,document:{block:'document',label:'document',base,text,proof:sign("article98",page,'document',base,text,'document')}});return null;
  }
  if(saved?.fingerprint===fingerprint){
   const groups=matches.map(()=>[]);
   for(const [i,tag,value] of rows)groups[i].push([tag,value]);
   let pos=0,html='';
   matches.forEach((m,i)=>{
    html+=output.slice(pos,m.index);
    html+=groups[i].map(([tag,value],j)=>'<'+tag+(j?'':m[2]||'')+'>'+escape(value)+'</'+tag+'>').join('');
    pos=m.index+m[0].length;
   });
   output=html+output.slice(pos);
  }
 }
 if(editor){json(res,200,{page,blocks});return null;}
 const widget='<div id="tf-contribute" style="display:block;clear:both;text-align:center;padding:12px"><button type="button" style="font:600 15px system-ui;background:#075c59;color:white;border:0;border-radius:24px;padding:11px 20px;cursor:pointer">✎ Suggest an edit</button></div>';
 const insert=/<main\b[^>]*>/i;
 output=output.includes('<main id="res">')?output.replace('<footer>',widget+'<footer>'):insert.test(output)?output.replace(insert,m=>m+widget):output.replace(/<\/body>/i,widget+'</body>');
 return output.replace(/<\/body>/i,'<script src="/tf-feedback.js?v=98" defer></script></body>');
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
  if(!b||a.fingerprint!==b.fingerprint||!Array.isArray(b.rows)||b.rows.length>1200||!b.rows.length||b.rows.length>a.rows.length+200||JSON.stringify(b.rows)===JSON.stringify(a.rows))fail(400,'Change the article before submitting.');
  let last=-1;
  const max=a.rows.at(-1)[0];
  for(const row of b.rows){
   if(!Array.isArray(row)||row.length!==3)fail(400,'Invalid paragraph.');
   const [i,tag,v]=row;
   if(!Number.isInteger(i)||i<last||i>max||i<0||!['p','h1','h2','h3','h4'].includes(tag)||typeof v!=='string'||!v.trim()||v.length>(tag==='p'?12000:500)||/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e]/.test(v))fail(400,'Invalid paragraph or heading.');
   last=i;
  }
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
 const active=current(page,block);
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
  if(!db)fail(503,'Tourflight v98: Please check TF_REVIEW in Hostinger Runtime Logs.');
  if(u.pathname==='/admin'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
   return res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tourflight | Admin</title></head><body style="margin:0;background:#f4f7f7"><main id="tf-review"></main><script src="/tf-studio.js?v=98"></script></body></html>');
  }
  if(req.method!=='POST')fail(405,'POST required.');
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')fail(403,'Same origin required.');
  if(u.pathname==='/api/suggest-edit'){
   limit(req,'write',20);const o=await payload(req,1200000);return json(res,201,transaction(()=>submit(o)));
  }
  return await studio(req,res,await payload(req,3000000));
 }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Storage unavailable.'});}
}
module.exports={journal,handle,render,serveAds:(req,res,u)=>sponsors.serve(db,req,res,u)};
