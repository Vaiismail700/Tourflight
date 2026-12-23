const {randomUUID} = require('node:crypto');
const key = (process.env.SERPAPI_KEY || process.env.SERPAPI_API_KEY || '').trim();
const selections = new Map();
const responses = new Map();
const actions = new Map();
function remember(map, id, value, minutes) {
  if (map.size >= 2048) map.delete(map.keys().next().value);
  map.set(id, {value, until:Date.now()+minutes*60000});
}
function get(map, id) {
  const item = map.get(id);
  if (item && item.until > Date.now()) return item.value;
  map.delete(id);
}
function selection(params, token, type) {
  if (!token) return '';
  const id = randomUUID();
  remember(selections,id,{params,token,type},20);
  return id;
}
async function request(params) {
  const id = new URLSearchParams(params).toString();
  const existing = get(responses,id);
  if (existing) return existing;
  const pending = (async()=>{
    const url = new URL('https://serpapi.com/search.json');
    url.search = new URLSearchParams({...params,engine:'google_flights',api_key:key});
    const response = await fetch(url,{signal:AbortSignal.timeout(16500)});
    if (!response.ok) throw Error(response.status===429?'Search quota or rate limit reached.':response.status===401?'Flight search key was rejected.':'Flight service unavailable.');
    const data = await response.json();
    if (data.error && !/no results|hasn.t returned any results|no flights/i.test(data.error)) throw Error('Flight service could not complete this request.');
    return data;
  })();
  remember(responses,id,pending,2);
  try {return await pending;} catch (e) { responses.delete(id); throw e; }
}
function itineraries(data, origin, destination) {
  return [...(data.best_flights||[]),...(data.other_flights||[])].filter(row=>row.flights?.[0]?.departure_airport?.id === origin &&
    row.flights.at(-1)?.arrival_airport?.id === destination && row.price>0);
}
function flightTime(time) { return String(time||'').replace(' ','T'); }
async function search(q,p) {
  const adults=p.get('adults')||'1', children=p.get('children')||'0', infants=p.get('infants')||'0';
  if (![adults,children,infants].every(x=>/^\d$/.test(x)) || +adults<1 ||
      +infants>+adults || +adults + +children + +infants>9) throw Error('Invalid passenger counts.');
  const params={ departure_id:q.origin,arrival_id:q.destination,outbound_date:q.date,
    currency:q.currency.toUpperCase(),hl:'en',gl:'ae',type:q.returnDate?'1':'2',
    travel_class:p.get('cabin')==='business'?'3':'1',adults,children,infants_on_lap:infants};
  if(q.returnDate) params.return_date=q.returnDate;
  const rows=itineraries(await request(params),q.origin,q.destination);
  return {source:'serpapi',currency:q.currency,data:rows.map(row=>{
    const first=row.flights[0],last=row.flights.at(-1);
    const number=String(first.flight_number||'').match(/^([A-Z0-9]{2})\s*(\d+\w?)$/);
    return {offerRef:selection(params,q.returnDate?row.departure_token:row.booking_token,q.returnDate?'return':'book'),
      source:'serpapi',currency:q.currency,price:row.price,gate:'Google Flights',airline:number?.[1]||'',
      airline_name:first.airline,flight_number:number?.[2]||'',origin:q.origin,destination:q.destination,
      origin_airport:first.departure_airport.id,destination_airport:last.arrival_airport.id,
      departure_at:flightTime(first.departure_airport.time),return_at:q.returnDate||'',
      transfers:row.flights.length-1,duration_to:row.total_duration};
  })};
}
async function offers(id) {
  const ref=get(selections,id);
  if(!ref) throw Error('Flight selection expired. Please search again.');
  const {params,token,type}=ref;
  if(type==='return'){
    const rows=itineraries(await request({...params,departure_token:token}),params.arrival_id,params.departure_id);
    return {returns:rows.filter(row=>row.booking_token).map(row=>({
      id:selection(params,row.booking_token,'book'),
      label:row.flights.map(f=>f.flight_number+' '+f.departure_airport.id+' '+f.departure_airport.time+' → '+f.arrival_airport.id+' '+f.arrival_airport.time).join(' / '),
      price:row.price}))};
  }
  const data=await request({...params,booking_token:token});
  const sellers=new Map();
  for(const opt of data.booking_options||[]){
    const item=opt.together;
    if(!item?.book_with || !(item.price>0) || opt.separate_tickets) continue;
    const action=item.booking_request;
    let link='';
    try {
      const url=new URL(action?.url);
      if(url.protocol==='https:' && !url.username && !url.password &&
         (!action.post_data || url.origin==='https://www.google.com')) link=url.href;
    } catch {}
    let bookingId='';
    if(link && action.post_data){
      bookingId=randomUUID();
      remember(actions,bookingId,{url:link,body:action.post_data},10);
      link='';
    }
    const offer={agent:item.book_with,price:item.price,currency:params.currency,link,bookingId};
    const old=sellers.get(offer.agent);
    if(!old || old.price>offer.price || (old.price===offer.price && !old.link && link)) sellers.set(offer.agent,offer);
  }
  return {live:true,currency:params.currency,offers:[...sellers.values()].sort((a,b)=>a.price-b.price)};
}
async function book(id) {
  const action=get(actions,id);
  if (!action) throw Error('Booking option expired. Open View Offers again.');
  const response=await fetch(action.url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:action.body,redirect:'manual',signal:AbortSignal.timeout(8000)});
  const location=response.headers.get('location');
  if(![301,302,303].includes(response.status) || !location) throw Error('The seller did not return a booking redirect.');
  const target=new URL(location,action.url);
  if(target.protocol!=='https:' || target.username || target.password) throw Error('Booking redirect unavailable.');
  return target.href;
}
module.exports={enabled:Boolean(key),search,offers,book};
