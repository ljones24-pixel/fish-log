/* ============================================================
   Fish Log — Version 3 — charts.js
   Works out the patterns in your catches and draws bar charts.
   Charts are plain HTML (no extra libraries), so they work offline.
   ============================================================ */

const Charts = (() => {

  // ---------- Grouping catches into "buckets" ----------

  // Fixed orders, so charts always read the same way
  const ORDERS = {
    timeOfDay: ['Early morning', 'Morning', 'Afternoon', 'Evening', 'Night'],
    month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    moon: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
           'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
    pressure: ['Low (under 1000)', 'Normal (1000–1015)', 'High (over 1015)'],
    trend: ['Falling', 'Steady', 'Rising'],
    wind: ['Calm (under 5 mph)', 'Light (5–12 mph)', 'Breezy (12–20 mph)', 'Windy (20+ mph)'],
    temp: ['Below 5°C', '5–10°C', '10–15°C', '15–20°C', 'Above 20°C'],
    cloud: ['Sunny (little cloud)', 'Some cloud', 'Cloudy']
  };

  // Each "dimension" says how to put one catch into a bucket
  const DIMENSIONS = {
    timeOfDay: c => Weather.timeOfDay(c.time),
    hour: c => new Date(c.time).getHours(),
    month: c => ORDERS.month[new Date(c.time).getMonth()],
    species: c => c.species || null,   // photos without a name yet are skipped
    spot: c => c.spot || null,
    bait: c => c.bait || null,
    moon: c => c.moon && c.moon.name,
    pressure: c => {
      const p = c.weather && c.weather.pressure;
      if (p == null) return null;
      return p < 1000 ? ORDERS.pressure[0] : p <= 1015 ? ORDERS.pressure[1] : ORDERS.pressure[2];
    },
    trend: c => c.weather && c.weather.pressureTrend
      ? c.weather.pressureTrend[0].toUpperCase() + c.weather.pressureTrend.slice(1) : null,
    wind: c => {
      const w = c.weather && c.weather.windMph;
      if (w == null) return null;
      return w < 5 ? ORDERS.wind[0] : w < 12 ? ORDERS.wind[1] : w < 20 ? ORDERS.wind[2] : ORDERS.wind[3];
    },
    temp: c => {
      const t = c.weather && c.weather.tempC;
      if (t == null) return null;
      return t < 5 ? ORDERS.temp[0] : t < 10 ? ORDERS.temp[1] : t < 15 ? ORDERS.temp[2] : t < 20 ? ORDERS.temp[3] : ORDERS.temp[4];
    },
    cloud: c => {
      const cl = c.weather && c.weather.cloud;
      if (cl == null) return null;
      return cl < 25 ? ORDERS.cloud[0] : cl <= 75 ? ORDERS.cloud[1] : ORDERS.cloud[2];
    }
  };

  /* Counts catches per bucket.
     Returns [{label, count}] in fixed order (if there is one) or biggest first. */
  function count(catches, dim, maxBars = 8) {
    const map = new Map();
    catches.forEach(c => {
      const key = DIMENSIONS[dim](c);
      if (key == null || key === '') return;
      map.set(key, (map.get(key) || 0) + 1);
    });

    let rows;
    if (ORDERS[dim]) {
      rows = ORDERS[dim].map(label => ({ label, count: map.get(label) || 0 }));
    } else if (dim === 'hour') {
      rows = [];
      for (let h = 0; h < 24; h += 2) {
        rows.push({ label: `${pad(h)}:00–${pad(h + 2)}:00`, count: (map.get(h) || 0) + (map.get(h + 1) || 0) });
      }
    } else {
      // Biggest first; anything beyond maxBars joins "Other"
      rows = [...map.entries()].map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
      if (rows.length > maxBars) {
        const other = rows.slice(maxBars - 1).reduce((s, r) => s + r.count, 0);
        rows = rows.slice(0, maxBars - 1).concat({ label: 'Other', count: other });
      }
    }
    return rows;
  }

  // The bucket with the most catches (or null if no clear winner)
  // (uses r.value if a row has one, e.g. fish per hour)
  const val = r => r.value ?? r.count;
  function top(rows) {
    const max = Math.max(0, ...rows.map(val));
    if (max === 0) return null;
    const winners = rows.filter(r => val(r) === max);
    return winners.length === 1 && winners[0].label !== 'Other' ? winners[0] : null;
  }

  // ---------- Drawing a bar chart ----------
  /* title: chart heading
     rows:  [{label, count}]  — or for rates (Version 3): [{label, count, value, text, tip}]
     note:  small text under the chart (optional)
     rate:  true when rows show a rate (like fish per hour), not a share */
  function bar(title, rows, note, rate = false) {
    const total = rows.reduce((s, r) => s + r.count, 0);
    const box = el('div', 'chart');
    box.appendChild(el('h3', '', title));

    if (total === 0) {
      box.appendChild(el('p', 'chart-note', 'No data yet for this chart.'));
      return box;
    }

    const max = Math.max(...rows.map(val)) || 1;
    const best = top(rows);

    rows.forEach(r => {
      const pct = Math.round(r.count / total * 100);
      const tip = r.tip || `${r.label}: ${r.count} ${r.count === 1 ? 'catch' : 'catches'} (${pct}% of your catches)`;
      const row = el('div', 'bar-row' + (best && best.label === r.label ? ' top' : ''));
      row.title = tip;                         // shows on hover (PC) or long-press
      row.tabIndex = 0;
      row.setAttribute('aria-label', tip);

      row.appendChild(el('div', 'bar-label', r.label));
      const track = el('div', 'bar-track');
      const b = el('div', 'bar');
      const v = val(r);
      b.style.width = v ? `calc(${(v / max) * 100}% - ${rate ? 70 : 40}px)` : '0';
      if (!v) b.style.minWidth = '0';
      track.appendChild(b);
      track.appendChild(el('span', 'bar-value', r.text ?? (r.count ? String(r.count) : '')));
      row.appendChild(track);
      box.appendChild(row);
    });

    if (note) box.appendChild(el('p', 'chart-note', note));

    // "Show as a table" for anyone who prefers numbers
    const details = el('details');
    details.appendChild(el('summary', '', 'Show as a table'));
    const table = el('table');
    table.innerHTML = rate
      ? '<tr><th>Group</th><th>Fish</th><th>Rate</th></tr>' +
        rows.map(r => `<tr><td>${esc(r.label)}</td><td>${r.count}</td><td>${esc(r.text || '—')}</td></tr>`).join('')
      : '<tr><th>Group</th><th>Fish</th><th>Share</th></tr>' +
        rows.map(r => `<tr><td>${esc(r.label)}</td><td>${r.count}</td><td>${Math.round(r.count / total * 100)}%</td></tr>`).join('');
    details.appendChild(table);
    box.appendChild(details);
    return box;
  }

  // ---------- Small helpers ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); }
  function pad(n) { return String(n).padStart(2, '0'); }

  return { count, top, bar, esc };
})();
