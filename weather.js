/* ============================================================
   Fish Log — Version 5 — weather.js
   Gets your location, the weather, moon phase and time of day.
   Weather comes from Open-Meteo (free, no account or key needed).
   ============================================================ */

const Weather = (() => {

  // ---------- Location ----------
  /* Version 5: more accurate. The phone's first answer is often rough
     (from Wi-Fi or mobile masts), so we keep listening for up to 10 seconds
     and keep the most accurate answer. We stop early once it's within 25 m. */
  function getLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('no-gps'));
      let best = null, finished = false, watchId = null;
      const finish = err => {
        if (finished) return;
        finished = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        clearTimeout(timer);
        if (best) resolve(best); else reject(err || new Error('gps-failed'));
      };
      watchId = navigator.geolocation.watchPosition(
        pos => {
          const p = { lat: round(pos.coords.latitude, 5), lon: round(pos.coords.longitude, 5), acc: Math.round(pos.coords.accuracy || 0) };
          if (!best || p.acc < best.acc) best = p;
          if (p.acc <= 25) finish();
        },
        err => { if (err.code === 1) finish(new Error('gps-denied')); },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
      const timer = setTimeout(() => finish(new Error('gps-failed')), 10000);
    });
  }

  // ---------- Weather ----------
  // Turns a Date into "YYYY-MM-DD" in local time
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  /* Gets the weather at a place for the hour of the catch.
     Recent catches use the forecast service; older ones use the history service. */
  async function fetchWeather(lat, lon, when) {
    const date = new Date(when);
    const dayBefore = new Date(date); dayBefore.setDate(date.getDate() - 1);
    const daysAgo = (Date.now() - date.getTime()) / 86400000;

    const base = daysAgo > 80
      ? 'https://archive-api.open-meteo.com/v1/archive'
      : 'https://api.open-meteo.com/v1/forecast';

    const params = new URLSearchParams({
      latitude: lat, longitude: lon,
      hourly: 'temperature_2m,pressure_msl,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation,weather_code',
      wind_speed_unit: 'mph',
      timezone: 'auto',
      start_date: ymd(dayBefore),   // day before too, so we can see if pressure is rising or falling
      end_date: ymd(date)
    });

    // Give up after 12 seconds (bad signal by the water is common)
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let json;
    try {
      const res = await fetch(`${base}?${params}`, { signal: controller.signal });
      if (!res.ok) throw new Error('weather-server');
      json = await res.json();
    } catch (e) {
      throw new Error(e.message === 'weather-server' ? 'weather-server' : 'offline');
    } finally {
      clearTimeout(timer);
    }

    const h = json.hourly;
    const target = `${ymd(date)}T${pad(date.getHours())}:00`;
    const i = h.time.indexOf(target);
    if (i < 0 || h.temperature_2m[i] == null) throw new Error('weather-missing');

    // Pressure trend: compare with 3 hours earlier
    const p = h.pressure_msl[i];
    const pBefore = i >= 3 ? h.pressure_msl[i - 3] : null;
    let trend = 'steady';
    if (p != null && pBefore != null) {
      if (p - pBefore >= 1) trend = 'rising';
      else if (p - pBefore <= -1) trend = 'falling';
    }

    return {
      tempC: round(h.temperature_2m[i], 1),
      pressure: round(p, 0),
      pressureTrend: trend,
      windMph: round(h.wind_speed_10m[i], 0),
      windDir: compass(h.wind_direction_10m[i]),
      cloud: h.cloud_cover[i],
      rainMm: round(h.precipitation[i], 1),
      code: h.weather_code[i],
      desc: describeCode(h.weather_code[i])
    };
  }

  // Weather codes (WMO standard) into plain words
  function describeCode(c) {
    if (c === 0) return 'Clear';
    if (c <= 2) return 'Partly cloudy';
    if (c === 3) return 'Overcast';
    if (c === 45 || c === 48) return 'Fog';
    if (c >= 51 && c <= 57) return 'Drizzle';
    if (c >= 61 && c <= 67) return 'Rain';
    if (c >= 71 && c <= 77) return 'Snow';
    if (c >= 80 && c <= 82) return 'Showers';
    if (c >= 85 && c <= 86) return 'Snow showers';
    if (c >= 95) return 'Thunderstorm';
    return 'Unknown';
  }

  function compass(deg) {
    if (deg == null) return '';
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
  }

  // ---------- Moon phase (worked out on the phone, no internet) ----------
  function moon(when) {
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14);  // a known new moon
    const cycle = 29.530588853;                          // days from new moon to new moon
    const days = (new Date(when).getTime() - knownNewMoon) / 86400000;
    const age = ((days % cycle) + cycle) % cycle;        // 0 – 29.5
    const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
                   'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    const index = Math.round(age / cycle * 8) % 8;
    return { age: round(age, 1), name: names[index] };
  }

  // ---------- Time of day ----------
  function timeOfDay(when) {
    const h = new Date(when).getHours();
    if (h >= 4 && h < 8) return 'Early morning';
    if (h >= 8 && h < 12) return 'Morning';
    if (h >= 12 && h < 16) return 'Afternoon';
    if (h >= 16 && h < 20) return 'Evening';
    return 'Night';
  }

  // ---------- Helpers ----------
  function pad(n) { return String(n).padStart(2, '0'); }
  function round(n, dp) { return n == null ? null : Math.round(n * 10 ** dp) / 10 ** dp; }

  // Friendly messages for things that go wrong
  const messages = {
    'no-gps': "This phone can't share its location.",
    'gps-denied': "Location is blocked. Allow location for this app in your phone's settings, then try again.",
    'gps-failed': "Couldn't find your location. Try again outside or with a better signal.",
    'offline': "No internet right now, so no weather. Your catch still saves; you can add the weather later from the catch.",
    'weather-server': "The weather service isn't answering. Try again in a minute.",
    'weather-missing': "No weather found for that time. Very old or future times may not have weather."
  };
  const friendly = err => messages[err.message] || 'Something went wrong getting the weather. Please try again.';

  return { getLocation, fetchWeather, moon, timeOfDay, friendly, compass };
})();
