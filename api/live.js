// Live buses on the Narsipatnam <-> Chodavaram route only (Vercel Function).
// Primary source: reclaim.city GTFS-RT feed.
// Backup: official APSRTC VTS API (same backend the APSRTC Live Track app uses)
//         queried per-trip for active services, only when the primary is empty.
const FEED = 'https://maps.reclaim.city/apsrtc/rt/vehicle_positions.json'
const FRESH_MS = 30000

// Official APSRTC UTS-VTS API (used by apsrtclivetrack.com web app).
const VTS_BASE = 'https://utsappapicached01.apsrtconline.in/uts-vts-api'
const VTS_HEADERS = {
  'content-type': 'application/json',
  authorization: 'Bearer abhibus',
  'x-api-key': '53693855434468454E714A596D44457A586975414F573833334833596A584D3333735938444A69357131303D',
  origin: 'https://www.apsrtclivetrack.com',
  referer: 'https://www.apsrtclivetrack.com/',
  'user-agent': 'Mozilla/5.0',
}

const TRIPS = ["9295_5_NARSIPATNAM","GA63_1_NARSIPATNAM","GA33_8_NARSIPATNAM","GA11_1_NARSIPATNAM","GA32_8_NARSIPATNAM","GE11_1_NARSIPATNAM","GA83_8_NARSIPATNAM","GA91_1_NARSIPATNAM","GA63_2_NARSIPATNAM","GA24_1_NARSIPATNAM","GA11_2_NARSIPATNAM","GA33_1_NARSIPATNAM","GA32_1_NARSIPATNAM","GE11_2_NARSIPATNAM","GA83_1_NARSIPATNAM","GA91_2_NARSIPATNAM","GA81_3_NARSIPATNAM","GA24_2_NARSIPATNAM","GA63_3_NARSIPATNAM","GA33_2_NARSIPATNAM","GA11_3_NARSIPATNAM","BUS1_5_NARSIPATNAM","GA32_2_NARSIPATNAM","GE11_3_NARSIPATNAM","GA83_2_NARSIPATNAM","BUS6_7_NARSIPATNAM","GA91_3_NARSIPATNAM","GA81_4_NARSIPATNAM","GA24_3_NARSIPATNAM","GA63_4_NARSIPATNAM","GA33_3_NARSIPATNAM","GA11_4_NARSIPATNAM","BUS5_7_NARSIPATNAM","BUS1_6_NARSIPATNAM","GA32_3_NARSIPATNAM","GE11_4_NARSIPATNAM","BUS6_8_NARSIPATNAM","GA83_3_NARSIPATNAM","GA91_4_NARSIPATNAM","GA81_5_NARSIPATNAM","GA24_4_NARSIPATNAM","BUS5_8_NARSIPATNAM","GA63_5_NARSIPATNAM","GA33_4_NARSIPATNAM","GA11_5_NARSIPATNAM","GA32_4_NARSIPATNAM","GA83_4_NARSIPATNAM","GE11_5_NARSIPATNAM","GA81_6_NARSIPATNAM","GA91_5_NARSIPATNAM","GA63_6_NARSIPATNAM","GA24_5_NARSIPATNAM","GA11_6_NARSIPATNAM","GA33_5_NARSIPATNAM","GA32_5_NARSIPATNAM","GE11_6_NARSIPATNAM","GA83_5_NARSIPATNAM","GA91_6_NARSIPATNAM","FG11_3_NARSIPATNAM","GA24_6_NARSIPATNAM","GA33_6_NARSIPATNAM","GA63_7_NARSIPATNAM","GA32_6_NARSIPATNAM","GE11_7_NARSIPATNAM","GA83_6_NARSIPATNAM","GA11_9_NARSIPATNAM","FG11_4_NARSIPATNAM","GA91_7_NARSIPATNAM","GA63_8_NARSIPATNAM","GA33_7_NARSIPATNAM","GA11_10_NARSIPATNAM","GA32_7_NARSIPATNAM","GE11_8_NARSIPATNAM","GA83_7_NARSIPATNAM","GA91_8_NARSIPATNAM"]
const tripIds = new Set(TRIPS)

