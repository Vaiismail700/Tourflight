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
 sponsors.init(store);
 db=store;
}
try{
 setup();
 console.log('TF_REVIEW READY v95',process.version);
}catch(err){
 try{opening?.close()}catch{}
 console.error('TF_REVIEW DISABLED v95 stage='+stage+' code='+(err.code||'CHECK_CONFIG')+' sqlite='+(err.errcode??'-')+' node='+process.version);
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
 const page=u.pathname+(/^([2-9]|[1-9]\d+)$/.test(u.searchParams.get('page')||'')?'?page='+u.searchParams.get('page'):'');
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
   if(editor){const label=tag.toLowerCase();blocks.push({block,base,text,label,proof:sign(page,block,base,text,label)});}
   return entry?'<'+tag+attrs+'>'+escape(text)+'</'+tag+'>':full;
  });
 }
 if(editor){json(res,200,{page,blocks});return null;}
 const widget='<div id="tf-contribute" style="display:block;clear:both;text-align:center;padding:12px"><button type="button" style="font:600 15px system-ui;background:#075c59;color:white;border:0;border-radius:24px;padding:11px 20px;cursor:pointer">✎ Suggest an edit</button></div>';
 const insert=/<main\b[^>]*>/i;
 output=output.includes('<main id="res">')?output.replace('<footer>',widget+'<footer>'):insert.test(output)?output.replace(insert,m=>m+widget):output.replace(/<\/body>/i,widget+'</body>');
 return output.replace(/<\/body>/i,'<script src="/tf-feedback.js" defer></script></body>');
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
function submit(o){
 const {page,block,base,text,label,proof}=o;
 if(typeof page!=='string'||page.length>2000||!/^\/(?!\/)/.test(page)||typeof text!=='string'||typeof block!=='string'||!Number.isSafeInteger(base)||typeof proof!=='string'||!eq(sign(page,block,base,text,label),proof))fail(400,'Reload the page before editing.');
 const proposed=typeof o.proposed==='string'?o.proposed.trim():'',note=typeof o.note==='string'?o.note.trim():'';
 if(!proposed||proposed===text.trim()||proposed.length>(label==='p'?6000:300)||note.length>700||/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e]/.test(proposed+note))fail(400,'Please enter a different, valid text.');
 if(current(page,block)!==base)fail(409,'This text changed. Refresh and try again.');
 if(read("SELECT id FROM edits WHERE page=? AND block=? AND proposed=? AND status='pending'",page,block,proposed))fail(409,'Already awaiting review.');
 if(read("SELECT count(*) AS n FROM edits WHERE status='pending'").n>=3000)fail(429,'Review queue full.');
 run("INSERT INTO edits(page,block,base,original,proposed,note,status,created) VALUES(?,?,?,?,?,?,'pending',?)",page,block,base,text,proposed,note,Date.now());
 return {ok:true};
}
function decide(o){
 if(!Number.isSafeInteger(o.id))fail(400,'Select a request.');
 const r=read('SELECT * FROM edits WHERE id=?',o.id);
 if(!r)fail(404,'Not found.');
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
  if(!db)fail(503,'Tourflight v95: Please check TF_REVIEW in Hostinger Runtime Logs.');
  if(u.pathname==='/review-edits'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
   return res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tourflight | Review edits</title></head><body style="margin:0;background:#f4f7f7"><main id="tf-review"></main><script src="/tf-feedback.js"></script></body></html>');
  }
  if(req.method!=='POST')fail(405,'POST required.');
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')fail(403,'Same origin required.');
  if(u.pathname==='/api/suggest-edit'){
   limit(req,'write',20);const o=await payload(req);return json(res,201,transaction(()=>submit(o)));
  }
  if(!eq(req.headers.authorization||'','Bearer '+secret)){limit(req,'auth',10);fail(401,'Invalid review key.');}
  const o=await payload(req,3000000);
  if(o.action==='ads')return json(res,200,transaction(()=>sponsors.manage(db,o,fail)));
  if(o.action==='list'){
   const tab=o.tab==='active'?'l.id=e.id':o.tab==='history'?"e.status!='pending'":"e.status='pending'";
   const before=Number.isSafeInteger(o.before)?o.before:Number.MAX_SAFE_INTEGER;
   const items=db.prepare('SELECT e.* FROM edits e LEFT JOIN live l ON e.page=l.page AND e.block=l.block WHERE '+tab+' AND e.id<? ORDER BY e.id DESC LIMIT 21').all(before);
   return json(res,200,{items:items.slice(0,20),more:items.length>20,pending:read("SELECT count(*) AS n FROM edits WHERE status='pending'").n});
  }
  return json(res,200,transaction(()=>decide(o)));
 }catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Storage unavailable.'});}
}
module.exports={handle,render,serveAds:(req,res,u)=>sponsors.serve(db,req,res,u)};
