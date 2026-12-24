// Tourflight server: no dependencies, Node 18+
const hotelGuides = require('./hotel-guides');
const visitorEdits = require('./visitor-edits');
const flightOffers = require('./flight-offers');
const articleMetrics = require('./article-metrics');
const http = require('http');
const fs = require('fs');
const path = require('path');

const guideMcp = require('./guide-mcp');
const PORT = process.env.PORT || 3000;
const TOKEN = (process.env.TP_TOKEN || '').trim();
const MARKER = (process.env.TP_MARKER || '').trim();
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
const PUB = path.join(__dirname, 'public');
const metricsDir = path.resolve(process.env.TOURFLIGHT_METRICS_DIR || path.join(__dirname, 'article-metrics-data'));
const flightArticle = /^\/flights\/[a-z0-9-]+-flights\.html$/;

const hotelDataDir = path.join(__dirname, 'hotel-data');
const {gunzip} = require('zlib');
const unzipData = require('util').promisify(gunzip);
const hotelShards = new Map();
const hotelShardPending = new Map();
const hotelShardCount = 32;
const hotelShardCacheLimit = 3;
// Keep decompression and JSON parsing bounded when crawlers hit many cities at once.
const hotelShardReadLimit = 2;
let hotelShardActive = 0;
const hotelShardQueue = [];
function pumpHotelShardReads() {
  while (hotelShardActive < hotelShardReadLimit && hotelShardQueue.length) {
    const {shard, resolve, reject} = hotelShardQueue.shift();
    hotelShardActive++;
    (async () => {
      const bytes = await fs.promises.readFile(path.join(hotelDataDir, shard + '.json.gz'));
      const data = JSON.parse(await unzipData(bytes));
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid hotel shard '+shard);
      return data;
    })().then(resolve, reject).finally(() => {
      hotelShardActive--;
      pumpHotelShardReads();
    });
  }
}
function readHotelShard(shard) {
  if (hotelShards.has(shard)) {
    const data = hotelShards.get(shard);
    hotelShards.delete(shard);
    hotelShards.set(shard, data);
    return Promise.resolve(data);
  }
  if (hotelShardPending.has(shard)) return hotelShardPending.get(shard);
  const pending = new Promise((resolve,reject) => {
    hotelShardQueue.push({shard,resolve,reject});
    pumpHotelShardReads();
  }).then(data => {
    hotelShards.set(shard,data);
    while (hotelShards.size > hotelShardCacheLimit) hotelShards.delete(hotelShards.keys().next().value);
    return data;
  }).finally(() => hotelShardPending.delete(shard));
  hotelShardPending.set(shard,pending);
  return pending;
}

// Preserve the numeric IDs used by hotel shards, even when two city labels coincide.
let nzDirectory;
function directoryData() {
  if (!nzDirectory) nzDirectory=(async()=>{
    const bytes=await fs.promises.readFile(path.join(hotelDataDir,'cities.json.gz'));
    const data=JSON.parse(await unzipData(bytes));
    const ids=data.cities.flatMap(([name,code],i)=>code==='NZ' &&
      ['Hamilton, Illinois','Hamilton, Waikato Region'].includes(name)?[i]:[]);
    if(ids.length!==2 || new Set(ids.map(i=>data.cities[i][0])).size!==2) return {bytes,ids:[]};
    for(const i of ids) data.cities[i][0]='Hamilton, Waikato Region';
    const packed=await require('util').promisify(require('zlib').gzip)(JSON.stringify(data));
    return {bytes:packed,ids};
  })().catch(err=>{nzDirectory=null;throw err});
  return nzDirectory;
}
async function hotelNames(id) {
  const {ids}=await directoryData();
  if (!ids.includes(Number(id))) return rawNames(id);
  const names=(await Promise.all(ids.map(rawNames))).flat();
  return [...new Set(names)].sort((a,b)=>a.localeCompare(b,'en'));
}
async function rawNames(id) {
  const shard = Number(id) % hotelShardCount;
  const names = (await readHotelShard(shard))[id] ?? [];
  if (!Array.isArray(names)) throw new Error('Invalid hotel listing for city '+id);
  return names;
}

let listingIds;
function hotelListingIds() {
  if (!listingIds) listingIds = (async () => {
    const ids = new Set();
    for (let shard = 0; shard < hotelShardCount; shard++) {
      for (const [id, names] of Object.entries(await readHotelShard(shard))) {
        if (Array.isArray(names) && names.length) ids.add(Number(id));
      }
    }
    return ids;
  })().catch(error => { listingIds = null; throw error; });
  return listingIds;
}
const MIME = {
  '.md': 'text/markdown; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp':'image/webp', '.avif':'image/avif', '.woff2':'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8'
};