// Trip timetable (first & last stop times) used by the backup to poll only
// currently-running services. Values mirror route.json.
// "GA63_1_NARSIPATNAM": ["05:10", "06:35"], ...
const TIMETABLE = {
"9295_5_NARSIPATNAM":["09:10","10:40"],
GA63_1_NARSIPATNAM:["05:10","06:35"],GA33_8_NARSIPATNAM:["05:30","06:55"],GA11_1_NARSIPATNAM:["05:40","07:05"],GA32_8_NARSIPATNAM:["06:00","07:25"],GE11_1_NARSIPATNAM:["06:10","07:35"],GA83_8_NARSIPATNAM:["06:30","07:55"],GA91_1_NARSIPATNAM:["06:40","08:05"],GA63_2_NARSIPATNAM:["07:00","08:25"],GA24_1_NARSIPATNAM:["07:05","08:30"],GA11_2_NARSIPATNAM:["07:30","08:55"],GA33_1_NARSIPATNAM:["07:30","08:55"],GA32_1_NARSIPATNAM:["07:55","09:20"],GE11_2_NARSIPATNAM:["08:00","09:25"],GA83_1_NARSIPATNAM:["08:20","09:45"],GA91_2_NARSIPATNAM:["08:25","09:50"],GA81_3_NARSIPATNAM:["08:45","10:10"],GA63_3_NARSIPATNAM:["09:00","10:25"],GA24_2_NARSIPATNAM:["09:00","10:25"],GA33_2_NARSIPATNAM:["09:10","10:35"],GA32_2_NARSIPATNAM:["09:25","10:50"],GE11_3_NARSIPATNAM:["09:30","10:55"],GA83_2_NARSIPATNAM:["09:40","11:05"],GA11_3_NARSIPATNAM:["09:45","11:10"],GA24_3_NARSIPATNAM:["10:05","11:30"],GA33_3_NARSIPATNAM:["10:20","11:45"],GA63_4_NARSIPATNAM:["10:40","12:05"],GA91_3_NARSIPATNAM:["10:50","12:15"],GA81_4_NARSIPATNAM:["11:05","12:30"],GE11_4_NARSIPATNAM:["11:10","12:35"],GA32_3_NARSIPATNAM:["11:15","12:40"],GA24_4_NARSIPATNAM:["11:30","12:55"],GA83_3_NARSIPATNAM:["11:40","13:05"],BUS5_8_NARSIPATNAM:["11:40","13:05"],GA11_4_NARSIPATNAM:["12:00","13:25"],GA63_5_NARSIPATNAM:["12:10","13:35"],GA91_4_NARSIPATNAM:["12:15","13:40"],GA81_5_NARSIPATNAM:["12:20","13:45"],GA33_4_NARSIPATNAM:["12:30","13:55"],GA32_4_NARSIPATNAM:["12:40","14:05"],BUS6_8_NARSIPATNAM:["12:40","14:05"],GA24_5_NARSIPATNAM:["12:45","14:10"],GE11_5_NARSIPATNAM:["13:10","14:35"],GA83_4_NARSIPATNAM:["13:15","14:40"],GA11_5_NARSIPATNAM:["13:30","14:55"],GA91_5_NARSIPATNAM:["13:40","15:05"],GA63_6_NARSIPATNAM:["14:00","15:25"],GA33_5_NARSIPATNAM:["14:10","15:35"],GA81_6_NARSIPATNAM:["14:15","15:40"],GA32_5_NARSIPATNAM:["14:30","15:55"],GA24_6_NARSIPATNAM:["14:35","16:00"],GE11_6_NARSIPATNAM:["15:00","16:25"],GA83_5_NARSIPATNAM:["15:05","16:30"],GA11_6_NARSIPATNAM:["15:10","16:35"],GA91_6_NARSIPATNAM:["15:20","16:45"],BUS5_7_NARSIPATNAM:["15:20","16:45"],GA63_7_NARSIPATNAM:["15:30","16:55"],FG11_3_NARSIPATNAM:["15:45","17:10"],GA33_6_NARSIPATNAM:["16:00","17:25"],GA91_7_NARSIPATNAM:["16:00","17:25"],GA24_7_NARSIPATNAM:["16:10","17:35"],GA32_6_NARSIPATNAM:["16:10","17:35"],GE11_7_NARSIPATNAM:["16:20","17:45"],GA83_6_NARSIPATNAM:["16:35","18:00"],BUS6_7_NARSIPATNAM:["16:45","18:10"],GA63_8_NARSIPATNAM:["17:00","18:25"],FG11_4_NARSIPATNAM:["17:10","18:35"],GA33_7_NARSIPATNAM:["17:20","18:45"],GA91_8_NARSIPATNAM:["17:30","18:55"],GA32_7_NARSIPATNAM:["17:40","19:05"],GE11_8_NARSIPATNAM:["18:00","19:25"],GA83_7_NARSIPATNAM:["18:10","19:35"],BUS1_5_NARSIPATNAM:["18:40","20:05"],BUS1_6_NARSIPATNAM:["19:10","20:35"],GA11_9_NARSIPATNAM:["20:00","21:25"],GA11_10_NARSIPATNAM:["21:10","22:35"],
}

