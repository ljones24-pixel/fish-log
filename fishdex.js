/* ============================================================
   Fish Log — Version 5 — fishdex.js   (NEW in Version 3)
   Your fish collection: a list of UK fish, each drawn by code.
   Fish you haven't caught show as dark silhouettes; catch one
   and it appears in colour (with your own photo, if you took one).
   Version 5: caught fish get soft shading (light on top, darker
   underneath) so they look rounder; the glow on mystery fish is in style.css.
   ============================================================ */

const Fishdex = (() => {

  /* ---------- The fish list ----------
     group:   which section it appears in
     aliases: other names people type (all matched without caring about capitals)
     look:    how to draw it (see drawFish below)                                  */
  const LAKE = 'Lakes & rivers', SEA = 'Sea & coast';

  const SPECIES = [
    // ===== Lakes & rivers =====
    { id: 'common-carp', name: 'Common carp', group: LAKE, aliases: ['carp'],
      fact: 'Can live for decades and grow very big. Loves warm, still water.',
      look: { h: .40, dorsal: 'long', tail: 'fork', pattern: 'scales', barbels: true, back: '#5e5326', body: '#b0903e', belly: '#ecd79c', fin: '#7d5a36' } },
    { id: 'mirror-carp', name: 'Mirror carp', group: LAKE, aliases: ['mirror'],
      fact: 'A carp with a few big, shiny scales that look like little mirrors.',
      look: { h: .42, dorsal: 'long', tail: 'fork', pattern: 'mirror', barbels: true, back: '#4f4a2a', body: '#a38a45', belly: '#e8d9a6', fin: '#6e5233' } },
    { id: 'crucian-carp', name: 'Crucian carp', group: LAKE, aliases: ['crucian'],
      fact: 'A small, round, golden carp of ponds. Unlike other carp, it has no whiskers.',
      look: { h: .48, peak: .42, dorsal: 'long', tail: 'square', pattern: 'scales', back: '#6a5420', body: '#c9a038', belly: '#f0dca0', fin: '#8f6a2e' } },
    { id: 'roach', name: 'Roach', group: LAKE, aliases: [],
      fact: "One of the UK's most common fish. Look for its red eyes.",
      look: { h: .32, dorsal: 'single', tail: 'fork', pattern: 'scales', eyeColor: '#d63b2e', back: '#3d5560', body: '#b9c7cc', belly: '#f1f4f4', fin: '#d4553f' } },
    { id: 'rudd', name: 'Rudd', group: LAKE, aliases: [],
      fact: 'Like a roach but more golden, with bright red fins. Feeds near the surface.',
      look: { h: .34, dorsal: 'single', dorsalAt: .62, tail: 'fork', pattern: 'scales', eyeColor: '#d9a331', back: '#5a5a2c', body: '#d3b45a', belly: '#f4e7b5', fin: '#e23b2b' } },
    { id: 'bream', name: 'Bream', group: LAKE, aliases: ['common bream', 'bronze bream'],
      fact: 'A deep, slimy, bronze fish that travels in big shoals.',
      look: { h: .50, peak: .45, dorsal: 'single', tail: 'deepfork', anal: 'long', back: '#4a3c1f', body: '#9a7d44', belly: '#d9c49a', fin: '#3c3226' } },
    { id: 'tench', name: 'Tench', group: LAKE, aliases: [],
      fact: 'Olive green and slippery, with small red eyes. Feeds at dawn and dusk.',
      look: { h: .34, dorsal: 'round', tail: 'square', eyeColor: '#d23a2a', back: '#2c3f1f', body: '#5d7a35', belly: '#b9b86a', fin: '#33482a' } },
    { id: 'perch', name: 'Perch', group: LAKE, aliases: ['european perch'],
      fact: 'Green with dark stripes and a spiky back fin. Handle with care!',
      look: { h: .36, dorsal: 'spiny2', tail: 'fork', pattern: 'stripes', back: '#34481f', body: '#7d9a3a', belly: '#dfe3b0', fin: '#e0582c', finTop: '#4b5a34' } },
    { id: 'pike', name: 'Pike', group: LAKE, aliases: ['jack pike', 'jack'],
      fact: 'A long, fast hunter with lots of sharp teeth. Waits in ambush near weeds.',
      look: { h: .19, nose: 'duck', dorsal: 'back', tail: 'fork', pattern: 'blotch', eye: 4, back: '#283d1e', body: '#5d7c3a', belly: '#e4e3b8', fin: '#7a6a3a' } },
    { id: 'zander', name: 'Zander', group: LAKE, aliases: ['pikeperch', 'pike perch'],
      fact: 'A pike-perch with big glassy eyes. Hunts when the light is low.',
      look: { h: .24, dorsal: 'spiny2', tail: 'fork', pattern: 'stripes', faint: true, eye: 4.5, eyeColor: '#c9d8d8', back: '#4c5248', body: '#a7a68b', belly: '#eeeedd', fin: '#8b8a73' } },
    { id: 'chub', name: 'Chub', group: LAKE, aliases: [],
      fact: 'A chunky river fish with a big mouth. Will eat almost anything.',
      look: { h: .29, nose: 'blunt', dorsal: 'single', tail: 'fork', pattern: 'scales', bold: true, back: '#3b3f2c', body: '#a49a6c', belly: '#ece6c8', fin: '#d36a45', finTop: '#3f3f36' } },
    { id: 'barbel', name: 'Barbel', group: LAKE, aliases: [],
      fact: 'A powerful river fish with four whiskers (barbels) to feel for food.',
      look: { h: .26, flatBelly: true, nose: 'long', dorsal: 'single', tail: 'deepfork', barbels: true, pattern: 'scales', back: '#4f4624', body: '#9e8a4a', belly: '#e6dbb0', fin: '#a8603a' } },
    { id: 'dace', name: 'Dace', group: LAKE, aliases: [],
      fact: 'A small, slim, silvery fish of fast rivers.',
      look: { h: .24, dorsal: 'single', tail: 'deepfork', pattern: 'scales', back: '#3f5257', body: '#c6d0d2', belly: '#f6f8f8', fin: '#b6b9a6' } },
    { id: 'gudgeon', name: 'Gudgeon', group: LAKE, aliases: [],
      fact: 'A small bottom-feeder with two tiny whiskers and a row of dark spots.',
      look: { h: .23, flatBelly: true, dorsal: 'single', tail: 'fork', barbels: true, pattern: 'sidespots', back: '#4b4a36', body: '#a39d7a', belly: '#ece8d6', fin: '#9b9579' } },
    { id: 'bleak', name: 'Bleak', group: LAKE, aliases: [],
      fact: 'A small, very shiny fish that shoals just under the surface.',
      look: { h: .21, dorsal: 'single', dorsalAt: .64, tail: 'deepfork', anal: 'long', back: '#3a5a66', body: '#d5e1e5', belly: '#ffffff', fin: '#c3c9c9' } },
    { id: 'ruffe', name: 'Ruffe', group: LAKE, aliases: ['pope'],
      fact: 'A small, spiky relative of the perch, covered in slime.',
      look: { h: .32, dorsal: 'spinylong', tail: 'fork', pattern: 'spots', back: '#4a4228', body: '#a2905a', belly: '#e9e1c0', fin: '#8f7f55' } },
    { id: 'brown-trout', name: 'Brown trout', group: LAKE, aliases: ['trout', 'wild trout', 'sea trout'],
      fact: 'Spotted with black and red. Loves clean, cold water.',
      look: { h: .26, dorsal: 'single', tail: 'square', adipose: true, pattern: 'trout', back: '#5a4a24', body: '#b9933f', belly: '#f2e3a7', fin: '#9c7c3a' } },
    { id: 'rainbow-trout', name: 'Rainbow trout', group: LAKE, aliases: ['rainbow'],
      fact: 'Silver with a pink stripe along its side. Often stocked in lakes.',
      look: { h: .27, dorsal: 'single', tail: 'square', adipose: true, pattern: 'rainbow', back: '#3d5a4a', body: '#bfc9c0', belly: '#f4f4ef', fin: '#93a093' } },
    { id: 'grayling', name: 'Grayling', group: LAKE, aliases: [],
      fact: 'Has a huge sail-like back fin. Needs very clean rivers.',
      look: { h: .25, dorsal: 'sail', tail: 'deepfork', adipose: true, pattern: 'scales', back: '#4a5258', body: '#aeb6bb', belly: '#eef0f2', fin: '#6f5a7a' } },
    { id: 'salmon', name: 'Atlantic salmon', group: LAKE, aliases: ['salmon'],
      fact: 'Born in rivers, grows up at sea, then swims all the way back to breed.',
      look: { h: .25, dorsal: 'single', tail: 'fork', adipose: true, pattern: 'fewspots', back: '#3b4d5e', body: '#c4ccd4', belly: '#f6f7f9', fin: '#7d8894' } },
    { id: 'eel', name: 'Eel', group: LAKE, aliases: ['european eel', 'freshwater eel'],
      fact: 'Travels thousands of miles to the Sargasso Sea to breed. Protected in many places.',
      look: { shape: 'eel', back: '#3a3d1e', body: '#6f6b32', belly: '#d9cf86', fin: '#4d4b2a' } },
    { id: 'catfish', name: 'Wels catfish', group: LAKE, aliases: ['catfish', 'wels', 'cat'],
      fact: "The UK's biggest freshwater fish, with long whiskers. Lives in some lakes.",
      look: { h: .22, nose: 'blunt', dorsal: 'tiny', tail: 'round', anal: 'verylong', barbels: 'long', pattern: 'mottled', eye: 2.5, back: '#2c2f28', body: '#5d5f4e', belly: '#c9c7b4', fin: '#3c3d34' } },
    { id: 'ide', name: 'Ide (orfe)', group: LAKE, aliases: ['ide', 'orfe', 'golden orfe'],
      fact: 'Often golden-orange in garden ponds, but silvery in the wild.',
      look: { h: .30, dorsal: 'single', tail: 'fork', pattern: 'scales', back: '#c4581c', body: '#ef9a3c', belly: '#fbd9a0', fin: '#e8763a' } },
    { id: 'minnow', name: 'Minnow', group: LAKE, aliases: [],
      fact: 'A tiny fish of streams. Males get red bellies in spring.',
      look: { h: .22, dorsal: 'single', dorsalAt: .6, tail: 'fork', pattern: 'sidespots', back: '#3c4a30', body: '#8f9b6d', belly: '#e4c7a0', fin: '#7f8a62' } },

    // ===== Sea & coast =====
    { id: 'mackerel', name: 'Mackerel', group: SEA, aliases: ['atlantic mackerel'],
      fact: 'Fast, shiny and striped. Often caught in big numbers in summer.',
      look: { h: .21, dorsal: 'spiny2', tail: 'deepfork', finlets: true, pattern: 'wavy', back: '#1f5a5e', body: '#86b6b0', belly: '#f2f6f4', fin: '#4c6f70' } },
    { id: 'bass', name: 'Bass', group: SEA, aliases: ['sea bass', 'seabass', 'european bass'],
      fact: 'A strong silver hunter of the shoreline. Strict size and catch rules apply.',
      look: { h: .29, dorsal: 'spiny2', tail: 'fork', pattern: 'lateral', back: '#465660', body: '#bcc6cb', belly: '#f3f5f6', fin: '#7c8a91' } },
    { id: 'cod', name: 'Cod', group: SEA, aliases: ['codling', 'atlantic cod'],
      fact: 'Has three back fins and a little whisker on its chin.',
      look: { h: .29, nose: 'blunt', dorsal: 'triple', tail: 'square', anal: 'double', chin: true, pattern: 'codspots', back: '#56573a', body: '#a7a47a', belly: '#eeead4', fin: '#7d7b5a' } },
    { id: 'pollock', name: 'Pollock', group: SEA, aliases: ['pollack', 'lythe'],
      fact: 'Lives around rocks and wrecks. Its bottom jaw sticks out past the top one.',
      look: { h: .27, dorsal: 'triple', tail: 'fork', anal: 'double', pattern: 'lateral', curved: true, back: '#4b4a2c', body: '#a9a26a', belly: '#ecebd3', fin: '#77704a' } },
    { id: 'coalfish', name: 'Coalfish', group: SEA, aliases: ['saithe', 'coley', 'coalie'],
      fact: 'Like a pollock but darker, with a straight pale line along its side.',
      look: { h: .27, dorsal: 'triple', tail: 'fork', anal: 'double', pattern: 'lateral', pale: true, back: '#1f2a2a', body: '#4f5d5b', belly: '#c9cfcc', fin: '#2e3a39' } },
    { id: 'whiting', name: 'Whiting', group: SEA, aliases: [],
      fact: 'A slim, silvery cousin of the cod. Common off beaches in winter.',
      look: { h: .24, dorsal: 'triple', tail: 'square', anal: 'double', pattern: 'pecspot', back: '#7a7660', body: '#cfcbb7', belly: '#f6f4ec', fin: '#a39f88' } },
    { id: 'pouting', name: 'Pouting', group: SEA, aliases: ['bib', 'pout', 'pout whiting'],
      fact: 'A small, deep, coppery fish with stripes. Very common around piers.',
      look: { h: .36, dorsal: 'triple', tail: 'square', anal: 'double', chin: true, pattern: 'stripes', back: '#6d4524', body: '#c58a4f', belly: '#efd6b4', fin: '#8a5a33' } },
    { id: 'wrasse', name: 'Ballan wrasse', group: SEA, aliases: ['wrasse', 'ballan'],
      fact: 'Lives among rocks and seaweed. Has thick lips and strong teeth.',
      look: { h: .33, nose: 'blunt', lips: true, dorsal: 'spinylong', tail: 'round', pattern: 'mottled', back: '#2e4a2a', body: '#6e8a45', belly: '#d6c986', fin: '#4a6436' } },
    { id: 'black-bream', name: 'Black bream', group: SEA, aliases: ['sea bream', 'black sea bream'],
      fact: 'A deep-bodied sea bream that comes close to the shore in spring.',
      look: { h: .43, peak: .42, dorsal: 'spinylong', tail: 'fork', pattern: 'stripes', faint: true, back: '#32383c', body: '#8a949a', belly: '#dfe3e5', fin: '#454c50' } },
    { id: 'mullet', name: 'Thick-lipped mullet', group: SEA, aliases: ['mullet', 'grey mullet', 'thicklipped mullet'],
      fact: 'Famous for being very hard to catch. Grazes on weed and mud.',
      look: { h: .27, nose: 'blunt', lips: true, dorsal: 'two', tail: 'fork', pattern: 'hstripes', back: '#3d4a52', body: '#a7b2b8', belly: '#eff2f3', fin: '#6e7b82' } },
    { id: 'garfish', name: 'Garfish', group: SEA, aliases: ['gar', 'garpike'],
      fact: 'Long and thin with a beak full of teeth. Its bones are green!',
      look: { h: .11, nose: 'beak', dorsal: 'back', tail: 'deepfork', anal: 'back', back: '#21544f', body: '#7fb1a2', belly: '#eef5f0', fin: '#4d7a6f' } },
    { id: 'gurnard', name: 'Red gurnard', group: SEA, aliases: ['gurnard', 'tub gurnard', 'grey gurnard'],
      fact: 'Walks on the seabed using leg-like fins, and makes grunting noises!',
      look: { h: .27, peak: .25, nose: 'steep', dorsal: 'spiny2', tail: 'fork', wings: true, back: '#a8352a', body: '#d8664f', belly: '#f5d2bf', fin: '#c24a3a' } },
    { id: 'flounder', name: 'Flounder', group: SEA, aliases: [],
      fact: 'A flatfish that can swim up rivers into fresh water.',
      look: { shape: 'flat', pattern: 'speckle', back: '#5a4c33', body: '#8a7650', fin: '#6d5d40' } },
    { id: 'plaice', name: 'Plaice', group: SEA, aliases: [],
      fact: 'A flatfish covered in bright orange spots.',
      look: { shape: 'flat', pattern: 'orange', back: '#6b5a3a', body: '#9a8558', fin: '#7d6a46' } },
    { id: 'dab', name: 'Dab', group: SEA, aliases: [],
      fact: 'A small sandy flatfish. Its skin feels rough if you stroke it backwards.',
      look: { shape: 'flat', small: true, pattern: 'speckle', back: '#8a7a55', body: '#bfa978', fin: '#9e8c62' } },
    { id: 'dogfish', name: 'Lesser spotted dogfish', group: SEA, aliases: ['dogfish', 'lsd', 'small spotted catshark', 'doggie'],
      fact: 'A small shark covered in spots. Its skin feels like sandpaper.',
      look: { shape: 'shark', h: .15, pattern: 'spots', back: '#8a7650', body: '#c4ad7e', belly: '#f1e8d4', fin: '#9b8458' } },
    { id: 'smoothhound', name: 'Smoothhound', group: SEA, aliases: ['smooth hound', 'starry smoothhound', 'hound'],
      fact: 'A small shark that crunches crabs with flat, button-like teeth.',
      look: { shape: 'shark', h: .17, back: '#5d6870', body: '#98a4ab', belly: '#eef1f3', fin: '#6d7980' } },
    { id: 'thornback', name: 'Thornback ray', group: SEA, aliases: ['ray', 'roker', 'thornback'],
      fact: 'A ray with thorny spikes along its back and tail.',
      look: { shape: 'ray', back: '#6a5634', body: '#a3895a', fin: '#7e6a43' } },
    { id: 'conger', name: 'Conger eel', group: SEA, aliases: ['conger'],
      fact: 'A huge, strong sea eel that hides in wrecks and rocks.',
      look: { shape: 'eel', big: true, back: '#2f3438', body: '#5c666c', belly: '#c7cdd0', fin: '#3e464b' } }
  ];

  const GROUPS = [LAKE, SEA];

  /* ---------- Body shape numbers for the Estimate button (Version 4) ----------
     Anglers' formula: weight (g) = K × length (cm)³ ÷ 100
     K is how "chunky" a fish usually is (carp are chunky, pike are slim).
     These are typical values, so estimates can easily be 15% out either way. */
  const CHUNKINESS = {
    'common-carp': 2.0, 'mirror-carp': 2.1, 'crucian-carp': 2.2, roach: 1.3, rudd: 1.4, bream: 1.6,
    tench: 1.9, perch: 1.5, pike: .85, zander: .95, chub: 1.5, barbel: 1.15, dace: 1.0, gudgeon: 1.0,
    bleak: .8, ruffe: 1.4, 'brown-trout': 1.25, 'rainbow-trout': 1.35, grayling: 1.05, salmon: 1.0,
    eel: .2, catfish: .85, ide: 1.4, minnow: .9,
    mackerel: .95, bass: 1.3, cod: 1.0, pollock: 1.0, coalfish: .95, whiting: .8, pouting: 1.4,
    wrasse: 1.6, 'black-bream': 1.7, mullet: 1.2, garfish: .17, gurnard: 1.0, flounder: 1.3,
    plaice: 1.25, dab: 1.2, dogfish: .45, smoothhound: .5, thornback: .9, conger: .45
  };
  SPECIES.forEach(sp => { sp.k = CHUNKINESS[sp.id] || 1.2; });

  /* ---------- Matching what you typed to a fish in the list ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const lookup = new Map();
  SPECIES.forEach(sp => [sp.name, sp.id, ...sp.aliases].forEach(n => lookup.set(norm(n), sp)));
  const match = name => lookup.get(norm(name)) || null;

  /* ---------- Drawing a fish (SVG) ----------
     Fins are drawn first, then the body on top, so fins look attached. */
  let uidCounter = 0;

  function drawFish(sp, locked) {
    const L = sp.look;
    const uid = 'f' + (++uidCounter);
    const sil = '#06191d';                    // silhouette colour
    const col = c => locked ? sil : c;
    const fin = col(L.fin), finTop = col(L.finTop || L.fin);
    const defs = locked ? '' :
      `<defs><linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${L.back}"/><stop offset=".5" stop-color="${L.body}"/><stop offset="1" stop-color="${L.belly || L.body}"/>
      </linearGradient>
      <linearGradient id="${uid}sh" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/>
      </linearGradient>
      <radialGradient id="${uid}hl" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}fn" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
      </linearGradient></defs>`;
    const fill = locked ? sil : `url(#${uid}g)`;
    let inner = '';
    if (L.shape === 'flat') inner = flatFish(L, fill, fin, locked, uid);
    else if (L.shape === 'ray') inner = rayFish(L, fill, fin, locked, uid);
    else if (L.shape === 'eel') inner = eelFish(L, fill, fin, locked, uid);
    else inner = roundFish(L, fill, fin, finTop, locked, uid);
    return `<svg viewBox="0 -12 200 124" class="fish-svg" role="img" aria-label="${locked ? 'Silhouette of ' : ''}${sp.name}">${defs}${inner}</svg>`;
  }

  // Normal fish shape (most species, plus sharks)
  function roundFish(L, fill, fin, finTop, locked, uid) {
    const shark = L.shape === 'shark';
    const x0 = L.nose === 'beak' ? 40 : 18, x1 = 152, cy = 52;
    const ht = (L.h || .3) * 100, hb = ht * (L.flatBelly ? .75 : .92);
    const xp = x0 + (x1 - x0) * (L.peak || .36);
    const pd = Math.max(ht * .22, 4);
    const noseC = L.nose === 'blunt' ? 2 : L.nose === 'steep' ? 0 : L.nose === 'duck' || L.nose === 'long' ? 16 : 9;
    const topY = x => {                       // roughly where the top of the body is at x
      if (x <= xp) return cy - ht * Math.sqrt(Math.max(0, 1 - ((xp - x) / (xp - x0)) ** 2));
      return cy - (pd + (ht - pd) * (1 - ((x - xp) / (x1 - xp)) ** 1.5));
    };
    const botY = x => cy + (cy - topY(x)) * (hb / ht);
    const tri = (xa, xb, tip, tipX) =>
      `<path d="M${xa},${topY(xa) + 5} L${tipX ?? (xa + (xb - xa) * .35)},${topY(xa + (xb - xa) * .35) - tip} L${xb},${topY(xb) + 5} Z" fill="${finTop}"/>`;
    let fins = '';

    // --- Tail ---
    const th = Math.min(ht * .95, 32) + pd;
    const tail = {
      fork: `M${x1 - 3},${cy - pd} L${x1 + 30},${cy - th} Q${x1 + 18},${cy} ${x1 + 30},${cy + th} L${x1 - 3},${cy + pd} Z`,
      deepfork: `M${x1 - 3},${cy - pd} L${x1 + 34},${cy - th} Q${x1 + 8},${cy} ${x1 + 34},${cy + th} L${x1 - 3},${cy + pd} Z`,
      square: `M${x1 - 3},${cy - pd} L${x1 + 26},${cy - th * .9} Q${x1 + 22},${cy} ${x1 + 26},${cy + th * .9} L${x1 - 3},${cy + pd} Z`,
      round: `M${x1 - 3},${cy - pd} C${x1 + 34},${cy - th} ${x1 + 34},${cy + th} ${x1 - 3},${cy + pd} Z`
    };
    if (shark) {
      fins += `<path d="M${x1 - 3},${cy - pd} L${x1 + 40},${cy - pd - 16} L${x1 + 30},${cy + 2} L${x1 + 12},${cy + pd + 8} L${x1 - 3},${cy + pd} Z" fill="${fin}"/>`;
    } else {
      fins += `<path d="${tail[L.tail || 'fork']}" fill="${fin}"/>`;
    }

    // --- Back (dorsal) fins ---
    switch (shark ? 'shark' : L.dorsal) {
      case 'single': { const a = x0 + (x1 - x0) * (L.dorsalAt || .4); fins += tri(a, a + 26, 18); break; }
      case 'long': fins += `<path d="M${xp - 8},${topY(xp - 8) + 5} L${xp + 2},${topY(xp) - 16} L${x1 - 34},${topY(x1 - 34) - 6} L${x1 - 28},${topY(x1 - 28) + 4} Z" fill="${finTop}"/>`; break;
      case 'round': fins += `<path d="M${xp},${topY(xp) + 5} Q${xp + 12},${topY(xp) - 26} ${xp + 28},${topY(xp + 28) + 5} Z" fill="${finTop}"/>`; break;
      case 'spiny2': fins += spiny(xp - 14, xp + 18, topY, 16, finTop) + tri(xp + 24, xp + 50, 14); break;
      case 'spinylong': fins += spiny(xp - 16, x1 - 36, topY, 12, finTop) + tri(x1 - 44, x1 - 22, 12); break;
      case 'triple': fins += tri(xp - 12, xp + 8, 13) + tri(xp + 12, xp + 40, 13) + tri(xp + 44, x1 - 14, 10); break;
      case 'two': fins += spiny(xp - 6, xp + 14, topY, 12, finTop) + tri(xp + 32, xp + 50, 12); break;
      case 'back': fins += tri(x1 - 44, x1 - 16, 14); break;
      case 'sail': fins += `<path d="M${xp - 18},${topY(xp - 18) + 5} L${xp - 10},${topY(xp) - 26} Q${xp + 30},${topY(xp) - 30} ${xp + 46},${topY(xp + 46) - 4} L${xp + 46},${topY(xp + 46) + 5} Z" fill="${finTop}"/>`; break;
      case 'tiny': fins += tri(xp - 4, xp + 8, 8); break;
      case 'shark': fins += tri(xp + 6, xp + 28, 18) + tri(x1 - 30, x1 - 14, 10); break;
    }
    if (L.adipose) fins += `<ellipse cx="${x1 - 20}" cy="${topY(x1 - 20) - 1}" rx="5" ry="3" fill="${finTop}"/>`;
    if (L.finlets) for (let i = 0; i < 4; i++) {
      const x = x1 - 26 + i * 6;
      fins += `<path d="M${x},${topY(x) + 2} l3,-5 l2,5 Z M${x},${botY(x) - 2} l3,5 l2,-5 Z" fill="${fin}"/>`;
    }

    // --- Belly fins ---
    fins += `<path d="M${xp - 4},${botY(xp - 4) - 5} L${xp - 2},${botY(xp) + 12} L${xp + 14},${botY(xp + 14) - 5} Z" fill="${fin}"/>`;   // pelvic
    const analA = { long: [xp + 18, x1 - 18], verylong: [xp + 4, x1 - 6], double: [xp + 10, xp + 38], back: [x1 - 44, x1 - 16] }[L.anal] || [x1 - 40, x1 - 22];
    fins += `<path d="M${analA[0]},${botY(analA[0]) - 5} L${analA[0] + 6},${botY(analA[0]) + 11} L${analA[1]},${botY(analA[1]) + 4} L${analA[1]},${botY(analA[1]) - 5} Z" fill="${fin}"/>`;
    if (L.anal === 'double') fins += `<path d="M${xp + 44},${botY(xp + 44) - 5} L${xp + 48},${botY(xp + 48) + 9} L${x1 - 14},${botY(x1 - 14) + 3} L${x1 - 14},${botY(x1 - 14) - 4} Z" fill="${fin}"/>`;
    if (L.wings) fins += `<path d="M${x0 + 30},${cy} Q${x0 + 70},${cy + 46} ${x0 + 96},${cy + 26} Q${x0 + 70},${cy + 10} ${x0 + 34},${cy - 4} Z" fill="${fin}" opacity="${locked ? 1 : .9}"/>`;

    // --- Body ---
    const body = `M${x0},${cy} C${x0 + noseC},${cy - ht * .75} ${xp - 26},${cy - ht} ${xp},${cy - ht}
      C${xp + 34},${cy - ht} ${x1 - 22},${cy - pd * 1.6} ${x1},${cy - pd} L${x1},${cy + pd}
      C${x1 - 22},${cy + pd * 1.6} ${xp + 34},${cy + hb} ${xp},${cy + hb}
      C${xp - 26},${cy + hb} ${x0 + noseC},${cy + hb * .7} ${x0},${cy} Z`;
    // Fins get a thin dark edge when caught (looks less flat)
    if (!locked) fins = `<g stroke="rgba(0,0,0,.28)" stroke-width=".8" stroke-linejoin="round">${fins}</g>`;
    let svg = fins + `<path d="${body}" fill="${fill}"/>`;

    // Beak (garfish)
    if (L.nose === 'beak') svg += `<path d="M${x0 + 2},${cy - 2} L${x0 - 32},${cy} L${x0 + 2},${cy + 3} Z" fill="${fill}"/>`;

    if (locked) return svg;

    // --- Pattern (only on caught fish), kept inside the body ---
    svg += `<clipPath id="${uid}c"><path d="${body}"/></clipPath><g clip-path="url(#${uid}c)">${pattern(L, x0, x1, xp, cy, ht, uid)}
      <rect x="0" y="-12" width="200" height="124" fill="url(#${uid}sh)"/>
      <ellipse cx="${xp - 6}" cy="${cy - ht * .5}" rx="${(x1 - x0) * .3}" ry="${Math.max(ht * .26, 4)}" fill="url(#${uid}hl)"/>
    </g>
    <path d="${body}" fill="none" stroke="rgba(0,0,0,.32)" stroke-width="1.2"/>`;

    // --- Details: pectoral fin, gill, eye, mouth, whiskers ---
    if (!L.wings) svg += `<path d="M${x0 + 30},${cy + 4} Q${x0 + 44},${cy + 8} ${x0 + 46},${cy + 16} Q${x0 + 36},${cy + 14} ${x0 + 30},${cy + 8} Z" fill="${L.fin}" opacity=".85"/>`;
    if (shark) {
      for (let i = 0; i < 4; i++) svg += `<path d="M${x0 + 24 + i * 4},${cy - 5} l-1,9" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>`;
    } else {
      svg += `<path d="M${x0 + 24},${cy - ht * .55} Q${x0 + 32},${cy} ${x0 + 24},${cy + hb * .55}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.5"/>`;
    }
    const ex = x0 + (shark ? 14 : 12), ey = cy - ht * .3, er = L.eye || 3.6;
    svg += `<circle cx="${ex}" cy="${ey}" r="${er + 1.2}" fill="${L.eyeColor || '#e9e2c8'}"/><circle cx="${ex}" cy="${ey}" r="${er * .6}" fill="#111"/><circle cx="${ex - er * .25}" cy="${ey - er * .3}" r="${er * .2}" fill="#fff"/>`;
    svg += `<path d="M${x0 + 1},${cy + 2} q5,${L.lips ? 4 : 2} 9,1" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="${L.lips ? 2.6 : 1.2}" stroke-linecap="round"/>`;
    if (L.barbels) {
      const len = L.barbels === 'long' ? 34 : 9;
      svg += `<path d="M${x0 + 4},${cy + 3} q-4,${len * .4} ${-len * .4},${len * .6} M${x0 + 7},${cy + 4} q0,${len * .5} ${len * .2},${len * .7}" fill="none" stroke="${L.fin}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    if (L.chin) svg += `<path d="M${x0 + 8},${cy + hb * .4} l-1,7" stroke="${L.fin}" stroke-width="1.6" stroke-linecap="round"/>`;
    return svg;
  }

  // Spiky fin (zig-zag top)
  function spiny(xa, xb, topY, h, color) {
    const n = Math.max(4, Math.round((xb - xa) / 5));
    let d = `M${xa},${topY(xa) + 5}`;
    for (let i = 0; i <= n; i++) {
      const x = xa + (xb - xa) * i / n;
      const lift = h * (1 - Math.abs(i / n - .3) * .9);
      d += ` L${x},${topY(x) - lift}` + (i < n ? ` L${x + (xb - xa) / n / 2},${topY(x) - lift * .55}` : '');
    }
    return `<path d="${d} L${xb},${topY(xb) + 5} Z" fill="${color}"/>`;
  }

  // Markings on the body
  function pattern(L, x0, x1, xp, cy, ht, uid) {
    const dark = 'rgba(0,0,0,.32)';
    let s = '';
    const rnd = seedRandom(L.body + L.back);
    switch (L.pattern) {
      case 'scales':
        s += `<pattern id="${uid}s" width="7" height="6" patternUnits="userSpaceOnUse"><path d="M0,6 Q3.5,0 7,6" fill="none" stroke="rgba(0,0,0,${L.bold ? .3 : .16})" stroke-width="${L.bold ? 1.2 : .9}"/></pattern>
              <rect x="0" y="0" width="200" height="100" fill="url(#${uid}s)"/>`;
        break;
      case 'mirror':
        [[xp - 6, cy - ht * .6, 7], [xp + 10, cy - ht * .66, 6], [xp + 26, cy - ht * .5, 5], [xp + 44, cy - ht * .3, 5], [xp + 8, cy + 2, 8], [x1 - 30, cy - 2, 5]]
          .forEach(([x, y, r]) => { s += `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,240,190,.35)" stroke="rgba(0,0,0,.25)"/>`; });
        break;
      case 'stripes':
        for (let i = 0; i < 6; i++) {
          const x = xp - 22 + i * 15;
          s += `<path d="M${x},${cy - ht} q-4,${ht} 2,${ht * 1.5}" stroke="rgba(0,0,0,${L.faint ? .14 : .38})" stroke-width="${L.faint ? 5 : 7}" fill="none" stroke-linecap="round"/>`;
        }
        break;
      case 'blotch':
        for (let i = 0; i < 26; i++) s += `<ellipse cx="${x0 + 30 + rnd() * 105}" cy="${cy - ht * .8 + rnd() * ht * 1.5}" rx="${3 + rnd() * 2}" ry="${1.6 + rnd()}" fill="rgba(240,235,170,.55)"/>`;
        break;
      case 'mottled':
        for (let i = 0; i < 30; i++) s += `<circle cx="${x0 + 20 + rnd() * 120}" cy="${cy - ht + rnd() * ht * 1.8}" r="${2 + rnd() * 4}" fill="${rnd() > .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,220,.16)'}"/>`;
        break;
      case 'spots':
        for (let i = 0; i < 34; i++) s += `<circle cx="${x0 + 20 + rnd() * 125}" cy="${cy - ht + rnd() * ht * 1.4}" r="${.9 + rnd() * 1.4}" fill="${dark}"/>`;
        break;
      case 'trout':
        for (let i = 0; i < 22; i++) s += `<circle cx="${x0 + 26 + rnd() * 110}" cy="${cy - ht * .9 + rnd() * ht * 1.2}" r="${1.4 + rnd() * 1.4}" fill="rgba(30,20,10,.55)"/>`;
        for (let i = 0; i < 8; i++) s += `<circle cx="${x0 + 40 + rnd() * 90}" cy="${cy - 4 + rnd() * 10}" r="2" fill="#c8402d" stroke="rgba(255,255,255,.6)" stroke-width=".8"/>`;
        break;
      case 'rainbow':
        s += `<rect x="0" y="${cy - 6}" width="200" height="11" fill="rgba(222,92,130,.5)"/>`;
        for (let i = 0; i < 40; i++) s += `<circle cx="${x0 + 26 + rnd() * 125}" cy="${cy - ht + rnd() * ht * 1.6}" r="${.8 + rnd()}" fill="rgba(0,0,0,.45)"/>`;
        break;
      case 'fewspots':
        for (let i = 0; i < 10; i++) s += `<path d="M${x0 + 30 + rnd() * 90},${cy - ht * .9 + rnd() * ht * .8} l2,2 l-2,2 l-2,-2 Z" fill="rgba(0,0,0,.5)"/>`;
        break;
      case 'sidespots':
        for (let i = 0; i < 7; i++) s += `<ellipse cx="${x0 + 34 + i * 15}" cy="${cy}" rx="4" ry="3" fill="rgba(0,0,0,.3)"/>`;
        break;
      case 'wavy':
        for (let i = 0; i < 9; i++) {
          const x = x0 + 34 + i * 12;
          s += `<path d="M${x},${cy - ht} q6,${ht * .3} 0,${ht * .55} q-5,${ht * .25} 2,${ht * .45}" stroke="rgba(10,30,40,.75)" stroke-width="2.4" fill="none"/>`;
        }
        break;
      case 'codspots':
        for (let i = 0; i < 40; i++) s += `<circle cx="${x0 + 20 + rnd() * 125}" cy="${cy - ht + rnd() * ht * 1.3}" r="${1 + rnd() * 1.6}" fill="rgba(70,60,20,.45)"/>`;
        s += `<path d="M${x0 + 26},${cy - ht * .35} Q${xp},${cy - ht * .6} ${x1},${cy - 1}" stroke="rgba(255,255,240,.8)" stroke-width="1.5" fill="none"/>`;
        break;
      case 'lateral':
        s += L.curved
          ? `<path d="M${x0 + 26},${cy - ht * .4} Q${xp},${cy - ht * .65} ${xp + 30},${cy - 3} T${x1},${cy}" stroke="rgba(30,30,20,.5)" stroke-width="1.6" fill="none"/>`
          : `<path d="M${x0 + 26},${cy - ht * .35} Q${xp},${cy - ht * .5} ${x1},${cy}" stroke="${L.pale ? 'rgba(240,240,230,.75)' : 'rgba(30,40,50,.45)'}" stroke-width="1.6" fill="none"/>`;
        break;
      case 'pecspot':
        s += `<circle cx="${x0 + 34}" cy="${cy + 3}" r="3" fill="rgba(0,0,0,.55)"/>`;
        break;
      case 'hstripes':
        for (let i = 0; i < 5; i++) s += `<path d="M${x0 + 20},${cy - ht * .7 + i * 7} L${x1},${cy - ht * .25 + i * 3}" stroke="rgba(40,50,60,.3)" stroke-width="2"/>`;
        break;
    }
    return s;
  }

  // Flatfish (seen from above)
  function flatFish(L, fill, fin, locked, uid) {
    const sc = L.small ? .85 : 1;
    const rx = 66 * sc, ry = 32 * sc, cx = 92, cy = 50;
    let s = `<path d="M${cx + rx - 6},${cy - 7} L${cx + rx + 28},${cy - 20} Q${cx + rx + 22},${cy} ${cx + rx + 28},${cy + 20} L${cx + rx - 6},${cy + 7} Z" fill="${fin}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx + 8}" ry="${ry + 9}" fill="${fin}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
    if (locked) return s;
    const rnd = seedRandom(L.body);
    s += `<clipPath id="${uid}c"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath><g clip-path="url(#${uid}c)">`;
    if (L.pattern === 'orange') for (let i = 0; i < 16; i++) s += `<circle cx="${cx - rx + 22 + rnd() * rx * 1.6}" cy="${cy - ry + 6 + rnd() * ry * 1.7}" r="${2.6 + rnd() * 1.6}" fill="#e8742c"/>`;
    for (let i = 0; i < 50; i++) s += `<circle cx="${cx - rx + rnd() * rx * 2}" cy="${cy - ry + rnd() * ry * 2}" r="${.8 + rnd() * 1.3}" fill="${rnd() > .5 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,230,.18)'}"/>`;
    s += `<path d="M${cx - rx + 26},${cy} Q${cx},${cy - 4} ${cx + rx},${cy}" stroke="rgba(0,0,0,.25)" stroke-width="1.3" fill="none"/>
      <rect x="0" y="-12" width="200" height="124" fill="url(#${uid}sh)"/>
      <ellipse cx="${cx - 10}" cy="${cy - ry * .4}" rx="${rx * .6}" ry="${ry * .45}" fill="url(#${uid}hl)"/></g>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>`;
    s += `<circle cx="${cx - rx + 18}" cy="${cy - 9}" r="3.6" fill="#e9e2c8"/><circle cx="${cx - rx + 18}" cy="${cy - 9}" r="2" fill="#111"/>
          <circle cx="${cx - rx + 24}" cy="${cy - 2}" r="3.6" fill="#e9e2c8"/><circle cx="${cx - rx + 24}" cy="${cy - 2}" r="2" fill="#111"/>
          <path d="M${cx - rx + 6},${cy + 6} q4,3 8,0" stroke="rgba(0,0,0,.45)" stroke-width="1.4" fill="none"/>`;
    return s;
  }

  // Ray (seen from above)
  function rayFish(L, fill, fin, locked, uid) {
    const body = 'M18,50 Q60,10 104,8 Q118,30 150,50 Q118,70 104,92 Q60,90 18,50 Z';
    let s = `<path d="M146,48 L196,47 L196,53 L146,52 Z" fill="${fin}"/><path d="${body}" fill="${fill}"/>`;
    if (locked) return s;
    const rnd = seedRandom(L.body);
    s += `<clipPath id="${uid}c"><path d="${body}"/></clipPath><g clip-path="url(#${uid}c)">`;
    for (let i = 0; i < 46; i++) s += `<circle cx="${24 + rnd() * 120}" cy="${14 + rnd() * 72}" r="${1 + rnd() * 2}" fill="${rnd() > .4 ? 'rgba(0,0,0,.22)' : 'rgba(255,240,200,.4)'}"/>`;
    s += `<rect x="0" y="-12" width="200" height="124" fill="url(#${uid}sh)"/>
      <ellipse cx="80" cy="36" rx="40" ry="16" fill="url(#${uid}hl)"/></g>
      <path d="${body}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M${70 + i * 13},50 l2,-3 l2,3 Z" fill="#efe4c8"/>`;
    s += `<circle cx="48" cy="44" r="3" fill="#e9e2c8"/><circle cx="48" cy="44" r="1.6" fill="#111"/>
          <circle cx="48" cy="56" r="3" fill="#e9e2c8"/><circle cx="48" cy="56" r="1.6" fill="#111"/>`;
    return s;
  }

  // Eel (long and wiggly)
  function eelFish(L, fill, fin, locked, uid) {
    const w = L.big ? 15 : 11;
    const line = 'M24,52 C54,34 82,70 116,52 S166,38 184,49';
    let s = `<path d="${line}" stroke="${fin}" stroke-width="${w + 7}" fill="none" stroke-linecap="round"/>
             <path d="${line}" stroke="${fill}" stroke-width="${w}" fill="none" stroke-linecap="round"/>
             <ellipse cx="24" cy="51" rx="${w * .9}" ry="${w * .62}" fill="${fill}"/>`;
    if (locked) return s;
    s += `<path d="${line}" transform="translate(0,${-w * .25})" stroke="rgba(255,255,255,.22)" stroke-width="${w * .3}" fill="none" stroke-linecap="round"/>
          <path d="${line}" transform="translate(0,${w * .3})" stroke="rgba(0,0,0,.22)" stroke-width="${w * .25}" fill="none" stroke-linecap="round"/>
          <path d="M34,49 Q38,53 34,57" stroke="rgba(0,0,0,.3)" stroke-width="1.3" fill="none"/>
          <circle cx="20" cy="48" r="3" fill="#e9e2c8"/><circle cx="20" cy="48" r="1.7" fill="#111"/>
          <path d="M${14},53 q4,2 8,0" stroke="rgba(0,0,0,.45)" stroke-width="1.3" fill="none"/>`;
    return s;
  }

  // Same "random" numbers every time for the same fish (so markings don't jump around)
  function seedRandom(str) {
    let h = 2166136261;
    for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
  }

  return { SPECIES, GROUPS, match, drawFish };
})();
