'use strict';
const defaults=require('./sponsors-default.json');
const crypto=require('node:crypto');
const groups=['top','left','right','offer'];
const initial=()=>({revision:0,enabled:true,google:true,seconds:2,ads:defaults.map(item=>({...item}))});
function init(db){
 db.exec('CREATE TABLE IF NOT EXISTS sponsor_settings (id INTEGER PRIMARY KEY, config TEXT NOT NULL); CREATE TABLE IF NOT EXISTS sponsor_images (id TEXT PRIMARY KEY, mime TEXT NOT NULL, content BLOB NOT NULL)');
}
function state(db){
 const row=db?.prepare('SELECT config FROM sponsor_settings WHERE id=1').get();
 return row?JSON.parse(row.config):initial();
}
function manage(db,o,fail){
 const cfg=state(db);
 const result=()=>({...cfg,googleConfigured:/^ca-pub-\d{16}$/.test((process.env.TOURFLIGHT_ADSENSE_PUBLISHER_ID||'').trim())});
 if(!o.op)return result();
 if(o.revision!==cfg.revision)fail(409,'Settings changed. Reload Ads before saving.');
 const index=cfg.ads.findIndex(a=>a.id===o.id);
 const previous=cfg.ads[index];
 if(o.op==='settings'){
  if(typeof o.enabled!=='boolean'||typeof o.google!=='boolean'||!Number.isInteger(o.seconds)||o.seconds<2||o.seconds>60)fail(400,'Rotation must be 2 to 60 seconds.');
  Object.assign(cfg,{enabled:o.enabled,google:o.google,seconds:o.seconds});
 }else if(o.op==='delete'||o.op==='restore'){
  if(!previous)fail(404,'Ad not found.');
  if(o.op==='delete')cfg.ads.splice(index,1);
  else{
   const original=defaults.find(a=>a.id===o.id);
   if(!original)fail(400,'No default for this ad.');
   cfg.ads[index]={...original};
  }
  db.prepare('DELETE FROM sponsor_images WHERE id=?').run(o.id);
 }else if(o.op==='save'){
  if(o.id&&!previous)fail(404,'Ad not found.');
  if(!previous&&cfg.ads.length>=60)fail(400,'60 ads maximum.');
  const id=previous?.id||crypto.randomUUID();
  const name=typeof o.name==='string'?o.name.trim():'';
  if(!name||name.length>150||!groups.includes(o.group)||typeof o.enabled!=='boolean')fail(400,'Check the name and position.');
  let url;
  try{url=new URL(o.url)}catch{fail(400,'Enter a valid HTTPS destination.')}
  if(url.protocol!=='https:'||url.username||url.password||url.href.length>2048)fail(400,'Use an HTTPS link without login details.');
  let image=previous?.image||'';
  if(o.group==='offer'){
   image='';db.prepare('DELETE FROM sponsor_images WHERE id=?').run(id);
  }else if(o.upload){
   if(typeof o.upload!=='string'||!/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(o.upload))fail(400,'Use a JPG, PNG or WebP image.');
   const bytes=Buffer.from(o.upload.split(',')[1],'base64');
   if(bytes.length>2097152||bytes.length<16)fail(400,'Image limit is 2 MB.');
   const mime=bytes.subarray(0,3).toString('hex')==='ffd8ff'?'image/jpeg':bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'image/png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':'';
   if(!mime)fail(400,'Unsupported image.');
   db.prepare('INSERT OR REPLACE INTO sponsor_images VALUES(?,?,?)').run(id,mime,bytes);
   image='/api/sponsor-image?id='+id+'&v='+(cfg.revision+1);
  }
  if(o.group!=='offer'&&!image)fail(400,'Select a banner image.');
  const ad={id,group:o.group,name,url:url.href,image,enabled:o.enabled};
  if(previous)cfg.ads[index]=ad;else cfg.ads.push(ad);
 }else fail(400,'Unknown action.');
 cfg.revision++;
 db.prepare('INSERT OR REPLACE INTO sponsor_settings VALUES(1,?)').run(JSON.stringify(cfg));
 return result();
}
function serve(db,req,res,u){
 res.setHeader('X-Robots-Tag','noindex');
 res.setHeader('Cache-Control','no-store');
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 if(u.pathname==='/api/sponsor-image'){
  const row=db?.prepare('SELECT mime,content FROM sponsor_images WHERE id=?').get(u.searchParams.get('id')||'');
  if(!row){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':row.mime,'Content-Security-Policy':"default-src 'none'; sandbox"});
  return res.end(row.content);
 }
 const cfg=state(db),active=cfg.enabled?cfg.ads.filter(a=>a.enabled):[];
 if(u.pathname==='/affiliate-links.js'){
  res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});
  const offers=active.filter(a=>a.group==='offer').map(({name,url})=>({name,url}));
  return res.end('window.TF_AFFILIATE_LINKS='+JSON.stringify(offers).replace(/</g,'\\u003c')+';');
 }
 res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});
 res.end(JSON.stringify({seconds:cfg.seconds,ads:active.filter(a=>a.group!=='offer')}));
}
module.exports={init,manage,serve,allowGoogle:db=>{const s=state(db);return s.enabled&&s.google;}};