// Route stops in order, with coordinates + cumulative km (from route.json).
// Used by the backup to place a bus on the road between two stops.
const ROUTE = [
  { id: '10341',  n: 'NARSIPATNAM',        lat: 17.66326, lon: 82.61621, km: 0 },
  { id: '232363', n: 'CHETTUPALLE',       lat: 17.68172, lon: 82.64831, km: 7 },
  { id: '235210', n: 'ROLUGUNTA',         lat: 17.71469, lon: 82.66868, km: 13 },
  { id: '244110', n: 'KOTHAKOTA',         lat: 17.75059, lon: 82.69688, km: 21 },
  { id: '229472', n: 'T ARJAPURAM',       lat: 17.76796, lon: 82.74168, km: 28 },
  { id: '23422',  n: 'RAVIKAMATAM',       lat: 17.79323, lon: 82.80229, km: 87 },
  { id: '238004', n: 'LOPUDI-SINGAVARAM', lat: 17.82034, lon: 82.83972, km: 92 },
  { id: '23385',  n: 'VADDADI',           lat: 17.85091, lon: 82.86818, km: 102 },
  { id: '225902', n: 'CHODAVARAM',        lat: 17.82693, lon: 82.93507, km: 116 },
]

function onRoute(trip) {
  if (!trip) return false
  if (tripIds.has(trip.tripId)) return true
  const r = (trip.routeId || '').toLowerCase()
  return r.includes('narsipatnam') && r.includes('chodavaram')
}

let cache = null
let inflight = null

async function load() {
  // Run reclaim + VTS in parallel. Return as soon as EITHER has data,
  // so a slow reclaim timeout doesn't block official VTS buses.
  let primary = { feedTime: null, buses: [] }
  let official = { feedTime: Math.floor(Date.now() / 1000), buses: [] }
  let done = 0

  const primaryP = (async function () {
    try {
      const res = await fetch(FEED, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000) })
      if (!res.ok) throw new Error('feed ' + res.status)
      const d = await res.json()
      const buses = []
      for (const e of d.entity || []) {
        const v = e.vehicle
        if (!v || !onRoute(v.trip)) continue
        const p = v.position || {}
        if (typeof p.latitude !== 'number' || typeof p.longitude !== 'number') continue
        buses.push({
          trip: v.trip.tripId,
          date: v.trip.startDate || null,
          bus: (v.vehicle && (v.vehicle.label || v.vehicle.licensePlate)) || null,
          lat: p.latitude,
          lon: p.longitude,
          kmh: typeof p.speed === 'number' ? Math.round(p.speed * 3.6) : null,
          bearing: typeof p.bearing === 'number' ? Math.round(p.bearing) : null,
          ts: Number(v.timestamp) || null,
          src: 'reclaim'
        })
      }
      primary = { feedTime: Number(d.header && d.header.timestamp) || null, buses }
    } catch (e) {}
    done++
  })()

  const officialP = loadOfficial().then(function (r) { official = r }).catch(function () {})
    .finally(function () { done++ })

  // Wait up to 6s for at least one source, then give up waiting
  await new Promise(function (resolve) {
    var t = setTimeout(resolve, 6000)
    var iv = setInterval(function () {
      if (done >= 2 || primary.buses.length > 0 || official.buses.length > 0) {
        clearTimeout(t); clearInterval(iv); resolve()
      }
    }, 200)
  })

  // Merge: reclaim always wins over official VTS for the same trip.
  const seen = new Map()
  for (const b of primary.buses) seen.set(b.trip, b)
  for (const b of official.buses) {
    const prev = seen.get(b.trip)
    if (!prev) seen.set(b.trip, b)   // only add if reclaim does not already have it
  }
  const buses = Array.from(seen.values()).filter(function (b) {
    return b && !isStale(b.trip, b.lat, b.lon)
  })
  const feedTime = [primary.feedTime, official.feedTime].filter(Boolean).sort(function(a,b){return b-a})[0] || null
  const source = primary.buses.length && official.buses.length ? 'merged'
    : primary.buses.length ? 'reclaim'
    : official.buses.length ? 'official' : 'none'
  return JSON.stringify({ feedTime, source, buses })
}

