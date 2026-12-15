/* ============================================================
   Fish Log — Version 2 — js/photos.js   (NEW in Version 2)
   Saves fish photos on the phone (IndexedDB, which has much more
   room than normal storage), shrinks them so they don't fill
   your phone, and reads the time/place hidden inside a photo.
   ============================================================ */

const Photos = (() => {
  const DB_NAME = 'fishlog-photos';
  const STORE = 'photos';
  const FULL_SIZE = 1280;   // longest side of the saved photo, in pixels
  const THUMB_SIZE = 240;   // little picture for the catch list

  // ---------- Opening the photo database ----------
  let dbPromise = null;
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }

  // Runs one action on the database and waits for it to finish
  async function run(mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, mode);
      const result = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(result && 'result' in result ? result.result : undefined);
      tx.onerror = () => reject(tx.error);
    });
  }

  const put = (id, record) => run('readwrite', s => s.put(record, id));
  const get = id => run('readonly', s => s.get(id));
  const remove = id => run('readwrite', s => s.delete(id));
  const allIds = () => run('readonly', s => s.getAllKeys());

  // ---------- Shrinking a photo ----------
  function loadImage(blob) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(img.src); resolve(img); };
      img.onerror = () => reject(new Error('bad-image'));
      img.src = URL.createObjectURL(blob);
    });
  }

  function shrink(img, maxSide, quality) {
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, 'image/jpeg', quality));
  }

  /* Takes a photo file, shrinks it, saves it.
     Returns { id, exif: {date, lat, lon} } */
  async function addFromFile(file) {
    const exif = await readExif(file).catch(() => ({}));
    const img = await loadImage(file);
    const full = await shrink(img, FULL_SIZE, 0.82);
    const thumb = await shrink(img, THUMB_SIZE, 0.75);
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await put(id, { full, thumb, added: new Date().toISOString() });
    return { id, exif };
  }

  // ---------- Showing photos ----------
  const urlCache = new Map();   // so the same picture isn't loaded twice
  async function url(id, size = 'thumb') {
    const key = id + ':' + size;
    if (urlCache.has(key)) return urlCache.get(key);
    const rec = await get(id).catch(() => null);
    if (!rec || !rec[size]) return null;
    const u = URL.createObjectURL(rec[size]);
    urlCache.set(key, u);
    return u;
  }

  // ---------- Tidying up ----------
  // Deletes photos no catch (or daily backup) uses any more
  async function cleanup(keepIds) {
    try {
      const ids = await allIds();
      for (const id of ids) if (!keepIds.has(id)) await remove(id);
    } catch (e) { console.warn('Photo tidy-up skipped', e); }
  }

  // ---------- Backups: photos as text inside the backup file ----------
  const toDataUrl = blob => new Promise(res => {
    const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob);
  });
  const fromDataUrl = async u => (await fetch(u)).blob();

  async function exportPhotos(ids) {
    const out = {};
    for (const id of ids) {
      const rec = await get(id).catch(() => null);
      if (rec) out[id] = { full: await toDataUrl(rec.full), thumb: await toDataUrl(rec.thumb) };
    }
    return out;
  }

  async function importPhotos(photos) {
    let n = 0;
    for (const [id, p] of Object.entries(photos || {})) {
      try {
        await put(id, { full: await fromDataUrl(p.full), thumb: await fromDataUrl(p.thumb), added: new Date().toISOString() });
        urlCache.delete(id + ':thumb'); urlCache.delete(id + ':full');
        n++;
      } catch (e) { console.warn('Skipped a photo in the backup', e); }
    }
    return n;
  }

  // ---------- Reading the hidden info in a photo (EXIF) ----------
  /* Many phone photos store when (and sometimes where) they were taken.
     Some phones remove the location for privacy, which is normal. */
  async function readExif(file) {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xFFD8) return {};          // not a JPEG
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off);
      const len = v.getUint16(off + 2);
      if (marker === 0xFFE1 && v.getUint32(off + 4) === 0x45786966) {   // "Exif"
        return parseTiff(v, off + 10);
      }
      if ((marker & 0xFF00) !== 0xFF00) break;
      off += 2 + len;
    }
    return {};
  }

  function parseTiff(v, start) {
    const little = v.getUint16(start) === 0x4949;
    const u16 = o => v.getUint16(start + o, little);
    const u32 = o => v.getUint32(start + o, little);
    const readIfd = o => {
      const tags = {};
      const n = u16(o);
      for (let i = 0; i < n; i++) {
        const e = o + 2 + i * 12;
        tags[u16(e)] = { type: u16(e + 2), count: u32(e + 4), valueOff: e + 8 };
      }
      return tags;
    };
    const ascii = t => {
      const o = t.count > 4 ? u32(t.valueOff) : t.valueOff;
      let s = '';
      for (let i = 0; i < t.count - 1; i++) s += String.fromCharCode(v.getUint8(start + o + i));
      return s;
    };
    const rationals = t => {
      const o = u32(t.valueOff), out = [];
      for (let i = 0; i < t.count; i++) out.push(u32(o + i * 8) / (u32(o + i * 8 + 4) || 1));
      return out;
    };

    const result = {};
    const ifd0 = readIfd(u32(4));

    // Date the photo was taken
    if (ifd0[0x8769]) {
      const exifIfd = readIfd(u32(ifd0[0x8769].valueOff));
      const t = exifIfd[0x9003] || exifIfd[0x9004];
      if (t) {
        const m = ascii(t).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/);
        if (m) result.date = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
      }
    }
    // Where the photo was taken (if the phone kept it)
    if (ifd0[0x8825]) {
      const g = readIfd(u32(ifd0[0x8825].valueOff));
      if (g[2] && g[4]) {
        const dms = a => a[0] + a[1] / 60 + a[2] / 3600;
        let lat = dms(rationals(g[2])), lon = dms(rationals(g[4]));
        if (g[1] && ascii({ ...g[1], count: 2 }) === 'S') lat = -lat;
        if (g[3] && ascii({ ...g[3], count: 2 }) === 'W') lon = -lon;
        if (lat || lon) { result.lat = Math.round(lat * 1e5) / 1e5; result.lon = Math.round(lon * 1e5) / 1e5; }
      }
    }
    return result;
  }

  return { addFromFile, url, cleanup, exportPhotos, importPhotos, readExif };
})();