const cache = new Map();
const hits = new Map();
let clicks = 0;

function limited(ip) {
  const now = Date.now();
  const a = (hits.get(ip) || []).filter(t => now - t < 60000);
  a.push(now);
  hits.set(ip, a);
  return a.length > 30;
}

function setCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  if (!ALLOWED_ORIGINS.length || ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

function json(res, code, obj) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(obj));
}

async function handleArticleMetrics(req, res, url) {
  if (!['GET','POST'].includes(req.method)) return json(res,405,{error:'Method not allowed'});
  const article = url.searchParams.get('article');
  if (!article || article.length > 512 || !article.startsWith('/')) return json(res,400,{error:'Invalid article'});
  let action;
  if (req.method === 'POST') {
    const origin = req.headers.origin;
    const allowed = ['https://tourflight.fly','https://www.tourflight.fly'];
    if (req.socket.localAddress === '127.0.0.1' || req.socket.localAddress === '::ffff:127.0.0.1') {
      allowed.push('http://127.0.0.1:'+PORT,'http://localhost:'+PORT);
    }
    if (!allowed.includes(origin) || req.headers['sec-fetch-site']==='cross-site') {
      return json(res,403,{error:'Invalid origin'});
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return json(res,415,{error:'JSON required'});
    if (limited(clientIp(req))) return json(res,429,{error:'Try again later'});
    try {
      let body = '';
      for await (const chunk of req.iterator({destroyOnReturn:false})) {
        body += chunk;
        if (body.length > 1024) { req.resume(); return json(res,413,{error:'Request too large'}); }
      }
      action = JSON.parse(body);
    } catch {
      return json(res,400,{error:'Invalid JSON'});
    }
    const validVote = action?.kind === 'vote' && [null,'like','dislike'].includes(action.vote) &&
      typeof action.voter === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(action.voter);
    if (action?.kind !== 'share' && !validVote) return json(res,400,{error:'Invalid action'});
  }
  try {
    const exists = flightArticle.test(article)
      ? fs.existsSync(path.join(PUB,article))
      : await hotelGuides.hasMetricsPage(article,hotelDataDir,hotelNames);
    if (!exists) return json(res,404,{error:'Article not found'});
    return json(res,200,await articleMetrics(metricsDir,article,action));
  } catch (error) {
    console.error('Article counts unavailable:',error.message);
    return json(res,503,{error:'Counts temporarily unavailable'});
  }
}

const NAMES = {
  "EK": "Emirates", "QR": "Qatar Airways", "EY": "Etihad Airways",
  "FZ": "flydubai", "G9": "Air Arabia", "SV": "Saudia",
  "XY": "flynas", "F3": "flyadeal", "GF": "Gulf Air",
  "WY": "Oman Air", "KU": "Kuwait Airways", "RJ": "Royal Jordanian",
  "ME": "Middle East Airlines", "MS": "EgyptAir", "TK": "Turkish Airlines",
  "BG": "Biman Bangladesh Airlines", "BS": "US-Bangla Airlines",
  "VQ": "Novoair", "AI": "Air India", "6E": "IndiGo",
  "UK": "Air India Express", "BA": "British Airways", "LH": "Lufthansa",
  "AF": "Air France", "KL": "KLM", "SQ": "Singapore Airlines",
  "MH": "Malaysia Airlines", "TG": "Thai Airways", "CX": "Cathay Pacific"
};

function clientIp(req) {
  const x = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const raw = x || (req.socket && req.socket.remoteAddress) || '127.0.0.1';
  return raw.replace(/^::ffff:/, '');
}

const RELEASE = 'tourflight-guides-2026-12-21';
const MARKET = (process.env.TP_MARKET || '').trim().toLowerCase();
const PRICE_ENDPOINT = 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates';

function validDate(value) {
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(value)) return false;
  const day = value.length === 7 ? value + '-01' : value;
  const timestamp = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === day;
}

function readSearch(q, isCalendar) {
  const origin = (q.get('origin') || '').trim().toUpperCase();
  const destination = (q.get('destination') || '').trim().toUpperCase();
  const date = (isCalendar ? (q.get('month') || '').trim().slice(0, 7) :
    (q.get('date') || q.get('depart_date') || '').trim());
  const returnDate = isCalendar ? '' : (q.get('return') || q.get('return_date') || '').trim();
  const currency = (q.get('currency') || 'usd').trim().toLowerCase();

  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination) ||
      origin === destination || !validDate(date) || !/^[a-z]{3}$/.test(currency) ||
      (returnDate && (!validDate(returnDate) ||
        (date.length === 10 && returnDate.length !== 10) ||
        returnDate < date.slice(0, returnDate.length)))) return null;

  return { origin, destination, date, returnDate, currency };
}

