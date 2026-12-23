'use strict';
const base = 'https://tourflight.fly';
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const guides = require('./public/guide-list-v1.json').map(([name,path])=>({name,path,key:normalize(name)}));
const serverInfo = {name:'tourflight-guides',title:'Tourflight Guides',version:'1.0.0'};
const protocolVersion='2025-06-18';
const capabilities={tools:{listChanged:false}};
const card={
  $schema:'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
  version:'1.0',name:serverInfo.name,serverInfo,protocolVersion,capabilities,
  description:'Search public Tourflight destination, heritage and flight route guides.',
  documentationUrl:base+'/llms.txt',iconUrl:base+'/logo.png',
  endpoint:base+'/mcp',transport:{type:'streamable-http',endpoint:'/mcp'},
  authentication:{required:false,schemes:[]}
};
const tool={
  name:'find_tourflight_guides',description:'Find up to ten published guide links by city, landmark or flight route. No booking or pricing service.',
  inputSchema:{type:'object',properties:{query:{type:'string',minLength:2,maxLength:80}},required:['query'],additionalProperties:false},
  annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}
};
module.exports=async function guideMcp(req,res,path) {
  const send=(status,data)=>{
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
    res.end(data===undefined?undefined:JSON.stringify(data));
  };
  if(path==='/.well-known/mcp/server-card.json'){
    res.setHeader('Access-Control-Allow-Origin','*');
    res.setHeader('Allow','GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Methods','GET, HEAD, OPTIONS');
    if(req.method==='OPTIONS') return send(204);
    if(!['GET','HEAD'].includes(req.method)) return send(405);
    res.setHeader('Cache-Control','public, max-age=300');
    return send(200,card);
  }
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Vary','Origin');
  const origin=req.headers.origin;
  if(origin!==undefined && ![base,'https://www.tourflight.fly'].includes(origin))return send(403);
  if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Allow','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, MCP-Protocol-Version');
  if(req.method==='OPTIONS')return send(204);
  if(req.method!=='POST')return send(405);
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(415);
  const version=req.headers['mcp-protocol-version'];
  if(version && ![protocolVersion,'2025-11-25','2025-03-26'].includes(version))return send(400);
  const chunks=[];
  let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>8192)return send(413);
    chunks.push(chunk);
  }
  let msg,id=null;
  const fail=(code,message,status=200)=>send(status,{jsonrpc:'2.0',id,error:{code,message}});
  const ok=result=>send(200,{jsonrpc:'2.0',id,result});
  try{msg=JSON.parse(Buffer.concat(chunks).toString('utf8'))}
  catch{return fail(-32700,'Parse error',400)}
  if(msg?.jsonrpc!=='2.0'||typeof msg.method!=='string')return fail(-32600,'Invalid request',400);
  if(!Object.hasOwn(msg,'id'))return send(202);
  if(typeof msg.id!=='string'&&!Number.isSafeInteger(msg.id))return fail(-32600,'Invalid request',400);
  id=msg.id;
  const p=msg.params;
  switch(msg.method){
    case 'initialize':return ok({serverInfo,protocolVersion:p?.protocolVersion==='2025-11-25'?'2025-11-25':protocolVersion,capabilities});
    case 'ping':return ok({});
    case 'tools/list':return ok({tools:[tool]});
    case 'tools/call':{
      const q=p?.arguments?.query;
      if(p?.name!==tool.name || typeof q!=='string'||q.trim().length<2||q.length>80||Object.keys(p.arguments).length!==1)
        return fail(-32602,'Expected find_tourflight_guides with one query of 2 to 80 characters');
      const terms=normalize(q.trim()).split(/\s+/);
      const hits=guides.filter(g=>terms.every(t=>g.key.includes(t))).slice(0,10);
      const text=hits.map(g=>g.name+' — '+base+g.path).join('\n')||'No matching guide found.';
      return ok({content:[{type:'text',text}]});
    }
    default:return fail(-32601,'Method not found');
  }
};
