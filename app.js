/* ============================================================
   Fish Log — Version 5 — app.js
   The main app: screens, the catch form, the list, stats,
   logbooks, backups and "are you sure?" checks.
   Uses: Store (storage.js), Photos (photos.js), Weather (weather.js), Charts (charts.js)
   Version 5 adds: neater Log page, A–Z lists, more accurate location, unsaved catch remembered (draft),
     collection mystery + shading, tidier settings, safer Delete everything (with a safety copy).
   Version 4 adds: tidier Log page, drop-down lists, automatic time/place/weather, Estimate button,
     collection section buttons.
   Version 3 adds: fishing trips, fish collection, personal bests, map, backup reminder.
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
    if (name === 'collection') renderCollection();
    if (name === 'log') maybeAutoLocate();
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

  // Most-used values (used to put your favourites at the top of the lists)
  function mostUsed(field, limit = 8) {
    const counts = {};
    Store.book().catches.forEach(c => { if (c[field]) counts[c[field]] = (counts[c[field]] || 0) + 1; });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, limit);
  }

  /* ---------- Drop-down lists (Version 4) ---------- */
  const COMMON_BAITS = ['Sweetcorn', 'Maggots', 'Worms', 'Bread', 'Boilies', 'Pellets', 'Casters', 'Luncheon meat',
    'Spinner', 'Plug', 'Soft plastic lure', 'Fly', 'Mackerel strip', 'Squid', 'Ragworm', 'Lugworm', 'Peeler crab', 'Feathers'];
  const COMMON_METHODS = ['Float', 'Feeder', 'Method feeder', 'Ledger', 'Pole', 'Surface', 'Free-lining', 'Spinning',
    'Lure fishing', 'Fly fishing', 'Drop shot', 'Beachcasting', 'Feathering', 'Pier fishing', 'Boat fishing'];
  let combos = {};

  // Filters a list of words by what's been typed
  const matches = (text, q) => !q || text.toLowerCase().includes(q.toLowerCase());
  // "Use what I typed" option, when it isn't already in the list
  function typedOption(q, all) {
    if (!q || all.some(v => v.toLowerCase() === q.toLowerCase())) return [];
    return [{ value: tidy(q), label: `Use “${tidy(q)}”` }];
  }

  // Puts "Use what I typed" first if nothing else matches, otherwise at the end
  function typedLast(q, all, groups) {
    const typed = { title: '', items: typedOption(q, all) };
    return groups.some(g => g.items.length) ? [...groups, typed] : [typed];
  }

  // Fish list: your recent fish first, then lakes & rivers, then sea
  function speciesSource(q) {
    const caught = new Set(Object.keys(dexCatches().byId));
    const ql = q.toLowerCase();
    const fits = sp => !q || [sp.name, ...sp.aliases].some(n => n.toLowerCase().includes(ql));
    const item = sp => ({ value: sp.name, label: sp.name,
      note: caught.has(sp.id) ? 'caught' : '',
      icon: `<span class="combo-fish">${Fishdex.drawFish(sp, !caught.has(sp.id))}</span>` });
    const az = (a, b) => a.label.localeCompare(b.label);   // A–Z order (Version 5)
    const recent = mostUsed('species', 5).filter(n => matches(n, q)).map(n => ({ value: n, label: n, note: 'recent' })).sort(az);
    const allNames = [...Fishdex.SPECIES.map(sp => sp.name), ...recent.map(r => r.value)];
    return typedLast(q, allNames, [
      { title: 'Your recent fish', items: recent },
      ...Fishdex.GROUPS.map(g => ({ title: g, items: Fishdex.SPECIES.filter(sp => sp.group === g && fits(sp)).map(item).sort(az) }))
    ]);
  }

  // Simple lists: things you've used, then common suggestions
  function simpleSource(field, common) {
    return q => {
      const used = mostUsed(field, 6).filter(v => matches(v, q)).sort((a, b) => a.localeCompare(b));
      const rest = common.filter(v => matches(v, q) && !used.some(u => u.toLowerCase() === v.toLowerCase()))
        .sort((a, b) => a.localeCompare(b));   // A–Z order (Version 5)
      return typedLast(q, [...used, ...common], [
        { title: 'You use', items: used.map(v => ({ value: v, label: v })) },
        { title: 'Ideas', items: rest.map(v => ({ value: v, label: v })) }
      ]);
    };
  }

  function spotSource(q) {
    const spots = Store.book().spots.map(s => s.name).filter(n => matches(n, q)).sort((a, b) => a.localeCompare(b));
    return typedLast(q, Store.book().spots.map(s => s.name), [
      { title: 'Your spots', items: spots.map(n => ({ value: n, label: n })) }
    ]);
  }

  function setupCombos() {
    combos.species = Combo.attach($('species'), speciesSource);
    combos.bait = Combo.attach($('bait'), simpleSource('bait', COMMON_BAITS));
    combos.method = Combo.attach($('method'), simpleSource('method', COMMON_METHODS));
    combos.spot = Combo.attach($('spot'), spotSource, pickSpot);
  }

  // (Kept the old name so the rest of the app still works) – refreshes open lists
  function renderFormChips() { Object.values(combos).forEach(c => c.refresh()); }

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

  /* ---------- Automatic time + location (Version 4) ---------- */
  let whenTouched = false;   // false = "When" keeps following the clock
  let lastFix = null;        // last location found: { lat, lon, weather, t }
  let lastAutoTry = 0;

  function updateWhenSummary() {
    const v = $('when').value;
    if (!whenTouched && !$('editId').value) $('whenSummary').textContent = 'Now (updates by itself)';
    else $('whenSummary').textContent = v ? new Date(v).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Not set';
  }

  // When you open the Log page, find your location and weather by itself
  function maybeAutoLocate() {
    if ($('editId').value || pending.lat != null) return;
    if (Date.now() - lastAutoTry < 2 * 60000) return;   // not more than every 2 minutes
    lastAutoTry = Date.now();
    locateAndLoadWeather(true);
  }

  /* ---------- Estimate weight from length, or length from weight (Version 4) ---------- */
  let est = { weight: false, length: false };   // which boxes hold estimates

  function estimate() {
    const sp = Fishdex.match($('species').value);
    const k = sp ? sp.k : 1.2;
    const g = readWeight();
    const cm = parseFloat($('lengthCm').value) || 0;
    const about = sp ? '' : ' (rough: pick the fish from the list for a better guess)';
    if (g && cm) { say('You’ve filled in both. Clear the one you want me to estimate, then tap Estimate.', 'warn'); return; }
    if (!g && !cm) { say('Type the length or the weight first, then tap Estimate.', 'warn'); $('lengthCm').focus(); return; }
    if (cm) {
      const grams = Math.round(k * cm ** 3 / 100);
      writeWeight(grams);
      est.weight = true;
      say(`Estimated weight: about ${weightText(grams)}${about}. Could be 15% out either way.`, 'ok');
    } else {
      const len = Math.round((g * 100 / k) ** (1 / 3) * 2) / 2;
      $('lengthCm').value = len;
      est.length = true;
      say(`Estimated length: about ${len} cm${about}. Could be 15% out either way.`, 'ok');
    }
    showEstimates();
  }

  // Marks boxes that hold an estimate
  function showEstimates() {
    ['wLb', 'wOz', 'wKg'].forEach(id => $(id).classList.toggle('estimated', est.weight));
    $('lengthCm').classList.toggle('estimated', est.length);
    $('estimateHint').innerHTML = est.weight || est.length
      ? `<b>~ Estimated ${est.weight ? 'weight' : 'length'}.</b> Personal bests only count real weighed fish.`
      : 'Only measured one? Fill in the length <i>or</i> the weight, then tap Estimate to work out the other.';
  }

  // Empty the form, ready for a new catch
  function resetForm(keepDraft = false) {
    if (!keepDraft) clearDraft();
    $('catchForm').reset();
    $('editId').value = '';
    $('when').value = toInput(new Date());
    whenTouched = false;
    $('whenEdit').classList.add('hidden');
    $('changeWhenBtn').textContent = 'Change time';
    $('released').checked = true;
    pending = { lat: null, lon: null, weather: null, photoId: null };
    // Still at the same place? Reuse the location from the last 20 minutes
    if (lastFix && Date.now() - lastFix.t < 20 * 60000) {
      pending.lat = lastFix.lat; pending.lon = lastFix.lon; pending.acc = lastFix.acc;
      pending.weather = lastFix.weather;
    }
    est = { weight: false, length: false };
    showEstimates();
    showPhoto();
    $('logTitle').textContent = 'Log a catch';
    $('saveBtn').textContent = '🎣 Save catch';
    $('editActions').classList.add('hidden');
    showUnits();
    updateWhenSummary();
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
    whenTouched = true;
    $('released').checked = !!c.released;
    $('notes').value = c.notes || '';
    pending = { lat: c.lat ?? null, lon: c.lon ?? null, weather: c.weather || null, photoId: c.photoId || null };
    est = { weight: !!c.weightEst, length: !!c.lengthEst };
    showEstimates();
    showPhoto();
    $('logTitle').textContent = 'Edit catch';
    $('saveBtn').textContent = '💾 Save changes';
    $('editActions').classList.remove('hidden');
    updateWhenSummary();
    showWeatherPreview();
    showScreen('log');
  }

  // The "Filled in for you" box
  function showWeatherPreview(loadingText) {
    const p = $('weatherPreview');
    const btn = $('getWeatherBtn');
    btn.disabled = !!loadingText;
    if (loadingText) { p.innerHTML = `<div class="auto-line loading">⏳ ${esc(loadingText)}</div>`; return; }

    const w = pending.weather;
    const when = $('when').value || new Date();
    const m = Weather.moon(when);
    const place = pending.lat == null ? '📍 No location yet'
      : pending.acc ? `📍 Location saved ✓ <span class="muted">(accurate to about ${pending.acc} m)</span>` : '📍 Location saved ✓';
    if (!w) {
      p.innerHTML = `<div class="auto-line">${place}</div>
        <div class="auto-line muted">🌦 No weather yet${pending.lat != null ? '' : '. Tap “Update” below to try again'}</div>
        <div class="auto-line muted">🌙 ${m.name} · ${Weather.timeOfDay(when)}</div>
        ${pending.lat != null ? '<button type="button" class="link-btn" id="retryWeatherBtn">Try the weather again</button>' : ''}`;
      const retry = $('retryWeatherBtn');
      if (retry) retry.onclick = loadWeather;
      return;
    }
    p.innerHTML = `<div class="auto-line">${place}</div>
      <div class="auto-chips">
        <span>🌦 ${esc(w.desc)}, ${w.tempC}°C</span>
        <span>💨 ${w.windMph} mph ${esc(w.windDir)}</span>
        <span>🧭 ${w.pressure} mb, ${esc(w.pressureTrend)}</span>
        <span>☁️ ${w.cloud}% cloud</span>
        <span>🌧 ${w.rainMm} mm rain</span>
        <span>🌙 ${m.name}</span>
      </div>`;
  }

  // Ask the phone for its location, then get the weather
  // quiet = true when it happens by itself (no warning messages at the top)
  async function locateAndLoadWeather(quiet = false) {
    showWeatherPreview('Finding your location…');
    try {
      const loc = await Weather.getLocation();
      pending.lat = loc.lat; pending.lon = loc.lon; pending.acc = loc.acc;
      lastFix = { lat: loc.lat, lon: loc.lon, acc: loc.acc, weather: null, t: Date.now() };
      await loadWeather(quiet);
    } catch (e) {
      showWeatherPreview();
      if (!quiet) say(Weather.friendly(e), 'warn');
    }
  }

  // Get the weather for the saved location at the "When?" time
  async function loadWeather(quiet = false) {
    if (pending.lat == null) return;
    const ask = ++weatherRequest;
    showWeatherPreview('Getting the weather…');
    try {
      const w = await Weather.fetchWeather(pending.lat, pending.lon, $('when').value);
      if (ask !== weatherRequest) return;      // a newer request has taken over
      pending.weather = w;
      if (lastFix && lastFix.lat === pending.lat && !whenTouched) lastFix.weather = w;
      if (quiet !== true) say('Weather added ✓', 'ok');
    } catch (e) {
      if (ask !== weatherRequest) return;
      pending.weather = null;
      if (quiet !== true) say(Weather.friendly(e), 'warn');
    }
    showWeatherPreview();
    saveDraft();
  }

  /* ---------- Unsaved catch is remembered (Version 5) ----------
     If you close the app before tapping Save, what you typed is kept
     and comes back next time. Saving or "Clear form" removes it. */
  const DRAFT_KEY = 'fishlog.draft';
  const FIELDS = ['species', 'wLb', 'wOz', 'wKg', 'lengthCm', 'bait', 'method', 'spot', 'notes', 'when'];
  let draftTimer;

  function readDraft() { try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch { return null; } }

  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      if ($('editId').value) return;              // only for new catches
      const f = Object.fromEntries(FIELDS.map(k => [k, $(k).value]));
      const hasSomething = ['species', 'wLb', 'wOz', 'wKg', 'lengthCm', 'bait', 'method', 'notes'].some(k => f[k].trim()) || pending.photoId;
      try {
        if (!hasSomething) { localStorage.removeItem(DRAFT_KEY); }
        else localStorage.setItem(DRAFT_KEY, JSON.stringify({ f, released: $('released').checked, pending, est, whenTouched, t: Date.now() }));
      } catch {}
      showDraftNote();
    }, 300);
  }

  function clearDraft() {
    clearTimeout(draftTimer);
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    showDraftNote();
  }

  function showDraftNote() {
    $('draftNote').classList.toggle('hidden', !readDraft() || !!$('editId').value);
  }

  // Put a remembered catch back into the form (when the app opens)
  function restoreDraft() {
    const d = readDraft();
    if (!d || Date.now() - d.t > 3 * DAY) { clearDraft(); return false; }
    FIELDS.forEach(k => { if (d.f[k] != null) $(k).value = d.f[k]; });
    $('released').checked = d.released !== false;
    whenTouched = !!d.whenTouched;
    if (!whenTouched) $('when').value = toInput(new Date());
    pending = Object.assign({ lat: null, lon: null, weather: null, photoId: null }, d.pending);
    est = d.est || { weight: false, length: false };
    showEstimates(); showPhoto(); updateWhenSummary(); showWeatherPreview(); showDraftNote();
    return true;
  }

  /* ---------- Photos (Version 2) ---------- */

  // Shows the photo (or the two photo buttons) at the top of the form
  async function showPhoto() {
    const has = !!pending.photoId;
    $('photoButtons').classList.toggle('hidden', has);
    $('photoPreview').classList.toggle('hidden', !has);
    $('speciesOptional').textContent = has ? '(you can add this later)' : '';
    $('quickSaveBtn').classList.toggle('hidden', !!$('editId').value);
    saveDraft();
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
      whenTouched = true;
      updateWhenSummary();
      say('Used the time the photo was taken ✓', 'ok');
    } else {
      say('Photo added ✓', 'ok');
    }

    // Location: from the photo if it has one, otherwise from the phone (if the photo is from now)
    if (ex.lat != null) {                       // the photo knows where it was taken: use that
      pending.lat = ex.lat; pending.lon = ex.lon;
      loadWeather();
    } else if (pending.lat != null) {           // otherwise keep the location we already have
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
    if (!whenTouched && !$('editId').value) $('when').value = toInput(new Date());   // keep 'now' up to date
    const whenVal = $('when').value;
    if (!whenVal) { say('Please pick when you caught it.', 'warn'); return; }

    const editId = $('editId').value;
    const c = {
      id: editId || Store.newId(),
      species: tidy(species),
      weightG: readWeight(),
      weightEst: est.weight && !!readWeight(),         // Version 4: true if worked out by Estimate
      lengthEst: est.length && !!parseFloat($('lengthCm').value),
      lengthCm: parseFloat($('lengthCm').value) || null,
      bait: tidy($('bait').value),
      method: tidy($('method').value),
      spot: tidy($('spot').value),
      time: new Date(whenVal).toISOString(),
      released: $('released').checked,
      notes: $('notes').value.trim(),
      lat: pending.lat, lon: pending.lon, locAcc: pending.acc || null,
      weather: pending.weather,
      moon: Weather.moon(whenVal),
      photoId: pending.photoId
    };
    const name = c.species || 'fish';

    // Version 3: is it a new fish for the collection, or a personal best?
    const others = Store.book().catches.filter(x => x.id !== c.id);
    const key = speciesKey(c.species);
    const dexFish = Fishdex.match(c.species);
    const isNewForDex = dexFish && !others.some(x => speciesKey(x.species) === key);
    const prevBest = Math.max(0, ...others.filter(x => key && !x.weightEst && speciesKey(x.species) === key).map(x => x.weightG || 0));
    const isPB = c.weightG && !c.weightEst && key && prevBest > 0 && c.weightG > prevBest;   // estimates don't count
    let message = editId ? `Changes saved to your ${name} ✓` : (c.species ? `Saved your ${name} ✓` : 'Saved ✓ Add the name later from Catches.');
    if (isPB) message = `🏆 New personal best for ${dexFish ? dexFish.name : c.species}! ${weightText(c.weightG)} (was ${weightText(prevBest)})`;
    if (isNewForDex) message = `🎉 New fish for your collection: ${dexFish.name}!` + (isPB ? ' And a personal best!' : '');

    const label = editId ? `Updated ${name}` : `Added ${name}`;
    change(label, d => {
      const book = d.books.find(b => b.id === d.currentBookId);
      if (editId) {
        const i = book.catches.findIndex(x => x.id === editId);
        if (i >= 0) { c.created = book.catches[i].created; c.tripId = book.catches[i].tripId || null; book.catches[i] = c; }
      } else {
        c.created = new Date().toISOString();
        const trip = (book.trips || []).find(t => !t.end);   // link to the trip that's running
        c.tripId = trip ? trip.id : null;
        book.catches.push(c);
      }
      // Remember the spot (and its location) for next time
      if (c.spot) {
        const s = book.spots.find(x => x.name.toLowerCase() === c.spot.toLowerCase());
        if (!s) book.spots.push({ name: c.spot, lat: c.lat, lon: c.lon });
        else if (s.lat == null && c.lat != null) { s.lat = c.lat; s.lon = c.lon; }
      }
    }, message);

    resetForm();
    showScreen(isNewForDex ? 'collection' : 'list');
    if (isNewForDex) showFishDetail(dexFish.id);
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

    const pbIds = personalBestIds();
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
            <span class="catch-weight">${pbIds.has(c.id) ? '🏆 ' : ''}${c.weightEst && c.weightG ? '~' : ''}${esc(weightText(c.weightG))}</span>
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
    tiles.innerHTML = insights.innerHTML = charts.innerHTML = $('personalBests').innerHTML = '';

    if (!catches.length) {
      charts.innerHTML = '<div class="empty"><b>No stats yet</b>Log a few catches and your patterns will show up here.</div>';
      insights.classList.add('hidden');
      $('mapBox').classList.add('hidden');
      return;
    }
    insights.classList.remove('hidden');
    $('mapBox').classList.remove('hidden');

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

    // Trips (Version 3)
    const trips = Store.book().trips || [];
    const tr = tripRates();
    if (trips.length) {
      const blanks = trips.filter(t => t.end && !catchesInTrip(t).length).length;
      tiles.innerHTML +=
        tile('Fishing trips', trips.length, blanks ? `${blanks} blank${blanks === 1 ? '' : 's'}` : 'No blanks yet') +
        tile('Hours fished', tr.totalHours.toFixed(1), tr.totalHours ? `${(tr.totalFish / tr.totalHours).toFixed(1)} fish per hour` : '');
    }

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
    const bestRate = Charts.top(tr.rows);
    if (bestRate && tr.totalHours >= 3) lines.push(`For every hour you fish, the <b>${bestRate.label.toLowerCase()}</b> is your best time (${bestRate.text}).`);
    sentence('bait', catches, (l, n) => `Your best bait so far is <b>${esc(l)}</b> (${n} catches).`);
    sentence('pressure', withWx, l => `You catch more when pressure is <b>${l.split(' ')[0].toLowerCase()}</b>.`);
    sentence('trend', withWx, l => `Pressure was usually <b>${l.toLowerCase()}</b> when you caught.`);
    sentence('wind', withWx, l => `Your best wind is <b>${l.toLowerCase()}</b>.`);
    sentence('moon', catches, l => `The <b>${l.toLowerCase()}</b> has been your luckiest moon phase.`);
    if (!lines.length) lines.push('No clear patterns yet. Keep logging and they will appear.');
    insights.innerHTML = `<h2>What your log says</h2><ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul>
      <p class="chart-note">${tr.totalHours
        ? 'Tip: the “Fish per hour” chart is the fairest one, because it counts how long you fished, blanks too.'
        : 'Honest note: this shows when you <i>caught</i> fish, not when fish bite best. Start a fishing trip on the Log screen to see fish per hour, which is fairer.'}</p>`;

    // Map + personal bests (Version 3)
    renderMap(catches);
    renderPersonalBests();

    // --- Charts ---
    const wxNote = `Counts only catches with weather saved (${withWx.length} of ${catches.length}).`;
    if (tr.totalHours) charts.append(Charts.bar('Fish per hour fished', tr.rows,
      `From ${trips.length} trip${trips.length === 1 ? '' : 's'}, ${tr.totalHours.toFixed(1)} hours in total.`, true));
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
     7b. MAP + PERSONAL BESTS (Version 3)
     ========================================================== */
  // Same fish = same key, even if typed differently ("carp" / "Common carp")
  function speciesKey(name) {
    if (!name) return '';
    const m = Fishdex.match(name);
    return m ? m.id : name.trim().toLowerCase();
  }
  function speciesName(name) {
    const m = Fishdex.match(name);
    return m ? m.name : name;
  }

  // The id of the heaviest catch of each species
  function personalBestIds() {
    const best = {};
    Store.book().catches.forEach(c => {
      const k = speciesKey(c.species);
      if (!k || !c.weightG || c.weightEst) return;   // only real weighed fish
      if (!best[k] || c.weightG > best[k].weightG) best[k] = c;
    });
    return new Set(Object.values(best).map(c => c.id));
  }

  function renderPersonalBests() {
    const ids = personalBestIds();
    const bests = Store.book().catches.filter(c => ids.has(c.id))
      .sort((a, b) => speciesName(a.species).localeCompare(speciesName(b.species)));
    const box = $('personalBests');
    if (!bests.length) {
      box.innerHTML = '<div class="chart"><h3>🏆 Personal bests</h3><p class="chart-note">Add weights to your catches to see your biggest of each fish.</p></div>';
      return;
    }
    box.innerHTML = `<div class="chart"><h3>🏆 Personal bests</h3>${bests.map(c => `
      <div class="pb-row"><span>${esc(speciesName(c.species))}</span>
      <b>${esc(weightText(c.weightG))}</b><small>${esc(dayText(c.time))}${c.spot ? ' · ' + esc(c.spot) : ''}</small></div>`).join('')}</div>`;
  }

  function renderMap(catches) {
    const groups = new Map();
    catches.filter(c => c.lat != null && c.lon != null).forEach(c => {
      const k = c.lat.toFixed(3) + ',' + c.lon.toFixed(3);   // about 100 m squares
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(c);
    });
    const points = [...groups.values()].map(list => {
      const spot = list.find(c => c.spot)?.spot || 'Unnamed spot';
      const counts = {};
      list.forEach(c => { const n = c.species ? speciesName(c.species) : 'Fish'; counts[n] = (counts[n] || 0) + 1; });
      const fish = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([n, k]) => `${esc(n)} × ${k}`).join('<br>');
      return { lat: list[0].lat, lon: list[0].lon, count: list.length,
               html: `<b>${esc(spot)}</b><br>${list.length} ${list.length === 1 ? 'catch' : 'catches'}<br>${fish}` };
    });
    FishMap.show($('map'), $('mapNote'), points);
  }

  /* ==========================================================
     7c. FISHING TRIPS (Version 3)
     ========================================================== */
  const activeTrip = () => (Store.book().trips || []).find(t => !t.end);
  const catchesInTrip = t => Store.book().catches.filter(c => c.tripId === t.id);
  const tripEnd = t => t.end ? new Date(t.end) : new Date();

  function durationText(ms) {
    const mins = Math.max(0, Math.round(ms / 60000));
    const h = Math.floor(mins / 60), m = mins % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
  }

  // The bar at the top of the Log screen
  function renderTripBar() {
    const bar = $('tripBar');
    const t = activeTrip();
    if (!t) {
      bar.className = 'trip-bar';
      bar.innerHTML = `<button type="button" class="btn btn-ghost trip-start" id="startTripBtn">▶ Start a fishing trip</button>
        <p class="hint">Fishing now? Start a trip and the app times how long you fish, so your stats show your best times, even on days you catch nothing.</p>`;
      $('startTripBtn').onclick = startTrip;
      return;
    }
    const n = catchesInTrip(t).length;
    const ms = Date.now() - new Date(t.start);
    bar.className = 'trip-bar live';
    bar.innerHTML = `<div class="trip-live">
        <div><b><span class="live-dot"></span>Fishing trip running</b>
        <small>Started ${timeText(t.start)} · ${durationText(ms)} · ${n} ${n === 1 ? 'fish' : 'fish'}</small></div>
        <button type="button" class="btn btn-float" id="endTripBtn">■ End trip</button>
      </div>
      ${ms > 12 * 3600000 ? '<p class="hint warn-text">Started over 12 hours ago. Forgot to end it? End it now, then fix the end time in Catches → Trips.</p>' : ''}`;
    $('endTripBtn').onclick = endTrip;
  }

  function startTrip() {
    const trip = { id: Store.newId(), start: new Date().toISOString(), end: null, spot: tidy($('spot').value) };
    change('Started a trip', d => { d.books.find(b => b.id === d.currentBookId).trips.push(trip); },
      'Trip started ✓ Every catch you log now is part of this trip. Good luck! 🎣');
  }

  function endTrip() {
    const t = activeTrip();
    if (!t) return;
    const n = catchesInTrip(t).length;
    const len = durationText(Date.now() - new Date(t.start));
    change('Ended trip', d => {
      const trip = d.books.find(b => b.id === d.currentBookId).trips.find(x => x.id === t.id);
      trip.end = new Date().toISOString();
      if (!trip.spot) trip.spot = catchesInTrip(t).find(c => c.spot)?.spot || '';
    }, n ? `Trip ended: ${len}, ${n} fish ✓` : `Trip ended: ${len}. A blank this time, but it still counts towards your stats.`);
  }

  // List of trips (Catches screen → Trips)
  let openTripId = null;
  function renderTrips() {
    const list = $('tripList');
    const trips = [...(Store.book().trips || [])].sort((a, b) => b.start.localeCompare(a.start));
    if (!trips.length) {
      list.innerHTML = '<div class="empty"><b>No trips yet</b>Tap “▶ Start a fishing trip” on the Log screen when you start fishing.</div>';
      return;
    }
    list.innerHTML = '';
    trips.forEach(t => {
      const fish = catchesInTrip(t);
      const card = document.createElement('div');
      card.className = 'catch-card trip-card';
      const species = [...new Set(fish.map(c => c.species ? speciesName(c.species) : 'Fish'))].slice(0, 4).join(', ');
      card.innerHTML = `<button type="button" class="trip-head">
          <div class="catch-top"><span class="catch-species">${esc(dayText(t.start))}</span>
          <span class="catch-weight">${fish.length ? `${fish.length} fish` : '<span class="blank-tag">Blank</span>'}</span></div>
          <div class="catch-meta">${timeText(t.start)}–${t.end ? timeText(t.end) : 'now'} · ${durationText(tripEnd(t) - new Date(t.start))}${t.spot ? ' · ' + esc(t.spot) : ''}${t.end ? '' : ' · <b>running</b>'}</div>
          ${species ? `<div class="catch-meta">${esc(species)}</div>` : ''}
        </button>`;
      card.querySelector('.trip-head').onclick = () => { openTripId = openTripId === t.id ? null : t.id; renderTrips(); };
      if (openTripId === t.id) card.appendChild(tripEditor(t));
      list.appendChild(card);
    });
  }

  // Change a trip's times/spot, or delete it
  function tripEditor(t) {
    const box = document.createElement('div');
    box.className = 'trip-edit';
    box.innerHTML = `
      <label class="field-label">Started</label><input class="big-input" type="datetime-local" data-f="start" value="${toInput(new Date(t.start))}">
      <label class="field-label">Ended</label><input class="big-input" type="datetime-local" data-f="end" value="${t.end ? toInput(new Date(t.end)) : ''}">
      <label class="field-label">Spot</label><input class="big-input" data-f="spot" value="${esc(t.spot || '')}" placeholder="e.g. Willow Lake">
      <div class="confirm-actions">
        <button type="button" class="btn btn-water" data-a="save">Save trip</button>
        <button type="button" class="btn btn-danger" data-a="delete">Delete trip</button>
      </div>
      <p class="hint">Deleting a trip keeps its catches.</p>`;
    const f = n => box.querySelector(`[data-f="${n}"]`).value;
    box.querySelector('[data-a="save"]').onclick = () => {
      const start = f('start'), end = f('end');
      if (!start) { say('Please pick when the trip started.', 'warn'); return; }
      if (end && new Date(end) <= new Date(start)) { say('The end time must be after the start time.', 'warn'); return; }
      if (!end && activeTrip() && activeTrip().id !== t.id) { say('Only one trip can be running. Please add an end time.', 'warn'); return; }
      change('Updated trip', d => {
        const trip = d.books.find(b => b.id === d.currentBookId).trips.find(x => x.id === t.id);
        trip.start = new Date(start).toISOString();
        trip.end = end ? new Date(end).toISOString() : null;
        trip.spot = tidy(f('spot'));
      }, 'Trip saved ✓');
      openTripId = null; renderTrips();
    };
    box.querySelector('[data-a="delete"]').onclick = () => {
      change('Deleted trip', d => {
        const book = d.books.find(b => b.id === d.currentBookId);
        book.trips = book.trips.filter(x => x.id !== t.id);
        book.catches.forEach(c => { if (c.tripId === t.id) c.tripId = null; });
      }, 'Trip deleted (its catches are kept). Changed your mind?');
      openTripId = null; renderTrips();
    };
    return box;
  }

  // Fish per hour for each time of day, from all trips
  function tripRates() {
    const order = ['Early morning', 'Morning', 'Afternoon', 'Evening', 'Night'];
    const hours = Object.fromEntries(order.map(k => [k, 0]));
    const fish = Object.fromEntries(order.map(k => [k, 0]));
    const STEP = 5 * 60000;   // count time in 5-minute slices
    (Store.book().trips || []).forEach(t => {
      const a = new Date(t.start).getTime(), b = Math.min(tripEnd(t).getTime(), a + 48 * 3600000);
      for (let x = a; x < b; x += STEP) hours[Weather.timeOfDay(x)] += Math.min(STEP, b - x) / 3600000;
      catchesInTrip(t).forEach(c => fish[Weather.timeOfDay(c.time)]++);
    });
    const totalHours = order.reduce((s, k) => s + hours[k], 0);
    const totalFish = order.reduce((s, k) => s + fish[k], 0);
    const rows = order.map(k => {
      const h = hours[k], rate = h >= .25 ? fish[k] / h : 0;
      return { label: k, count: fish[k], value: rate,
               text: h >= .25 ? `${rate.toFixed(1)}/hr` : 'not fished',
               tip: h >= .25 ? `${k}: ${fish[k]} fish in ${h.toFixed(1)} hours = ${rate.toFixed(1)} per hour` : `${k}: you haven't fished at this time yet` };
    });
    return { rows, totalHours, totalFish };
  }

  /* ==========================================================
     7d. FISH COLLECTION (Version 3)
     ========================================================== */
  let openFishId = null;
  let dexGroup = 'all';   // which section buttons are picked (Version 4)

  // All catches grouped by which collection fish they are
  function dexCatches() {
    const byId = {}, others = {};
    Store.book().catches.forEach(c => {
      if (!c.species) return;
      const m = Fishdex.match(c.species);
      if (m) (byId[m.id] = byId[m.id] || []).push(c);
      else (others[c.species] = others[c.species] || []).push(c);
    });
    return { byId, others };
  }

  function renderCollection() {
    const { byId, others } = dexCatches();
    const total = Fishdex.SPECIES.length;
    const found = Fishdex.SPECIES.filter(sp => byId[sp.id]).length;
    $('dexProgress').innerHTML = `<div class="dex-count"><b>${found}</b> of ${total} fish found</div>
      <div class="dex-bar"><div style="width:${found / total * 100}%"></div></div>
      <p class="hint">Catch a fish to reveal it. Tap any fish to learn about it.</p>`;

    const groups = $('dexGroups');
    groups.innerHTML = '';
    Fishdex.GROUPS.filter(g => dexGroup === 'all' || g === dexGroup).forEach(g => {
      const list = Fishdex.SPECIES.filter(sp => sp.group === g);
      const got = list.filter(sp => byId[sp.id]).length;
      const sec = document.createElement('section');
      sec.innerHTML = `<h2 class="dex-group">${g} <small>${got} of ${list.length}</small></h2><div class="dex-grid"></div>`;
      const grid = sec.querySelector('.dex-grid');
      list.forEach(sp => {
        const mine = byId[sp.id] || [];
        const best = Math.max(0, ...mine.filter(c => !c.weightEst).map(c => c.weightG || 0));
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'fish-card ' + (mine.length ? 'caught' : 'locked');
        card.innerHTML = `${mine.length ? '' : '<span class="mystery" aria-hidden="true">?</span>'}${Fishdex.drawFish(sp, !mine.length)}
          <span class="fish-name">${esc(sp.name)}</span>
          <span class="fish-sub">${mine.length ? `Caught ${mine.length}×${best ? ' · ' + esc(weightText(best)) : ''}` : 'Not caught yet'}</span>`;
        card.onclick = () => showFishDetail(sp.id);
        grid.appendChild(card);
      });
      groups.appendChild(sec);
    });

    // Fish you typed that aren't in the list
    const otherNames = Object.keys(others).sort();
    if (otherNames.length) {
      const sec = document.createElement('section');
      sec.innerHTML = `<h2 class="dex-group">Other fish you've caught <small>${otherNames.length}</small></h2>
        <div class="chips">${otherNames.map(n => `<span class="chip on">${esc(n)} × ${others[n].length}</span>`).join('')}</div>
        <p class="hint">Not in the collection list yet, or spelt differently. Check the spelling to add them to the collection.</p>`;
      groups.appendChild(sec);
    }
    if (openFishId) showFishDetail(openFishId, false);
  }

  // Big view of one fish, shown at the top of the screen (not over it)
  async function showFishDetail(id, scroll = true) {
    const sp = Fishdex.SPECIES.find(x => x.id === id);
    if (!sp) return;
    openFishId = id;
    const mine = (dexCatches().byId[id] || []).sort((a, b) => a.time.localeCompare(b.time));
    const box = $('fishDetail');
    const bestC = mine.filter(c => c.weightG).sort((a, b) => b.weightG - a.weightG)[0];
    const withPhoto = [...mine].reverse().find(c => c.photoId);
    box.innerHTML = `<div class="fish-detail ${mine.length ? 'caught' : 'locked'}">
        <div class="fish-detail-art">${Fishdex.drawFish(sp, !mine.length)}</div>
        <h2>${esc(sp.name)}</h2>
        <div class="fish-group">${esc(sp.group)}</div>
        <p>${esc(sp.fact)}</p>
        ${mine.length ? `<div class="fish-facts">
            <div><small>Caught</small>${mine.length} ${mine.length === 1 ? 'time' : 'times'}</div>
            <div><small>First caught</small>${esc(dayText(mine[0].time))}</div>
            <div><small>Personal best</small>${bestC ? '🏆 ' + esc(weightText(bestC.weightG)) : 'No weight yet'}</div>
          </div>
          ${withPhoto ? '<img class="fish-photo" alt="Your photo of this fish">' : ''}`
          : '<p class="locked-text">🔒 Not caught yet. Catch one to unlock it!</p>'}
        <button type="button" class="btn btn-ghost" id="closeFishBtn">Close</button>
      </div>`;
    $('closeFishBtn').onclick = () => { openFishId = null; box.innerHTML = ''; };
    if (scroll) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (withPhoto) {
      const u = await Photos.url(withPhoto.photoId, 'full');
      const img = box.querySelector('.fish-photo');
      if (u && img) img.src = u;
    }
  }

  /* ==========================================================
     7e. WEEKLY BACKUP REMINDER (Version 3)
     Stored separately so undo doesn't change it.
     ========================================================== */
  const DAY = 86400000;
  function readNum(key) { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } }
  function writeNum(key, n) { try { localStorage.setItem(key, String(n)); } catch {} }

  function backupDue() {
    const total = Store.data.books.reduce((s, b) => s + b.catches.length, 0);
    if (total < 3) return false;
    if (Date.now() < readNum('fishlog.backupSnooze')) return false;
    const last = readNum('fishlog.lastBackup');
    return !last || Date.now() - last > 7 * DAY;
  }

  function renderBackupReminder() {
    const due = backupDue();
    $('settingsBadge').classList.toggle('hidden', !due);
    const box = $('backupReminder');
    if (!due) { box.innerHTML = ''; return; }
    const last = readNum('fishlog.lastBackup');
    box.innerHTML = `<div class="panel reminder">
        <h2>💾 Time for a backup</h2>
        <p class="hint">${last ? `Your last backup was ${Math.floor((Date.now() - last) / DAY)} days ago.` : "You haven't downloaded a backup yet."}
        If you lose or break your phone, a backup is the only way to get your catches back.</p>
        <button type="button" class="btn btn-big btn-water" id="reminderBackupBtn">⬇ Download backup now</button>
        <button type="button" class="btn btn-ghost" id="snoozeBtn">Remind me in 3 days</button>
      </div>`;
    $('reminderBackupBtn').onclick = () => $('downloadBackupBtn').click();
    $('snoozeBtn').onclick = () => { writeNum('fishlog.backupSnooze', Date.now() + 3 * DAY); renderBackupReminder(); say("OK, I'll remind you in 3 days."); };
  }

  /* ==========================================================
     8. "ARE YOU SURE?" THREE TIMES (inside the page, no pop-ups)
     ========================================================== */
  /* typeWord (Version 5, optional): on the last check you must type this word
     before the final button works — for the very biggest deletes. */
  function confirmThree(messages, finalButton, onConfirm, typeWord) {
    const area = $('confirmArea');
    let step = 0;
    const draw = () => {
      const last = step === 2;
      area.innerHTML = `<div class="confirm-box">
          <div class="confirm-step">CHECK ${step + 1} OF 3</div>
          <div class="confirm-msg">${messages[step]}</div>
          ${last && typeWord ? `<label class="field-label" for="confirmWord">Type <b>${typeWord}</b> to confirm</label>
            <input class="big-input" id="confirmWord" autocomplete="off" autocapitalize="characters">` : ''}
          <div class="confirm-actions">
            <button type="button" class="btn btn-ghost" id="confirmNo">No, keep it</button>
            <button type="button" class="btn btn-danger ${last ? 'solid' : ''}" id="confirmYes" ${last && typeWord ? 'disabled' : ''}>${last ? finalButton : 'Yes, continue'}</button>
          </div></div>`;
      $('confirmNo').onclick = () => { area.innerHTML = ''; say('Cancelled. Nothing was deleted.'); };
      if (last && typeWord) $('confirmWord').oninput = e => {
        $('confirmYes').disabled = e.target.value.trim().toUpperCase() !== typeWord;
      };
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
      row.innerHTML = `<div class="book-title">${bk.label ? esc(bk.label) : date}<small>${bk.label ? date + ' · ' : ''}${count} catches</small></div>`;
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
      'Last check. If you change your mind later, restore it from “Daily copies on this phone” below.'
    ], 'Delete logbook', () => {
      Store.safetyCopy(`Before deleting “${book.name}”`);   // Version 5: easy to get back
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
      'Last check. A safety copy will be kept in “Daily copies on this phone”, so you can get it all back.'
    ], 'Delete everything', () => {
      Store.safetyCopy('Before “Delete everything”');       // Version 5: easy to get back
      const fresh = Store.blankData();
      fresh.settings = Store.data.settings;
      change('Deleted everything', d => {
        Object.keys(d).forEach(k => delete d[k]);
        Object.assign(d, fresh);
      }, 'Everything deleted. Changed your mind? Tap Undo, or Restore the safety copy in Settings.');
      resetForm();
    }, 'DELETE');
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
    const draft = readDraft();
    if (draft && draft.pending && draft.pending.photoId) keep.add(draft.pending.photoId);   // unsaved photo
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
    renderTrips();
    renderTripBar();
    renderSettings();
    renderBackupReminder();
    if (!$('screen-stats').classList.contains('hidden')) renderStats();
    if (!$('screen-collection').classList.contains('hidden')) renderCollection();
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
    $('nowBtn').onclick = () => {
      $('when').value = toInput(new Date());
      whenTouched = false;                       // follow the clock again
      updateWhenSummary();
      if (pending.lat != null) loadWeather();
    };
    $('when').onchange = () => { updateWhenSummary(); if (pending.lat != null) loadWeather(); else showWeatherPreview(); };
    $('when').oninput = () => { whenTouched = true; updateWhenSummary(); };
    $('changeWhenBtn').onclick = () => {
      const hidden = $('whenEdit').classList.toggle('hidden');
      $('changeWhenBtn').textContent = hidden ? 'Change time' : 'Close';
    };

    // Version 5: remember what's typed (saved as a draft) + Clear form
    $('catchForm').addEventListener('input', saveDraft);
    $('catchForm').addEventListener('change', saveDraft);
    $('clearFormBtn').onclick = () => { resetForm(); say('Form cleared.'); };

    // Version 4: drop-down lists + Estimate
    setupCombos();
    $('estimateBtn').onclick = estimate;
    ['wLb', 'wOz', 'wKg'].forEach(id => $(id).addEventListener('input', () => { est.weight = false; showEstimates(); }));
    $('lengthCm').addEventListener('input', () => { est.length = false; showEstimates(); });
    document.querySelectorAll('#dexFilter button').forEach(b => b.onclick = () => {
      dexGroup = b.dataset.g;
      document.querySelectorAll('#dexFilter button').forEach(x => x.classList.toggle('on', x === b));
      renderCollection();
    });
    $('getWeatherBtn').onclick = locateAndLoadWeather;
    $('cancelEditBtn').onclick = () => { resetForm(); showScreen('list'); say('Editing cancelled. Nothing changed.'); };
    $('deleteCatchBtn').onclick = deleteCurrentCatch;
    $('search').oninput = renderList;
    document.querySelectorAll('#listMode button').forEach(b => b.onclick = () => {
      const trips = b.dataset.mode === 'trips';
      document.querySelectorAll('#listMode button').forEach(x => x.classList.toggle('on', x === b));
      $('catchesView').classList.toggle('hidden', trips);
      $('tripsView').classList.toggle('hidden', !trips);
    });
    setInterval(() => { if (activeTrip()) renderTripBar(); }, 60000);   // keep the trip timer ticking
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
      writeNum('fishlog.lastBackup', Date.now());
      writeNum('fishlog.backupSnooze', 0);
      renderBackupReminder();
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

    resetForm(true);
    renderAll();
    const hadDraft = restoreDraft();   // Version 5: bring back an unsaved catch
    tidyPhotos();
    maybeAutoLocate();   // Version 4: fill in place + weather by itself
    if (hadDraft) say('We kept the catch you hadn’t saved yet ✓', 'ok');
    else if (backupDue()) say('💾 Time for a backup. Open Settings to download one.', 'warn');
    else if (activeTrip()) say('Your fishing trip is still running.', 'ok');
    else say('Ready. Everything saves automatically.');

    // Make it work offline and installable
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('Offline mode not available', err));
    }
  }

  start();
})();