function stopCount(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

function normalizePrice(item, query) {
  const originAirport = item.origin_airport || item.origin;
  const destinationAirport = item.destination_airport || item.destination;
  if (originAirport !== query.origin || destinationAirport !== query.destination) return null;
  if (query.returnDate && ((item.return_origin && item.return_origin !== query.destination) ||
      (item.return_destination && item.return_destination !== query.origin))) return null;
  const departure = String(item.departure_at || '');
  const returned = String(item.return_at || '');
  const departureDay = departure.slice(0, 10);
  const returnDay = returned.slice(0, 10);
  const price = Number(item.price);
  const expiresAt = item.expires_at ? Date.parse(item.expires_at) : null;
  if (!validDate(departureDay) || !departureDay.startsWith(query.date) ||
      (query.returnDate ? (!validDate(returnDay) || returnDay < departureDay ||
        !returnDay.startsWith(query.returnDate)) : Boolean(returned)) ||
      (expiresAt !== null && (!Number.isFinite(expiresAt) || expiresAt <= Date.now())) ||
      !Number.isFinite(price) || price <= 0) return null;

  const airline = String(item.airline || '').toUpperCase();
  const flightNumber = item.flight_number || '';
  const link = /^\/search\/(?!\/)[^\\\s]+$/.test(item.link || '') ? item.link : '';
  return {
    id: [airline, flightNumber, query.origin, query.destination, departure, returned, price].join('-'),
    airline,
    airline_name: NAMES[airline] || airline || 'Airline',
    flight_number: flightNumber,
    origin: item.origin || query.origin,
    destination: item.destination || query.destination,
    origin_airport: item.origin_airport || query.origin,
    destination_airport: item.destination_airport || query.destination,
    departure_at: departure,
    return_at: returned,
    duration: Number(item.duration || 0),
    duration_to: Number(item.duration_to || 0),
    duration_back: Number(item.duration_back || 0),
    transfers: stopCount(item.transfers),
    return_transfers: stopCount(item.return_transfers),
    outbound_segments: operatingSegments(item.outbound_segments),
    return_segments: operatingSegments(item.return_segments),
    currency: query.currency,
    expires_at: expiresAt === null ? null : new Date(expiresAt).toISOString(),
    price,
    gate: 'Aviasales',
    link,
    source: 'aviasales_data',
    indicative: true
  };
}

function operatingSegments(segments) {
  if (!Array.isArray(segments)) return undefined;
  return segments.map(segment => {
    const carrier = typeof segment?.operating_carrier === 'string'
      ? segment.operating_carrier.trim().toUpperCase() : '';
    return {
      operating_carrier: carrier,
      operating_carrier_name: Object.hasOwn(NAMES, carrier) ? NAMES[carrier] : carrier
    };
  });
}

async function priceSearch(q, isCalendar = false, timeout = 12000) {
  const query = readSearch(q, isCalendar);
  const empty = isCalendar ? { prices: {} } : { data: [] };
  const base = { ...empty, source: 'aviasales_data', indicative: true };
  const fail = (code, status, error, upstreamStatus) => ({
    code,
    body: { ...base, currency: query?.currency, status, error, ...(upstreamStatus && { upstreamStatus }) }
  });

  if (!query) return fail(400, 'invalid_query', 'Invalid route, date or currency.');
  if (!TOKEN) return fail(503, 'not_configured', 'Flight price service is not configured.');
  if (MARKET && !/^[a-z]{2}$/.test(MARKET)) {
    return fail(503, 'not_configured', 'Flight price market is misconfigured.');
  }

  const { origin, destination, date, returnDate, currency } = query;
  const requestUrl = new URL(PRICE_ENDPOINT);
  requestUrl.search = new URLSearchParams({
    origin, destination, departure_at: date, one_way: String(!returnDate),
    currency, sorting: 'price', direct: 'false', unique: 'false', limit: '1000', page: '1'
  });
  if (returnDate) requestUrl.searchParams.set('return_at', returnDate);
  if (MARKET) requestUrl.searchParams.set('market', MARKET);
  const key = (isCalendar ? 'calendar|' : 'flights|') + requestUrl.href;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return { code: 200, body: hit.body };

  let reply;
  let payload;
  try {
    reply = await fetch(requestUrl, {
      headers: { 'X-Access-Token': TOKEN, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(timeout)
    });
    if (reply.ok) payload = await reply.json();
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      return fail(504, 'upstream_timeout', 'Flight price service timed out.');
    }
    return fail(502, reply ? 'upstream_payload' : 'upstream_network',
      'Flight price service could not return valid data.', reply?.status);
  }

  if (!reply.ok) {
    const status = reply.status === 401 || reply.status === 403 ? 'upstream_auth' :
      reply.status === 429 ? 'upstream_rate_limit' : 'upstream_http';
    console.warn('Aviasales Data API', status, reply.status);
    return fail(reply.status === 429 ? 503 : 502, status,
      'Flight price service is temporarily unavailable.', reply.status);
  }

  if (payload?.success !== true || !Array.isArray(payload.data)) {
    return fail(502, 'upstream_payload', 'Flight price service returned an unexpected response.', reply.status);
  }

  const correctCurrency = value => !value || String(value).trim().toLowerCase() === currency;
  if (!correctCurrency(payload.currency)) {
    return fail(502, 'upstream_currency', 'Flight price service returned a different currency.', reply.status);
  }

  const faresInCurrency = payload.data.filter(item => item && correctCurrency(item.currency));
  if (!faresInCurrency.length && payload.data.some(Boolean)) {
    return fail(502, 'upstream_currency', 'Flight price service returned a different currency.', reply.status);
  }

  let data = faresInCurrency.map(item => normalizePrice(item, query))
    .filter(Boolean).sort((a, b) => a.price - b.price);
  // The provider can have fares in a month query even when the date query is empty.
  // Reuse only fares that satisfy the original dates.
  let recoveredFromMonth = 0;
  if (!isCalendar && date.length === 10 && data.length < 2) {
    const monthQuery = new URLSearchParams(q);
    monthQuery.set('date', date.slice(0, 7));
    if (returnDate) monthQuery.set('return', returnDate.slice(0, 7));
    const month = await priceSearch(monthQuery, false, 2500);
    if (month.code === 200) {
      const exact = month.body.data.filter(flight =>
        flight.departure_at.slice(0, 10) === date &&
        (!returnDate || flight.return_at.slice(0, 10) === returnDate));
      const fares = new Map(data.map(flight => [flight.id, flight]));
      for (const flight of exact) {
        if (!fares.has(flight.id)) {
          fares.set(flight.id, flight);
          recoveredFromMonth++;
        }
      }
      data = Array.from(fares.values()).sort((a, b) => a.price - b.price);
    }
  }

  const now = Date.now();
  data = data.filter(flight => !flight.expires_at || Date.parse(flight.expires_at) > now);
  const validUntil = data.reduce((until, flight) =>
    flight.expires_at ? Math.min(until, Date.parse(flight.expires_at)) : until,
  now + 120000);
  const prices = {};
  if (isCalendar) {
    for (const flight of data) {
      const day = flight.departure_at.slice(0, 10);
      prices[day] = Math.min(prices[day] ?? Infinity, flight.price);
    }
  }

  const body = {
    ...base, currency, requested: currency, status: data.length ? 'ok' : 'no_cached_prices',
    valid_until: new Date(validUntil).toISOString(),
    diagnostics: { received: payload.data.length, returned: data.length, recoveredFromMonth },
    ...(isCalendar ? { prices } : { data })
  };
  if (data.length) {
    if (cache.size >= 250) cache.delete(cache.keys().next().value);
    cache.set(key, { body, expires: validUntil });
  }
  return { code: 200, body };
}

function bookingRedirect(req, res, url) {
  const raw = url.searchParams.get('link') || '';
  const src = (url.searchParams.get('src') || url.searchParams.get('ref') || 'site1')
    .replace(/[^A-Za-z0-9._-]/g, '')
    .slice(0, 40);
  let target;

  try {
    if (raw.startsWith('/')) {
      if (raw.startsWith('//') || /[\s\\\u0000-\u001f]/.test(raw) || raw.length > 1500) {
        throw new Error('Invalid relative URL');
      }
      target = new URL(raw, 'https://www.aviasales.com');
      if (target.hostname !== 'www.aviasales.com') {
        throw new Error('Invalid host');
      }
    } else {
      target = new URL(raw);
      if (target.protocol !== 'https:') throw new Error('HTTPS required');
      if (target.username || target.password) throw new Error('Credentials not allowed');
      const host = target.hostname.toLowerCase();
      const allowedHosts = [
        'aviasales.com', 'expedia.com', 'booking.com', 'trip.com', 'agoda.com',
        'priceline.com', 'orbitz.com', 'travelocity.com', 'skyscanner.net', 'kayak.com',
        'momondo.com', 'kiwi.com', 'cheapoair.com', 'hopper.com', 'edreams.com',
        'makemytrip.com', 'cleartrip.com', 'easemytrip.com', 'yatra.com', 'ixigo.com',
        'sastaticket.pk', 'bookme.pk', 'sharetrip.net', 'gozayaan.com', 'musafir.com',
        'almosafer.com', 'rehlat.com', 'cleartrip.ae', 'dnatatravel.com', 'tajawal.com',
        'flyin.com', 'traveloka.com', 'tiket.com', 'airasia.com', 'klook.com',
        'ctrip.com', 'fliggy.com', '12go.asia', 'lastminute.com', 'esky.com',
        'gotogate.com', 'mytrip.com', 'flightnetwork.com', 'alternativeairlines.com',
        'cheaptickets.com', 'flightcentre.com', 'despegar.com', 'onetravel.com',
        'biman-airlines.com', 'usbair.com', 'airindia.com', 'goindigo.in',
        'piac.com.pk', 'nepalairlines.com.np', 'srilankan.com', 'emirates.com',
        'etihad.com', 'flydubai.com', 'airarabia.com', 'saudia.com',
        'qatarairways.com', 'omanair.com', 'gulfair.com', 'kuwaitairways.com',
        'flynas.com', 'malaysiaairlines.com', 'singaporeair.com', 'thaiairways.com',
        'garuda-indonesia.com', 'airchina.com', 'ceair.com', 'csair.com',
        'maldivian.aero', 'britishairways.com', 'lufthansa.com', 'airfrance.com',
        'aa.com', 'united.com', 'enuygun.com', 'obilet.com', 'turna.com',
        'biletall.com', 'tatilbudur.com', 'setur.com.tr', 'jollytur.com',
        'tatilsepeti.com', 'turkishairlines.com', 'flypgs.com', 'ajet.com',
        'sunexpress.com', 'corendonairlines.com', 'freebirdairlines.com',
        'wakanow.com', 'travelstart.co.za', 'travelstart.com.ng', 'flightsite.co.za',
        'flightcentre.co.za', 'tix.africa', 'travelwings.com', 'justfly.com',
        'cheapflights.com', 'almatar.com', 'travco.com', 'holidayme.com',
        'wego.com.eg', 'ethiopianairlines.com', 'egyptair.com', 'kenya-airways.com',
        'royalairmaroc.com', 'flysaa.com', 'airalgerie.dz', 'tunisair.com',
        'rwandair.com', 'flyairsenegal.com', 'taag.com', 'airmauritius.com',
        'ugandairlines.com', 'flysafair.co.za', 'flyairpeace.com', 'fastjet.com',
        'aircairo.com', 'nileair.com', 'nesmaairlines.com'
      ];
      const allowed = allowedHosts.some(domain => host === domain || host.endsWith('.' + domain));
      if (!allowed) throw new Error('Provider domain not allowed');
    }
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Invalid booking link');
  }

  clicks++;
  console.log(JSON.stringify({
    click: clicks,
    at: new Date().toISOString(),
    src,
    host: target.hostname
  }));

  res.writeHead(302, {
    Location: target.toString(),
    'Cache-Control': 'no-store'
  });
  return res.end();
}


// Only public documents and assets use this path. Booking, API and metrics responses stay separate.
function deliverPublic(req,res,status,type,body) {
  if (status!==200 || !['GET','HEAD'].includes(req.method)) {
    res.writeHead(status,{'Content-Type':type}); return res.end(body);
  }
  const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);
  const compress=bytes.length>=1200 && /^(text\/|application\/(xml|json)|image\/svg)/i.test(type);
  if(compress)res.setHeader('Vary',[res.getHeader('Vary'),'Accept-Encoding'].filter(Boolean).join(', '));
  const gzip=compress && (req.headers['accept-encoding']||'').split(',').some(token=>{
    const [name,...params]=token.trim().toLowerCase().split(/\s*;\s*/);
    const q=params.find(v=>v.startsWith('q='));
    return name==='gzip' && (!q || Number(q.slice(2))>0);
  });
  const tag='W/"'+require('crypto').createHash('sha256').update(bytes).digest('base64url')+'"';
  res.setHeader('ETag',tag);
  if(!res.hasHeader('Cache-Control'))res.setHeader('Cache-Control',
    /^(image|font)\//.test(type)?'public, max-age=86400':
    /^text\/(javascript|css)/.test(type)?'public, max-age=900':'no-cache');
  if ((req.headers['if-none-match']||'').split(/\s*,\s*/).some(t=>t===tag||t==='*')) {
    res.writeHead(304);return res.end();
  }
  res.setHeader('Content-Type',type);
  if(gzip)res.setHeader('Content-Encoding','gzip');
  if(req.method==='HEAD')return res.end();
  if(!gzip)return res.end(bytes);
  require('zlib').gzip(bytes,{level:4},(err,data)=>{
    if(res.destroyed)return;
    if(err)res.removeHeader('Content-Encoding');
    res.end(err?bytes:data);
  });
}
async function handleRequest(req, res) {


  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');


  let u;
  try {
    u = new URL(req.url, 'http://localhost');
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }

  if (['/api/sponsor-banners','/affiliate-links.js','/api/sponsor-image'].includes(u.pathname))
    return visitorEdits.serveAds(req,res,u);
  if(u.pathname.startsWith('/story-photo/'))return visitorEdits.media(req,res,u);
  if (['/admin/','/review-edits','/articles'].includes(u.pathname)){
    res.writeHead(302,{Location:u.pathname==='/articles'?'/articles/':'/admin','Cache-Control':'no-store'});return res.end();
  }
  if(u.pathname.startsWith('/articles/'))return visitorEdits.journal(req,res,u);
  if (['/admin','/api/suggest-edit','/api/review-edits'].includes(u.pathname))
    return visitorEdits.handle(req,res,u);
  res.sendPublic=(status,type,data)=>{
    if(status===200 && type.startsWith('text/html')){
      data=visitorEdits.render(req,res,u,data);
      if(data===null)return;
    }
    return deliverPublic(req,res,status,type,data);
  };
  if (u.pathname === '/mcp' || u.pathname === '/.well-known/mcp/server-card.json')
    return guideMcp(req,res,u.pathname);
  setCors(req, res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (u.pathname === '/robots.txt') res.setHeader('Cache-Control','no-cache, must-revalidate');
  if (!u.pathname.startsWith('/api/')) res.setHeader('Content-Signal','search=yes');
  if (u.pathname === '/' && ['GET','HEAD'].includes(req.method)) {
    res.setHeader('Vary', [res.getHeader('Vary'), 'Accept'].filter(Boolean).join(', '));
    res.setHeader('Link', '</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"');
    const weights = new Map();
    for (const range of (req.headers.accept || '').toLowerCase().split(',')) {
      const [type, ...params] = range.split(';').map(x=>x.trim());
      const q = params.find(x=>x.startsWith('q='));
      weights.set(type, q ? Number(q.slice(2)) : 1);
    }
    const md = weights.get('text/markdown');
    const html = weights.get('text/html') ?? weights.get('text/*') ?? weights.get('*/*') ?? 0;
    if (md > 0 && md <= 1 && md >= html) {
      const markdown = await fs.promises.readFile(path.join(PUB, 'index.md'));
      res.writeHead(200, {'Content-Type': MIME['.md'], 'Cache-Control':'private, no-store'});
      return res.end(markdown);
    }
  }

  // Resolve old country and city links through the directory before sending a single 301.
  if (/^\/seo\/hotels\/[a-z]{2}\/(?:.+\.html)?$/.test(u.pathname)) {
    u.pathname = u.pathname.slice(4);
    return hotelGuides(u,res,hotelDataDir,hotelNames,hotelListingIds);
  }

  const legacyGuidePath = u.pathname.startsWith('/seo/hotels/') || u.pathname === '/seo/hotels' ||
    u.pathname.startsWith('/seo/flights/') || u.pathname === '/seo/flights';
  if (u.pathname === '/index.html' || u.pathname === '/hotels' || u.pathname === '/flights' ||
      u.pathname === '/flights/' || legacyGuidePath) {
    let location = legacyGuidePath ? u.pathname.slice('/seo'.length) : u.pathname;
    if (location === '/index.html') location = '/';
    if (location === '/hotels') location = '/hotels/';
    if (location === '/flights' || location === '/flights/') location = '/flights/flight-routes.html';
    res.writeHead(301, {Location: location + u.search});
    return res.end();
  }
  if (u.pathname.startsWith('/api/') || ['/health','/go','/adclick'].includes(u.pathname)) {
    res.setHeader('X-Robots-Tag','noindex');
  }
  if (u.pathname === '/api/article-metrics') return handleArticleMetrics(req,res,u);
  // Keep indexed flight URLs working after moving the static pages.
  if (/^\/(?:[a-z0-9-]+-flights\.html|flight-routes\.html|flight-routes-sitemap\.xml)$/.test(u.pathname) &&
      fs.existsSync(path.join(PUB, 'flights', u.pathname.slice(1)))) {
    res.writeHead(301, { Location: '/flights' + u.pathname + u.search });
    return res.end();
  }

  if (u.pathname.startsWith('/hotels/') &&
      !['/hotels/directory.css','/hotels/sources.txt'].includes(u.pathname)) {
    return hotelGuides(u,res,hotelDataDir,hotelNames,hotelListingIds);
  }
  const ip = clientIp(req);

  if (u.pathname === '/health') {
    return json(res, 200, {
      ok: true,
      tokenSet: !!TOKEN,
      markerSet: Boolean(MARKER),
      liveOffers: flightOffers.enabled,
      hotelRatesConfigured: Boolean((process.env.SERPAPI_HOTEL_KEY || '').trim()),
      mode: flightOffers.enabled ? 'serpapi_exact_dates' : 'data',
      release: RELEASE
    });
  }

  if (u.pathname === '/adclick') {
    console.log(JSON.stringify({
      adclick: (u.searchParams.get('id') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40),
      at: new Date().toISOString()
    }));
    res.writeHead(204);
    return res.end();
  }

  if (u.pathname === '/api/calendar') {
    if (limited(ip + '|cal')) {
      return json(res, 429, { error: 'Too many requests. Please wait a minute.' });
    }
    const r = await priceSearch(u.searchParams, true);
    return json(res, r.code, r.body);
  }

  if (u.pathname === '/api/flights') {
    if (limited(ip)) {
      return json(res, 429, { error: 'Too many requests. Please wait a minute.' });
    }
    const query = readSearch(u.searchParams, false);
    if (flightOffers.enabled && query?.date.length === 10 && (!query.returnDate || query.returnDate.length === 10)) {
      try { return json(res, 200, await flightOffers.search(query, u.searchParams)); }
      catch (e) { return json(res, 503, {error:e.message,data:[]}); }
    }
    const r = await priceSearch(u.searchParams);
    return json(res, r.code, r.body);
  }

  if (u.pathname === '/search-provider' && req.method === 'GET') {
    const query = readSearch(u.searchParams, false);
    if (!query || query.date.length !== 10) {
      return json(res, 400, { error: 'Select a valid route and travel dates.' });
    }
    const { origin, destination, date, returnDate, currency } = query;
    const passenger = (key, fallback) => {
      const value = u.searchParams.get(key) || fallback;
      return /^[0-9]$/.test(value) ? value : fallback;
    };
    const adults = passenger('adults', '1') === '0' ? '1' : passenger('adults', '1');
    const children = passenger('children', '0');
    const infants = String(Math.min(Number(adults), Number(passenger('infants', '0'))));
    const cabin = u.searchParams.get('cabin') === 'business' ? 'c' : '';
    const compact = day => day.slice(8, 10) + day.slice(5, 7);
    const party = adults + (infants !== '0' ? children + infants : children !== '0' ? children : '');
    const params = origin + compact(date) + destination +
      (returnDate ? compact(returnDate) : '') + cabin + party;
    const target = new URL('https://www.aviasales.com/');
    target.searchParams.set('params', params);
    target.searchParams.set('currency', currency.toUpperCase());
    if (MARKER) target.searchParams.set('marker', MARKER);
    res.writeHead(302, { Location: target.href, 'Cache-Control': 'no-store' });
    return res.end();
  }

  if (u.pathname === '/api/hotel-directory') {
    try {
      const id = u.searchParams.get('id');
      if (id === null) {
        const {bytes} = await directoryData();
        res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Encoding':'gzip','Cache-Control':'no-cache'});
        return res.end(bytes);
      }
      if (!/^(0|[1-9]\d{0,6})$/.test(id)) return json(res,400,{error:'Invalid destination'});
      const names = await hotelNames(id);
      return names ? json(res,200,names) : json(res,404,{error:'Unknown destination'});
    } catch { return json(res,503,{error:'Directory temporarily unavailable'}); }
  }
  if (u.pathname === '/api/hotels') {
    const key = (process.env.SERPAPI_HOTEL_KEY || '').trim();
    if (!key) return json(res, 200, {results:[],rateStatus:'directory_only'});
    const q=u.searchParams, city=q.get('city')||'', hotel=q.get('hotel')||'';
    const start=q.get('in')||'', end=q.get('out')||'', currency=q.get('currency')||'';
    if (!city.trim() || city.length>100 || hotel.length>160 || !validDate(start) || !validDate(end) ||
        start.length!==10 || end.length!==10 || end<=start || !/^[A-Z]{3}$/.test(currency) ||
        !/^[1-9][0-9]?$/.test(q.get('adults')||'') || !/^[0-9]{1,2}$/.test(q.get('kids')||''))
      return json(res,400,{results:[]});
    if(limited(ip+'|hotels')) return json(res,429,{results:[]});
    const params=new URLSearchParams({engine:'google_hotels',api_key:key,q:[hotel||'hotels',city.replace(/\s*·\s*/g,', ')].join(' '),
      check_in_date:start,check_out_date:end,adults:q.get('adults'),children:q.get('kids'),currency,hl:'en'});
    try {
      const reply=await fetch('https://serpapi.com/search.json?'+params,{signal:AbortSignal.timeout(10000)});
      if(!reply.ok) {
        console.warn('Hotel rate provider HTTP',reply.status);
        return json(res,502,{results:[],rateStatus:'unavailable'});
      }
      const body=await reply.json();
      if(body.error || body.search_metadata?.status==='Error') return json(res,502,{results:[],rateStatus:'unavailable'});
      function nightly(row) {
        const r=row?.rate_per_night;
        for (const price of [r?.lowest,r?.display_price]) {
          if (typeof price==='string' && /[1-9]/.test(price)) return price;
        }
        const n=r?.extracted_lowest ?? r?.extracted_display_price;
        return Number.isFinite(n) && n>0 ? currency+' '+n : '';
      }
      const rows=Array.isArray(body.properties)?body.properties:[body];
      const results=rows.filter(row=>typeof row?.name==="string" && row.name.trim() && (!hotel || row.name.trim().toLowerCase()===hotel.trim().toLowerCase()) &&
        nightly(row)).slice(0,20).map(row=>({
          name:row.name,price:nightly(row),link:/^https:\/\//i.test(row.link||'')?row.link:''
        }));
      return json(res,200,{results,rateStatus:results.length?'priced':'no_quotes'});
    } catch {return json(res,503,{results:[],rateStatus:'unavailable'});}
  }
  if (u.pathname === '/api/market') {
    // The country is a display hint supplied by the hosting proxy.
    const country = ['cf-ipcountry', 'x-vercel-ip-country', 'cloudfront-viewer-country',
      'x-nf-country', 'x-geo-country', 'x-country-code']
      .map(header => String(req.headers[header] || '').trim().toUpperCase())
      .find(code => /^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'ZZ');
    return json(res, 200, { country: country || null });
  }

  if (u.pathname === '/api/offers') {
    if (limited(ip + '|off')) {
      return json(res, 429, { error: 'Too many requests. Please wait a minute.' });
    }
    const ref = u.searchParams.get('ref');
    if (ref) {
      try { return json(res, 200, await flightOffers.offers(ref)); }
      catch (e) { return json(res, 503, {error:e.message,offers:[]}); }
    }
    return json(res, 200, { live: false, reason: 'data_api_only', offers: [] });
  }

  if (u.pathname === '/booking-option') {
    try {
      const location = await flightOffers.book(u.searchParams.get('id'));
      res.writeHead(302, {Location:location, 'Cache-Control':'no-store'});
      return res.end();
    } catch (e) { return json(res, 410, {error:e.message}); }
  }

  if (u.pathname === '/go') {
    return json(res, 410, { error: 'Live booking link unavailable. Search again for an Aviasales link.' });
  }

  if (u.pathname === '/out') {
    return bookingRedirect(req, res, u);
  }

  let f;
  try {
    f = path.resolve(PUB, '.' + decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }

  if (f !== PUB && !f.startsWith(PUB + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  let d;
  try {
    d = await fs.promises.readFile(f);
  } catch (e) {
    if (['ENOENT','ENOTDIR','EISDIR'].includes(e.code)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    throw e;
  }
  const body = flightArticle.test(u.pathname) ? hotelGuides.flightExtras(d.toString('utf8'),u.pathname) : d;
  res.sendPublic(200,MIME[path.extname(f)] || 'application/octet-stream',body);
}
http.createServer((req,res) => {
  handleRequest(req,res).catch(error => {
    let pathname = '/';
    try { pathname = new URL(req.url, 'http://localhost').pathname; } catch {}
    console.error('Request failed', JSON.stringify({path:pathname, code:error.code || '', message:error.message}));
    if (res.headersSent) {
      if (!res.writableEnded) res.destroy();
      return;
    }
    res.writeHead(503, {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Retry-After':'60'});
    res.end('Service temporarily unavailable');
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log('Tourflight running on port ' + PORT);
});