// ------------------------------------------------------------------
// Official APSRTC VTS API backup
// ------------------------------------------------------------------

function nowIST() {
  return new Date(Date.now() + 330 * 60000)
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function hhmmToMin(hhmm) {
  if (hhmm == null || hhmm === '') return NaN
  if (typeof hhmm === 'number' || /^\d{12,}$/.test(String(hhmm).trim())) {
    const ms = Number(hhmm)
    if (Number.isFinite(ms) && ms > 1e11) {
      const d = new Date(ms + 330 * 60000)
      return d.getUTCHours() * 60 + d.getUTCMinutes()
    }
  }
  const s = String(hhmm).trim()
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(s)
  if (!m) return NaN
  let h = Number(m[1])
  const min = Number(m[2])
  const ap = (m[3] || '').toUpperCase()
  if (ap === 'AM') { if (h === 12) h = 0 }
  else if (ap === 'PM') { if (h !== 12) h += 12 }
  return h * 60 + min
}

// A trip is polled while running: 10 min before its scheduled start until
// 90 min after its scheduled end (late buses should stay visible).
function isTripActive(tripId) {
  const t = TIMETABLE[tripId]
  if (!t) return false
  const now = nowIST()
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes()
  const start = hhmmToMin(t[0]) - 10
  const end = hhmmToMin(t[1]) + 90
  return mins >= start && mins <= end
}

function docIdFor(tripId) {
  const d = nowIST()
  const date = pad2(d.getUTCDate()) + pad2(d.getUTCMonth() + 1) + d.getUTCFullYear()
  return date + '_' + tripId
}

function distKm(a, b) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(s))
}

function bearingDeg(a, b) {
  const rad = Math.PI / 180
  const y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad)
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) -
    Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad)
  return (Math.atan2(y, x) / rad + 360) % 360
}

// Map an APSRTC placeId (stop) to its index on the route, -1 if unknown.
function stopIndex(placeId) {
  const s = String(placeId || '')
  return ROUTE.findIndex(function (r) { return r.id === s })
}

