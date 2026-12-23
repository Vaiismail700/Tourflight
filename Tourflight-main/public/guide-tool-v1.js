(() => {
  const context = document.modelContext?.registerTool ? document.modelContext : navigator.modelContext;
  if (!context?.registerTool) return;
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const reply = text => ({content:[{type:'text',text}]});
  try {
    context.registerTool({
      name:'find_tourflight_guides',
      description:'Find published Tourflight guide links by city, route or landmark. No live fares or bookings.',
      inputSchema:{type:'object',properties:{query:{type:'string',minLength:2,maxLength:80}},required:['query'],additionalProperties:false},
      async execute({query}={}) {
        if(typeof query!=='string'||query.trim().length<2||query.length>80) return reply('Enter a city, route or landmark.');
        const words=normalize(query).trim().split(/\s+/);
        try {
          const res=await fetch('/guide-list-v1.json',{credentials:'omit'});
          if(!res.ok) throw Error();
          const list=await res.json();
          const hits=list.filter(([name])=>words.every(w=>normalize(name).includes(w))).slice(0,10);
          return reply(hits.map(([name,path])=>name+' — https://tourflight.fly'+path).join('\n')||'No matching guide found.');
        } catch { return reply('Guide search is unavailable. Visit https://tourflight.fly/hotels/'); }
      }
    });
  } catch (error) { console.warn('Guide tool registration unavailable',error.name); }
})();
