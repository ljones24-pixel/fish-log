/* ============================================================
   Fish Log — Version 6 — storage.js
   Saving, loading, undo/redo and backups.
   Everything is stored on the phone itself (localStorage).
   Nothing is sent to the internet.
   ============================================================ */

const Store = (() => {
  const KEY = 'fishlog.data';            // where the data lives
  const BACKUP_KEY = 'fishlog.backups';  // automatic daily backups
  const MAX_UNDO = 50;                   // how many undo steps to remember
  const MAX_AUTO_BACKUPS = 7;            // keep one week of daily backups

  // Makes a short random id, e.g. "k3f9x2ab"
  const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

  // A brand-new, empty set of data
  function blankData() {
    const bookId = newId();
    return {
      format: 'fishlog',
      version: 1,
      settings: { weightUnit: 'lb' },
      customFish: {},                 // drawings of "Other" fish (Version 6)
      currentBookId: bookId,
      books: [blankBook('My logbook', bookId)]
    };
  }

  function blankBook(name, id = newId()) {
    return { id, name, created: new Date().toISOString(), catches: [], spots: [], trips: [] };
  }

  // Checks a loaded/restored file looks like Fish Log data, and fixes small gaps
  function validate(data) {
    if (!data || data.format !== 'fishlog' || !Array.isArray(data.books) || data.books.length === 0) {
      throw new Error('not-fishlog');
    }
    delete data.photos;   // photos live in photos.js, not here (Version 2)
    data.customFish = data.customFish && typeof data.customFish === 'object' ? data.customFish : {};   // Version 6
    data.settings = Object.assign({ weightUnit: 'lb' }, data.settings);
    data.books.forEach(b => {
      b.id = b.id || newId();
      b.name = b.name || 'Logbook';
      b.catches = Array.isArray(b.catches) ? b.catches : [];
      b.spots = Array.isArray(b.spots) ? b.spots : [];
      b.trips = Array.isArray(b.trips) ? b.trips : [];   // fishing trips (Version 3)
    });
    if (!data.books.some(b => b.id === data.currentBookId)) data.currentBookId = data.books[0].id;
    return data;
  }

  // ---------- Current data + undo/redo history ----------
  let data = null;
  let undoStack = [];   // older copies (as text)
  let redoStack = [];

  function load() {
    try {
      const text = localStorage.getItem(KEY);
      data = text ? validate(JSON.parse(text)) : blankData();
    } catch (e) {
      console.warn('Could not read saved data, starting fresh', e);
      // Keep the broken copy just in case, rather than throwing it away
      const broken = localStorage.getItem(KEY);
      if (broken) localStorage.setItem(KEY + '.broken-' + Date.now(), broken);
      data = blankData();
    }
    save();
    dailyBackup();
    return data;
  }

  // Autosave. Returns true if it worked.
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('Save failed', e);
      return false;
    }
  }

  /* Make a change that can be undone.
     label = short description shown to the user, e.g. "Added carp"
     change = a function that edits `data` */
  function change(label, fn) {
    undoStack.push(JSON.stringify(data));
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    redoStack = [];
    fn(data);
    const ok = save();
    return { ok, label };
  }

  function undo() {
    if (!undoStack.length) return false;
    redoStack.push(JSON.stringify(data));
    data = JSON.parse(undoStack.pop());
    save();
    return true;
  }

  function redo() {
    if (!redoStack.length) return false;
    undoStack.push(JSON.stringify(data));
    data = JSON.parse(redoStack.pop());
    save();
    return true;
  }

  // ---------- Backups ----------

  // Once per day, keep a copy of the data (last 7 days)
  function dailyBackup() {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const list = getAutoBackups();
      const i = list.findIndex(b => b.date === today && !b.label);
      if (i >= 0) list[i].data = JSON.stringify(data);      // update today's copy
      else list.unshift({ date: today, data: JSON.stringify(data) });
      localStorage.setItem(BACKUP_KEY, JSON.stringify(trimBackups(list)));
    } catch (e) {
      console.warn('Daily backup skipped (phone storage may be full)', e);
    }
  }

  // Keeps the 7 newest daily copies + the 3 newest safety copies
  function trimBackups(list) {
    let daily = 0, safety = 0;
    return list.filter(b => b.label ? ++safety <= 3 : ++daily <= MAX_AUTO_BACKUPS);
  }

  /* Version 5: a labelled copy made just before a big delete,
     so it can be brought back from Settings → Daily copies. */
  function safetyCopy(label) {
    try {
      const list = getAutoBackups();
      list.unshift({ date: new Date().toISOString().slice(0, 10), label, data: JSON.stringify(data) });
      localStorage.setItem(BACKUP_KEY, JSON.stringify(trimBackups(list)));
      return true;
    } catch (e) {
      console.warn('Safety copy skipped (phone storage may be full)', e);
      return false;
    }
  }

  function getAutoBackups() {
    try { return JSON.parse(localStorage.getItem(BACKUP_KEY)) || []; }
    catch { return []; }
  }

  // Replace everything with backup data (can be undone)
  function restore(text, label) {
    const restored = validate(JSON.parse(text));  // throws if not valid
    return change(label, d => {
      Object.keys(d).forEach(k => delete d[k]);
      Object.assign(d, restored);
    });
  }

  // Makes a file download of all data (+ photos, Version 2)
  function downloadBackup(photos) {
    const out = Object.assign({}, data, { photos: photos || {} });
    const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fish-log-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  return {
    load, change, undo, redo, restore, downloadBackup, dailyBackup, getAutoBackups, safetyCopy,
    blankData, blankBook, newId,
    get data() { return data; },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    book: () => data.books.find(b => b.id === data.currentBookId)
  };
})();