async function fetchTripDoc(docId) {
  const res = await fetch(VTS_BASE + '/servicewaypointdetails/bydocid', {
    method: 'POST',
    headers: VTS_HEADERS,
    body: JSON.stringify({ docId }),
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw new Error('vts ' + res.status)
  const d = await res.json()
  return (d && (d.data || d.waypoints)) || null
}

// Turn the official API's per-stop arrival data into reclaim.city-shaped buses.
function busFromTrip(tripId, stops, feedTime) {
  if (!Array.isArray(stops) || !stops.length) return null

  const seq = stops
    .map(function (s) { return { s, i: stopIndex(s.placeId || s.wayPointId || s.linkId) } })
    .sort(function (a, b) { return (a.s.seqNo || 0) - (b.s.seqNo || 0) })

  // Which stops have been reached (have a live arrival time)?
  let lastIdx = -1
  for (let k = 0; k < seq.length; k++) {
    if (seq[k].s.vtsArrivalTime) lastIdx = k
  }
  // Not started (no live arrivals) or no route matches -> not currently running.
  if (lastIdx < 0) return null

  const reached = seq[lastIdx]
  const from = ROUTE[reached.i]

  // Next stop with a known route position.
  let next = null
  for (let k = lastIdx + 1; k < seq.length; k++) {
    const i = seq[k].i
    if (i >= 0) { next = { stop: ROUTE[i], s: seq[k].s }; break }
  }

  if (!from || !next) return null

  // Progress between last VTS-arrived stop and the next known stop.
  // Uses the actual VTS time (not scheduled) so late-running buses still move.
  // Never places the bus AT the next stop until its arrival is confirmed.
  const now = nowIST()
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes()
  const curFrom = from
  const curNext = next

  function epochToISTMin(ms) {
    if (!Number.isFinite(ms)) return NaN
    const d = new Date(ms + 330 * 60000)
    return d.getUTCHours() * 60 + d.getUTCMinutes()
  }

  const depMin =
    epochToISTMin(reached.s.vtsDepTime || reached.s.vtsArrivalTime) ||
    hhmmToMin(reached.s.scheduleDepTime || reached.s.scheduleArrTime)
  const arrMinNext = hhmmToMin(next.s.scheduleArrTime)
  let span = Number.isFinite(arrMinNext) && Number.isFinite(depMin) ? arrMinNext - depMin : 15
  if (span <= 0) span = 15
  let progress = Number.isFinite(depMin) ? (mins - depMin) / span : 0
  if (!next.s.vtsArrivalTime) {
    if (Number.isFinite(arrMinNext) && mins > arrMinNext) {
      // Next stop's scheduled time passed but VTS hasn't confirmed arrival —
      // bus is running late. Don't place it near the next stop; be conservative.
      progress = Math.min(progress, 0.5)
    } else {
      progress = Math.min(progress, 0.95)   // approaching but not at the stop
    }
  }
  progress = Math.max(0, Math.min(1, progress))

  const lat = curFrom.lat + (curNext.stop.lat - curFrom.lat) * progress
  const lon = curFrom.lon + (curNext.stop.lon - curFrom.lon) * progress

  // Speed from the last reached stop to now.
  const arrMin = hhmmToMin(reached.s.vtsArrivalTime)
  let kmh = null
  if (Number.isFinite(arrMin)) {
    const now = nowIST()
    const mins = now.getUTCHours() * 60 + now.getUTCMinutes()
    const km = distKm(curFrom, { lat, lon })
    const dt = Math.max(1, mins - arrMin)
    kmh = Math.min(90, Math.round((km / dt) * 60))
  }

  return {
    trip: tripId,
    date: null,
    bus: null,
    lat: Number(lat.toFixed(5)),
    lon: Number(lon.toFixed(5)),
    kmh,
    bearing: Math.round(bearingDeg(curFrom, curNext.stop)),
    ts: feedTime,
    src: 'official'
  }
}

async function loadOfficial() {
  // Poll all currently-active trips. The old slice(0,8) dropped buses when
  // many trips were in the +90 min late window at once.
  const mins = (function(){ const n=nowIST(); return n.getUTCHours()*60+n.getUTCMinutes() })()
  const active = TRIPS.filter(isTripActive).sort(function(a,b){
    const ta=TIMETABLE[a], tb=TIMETABLE[b]
    const ma=(hhmmToMin(ta[0])+hhmmToMin(ta[1]))/2
    const mb=(hhmmToMin(tb[0])+hhmmToMin(tb[1]))/2
    return Math.abs(ma-mins)-Math.abs(mb-mins)
  }).slice(0, 15)
  const feedTime = Math.floor(Date.now() / 1000)

  const results = await Promise.all(
    active.map(async function (tripId) {
      try {
        const stops = await fetchTripDoc(docIdFor(tripId))
        return busFromTrip(tripId, stops, feedTime)
      } catch (e) {
        return null
      }
    })
  )

  const buses = results.filter(function (b) {
    return b && !isStale(b.trip, b.lat, b.lon)
  })
  return { feedTime, buses }
}

// Stale ("ghost") bus filter: if a trip keeps reporting the same position
// for too long (frozen GPS / finished but still pinging in the APSRTC app),
// skip it. When it moves again, it reappears automatically.
const STALE_MS = 15 * 60000
const staleSeen = new Map()

function isStale(tripId, lat, lon) {
  const now = Date.now()
  const prev = staleSeen.get(tripId)
  if (prev && distKm(prev, { lat, lon }) < 0.2) {
    return now - prev.t > STALE_MS   // same spot for 15+ min -> ghost
  }
  staleSeen.set(tripId, { lat, lon, t: now })  // moved -> reset timer
  return false
}

function json(body, status, extra = {}) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', ...extra },
  })
}

export async function GET() {
  if (!cache || Date.now() - cache.at > FRESH_MS) {
    inflight = inflight || load()
      .then((body) => (cache = { at: Date.now(), body }))
      .finally(() => (inflight = null))
    try {
      await inflight
    } catch (err) {
      if (!cache) return json(JSON.stringify({ error: 'Live feed unavailable' }), 502, { 'cache-control': 'no-store' })
    }
  }
  return json(cache.body, 200, { 'cache-control': 'public, s-maxage=10, stale-while-revalidate=30' })
}
