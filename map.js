/* ============================================================
   Fish Log — Version 4 — map.js   (NEW in Version 3)
   Shows your catches as orange pins on a map.
   Uses Leaflet (free map code) and OpenStreetMap (free map pictures).
   Both come from the internet, so the map needs signal.
   ============================================================ */

const FishMap = (() => {
  const LEAFLET_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
  const LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';

  let loading = null;   // only download Leaflet once
  let map = null, pins = null;

  // Downloads the map code the first time the map is needed
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const css = document.createElement('link');
        css.rel = 'stylesheet'; css.href = LEAFLET_CSS;
        document.head.appendChild(css);
        const js = document.createElement('script');
        js.src = LEAFLET_JS;
        js.onload = resolve;
        js.onerror = () => { loading = null; css.remove(); js.remove(); reject(new Error('offline')); };
        document.head.appendChild(js);
      });
    }
    return loading;
  }

  /* points: [{ lat, lon, count, html }]  (html is already made safe)
     box:    the map's <div>
     note:   a <p> for messages under the map */
  async function show(box, note, points) {
    if (!points.length) {
      box.classList.add('hidden');
      note.textContent = 'Catches saved with a location will show up here as pins.';
      return;
    }
    box.classList.remove('hidden');
    note.textContent = 'Loading the map…';
    try {
      await loadLeaflet();
    } catch {
      box.classList.add('hidden');
      note.textContent = "The map needs internet. Your catches are safe. Try again when you've got signal.";
      return;
    }

    if (!map) {
      map = L.map(box, { scrollWheelZoom: false, tap: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      pins = L.layerGroup().addTo(map);
    }

    pins.clearLayers();
    const bounds = [];
    points.forEach(p => {
      L.circleMarker([p.lat, p.lon], {
        radius: 8 + Math.min(p.count, 8),
        color: '#ffffff', weight: 2,
        fillColor: '#ff7a3d', fillOpacity: .92
      }).bindPopup(p.html).addTo(pins);
      bounds.push([p.lat, p.lon]);
    });

    // Leaflet needs to re-measure after the screen appears
    setTimeout(() => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }, 60);
    note.textContent = `${points.length} ${points.length === 1 ? 'spot' : 'spots'}. Tap a pin to see what you caught there. Pinch to zoom.`;
  }

  return { show };
})();
