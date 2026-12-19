/* ============================================================
   Fish Log — Version 4 — combo.js   (NEW in Version 4)
   Drop-down lists for typing boxes (fish, bait, method, spot).
   Tap the box (or the ▾) and a list opens underneath it,
   pushing the page down rather than covering it. Typing filters the list.
   ============================================================ */

const Combo = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

  /* input:  the text box (inside a <div class="combo">)
     source: function(typedText) → [{ title, items: [{ value, label, note?, icon? }] }]
     onPick: optional function(value) run after choosing */
  function attach(input, source, onPick) {
    const wrap = input.closest('.combo');
    const list = wrap.querySelector('.combo-list');
    const toggle = wrap.querySelector('.combo-toggle');
    let open = false;

    function render() {
      const groups = source(input.value.trim());
      list.innerHTML = '';
      let count = 0;
      groups.forEach(g => {
        if (!g.items.length) return;
        if (g.title) {
          const h = document.createElement('div');
          h.className = 'combo-head';
          h.textContent = g.title;
          list.appendChild(h);
        }
        g.items.forEach(it => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'combo-item';
          b.innerHTML = `${it.icon || ''}<span>${esc(it.label)}</span>${it.note ? `<small>${esc(it.note)}</small>` : ''}`;
          b.addEventListener('pointerdown', e => e.preventDefault());   // keeps the keyboard steady
          b.onclick = () => pick(it.value);
          list.appendChild(b);
          count++;
        });
      });
      if (!count) list.innerHTML = '<div class="combo-empty">No suggestions. Just type it in.</div>';
    }

    function show() { open = true; wrap.classList.add('open'); list.classList.remove('hidden'); render(); }
    function hide() { open = false; wrap.classList.remove('open'); list.classList.add('hidden'); }
    function pick(value) {
      input.value = value;
      hide();
      input.blur();
      input.dispatchEvent(new Event('change', { bubbles: true }));
      if (onPick) onPick(value);
    }

    input.addEventListener('focus', show);
    input.addEventListener('input', () => { if (open) render(); else show(); });
    input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) hide(); }, 150));
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') hide();
      if (e.key === 'Enter' && open) {           // Enter picks the first suggestion
        e.preventDefault();
        const first = list.querySelector('.combo-item');
        if (first) first.click(); else { hide(); input.blur(); }
      }
    });
    toggle.addEventListener('pointerdown', e => e.preventDefault());
    toggle.onclick = () => { if (open) { hide(); input.blur(); } else input.focus(); };

    return { hide, refresh: () => { if (open) render(); } };
  }

  return { attach };
})();
