/* ============================================================
   Fish Log — Version 2.1 — app.js
   The main app: screens, the catch form, the list, stats,
   logbooks, backups and "are you sure?" checks.
   Uses: Store (storage.js), Photos (photos.js), Weather (weather.js), Charts (charts.js)
   Version 2.1: all files in one folder (easier to upload).
   Version 2 adds: photos, quick log from a photo, photos in backups.
   ============================================================ */

(() => {
  const $ = id => document.getElementById(id);
  const esc = Charts.esc;

  // Location + weather waiting to be saved with the catch being typed in
  let pending = { lat: null, lon: null, weather: null, photoId: null };
  let weatherRequest = 0;   // helps ignore old weather answers if a newer one was asked for

  /* ==========================================================
     1. MESSAGES (shown in the top bar, never over the screen)
     ========================================================== */
  let statusTimer;
  function say(text, type = '', withUndo = false) {
    const s = $('status');
    s.className = 'status ' + type;
    s.textContent = text;
    if (withUndo) {
      const b = document.createElement('button');
      b.textContent = 'Undo';
      b.onclick = doUndo;
      s.appendChild(b);
    }
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { s.className = 'status'; s.textContent = 'All saved ✓'; }, 8000);
  }

  // Makes a change that can be undone, saves it, redraws everything
  function change(label, fn, message) {
    const result = Store.change(label, fn);
    renderAll();
    if (result.ok) say(message || `${label} ✓`, 'ok', true);
    else say("Couldn't save: your phone's storage may be full. Download a backup in Settings.", 'err');
  }

  function doUndo() {
    if (Store.undo()) { renderAll(); keepFormIfValid(); say('Undone ↶', 'ok'); }
    else say('Nothing to undo.');
  }
  function doRedo() {
    if (Store.redo()) { renderAll(); keepFormIfValid(); say('Redone ↷', 'ok'); }
    else say('Nothing to redo.');
  }
  // After undo/redo: keep what you're typing, unless the catch being edited no longer exists
  function keepFormIfValid() {
    const id = $('editId').value;
    if (id && !Store.book().catches.some(c => c.id === id)) resetForm();
  }

  /* ==========================================================
     2. SCREENS (bottom navigation)
     ========================================================== */
  function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== 'screen-' + name));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.screen === name));
    if (name === 'stats') renderStats();   // charts drawn fresh each time
    window.scrollTo(0, 0);
  }

  /* ==========================================================
     3. WEIGHT HELPERS (stored in grams, shown as lb/oz or kg)
     ========================================================== */
  const G_PER_OZ = 28.349523125;

  function weightText(grams) {
    if (!grams) return '';
    if (Store.data.settings.weightUnit === 'kg') return (grams / 1000).toFixed(2) + ' kg';
    let totalOz = Math.round(grams / G_PER_OZ);
    const lb = Math.floor(totalOz / 16), oz = totalOz % 16;
    return lb ? `${lb} lb ${oz} oz` : `${oz} oz`;
  }

  function readWeight() {
    if (Store.data.settings.weightUnit === 'kg') {
      const kg = parseFloat($('wKg').value);
      return kg > 0 ? Math.round(kg * 1000) : null;
    }
    const lb = parseFloat($('wLb').value) || 0;
    const oz = parseFloat($('wOz').value) || 0;
    const g = Math.round((lb * 16 + oz) * G_PER_OZ);
    return g > 0 ? g : null;
  }

  function writeWeight(grams) {
    $('wLb').value = $('wOz').value = $('wKg').value = '';
    if (!grams) return;
    if (Store.data.settings.weightUnit === 'kg') { $('wKg').value = (grams / 1000).toFixed(2); return; }
    const totalOz = grams / G_PER_OZ;
    $('wLb').value = Math.floor(totalOz / 16);
    $('wOz').value = Math.round((totalOz % 16) * 10) / 10;
  }

  /* ==========================================================
     4. DATES
     ========================================================== */
  const pad = n => String(n).padStart(2, '0');
  // Date -> value for the "When?" box (local time)
  const toInput = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const timeText = iso => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dayText = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  /* ==========================================================
     5. THE CATCH FORM
     ========================================================== */

  // Most-used values, for the quick-pick chips
  function mostUsed(field, limit = 8) {
    const counts = {};
    Store.book().catches.forEach(c => { if (c[field]) counts[c[field]] = (counts[c[field]] || 0) + 1; });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, limit);
  }

  function renderChips(boxId, inputId, values, onPick) {
    const box = $(boxId);
    box.innerHTML = '';
    values.forEach(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = v;
      b.onclick = () => { $(inputId).value = v; if (onPick) onPick(v); };
      box.appendChild(b);
    });
  }

  function renderFormChips() {
    const starterSpecies = ['Carp', 'Roach', 'Perch', 'Pike', 'Bream', 'Tench', 'Trout', 'Mackerel'];
    const used = mostUsed('species');
    const species = [...new Set([...used, ...starterSpecies])].slice(0, 10);
    renderChips('speciesChips', 'species', species);
    renderChips('baitChips', 'bait', mostUsed('bait'));
    renderChips('methodChips', 'method', mostUsed('method'));
    renderChips('spotChips', 'spot', Store.book().spots.map(s => s.name), pickSpot);
  }

  // Choosing a saved spot reuses its location and fetches the weather
  function pickSpot(name) {
    const s = Store.book().spots.find(x => x.name === name);
    if (s && s.lat != null) {
      pending.lat = s.lat; pending.lon = s.lon;
      loadWeather();
    }
  }

  function showUnits() {
    const kg = Store.data.settings.weightUnit === 'kg';
    $('weightLb').classList.toggle('hidden', kg);
    $('weightKg').classList.toggle('hidden', !kg);
  }

  // Empty the form, ready for a new catch
  function resetForm() {
    $('catchForm').reset();
    $('editId').value = '';
    $('when').value = toInput(new Date());
    $('released').checked = true;
    pending = { lat: null, lon: null, weather: null, photoId: null };
    showPhoto();
    $('logTitle').textContent = 'Log a catch';
    $('saveBtn').textContent = '🎣 Save catch';
    $('editActions').classList.add('hidden');
    showUnits();
    showWeatherPreview();
  }

  // Fill the form with an existing catch, for editing
  function editCatch(id) {
    const c = Store.book().catches.find(x => x.id === id);
    if (!c) return;
    resetForm();
    $('editId').value = c.id;
    $('species').value = c.species || '';
    writeWeight(c.weightG);
    $('lengthCm').value = c.lengthCm || '';
    $('bait').value = c.bait || '';
    $('method').value = c.method || '';
    $('spot').value = c.spot || '';
    $('when').value = toInput(new Date(c.time));
    $('released').checked = !!c.released;
    $('notes').value = c.notes || '';
    pending = { lat: c.lat ?? null, lon: c.lon ?? null, weather: c.weather || null, photoId: c.photoId || null };
    showPhoto();
    $('logTitle').textContent = 'Edit catch';
    $('saveBtn').textContent = '💾 Save changes';
    $('editActions').classList.remove('hidden');
    showWeatherPreview();
    showScreen('log');
  }

  // The weather box under the form
  function showWeatherPreview(loadingText) {
    const p = $('weatherPreview');
    const btn = $('getWeatherBtn');
    btn.disabled = !!loadingText;
    if (loadingText) { p.textContent = loadingText; return; }

    const w = pending.weather;
    const when = $('when').value || new Date();
    const m = Weather.moon(when);
    if (!w) {
      p.innerHTML = pending.lat != null
        ? `Location saved ✓ (no weather yet). Moon: ${m.name}.
           <button type="button" class="btn btn-ghost btn-big" id="retryWeatherBtn">🌦 Try weather again for this place</button>`
        : 'Tap the button to save your location and the weather with this catch.';
      const retry = $('retryWeatherBtn');
      if (retry) retry.onclick = loadWeather;
      btn.textContent = '📍 Get location & weather';
      return;
    }
    p.innerHTML = `<div class="weather-grid">
      <div><small>Weather</small>${esc(w.desc)}</div>
      <div><small>Temperature</small>${w.tempC}°C</div>
      <div><small>Pressure</small>${w.pressure} mb, ${esc(w.pressureTrend)}</div>
      <div><small>Wind</small>${w.windMph} mph ${esc(w.windDir)}</div>
      <div><small>Cloud</small>${w.cloud}%</div>
      <div><small>Rain</small>${w.rainMm} mm</div>
      <div><small>Moon</small>${m.name}</div>
      <div><small>Time of day</small>${Weather.timeOfDay(when)}</div>
    </div>`;
    btn.textContent = '📍 Update location & weather';
  }

  // Ask the phone for its location, then get the weather
  async function locateAndLoadWeather() {
    showWeatherPreview('Finding your location…');
    try {
      const loc = await Weather.getLocation();
      pending.lat = loc.lat; pending.lon = loc.lon;
      await loadWeather();
    } catch (e) {
      showWeatherPreview();
      say(Weather.friendly(e), 'warn');
    }
  }

  // Get the weather for the saved location at the "When?" time
  async function loadWeather() {
    if (pending.lat == null) return;
    const ask = ++weatherRequest;
    showWeatherPreview('Getting the weather…');
    try {
      const w = await Weather.fetchWeather(pending.lat, pending.lon, $('when').value);
      if (ask !== weatherRequest) return;      // a newer request has taken over
      pending.weather = w;
      say('Weather added ✓', 'ok');
    } catch (e) {
      if (ask !== weatherRequest) return;
      pending.weather = null;
      say(Weather.friendly(e), 'warn');
    }
    showWeatherPreview();
  }

  /* ---------- Photos (Version 2) ---------- */

  // Shows the photo (or the two photo buttons) at the top of the form
  async function showPhoto() {
    const has = !!pending.photoId;
    $('photoButtons').classList.toggle('hidden', has);
    $('photoPreview').classList.toggle('hidden', !has);
    $('photoHint').classList.toggle('hidden', has);
    $('speciesOptional').textContent = has ? '(you can add this later)' : '';
    $('quickSaveBtn').classList.toggle('hidden', !!$('editId').value);
    if (has) {
      const id = pending.photoId;
      const u = await Photos.url(id, 'full');
      if (pending.photoId === id) $('photoImg').src = u || '';
    } else {
      $('photoImg').removeAttribute('src');
    }
  }

  // A photo was taken or chosen
  async function photoPicked(file, fromCamera) {
    if (!file) return;
    say('Saving your photo…');
    let result;
    try {
      result = await Photos.addFromFile(file);
    } catch (e) {
      console.error(e);
      say("Couldn't open that photo. Try a different one.", 'err');
      return;
    }
    pending.photoId = result.id;
    await showPhoto();

    const ex = result.exif || {};
    const isNew = !$('editId').value;
    // Use the time the photo was taken (if it's different from now)
    if (ex.date && !isNaN(ex.date) && Math.abs(Date.now() - ex.date) > 10 * 60000 && isNew) {
      $('when').value = toInput(ex.date);
      say('Used the time the photo was taken ✓', 'ok');
    } else {
      say('Photo added ✓', 'ok');
    }

    // Location: from the photo if it has one, otherwise from the phone (if the photo is from now)
    if (pending.lat != null) { loadWeather(); return; }
    if (ex.lat != null) {
      pending.lat = ex.lat; pending.lon = ex.lon;
      loadWeather();
    } else {
      const recent = fromCamera || !ex.date || Math.abs(Date.now() - ex.date) < 2 * 3600000;
      if (recent && isNew) locateAndLoadWeather();
      else say("This photo has no location saved. Tap “Get location & weather” if you're still at the spot.", 'warn');
    }
  }

  function removePhoto() {
    pending.photoId = null;
    showPhoto();
    say('Photo removed from this catch.');
  }

  // Save button
  function saveCatch(ev) {
    ev.preventDefault();
    const species = $('species').value.trim();
    if (!species && !pending.photoId) { say('Please type what you caught, or add a photo.', 'warn'); $('species').focus(); return; }
    const whenVal = $('when').value;
    if (!whenVal) { say('Please pick when you caught it.', 'warn'); return; }

    const editId = $('editId').value;
    const c = {
      id: editId || Store.newId(),
      species: tidy(species),
      weightG: readWeight(),
      lengthCm: parseFloat($('lengthCm').value) || null,
      bait: tidy($('bait').value),
      method: tidy($('method').value),
      spot: tidy($('spot').value),
      time: new Date(whenVal).toISOString(),
      released: $('released').checked,
      notes: $('notes').value.trim(),
      lat: pending.lat, lon: pending.lon,
      weather: pending.weather,
      moon: Weather.moon(whenVal),
      photoId: pending.photoId
    };
    const name = c.species || 'fish';

    const label = editId ? `Updated ${name}` : `Added ${name}`;
    change(label, d => {
      const book = d.books.find(b => b.id === d.currentBookId);
      if (editId) {
        const i = book.catches.findIndex(x => x.id === editId);
        if (i >= 0) { c.created = book.catches[i].created; book.catches[i] = c; }
      } else {
        c.created = new Date().toISOString();
        book.catches.push(c);
      }
      // Remember the spot (and its location) for next time
      if (c.spot) {
        const s = book.spots.find(x => x.name.toLowerCase() === c.spot.toLowerCase());
        if (!s) book.spots.push({ name: c.spot, lat: c.lat, lon: c.lon });
        else if (s.lat == null && c.lat != null) { s.lat = c.lat; s.lon = c.lon; }
      }
    }, editId ? `Changes saved to your ${name} ✓` : (c.species ? `Saved your ${name} ✓` : 'Saved ✓ Add the name later from Catches.'));

    resetForm();
    showScreen('list');
  }

  function deleteCurrentCatch() {
    const id = $('editId').value;
    const c = Store.book().catches.find(x => x.id === id);
    if (!c) return;
    const name = c.species || 'fish';
    change(`Deleted ${name}`, d => {
      const book = d.books.find(b => b.id === d.currentBookId);
      book.catches = book.catches.filter(x => x.id !== id);
    }, `Deleted your ${name}. Changed your mind?`);
    resetForm();
    showScreen('list');
  }

  // "carp " -> "Carp" (keeps chips and charts tidy)
  function tidy(s) {
    s = (s || '').trim().replace(/\s+/g, ' ');
    return s ? s[0].toUpperCase() + s.slice(1) : '';
  }

  /* ==========================================================
     6. CATCH LIST
     ========================================================== */
  function renderList() {
    const list = $('catchList');
    const q = $('search').value.trim().toLowerCase();
    const all = [...Store.book().catches].sort((a, b) => b.time.localeCompare(a.time));
    const shown = q ? all.filter(c =>
      [c.species, c.bait, c.method, c.spot, c.notes].join(' ').toLowerCase().includes(q)) : all;

    list.innerHTML = '';
    if (!all.length) {
      list.innerHTML = '<div class="empty"><b>No catches yet</b>Tap 🎣 Log at the bottom to add your first fish.</div>';
      return;
    }
    if (!shown.length) {
      list.innerHTML = `<div class="empty"><b>Nothing found</b>No catches match “${esc(q)}”.</div>`;
      return;
    }

    let lastDay = '';
    shown.forEach(c => {
      const day = dayText(c.time);
      if (day !== lastDay) {
        const h = document.createElement('div');
        h.className = 'day-head';
        h.textContent = day;
        list.appendChild(h);
        lastDay = day;
      }
      const w = c.weather;
      const meta = [timeText(c.time), c.spot, c.bait].filter(Boolean).map(esc).join(' · ');
      const wx = w ? `${esc(w.desc)}, ${w.tempC}°C, ${w.windMph} mph wind, ${w.pressure} mb` : 'No weather saved';
      const card = document.createElement('button');
      card.className = 'catch-card' + (c.photoId ? ' has-photo' : '');
      card.innerHTML = `
        ${c.photoId ? '<img class="catch-thumb" alt="">' : ''}
        <div>
          <div class="catch-top">
            <span class="catch-species">${c.species ? esc(c.species) : 'Fish'}</span>
            <span class="catch-weight">${esc(weightText(c.weightG))}</span>
          </div>
          <div class="catch-meta">${meta}</div>
          <div class="catch-meta">${wx}${c.moon ? ' · ' + esc(c.moon.name) : ''}</div>
          ${c.species ? '' : '<span class="needs-details">Tap to add the name</span>'}
        </div>`;
      if (c.photoId) {
        const img = card.querySelector('.catch-thumb');
        Photos.url(c.photoId, 'thumb').then(u => { if (u) img.src = u; });
      }
      card.onclick = () => editCatch(c.id);
      list.appendChild(card);
    });
  }

  /* ==========================================================
     7. STATS
     ========================================================== */
  function renderStats() {
    const catches = Store.book().catches;
    const tiles = $('statTiles'), insights = $('insights'), charts = $('charts');
    tiles.innerHTML = insights.innerHTML = charts.innerHTML = '';

    if (!catches.length) {
      charts.innerHTML = '<div class="empty"><b>No stats yet</b>Log a few catches and your patterns will show up here.</div>';
      insights.classList.add('hidden');
      return;
    }
    insights.classList.remove('hidden');

    // --- Summary tiles ---
    const biggest = catches.filter(c => c.weightG).sort((a, b) => b.weightG - a.weightG)[0];
    const timeRows = Charts.count(catches, 'timeOfDay');
    const spotRows = Charts.count(catches, 'spot');
    const bestTime = Charts.top(timeRows), bestSpot = Charts.top(spotRows);
    const plural = n => `${n} ${n === 1 ? 'catch' : 'catches'}`;
    const tile = (label, value, sub = '') =>
      `<div class="tile"><div class="tile-label">${label}</div><div class="tile-value">${esc(value)}</div><div class="tile-sub">${esc(sub)}</div></div>`;
    tiles.innerHTML =
      tile('Total catches', catches.length) +
      tile('Biggest fish', biggest ? weightText(biggest.weightG) : '—', biggest ? (biggest.species || 'Fish') : 'Add weights to see this') +
      tile('Best time', bestTime ? bestTime.label : '—', bestTime ? plural(bestTime.count) : 'No clear winner yet') +
      tile('Best spot', bestSpot ? bestSpot.label : '—', bestSpot ? plural(bestSpot.count) : 'No clear winner yet');

    // --- Plain-English insights ---
    const withWx = catches.filter(c => c.weather);
    const lines = [];
    if (catches.length < 5) {
      lines.push(`You've logged ${catches.length} ${catches.length === 1 ? 'catch' : 'catches'}. Patterns get trustworthy after about 20, so keep logging!`);
    }
    const sentence = (dim, list, text) => {
      const t = Charts.top(Charts.count(list, dim));
      if (t && list.length >= 3) lines.push(text(t.label, t.count, list.length));
    };
    sentence('timeOfDay', catches, (l, n, all) => `Most of your fish come in the <b>${l.toLowerCase()}</b> (${n} of ${all}).`);
    sentence('bait', catches, (l, n) => `Your best bait so far is <b>${esc(l)}</b> (${n} catches).`);
    sentence('pressure', withWx, l => `You catch more when pressure is <b>${l.split(' ')[0].toLowerCase()}</b>.`);
    sentence('trend', withWx, l => `Pressure was usually <b>${l.toLowerCase()}</b> when you caught.`);
    sentence('wind', withWx, l => `Your best wind is <b>${l.toLowerCase()}</b>.`);
    sentence('moon', catches, l => `The <b>${l.toLowerCase()}</b> has been your luckiest moon phase.`);
    if (!lines.length) lines.push('No clear patterns yet. Keep logging and they will appear.');
    insights.innerHTML = `<h2>What your log says</h2><ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul>
      <p class="chart-note">Honest note: this shows when you <i>caught</i> fish, not when fish bite best. If you mostly fish in the evening, evening will look best.</p>`;

    // --- Charts ---
    const wxNote = `Counts only catches with weather saved (${withWx.length} of ${catches.length}).`;
    charts.append(
      Charts.bar('Time of day', timeRows),
      Charts.bar('Hour by hour', Charts.count(catches, 'hour')),
      Charts.bar('Species', Charts.count(catches, 'species')),
      Charts.bar('Spots', spotRows),
      Charts.bar('Bait', Charts.count(catches, 'bait')),
      Charts.bar('Month', Charts.count(catches, 'month')),
      Charts.bar('Air pressure', Charts.count(withWx, 'pressure'), wxNote),
      Charts.bar('Pressure rising or falling', Charts.count(withWx, 'trend'), 'Compared with 3 hours before the catch.'),
      Charts.bar('Wind', Charts.count(withWx, 'wind'), wxNote),
      Charts.bar('Temperature', Charts.count(withWx, 'temp'), wxNote),
      Charts.bar('Cloud', Charts.count(withWx, 'cloud'), wxNote),
      Charts.bar('Moon phase', Charts.count(catches, 'moon'))
    );
  }

  /* ==========================================================
     8. "ARE YOU SURE?" THREE TIMES (inside the page, no pop-ups)
     ========================================================== */
  function confirmThree(messages, finalButton, onConfirm) {
    const area = $('confirmArea');
    let step = 0;
    const draw = () => {
      area.innerHTML = `<div class="confirm-box">
          <div class="confirm-step">CHECK ${step + 1} OF 3</div>
          <div class="confirm-msg">${messages[step]}</div>
          <div class="confirm-actions">
            <button type="button" class="btn btn-ghost" id="confirmNo">No, keep it</button>
            <button type="button" class="btn btn-danger ${step === 2 ? 'solid' : ''}" id="confirmYes">${step === 2 ? finalButton : 'Yes, continue'}</button>
          </div></div>`;
      $('confirmNo').onclick = () => { area.innerHTML = ''; say('Cancelled. Nothing was deleted.'); };
      $('confirmYes').onclick = () => {
        if (step < 2) { step++; draw(); }
        else { area.innerHTML = ''; onConfirm(); }
      };
      area.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    draw();
  }

  /* ==========================================================
     9. SETTINGS: LOGBOOKS, UNITS, BACKUPS
     ========================================================== */
  function renderSettings() {
    const d = Store.data;

    // Logbooks
    const list = $('bookList');
    list.innerHTML = '';
    d.books.forEach(b => {
      const row = document.createElement('div');
      row.className = 'book-item' + (b.id === d.currentBookId ? ' current' : '');
      row.innerHTML = `<div class="book-title">${esc(b.name)}<small>${b.catches.length} catches${b.id === d.currentBookId ? ' · open now' : ''}</small></div>`;
      const btn = (text, cls, fn) => {
        const x = document.createElement('button');
        x.type = 'button'; x.className = 'small-btn ' + cls; x.textContent = text; x.onclick = fn;
        row.appendChild(x);
      };
      if (b.id !== d.currentBookId) btn('Open', '', () => {
        change(`Opened ${b.name}`, dd => { dd.currentBookId = b.id; }, `Now using “${b.name}” ✓`);
        resetForm();
      });
      btn('Rename', '', () => startRename(row, b));
      btn('Delete', 'danger', () => deleteBook(b));
      list.appendChild(row);
    });

    // Units
    document.querySelectorAll('#unitPicker button').forEach(x =>
      x.classList.toggle('on', x.dataset.unit === d.settings.weightUnit));

    // Automatic backups
    const ab = $('autoBackups');
    const backups = Store.getAutoBackups();
    ab.innerHTML = backups.length ? '' : '<p class="hint">None yet.</p>';
    backups.forEach(bk => {
      let count = '?';
      try { count = JSON.parse(bk.data).books.reduce((s, b) => s + b.catches.length, 0); } catch {}
      const row = document.createElement('div');
      row.className = 'book-item';
      const date = new Date(bk.date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      row.innerHTML = `<div class="book-title">${date}<small>${count} catches</small></div>`;
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'small-btn'; x.textContent = 'Restore';
      x.onclick = () => restoreBackup(bk.data, `the backup from ${date}`);
      row.appendChild(x);
      ab.appendChild(row);
    });
  }

  // Rename happens in the list itself (no pop-up box)
  function startRename(row, book) {
    row.innerHTML = '';
    const input = document.createElement('input');
    input.className = 'big-input'; input.value = book.name;
    const ok = document.createElement('button');
    ok.type = 'button'; ok.className = 'small-btn'; ok.textContent = 'Save';
    const cancel = document.createElement('button');
    cancel.type = 'button'; cancel.className = 'small-btn'; cancel.textContent = 'Cancel';
    const finish = () => {
      const name = input.value.trim();
      if (!name) { say('Please type a name.', 'warn'); return; }
      if (name === book.name) { renderSettings(); return; }
      change(`Renamed to ${name}`, d => { d.books.find(b => b.id === book.id).name = name; });
    };
    ok.onclick = finish;
    cancel.onclick = renderSettings;
    input.onkeydown = e => { if (e.key === 'Enter') finish(); if (e.key === 'Escape') renderSettings(); };
    row.append(input, ok, cancel);
    input.focus(); input.select();
  }

  function addBook() {
    const name = $('newBookName').value.trim();
    if (!name) { say('Type a name for the new logbook first.', 'warn'); $('newBookName').focus(); return; }
    const book = Store.blankBook(name);
    change(`Added logbook ${name}`, d => { d.books.push(book); d.currentBookId = book.id; },
      `New logbook “${name}” made and opened ✓`);
    $('newBookName').value = '';
    resetForm();
  }

  function deleteBook(book) {
    if (Store.data.books.length === 1) {
      say("You can't delete your only logbook. Add another one first, or use “Delete everything”.", 'warn');
      return;
    }
    const n = book.catches.length;
    confirmThree([
      `Delete the logbook “${esc(book.name)}”?`,
      `Are you sure? Its ${n} ${n === 1 ? 'catch' : 'catches'} will be deleted too.`,
      'Last check. You can press Undo straight after, but not once you close the app.'
    ], 'Delete logbook', () => {
      change(`Deleted logbook ${book.name}`, d => {
        d.books = d.books.filter(b => b.id !== book.id);
        if (d.currentBookId === book.id) d.currentBookId = d.books[0].id;
      }, `Deleted “${book.name}”. Changed your mind?`);
      resetForm();
    });
  }

  function restoreBackup(text, whatName) {
    // Check the file is OK *before* asking
    let parsed;
    try { parsed = JSON.parse(text); parsed.books.length; } catch { say("That file isn't a Fish Log backup.", 'err'); return; }
    confirmThree([
      `Replace everything with ${esc(whatName)}?`,
      'Are you sure? Your current logbooks will be swapped for the ones in the backup.',
      'Last check. Tip: download a backup of what you have now first.'
    ], 'Restore backup', async () => {
      try {
        if (parsed.photos) { say('Restoring photos…'); await Photos.importPhotos(parsed.photos); }
        const r = Store.restore(text, 'Restored backup');
        renderAll(); resetForm();
        say(r.ok ? 'Backup restored ✓' : "Restored, but couldn't save. Phone storage may be full.", r.ok ? 'ok' : 'err', true);
      } catch {
        say("That file isn't a Fish Log backup, so nothing was changed.", 'err');
      }
    });
  }

  function eraseAll() {
    const total = Store.data.books.reduce((s, b) => s + b.catches.length, 0);
    confirmThree([
      'Delete everything on this phone?',
      `Are you sure? That's ${Store.data.books.length} logbook(s) and ${total} catches.`,
      "Last check. You can press Undo straight after, but not once you close the app. Have you downloaded a backup?"
    ], 'Delete everything', () => {
      const fresh = Store.blankData();
      fresh.settings = Store.data.settings;
      change('Deleted everything', d => {
        Object.keys(d).forEach(k => delete d[k]);
        Object.assign(d, fresh);
      }, 'Everything deleted. Changed your mind?');
      resetForm();
    });
  }

  // All photo ids used by some data (a set)
  function photoIdsIn(d) {
    const ids = new Set();
    (d.books || []).forEach(b => b.catches.forEach(c => { if (c.photoId) ids.add(c.photoId); }));
    return ids;
  }

  // Photos still needed: current catches + daily backups (everything else is deleted)
  function tidyPhotos() {
    const keep = photoIdsIn(Store.data);
    Store.getAutoBackups().forEach(bk => {
      try { photoIdsIn(JSON.parse(bk.data)).forEach(id => keep.add(id)); } catch {}
    });
    Photos.cleanup(keep);
  }

  /* ==========================================================
     10. DRAW EVERYTHING
     ========================================================== */
  function renderAll() {
    $('bookName').textContent = Store.book().name;
    $('undoBtn').disabled = !Store.canUndo();
    $('redoBtn').disabled = !Store.canRedo();
    showUnits();
    renderFormChips();
    renderList();
    renderSettings();
    if (!$('screen-stats').classList.contains('hidden')) renderStats();
  }

  /* ==========================================================
     11. START UP: connect buttons
     ========================================================== */
  function start() {
    Store.load();

    document.querySelectorAll('.nav-btn').forEach(b => b.onclick = () => showScreen(b.dataset.screen));
    $('undoBtn').onclick = doUndo;
    $('redoBtn').onclick = doRedo;

    $('catchForm').onsubmit = saveCatch;
    $('nowBtn').onclick = () => { $('when').value = toInput(new Date()); if (pending.lat != null) loadWeather(); };
    $('when').onchange = () => { if (pending.lat != null) loadWeather(); else showWeatherPreview(); };
    $('getWeatherBtn').onclick = locateAndLoadWeather;
    $('cancelEditBtn').onclick = () => { resetForm(); showScreen('list'); say('Editing cancelled. Nothing changed.'); };
    $('deleteCatchBtn').onclick = deleteCurrentCatch;
    $('search').oninput = renderList;
    $('photoCamera').onchange = e => { photoPicked(e.target.files[0], true); e.target.value = ''; };
    $('photoGallery').onchange = e => { photoPicked(e.target.files[0], false); e.target.value = ''; };
    $('removePhotoBtn').onclick = removePhoto;
    $('quickSaveBtn').onclick = () => $('catchForm').requestSubmit();

    $('addBookBtn').onclick = addBook;
    $('newBookName').onkeydown = e => { if (e.key === 'Enter') addBook(); };
    document.querySelectorAll('#unitPicker button').forEach(b => b.onclick = () => {
      if (b.dataset.unit === Store.data.settings.weightUnit) return;
      change('Changed units', d => { d.settings.weightUnit = b.dataset.unit; },
        `Weights now shown in ${b.dataset.unit === 'kg' ? 'kg' : 'lb & oz'} ✓`);
    });
    $('downloadBackupBtn').onclick = async () => {
      say('Making your backup…');
      const photos = await Photos.exportPhotos(photoIdsIn(Store.data));
      Store.downloadBackup(photos);
      say('Backup file downloaded ✓ Keep it somewhere safe, like Google Drive or email.', 'ok');
    };
    $('restoreFile').onchange = e => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      file.text().then(t => restoreBackup(t, `the backup file “${esc(file.name)}”`));
    };
    $('eraseAllBtn').onclick = eraseAll;

    // Ctrl+Z / Ctrl+Y on a PC (but not while typing in a box)
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); doRedo(); }
    });

    resetForm();
    renderAll();
    tidyPhotos();
    say('Ready. Everything saves automatically.');

    // Make it work offline and installable
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('Offline mode not available', err));
    }
  }

  start();
})();
