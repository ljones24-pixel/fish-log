/* ============================================================
   Fish Log — Version 8 — fishdex.js   (NEW in Version 3)
   Your fish collection: a list of UK fish, each drawn by code.
   Fish you haven't caught show as dark silhouettes; catch one
   and it appears in colour (with your own photo, if you took one).
   Version 5: caught fish get soft shading (light on top, darker
   underneath) so they look rounder; the glow on mystery fish is in style.css.
   Version 6: about 117 UK fish, a rarity for each (Common → Mythic) and
   points for the score. You score each species once, so there's a maximum.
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
    { id: 'brown-trout', name: 'Brown trout', group: LAKE, aliases: ['trout', 'wild trout'],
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
    { id: 'gurnard', name: 'Red gurnard', group: SEA, aliases: ['gurnard'],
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


  /* ---------- Version 6: lots more fish ---------- */
  SPECIES.push(
    // ===== More lakes & rivers =====
    { id: 'grass-carp', name: 'Grass carp', group: LAKE, aliases: ['grassie', 'white amur'],
      fact: 'A long, torpedo-shaped carp that eats water plants. Fights very hard.',
      look: { h: .27, dorsal: 'single', tail: 'fork', pattern: 'scales', bold: true, back: '#3f4a32', body: '#8f9a6e', belly: '#e3e2c4', fin: '#5d6248' } },
    { id: 'leather-carp', name: 'Leather carp', group: LAKE, aliases: ['leather'],
      fact: 'A carp with almost no scales, so its skin looks smooth, like leather.',
      look: { h: .42, dorsal: 'long', tail: 'fork', barbels: true, back: '#3d3a24', body: '#8a7a45', belly: '#e1d3a0', fin: '#5e4a2e' } },
    { id: 'ghost-carp', name: 'Ghost carp', group: LAKE, aliases: ['ghostie', 'ghost koi'],
      fact: 'A pale, ghostly carp that seems to appear and vanish in the water.',
      look: { h: .40, dorsal: 'long', tail: 'fork', pattern: 'mirror', barbels: true, back: '#7d8185', body: '#c9ccc8', belly: '#f4f2ea', fin: '#9fa29e' } },
    { id: 'koi', name: 'Koi', group: LAKE, aliases: ['koi carp'],
      fact: 'A colourful pet carp from Japan, sometimes found in fishing lakes.',
      look: { h: .38, dorsal: 'long', tail: 'fork', pattern: 'mottled', barbels: true, back: '#d7491f', body: '#f08a3a', belly: '#fbf2e6', fin: '#f4b58a' } },
    { id: 'goldfish', name: 'Goldfish', group: LAKE, aliases: ['gold fish'],
      fact: 'Yes, the pet! Released goldfish can grow surprisingly big in lakes.',
      look: { h: .42, dorsal: 'long', tail: 'fork', pattern: 'scales', back: '#d46410', body: '#f3a12b', belly: '#fde0a2', fin: '#f08a1e' } },
    { id: 'golden-tench', name: 'Golden tench', group: LAKE, aliases: ['gold tench'],
      fact: 'A bright golden-orange tench. Beautiful and very rarely seen.',
      look: { h: .34, dorsal: 'round', tail: 'square', eyeColor: '#2a2a2a', back: '#d37a12', body: '#f2b136', belly: '#fde9b0', fin: '#e39a2a' } },
    { id: 'silver-bream', name: 'Silver bream', group: LAKE, aliases: ['white bream'],
      fact: 'Smaller and shinier than a common bream, with reddish fins.',
      look: { h: .46, peak: .45, dorsal: 'single', tail: 'deepfork', anal: 'long', pattern: 'scales', back: '#5d6870', body: '#c8d0d4', belly: '#f3f5f6', fin: '#b98679' } },
    { id: 'bullhead', name: 'Bullhead', group: LAKE, aliases: ['millers thumb', "miller's thumb"],
      fact: 'A small fish with a big flat head that hides under stones in streams.',
      look: { h: .22, peak: .2, nose: 'blunt', dorsal: 'two', tail: 'round', pattern: 'mottled', flatBelly: true, back: '#3e3a2a', body: '#7b7150', belly: '#cfc6a6', fin: '#5d5540' } },
    { id: 'stickleback', name: 'Stickleback', group: LAKE, aliases: ['three spined stickleback', 'tiddler'],
      fact: 'A tiny fish with spikes on its back. Males get bright red throats.',
      look: { h: .24, dorsal: 'spiny2', tail: 'square', back: '#3f5232', body: '#93a37a', belly: '#e3b9a3', fin: '#7f8e68' } },
    { id: 'stone-loach', name: 'Stone loach', group: LAKE, aliases: ['loach'],
      fact: 'A small, whiskery bottom-dweller that hides under stones in rivers.',
      look: { h: .17, flatBelly: true, dorsal: 'single', tail: 'square', barbels: true, pattern: 'mottled', back: '#5a4a30', body: '#a08e62', belly: '#e4dcc2', fin: '#86775a' } },
    { id: 'pumpkinseed', name: 'Pumpkinseed', group: LAKE, aliases: ['sunfish', 'pumpkinseed sunfish'],
      fact: 'A small, round, very colourful fish from America, found in a few lakes.',
      look: { h: .46, peak: .4, dorsal: 'spinylong', tail: 'square', pattern: 'mottled', back: '#4a6a3a', body: '#c79b3a', belly: '#f2a24a', fin: '#7c8a4a' } },
    { id: 'sturgeon', name: 'Sturgeon', group: LAKE, aliases: ['sterlet'],
      fact: 'An ancient-looking fish with bony plates, older than the dinosaurs as a family.',
      look: { h: .16, nose: 'beak', dorsal: 'back', tail: 'fork', anal: 'back', barbels: true, pattern: 'lateral', pale: true, back: '#4a5258', body: '#8d989e', belly: '#e1e5e6', fin: '#636d73' } },
    { id: 'arctic-charr', name: 'Arctic charr', group: LAKE, aliases: ['charr', 'char', 'arctic char'],
      fact: 'A cold-water relative of trout, living in a few deep lakes since the Ice Age.',
      look: { h: .25, dorsal: 'single', tail: 'fork', adipose: true, pattern: 'fewspots', back: '#3a4a52', body: '#9aa7a2', belly: '#e8582c', fin: '#d4573a' } },
    { id: 'brook-trout', name: 'Brook trout', group: LAKE, aliases: ['brookie', 'brook charr'],
      fact: 'A colourful trout from America with wiggly markings on its back.',
      look: { h: .26, dorsal: 'single', tail: 'square', adipose: true, pattern: 'trout', back: '#2f4a2a', body: '#7a8a4a', belly: '#e87a3a', fin: '#d9662f' } },
    { id: 'sea-trout', name: 'Sea trout', group: LAKE, aliases: ['sewin', 'peal', 'finnock'],
      fact: 'A brown trout that went to sea and came back big and silver.',
      look: { h: .26, dorsal: 'single', tail: 'square', adipose: true, pattern: 'fewspots', back: '#34485a', body: '#c3ccd3', belly: '#f6f7f9', fin: '#7d8894' } },
    { id: 'smelt', name: 'Smelt', group: LAKE, aliases: ['sparling'],
      fact: 'A small silvery fish that smells like cucumber! Lives in a few estuaries.',
      look: { h: .18, dorsal: 'single', tail: 'deepfork', adipose: true, back: '#5c7f7a', body: '#d4e0dc', belly: '#f6faf8', fin: '#b7c4c0' } },
    { id: 'twaite-shad', name: 'Twaite shad', group: LAKE, aliases: ['shad'],
      fact: 'A herring-like fish that swims up a few rivers each spring. Protected.',
      look: { h: .27, dorsal: 'single', tail: 'deepfork', pattern: 'sidespots', back: '#355a6a', body: '#c2d0d6', belly: '#f4f7f8', fin: '#9fb0b6' } },

    // ===== More sea & coast =====
    { id: 'ling', name: 'Ling', group: SEA, aliases: [],
      fact: 'A long, eel-like member of the cod family that lives on deep wrecks.',
      look: { h: .15, nose: 'blunt', dorsal: 'two', tail: 'round', anal: 'verylong', chin: true, pattern: 'mottled', back: '#4a4a30', body: '#8b8a62', belly: '#e2e0c8', fin: '#5d5c42' } },
    { id: 'haddock', name: 'Haddock', group: SEA, aliases: [],
      fact: 'A cod relative with a black thumbprint behind its head.',
      look: { h: .27, dorsal: 'triple', tail: 'fork', anal: 'double', chin: true, pattern: 'pecspot', back: '#4a4f55', body: '#a9b0b5', belly: '#eef0f1', fin: '#6a7076' } },
    { id: 'hake', name: 'Hake', group: SEA, aliases: [],
      fact: 'A long, silvery deep-water hunter with a mouth full of sharp teeth.',
      look: { h: .2, dorsal: 'two', tail: 'square', anal: 'long', eye: 4.5, back: '#4c5860', body: '#b4bec3', belly: '#eef1f2', fin: '#7d8a90' } },
    { id: 'tope', name: 'Tope', group: SEA, aliases: ['tope shark'],
      fact: 'A sleek shark that can grow to over 6 feet. Always released.',
      look: { shape: 'shark', h: .15, back: '#5a636a', body: '#97a1a7', belly: '#eef1f2', fin: '#6a747a' } },
    { id: 'bull-huss', name: 'Bull huss', group: SEA, aliases: ['huss', 'nursehound', 'greater spotted dogfish'],
      fact: 'A big spotted shark, like a dogfish but much larger, with bigger spots.',
      look: { shape: 'shark', h: .17, pattern: 'spots', back: '#6e5a3a', body: '#ad9466', belly: '#efe4cc', fin: '#86714c' } },
    { id: 'spurdog', name: 'Spurdog', group: SEA, aliases: ['spiny dogfish'],
      fact: 'A small grey shark with a sharp spine in front of each back fin.',
      look: { shape: 'shark', h: .14, pattern: 'fewspots', back: '#5d6770', body: '#9aa5ad', belly: '#eef1f3', fin: '#6d7880' } },
    { id: 'blue-shark', name: 'Blue shark', group: SEA, aliases: ['blue'],
      fact: 'A beautiful deep-blue ocean shark caught far out at sea, then released.',
      look: { shape: 'shark', h: .13, back: '#1f4f9a', body: '#4f86d1', belly: '#eef3fa', fin: '#2d5ea8' } },
    { id: 'porbeagle', name: 'Porbeagle', group: SEA, aliases: ['porbeagle shark'],
      fact: 'A powerful, chunky shark. A once-in-a-lifetime catch for most anglers.',
      look: { shape: 'shark', h: .2, back: '#3a4652', body: '#7f8c98', belly: '#f0f2f4', fin: '#4c5864' } },
    { id: 'thresher', name: 'Thresher shark', group: SEA, aliases: ['thresher'],
      fact: 'A shark with a huge whip-like tail it uses to stun fish.',
      look: { shape: 'shark', h: .16, back: '#5a4a6a', body: '#9488a6', belly: '#f0eef4', fin: '#6c5c82' } },
    { id: 'bluefin-tuna', name: 'Bluefin tuna', group: SEA, aliases: ['tuna', 'bluefin'],
      fact: 'A giant, super-fast ocean fish. In the UK only licensed boats may catch and release them.',
      look: { h: .27, peak: .4, dorsal: 'spiny2', tail: 'deepfork', finlets: true, back: '#13284a', body: '#5b6f8e', belly: '#e9eef4', fin: '#c9a032' } },
    { id: 'turbot', name: 'Turbot', group: SEA, aliases: [],
      fact: 'A big, round flatfish with bumpy skin. One of the tastiest fish in the sea.',
      look: { shape: 'flat', pattern: 'speckle', back: '#5a4e3a', body: '#8c7e60', fin: '#6e6248' } },
    { id: 'brill', name: 'Brill', group: SEA, aliases: [],
      fact: 'A flatfish like a turbot, but smoother and a little more oval.',
      look: { shape: 'flat', pattern: 'speckle', back: '#6a5c44', body: '#9a8a68', fin: '#7c6e52' } },
    { id: 'dover-sole', name: 'Dover sole', group: SEA, aliases: ['sole'],
      fact: 'A long, oval flatfish that feeds at night on the sandy seabed.',
      look: { shape: 'flat', small: true, pattern: 'speckle', back: '#5a4632', body: '#86705a', fin: '#6a5642' } },
    { id: 'lemon-sole', name: 'Lemon sole', group: SEA, aliases: [],
      fact: 'A smooth, yellowish-brown flatfish with marbled markings.',
      look: { shape: 'flat', small: true, pattern: 'speckle', back: '#8a7448', body: '#c2a870', fin: '#a08a5a' } },
    { id: 'scad', name: 'Scad', group: SEA, aliases: ['horse mackerel'],
      fact: 'A mackerel-like fish with a row of bony plates along its side.',
      look: { h: .22, dorsal: 'spiny2', tail: 'deepfork', pattern: 'lateral', curved: true, eye: 4.5, back: '#3d5a62', body: '#a8bcc0', belly: '#eef3f4', fin: '#7d9296' } },
    { id: 'weever', name: 'Lesser weever', group: SEA, aliases: ['weever', 'weever fish'],
      fact: 'A small fish that hides in sand. Its black back fin has venomous spines, so handle with great care!',
      look: { h: .2, nose: 'steep', dorsal: 'spiny2', tail: 'square', eye: 3, back: '#7a6a4a', body: '#c4b48a', belly: '#efe8d6', fin: '#1d1d1d', finTop: '#141414' } },
    { id: 'gilthead', name: 'Gilthead bream', group: SEA, aliases: ['gilthead', 'gilthead sea bream'],
      fact: 'A silvery sea bream with a gold band between its eyes.',
      look: { h: .42, peak: .4, nose: 'steep', dorsal: 'spinylong', tail: 'fork', back: '#5a6670', body: '#c4ccd2', belly: '#f2f4f6', fin: '#7d8890' } },
    { id: 'red-mullet', name: 'Red mullet', group: SEA, aliases: ['striped red mullet'],
      fact: 'A pinky-red fish with two long chin whiskers to feel for food in the sand.',
      look: { h: .25, nose: 'steep', dorsal: 'two', tail: 'fork', chin: true, barbels: true, pattern: 'hstripes', back: '#b3402e', body: '#e07a5f', belly: '#f6ddd2', fin: '#d4917a' } },
    { id: 'golden-grey-mullet', name: 'Golden grey mullet', group: SEA, aliases: ['golden mullet'],
      fact: 'A mullet with a gold patch on its cheek. Often found in shallow bays.',
      look: { h: .25, nose: 'blunt', dorsal: 'two', tail: 'fork', pattern: 'hstripes', back: '#4a5458', body: '#b0b8b6', belly: '#f0f1ea', fin: '#c9a54a' } },
    { id: 'thin-lipped-mullet', name: 'Thin-lipped mullet', group: SEA, aliases: ['thinlipped mullet', 'thin lip'],
      fact: 'A mullet that swims up estuaries and even into rivers.',
      look: { h: .25, nose: 'blunt', dorsal: 'two', tail: 'fork', pattern: 'hstripes', back: '#47525a', body: '#adb6bc', belly: '#eff2f3', fin: '#76828a' } },
    { id: 'john-dory', name: 'John Dory', group: SEA, aliases: ['dory', 'st peters fish'],
      fact: 'A very thin, strange-looking fish with a big black "eye" spot on its side.',
      look: { h: .5, peak: .42, nose: 'steep', dorsal: 'spinylong', tail: 'round', pattern: 'pecspot', back: '#7a7048', body: '#c4b77e', belly: '#efe8c8', fin: '#8f845a' } },
    { id: 'corkwing', name: 'Corkwing wrasse', group: SEA, aliases: ['corkwing'],
      fact: 'A small, colourful wrasse with a dark spot near its tail.',
      look: { h: .32, nose: 'blunt', lips: true, dorsal: 'spinylong', tail: 'round', pattern: 'mottled', back: '#3d5a2e', body: '#86a04f', belly: '#e1d08a', fin: '#5e7a3a' } },
    { id: 'cuckoo-wrasse', name: 'Cuckoo wrasse', group: SEA, aliases: ['cuckoo'],
      fact: 'The males are bright blue and orange. One of the most colourful UK fish.',
      look: { h: .3, nose: 'blunt', lips: true, dorsal: 'spinylong', tail: 'round', pattern: 'hstripes', back: '#2a5aa8', body: '#e8873a', belly: '#f6d8b0', fin: '#3a6ab8' } },
    { id: 'goldsinny', name: 'Goldsinny wrasse', group: SEA, aliases: ['goldsinny'],
      fact: 'A small golden wrasse with a black spot at the start of its tail.',
      look: { h: .3, nose: 'blunt', lips: true, dorsal: 'spinylong', tail: 'round', back: '#a8682a', body: '#e0a45a', belly: '#f5e0b8', fin: '#c58a44' } },
    { id: 'tompot', name: 'Tompot blenny', group: SEA, aliases: ['tompot', 'blenny'],
      fact: 'A cheeky little rockpool fish with frilly tentacles above its eyes.',
      look: { h: .24, peak: .2, nose: 'steep', dorsal: 'spinylong', tail: 'round', pattern: 'stripes', back: '#6a4a2a', body: '#b0824a', belly: '#e8d2a8', fin: '#9a6e3a' } },
    { id: 'shanny', name: 'Shanny', group: SEA, aliases: ['common blenny'],
      fact: 'A small, slimy rockpool fish that can survive out of water for hours.',
      look: { h: .22, peak: .2, nose: 'steep', dorsal: 'long', tail: 'round', pattern: 'mottled', back: '#4a4a2e', body: '#8f8a5a', belly: '#d8d2b0', fin: '#6e6a48' } },
    { id: 'rockling', name: 'Three-bearded rockling', group: SEA, aliases: ['rockling'],
      fact: 'A long, slippery fish with three whiskers. Often caught at night off rocks.',
      look: { h: .16, nose: 'blunt', dorsal: 'two', tail: 'round', anal: 'verylong', barbels: true, chin: true, pattern: 'mottled', back: '#7a4a2a', body: '#c08a5a', belly: '#f0dcc4', fin: '#9a6a42' } },
    { id: 'poor-cod', name: 'Poor cod', group: SEA, aliases: [],
      fact: "A tiny cod relative that's often the first bite of the day off piers.",
      look: { h: .27, dorsal: 'triple', tail: 'square', anal: 'double', chin: true, back: '#6a5a3a', body: '#b8a47a', belly: '#efe6d2', fin: '#8a7a56' } },
    { id: 'sandeel', name: 'Sand eel', group: SEA, aliases: ['sandeel', 'launce'],
      fact: 'A thin silver fish that buries itself in sand. Bass and mackerel love them.',
      look: { h: .1, dorsal: 'long', tail: 'fork', anal: 'long', back: '#3a7a72', body: '#bcd8d2', belly: '#f6fbfa', fin: '#a2c0ba' } },
    { id: 'herring', name: 'Herring', group: SEA, aliases: [],
      fact: 'A shiny silver shoaling fish. Once the most important fish in Britain.',
      look: { h: .22, dorsal: 'single', tail: 'deepfork', back: '#2f5a74', body: '#bccdd8', belly: '#f6f9fb', fin: '#9fb4c0' } },
    { id: 'blonde-ray', name: 'Blonde ray', group: SEA, aliases: ['blonde'],
      fact: 'A big, light-brown ray covered in small dark spots, right to the edges.',
      look: { shape: 'ray', back: '#9a7a4a', body: '#c9a874', fin: '#ae8e5c' } },
    { id: 'small-eyed-ray', name: 'Small-eyed ray', group: SEA, aliases: ['smalleyed ray', 'painted ray'],
      fact: 'A grey-brown ray with pale wiggly lines and, yes, small eyes.',
      look: { shape: 'ray', back: '#6a6656', body: '#a19c86', fin: '#7e7a68' } },
    { id: 'spotted-ray', name: 'Spotted ray', group: SEA, aliases: ['homelyn ray', 'homelyn'],
      fact: 'A smaller ray with dark spots that stop before the edges of its wings.',
      look: { shape: 'ray', back: '#7a6040', body: '#b09468', fin: '#8e7450' } },
    { id: 'undulate-ray', name: 'Undulate ray', group: SEA, aliases: ['undulate'],
      fact: 'Possibly the most beautiful UK ray, with wavy dark lines and white dots.',
      look: { shape: 'ray', back: '#6a5232', body: '#a8865a', fin: '#806440' } },
    { id: 'stingray', name: 'Stingray', group: SEA, aliases: ['common stingray', 'sting ray'],
      fact: 'A smooth ray with a venomous spine on its tail. Handle with great care!',
      look: { shape: 'ray', back: '#5a5248', body: '#948a7a', fin: '#6e665a' } },
    { id: 'tub-gurnard', name: 'Tub gurnard', group: SEA, aliases: ['tub'],
      fact: 'The biggest gurnard, with stunning blue-edged "wings".',
      look: { h: .27, peak: .25, nose: 'steep', dorsal: 'spiny2', tail: 'fork', wings: true, back: '#b04a2a', body: '#e08452', belly: '#f6dcc6', fin: '#3d7ab8' } },
    { id: 'grey-gurnard', name: 'Grey gurnard', group: SEA, aliases: ['grey'],
      fact: 'The most common gurnard, grey-brown with little pale spots.',
      look: { h: .25, peak: .25, nose: 'steep', dorsal: 'spiny2', tail: 'fork', wings: true, pattern: 'spots', back: '#5a5650', body: '#9c968a', belly: '#e8e4dc', fin: '#7a756c' } },
    { id: 'anglerfish', name: 'Anglerfish', group: SEA, aliases: ['monkfish', 'angler fish', 'monk'],
      fact: 'A huge-mouthed fish that waves a little "fishing rod" on its head to lure prey.',
      look: { h: .3, peak: .2, nose: 'blunt', lips: true, dorsal: 'tiny', tail: 'round', pattern: 'mottled', eye: 3, back: '#4a3e2e', body: '#8a7656', belly: '#d8ccb0', fin: '#5e4e38' } },
    { id: 'sea-scorpion', name: 'Sea scorpion', group: SEA, aliases: ['bullrout', 'longspined sea scorpion'],
      fact: 'A spiny, big-headed little rockpool fish. Looks scary, but is harmless.',
      look: { h: .24, peak: .2, nose: 'steep', dorsal: 'spiny2', tail: 'round', pattern: 'mottled', back: '#5a3a2a', body: '#a0704a', belly: '#e0c8a8', fin: '#7a5236' } },
    { id: 'dragonet', name: 'Dragonet', group: SEA, aliases: ['common dragonet'],
      fact: 'The males have a tall, sail-like fin and bright blue and yellow colours.',
      look: { h: .17, flatBelly: true, dorsal: 'sail', tail: 'round', pattern: 'mottled', back: '#7a6a3a', body: '#c0ac6a', belly: '#efe6c8', fin: '#4a7ab8' } },
    { id: 'triggerfish', name: 'Triggerfish', group: SEA, aliases: ['trigger fish', 'grey triggerfish'],
      fact: 'A tough, deep-bodied fish with a "trigger" spine and teeth that crunch crabs.',
      look: { h: .44, peak: .45, nose: 'steep', dorsal: 'two', tail: 'square', anal: 'long', back: '#5a5a4a', body: '#9a9884', belly: '#e0ddd0', fin: '#6e6c5c' } },
    { id: 'common-skate', name: 'Common skate', group: SEA, aliases: ['skate', 'flapper skate', 'blue skate'],
      fact: 'A giant ray that can weigh more than a person. Protected, so always released.',
      look: { shape: 'ray', back: '#4a5058', body: '#7d858e', fin: '#5d646c' } },
    { id: 'sand-smelt', name: 'Sand smelt', group: SEA, aliases: ['sandsmelt', 'atherine'],
      fact: 'A small, see-through silvery fish with a bright stripe. Shoals in harbours.',
      look: { h: .17, dorsal: 'two', tail: 'deepfork', pattern: 'lateral', pale: true, back: '#5e8a86', body: '#cfe0dc', belly: '#f7fbfa', fin: '#b2c6c2' } },
    { id: 'rock-goby', name: 'Rock goby', group: SEA, aliases: ['goby', 'black goby'],
      fact: 'A little rockpool fish with a sucker under its belly to grip rocks.',
      look: { h: .2, peak: .25, nose: 'blunt', dorsal: 'two', tail: 'round', pattern: 'mottled', back: '#3a3428', body: '#6e6450', belly: '#c4baa2', fin: '#524a3a' } },
    { id: 'butterfish', name: 'Butterfish', group: SEA, aliases: ['gunnel'],
      fact: 'A slippery, eel-like rockpool fish with a row of black spots along its back.',
      look: { h: .13, dorsal: 'long', tail: 'round', anal: 'verylong', pattern: 'sidespots', back: '#8a5a2a', body: '#c08a4a', belly: '#ecd2a8', fin: '#a2723a' } },
    { id: 'lumpsucker', name: 'Lumpsucker', group: SEA, aliases: ['lumpfish'],
      fact: 'A round, lumpy fish that sticks itself to rocks with a sucker.',
      look: { h: .42, peak: .4, nose: 'blunt', dorsal: 'round', tail: 'round', pattern: 'spots', back: '#4a5a3a', body: '#8a9a62', belly: '#e0c890', fin: '#64744a' } },
    { id: 'pipefish', name: 'Pipefish', group: SEA, aliases: ['greater pipefish'],
      fact: "A thin relative of the seahorse. The dads carry the eggs!",
      look: { shape: 'eel', back: '#5a4a2a', body: '#9a8250', belly: '#d8c89a', fin: '#7a6a40' } },
    { id: 'torsk', name: 'Torsk', group: SEA, aliases: ['tusk', 'cusk'],
      fact: 'A deep-water cod relative with one long back fin, mostly caught off Scotland.',
      look: { h: .22, nose: 'blunt', dorsal: 'long', tail: 'round', anal: 'long', chin: true, back: '#6a4a2a', body: '#a8804e', belly: '#ecd8b8', fin: '#3e2e1e' } },
    { id: 'megrim', name: 'Megrim', group: SEA, aliases: [],
      fact: 'A see-through-ish, sandy flatfish with big eyes, from deeper water.',
      look: { shape: 'flat', small: true, pattern: 'speckle', back: '#9a8a62', body: '#cfc09a', fin: '#b0a07a' } },
    { id: 'topknot', name: 'Topknot', group: SEA, aliases: [],
      fact: 'A small flatfish that clings to rocks upside down. Rarely caught.',
      look: { shape: 'flat', small: true, pattern: 'speckle', back: '#4a3a2a', body: '#7e6a4e', fin: '#5e4c38' } },
    { id: 'cuckoo-ray', name: 'Cuckoo ray', group: SEA, aliases: [],
      fact: 'A small ray with a big "eye" spot on each wing.',
      look: { shape: 'ray', back: '#9a7e52', body: '#c9ae7e', fin: '#ae9262' } },
    { id: 'electric-ray', name: 'Electric ray', group: SEA, aliases: ['torpedo ray', 'marbled electric ray'],
      fact: 'A round ray that can give a real electric shock. Do not touch!',
      look: { shape: 'ray', back: '#5a3e2e', body: '#8e6a52', fin: '#6e4e3a' } },
    { id: 'angel-shark', name: 'Angel shark', group: SEA, aliases: ['angelshark', 'monkfish shark'],
      fact: 'A flat, ray-like shark that is critically endangered. Must be released at once.',
      look: { shape: 'ray', back: '#7a6a50', body: '#b0a080', fin: '#8e7e62' } },
    { id: 'mako', name: 'Mako shark', group: SEA, aliases: ['mako', 'shortfin mako'],
      fact: 'The fastest shark in the sea, famous for huge leaps. Extremely rare in UK waters.',
      look: { shape: 'shark', h: .17, back: '#1f3a6a', body: '#4f6f9e', belly: '#f0f3f8', fin: '#2a4878' } }
  );

  /* ---------- Rarity + points (Version 6) ----------
     You get a species' points the FIRST time you catch it, so there's a maximum score. */
  const RARITIES = [
    { name: 'Common',    points: 10,   color: '#b8c2c4', text: 'Everyone starts somewhere.' },
    { name: 'Uncommon',  points: 25,   color: '#6fd09b', text: 'A nice one to see.' },
    { name: 'Rare',      points: 50,   color: '#4fa8f0', text: 'Not one you catch every day.' },
    { name: 'Epic',      points: 100,  color: '#b47cff', text: 'Get the camera out.' },
    { name: 'Legendary', points: 250,  color: '#ffab3d', text: "They'll talk about this one at the club." },
    { name: 'Exotic',    points: 500,  color: '#ff5f8f', text: 'Hardly anyone ever catches one of these.' },
    { name: 'Mythic',    points: 1000, color: '#fff27a', text: 'Did that really just happen?' }
  ];
  const RARITY_OF = {
    // Lakes & rivers
    roach: 'Common', perch: 'Common', 'common-carp': 'Common', 'mirror-carp': 'Common', bream: 'Common',
    rudd: 'Common', gudgeon: 'Common', minnow: 'Common', bleak: 'Common', stickleback: 'Common',
    tench: 'Uncommon', chub: 'Uncommon', pike: 'Uncommon', 'crucian-carp': 'Uncommon', 'brown-trout': 'Uncommon',
    'rainbow-trout': 'Uncommon', ide: 'Uncommon', ruffe: 'Uncommon', dace: 'Uncommon', 'leather-carp': 'Uncommon',
    'ghost-carp': 'Uncommon', goldfish: 'Uncommon', 'grass-carp': 'Uncommon', bullhead: 'Uncommon', 'stone-loach': 'Uncommon',
    barbel: 'Rare', zander: 'Rare', eel: 'Rare', grayling: 'Rare', 'silver-bream': 'Rare', koi: 'Rare', pumpkinseed: 'Rare',
    'golden-tench': 'Epic', 'sea-trout': 'Epic', catfish: 'Epic', 'brook-trout': 'Epic', smelt: 'Epic',
    salmon: 'Legendary', 'arctic-charr': 'Legendary', 'twaite-shad': 'Legendary',
    sturgeon: 'Exotic',
    // Sea & coast
    mackerel: 'Common', dab: 'Common', whiting: 'Common', pouting: 'Common', dogfish: 'Common', 'poor-cod': 'Common',
    shanny: 'Common', sandeel: 'Common', scad: 'Common', flounder: 'Common',
    bass: 'Uncommon', pollock: 'Uncommon', coalfish: 'Uncommon', plaice: 'Uncommon', garfish: 'Uncommon', wrasse: 'Uncommon',
    corkwing: 'Uncommon', thornback: 'Uncommon', rockling: 'Uncommon', herring: 'Uncommon', weever: 'Uncommon',
    goldsinny: 'Uncommon', 'sea-scorpion': 'Uncommon', dragonet: 'Uncommon', 'grey-gurnard': 'Uncommon', tompot: 'Uncommon',
    cod: 'Rare', smoothhound: 'Rare', 'black-bream': 'Rare', mullet: 'Rare', 'golden-grey-mullet': 'Rare',
    'thin-lipped-mullet': 'Rare', gurnard: 'Rare', 'tub-gurnard': 'Rare', conger: 'Rare', 'bull-huss': 'Rare',
    spurdog: 'Rare', ling: 'Rare', haddock: 'Rare', 'small-eyed-ray': 'Rare', 'spotted-ray': 'Rare', 'blonde-ray': 'Rare',
    'cuckoo-wrasse': 'Rare', 'lemon-sole': 'Rare', 'dover-sole': 'Rare', gilthead: 'Rare', 'red-mullet': 'Rare',
    tope: 'Epic', turbot: 'Epic', brill: 'Epic', 'undulate-ray': 'Epic', stingray: 'Epic', triggerfish: 'Epic',
    'john-dory': 'Epic', hake: 'Epic', anglerfish: 'Epic',
    'blue-shark': 'Legendary',
    porbeagle: 'Exotic', thresher: 'Exotic', 'common-skate': 'Exotic',
    'bluefin-tuna': 'Mythic',
    'sand-smelt': 'Common', 'rock-goby': 'Common', butterfish: 'Uncommon', pipefish: 'Uncommon',
    lumpsucker: 'Rare', megrim: 'Rare', torsk: 'Epic', topknot: 'Epic', 'cuckoo-ray': 'Epic',
    'electric-ray': 'Legendary', 'angel-shark': 'Mythic', mako: 'Mythic'   // angel shark → Mythic in Version 7
  };
  SPECIES.forEach(sp => {
    sp.rarity = RARITIES.find(r => r.name === (RARITY_OF[sp.id] || 'Common'));
  });
  const MAX_SCORE = SPECIES.reduce((s, sp) => s + sp.rarity.points, 0);

  /* ---------- Latin (scientific) names (Version 8) ---------- */
  const LATIN = {
    'common-carp': 'Cyprinus carpio',
    'mirror-carp': 'Cyprinus carpio (mirror)',
    'crucian-carp': 'Carassius carassius',
    'roach': 'Rutilus rutilus',
    'rudd': 'Scardinius erythrophthalmus',
    'bream': 'Abramis brama',
    'tench': 'Tinca tinca',
    'perch': 'Perca fluviatilis',
    'pike': 'Esox lucius',
    'zander': 'Sander lucioperca',
    'chub': 'Squalius cephalus',
    'barbel': 'Barbus barbus',
    'dace': 'Leuciscus leuciscus',
    'gudgeon': 'Gobio gobio',
    'bleak': 'Alburnus alburnus',
    'ruffe': 'Gymnocephalus cernua',
    'brown-trout': 'Salmo trutta',
    'rainbow-trout': 'Oncorhynchus mykiss',
    'grayling': 'Thymallus thymallus',
    'salmon': 'Salmo salar',
    'eel': 'Anguilla anguilla',
    'catfish': 'Silurus glanis',
    'ide': 'Leuciscus idus',
    'minnow': 'Phoxinus phoxinus',
    'grass-carp': 'Ctenopharyngodon idella',
    'leather-carp': 'Cyprinus carpio (leather)',
    'ghost-carp': 'Cyprinus carpio (ghost)',
    'koi': 'Cyprinus carpio (koi)',
    'goldfish': 'Carassius auratus',
    'golden-tench': 'Tinca tinca (golden)',
    'silver-bream': 'Blicca bjoerkna',
    'bullhead': 'Cottus gobio',
    'stickleback': 'Gasterosteus aculeatus',
    'stone-loach': 'Barbatula barbatula',
    'pumpkinseed': 'Lepomis gibbosus',
    'sturgeon': 'Acipenser spp.',
    'arctic-charr': 'Salvelinus alpinus',
    'brook-trout': 'Salvelinus fontinalis',
    'sea-trout': 'Salmo trutta (sea-run)',
    'smelt': 'Osmerus eperlanus',
    'twaite-shad': 'Alosa fallax',
    'mackerel': 'Scomber scombrus',
    'bass': 'Dicentrarchus labrax',
    'cod': 'Gadus morhua',
    'pollock': 'Pollachius pollachius',
    'coalfish': 'Pollachius virens',
    'whiting': 'Merlangius merlangus',
    'pouting': 'Trisopterus luscus',
    'wrasse': 'Labrus bergylta',
    'black-bream': 'Spondyliosoma cantharus',
    'mullet': 'Chelon labrosus',
    'garfish': 'Belone belone',
    'gurnard': 'Chelidonichthys cuculus',
    'flounder': 'Platichthys flesus',
    'plaice': 'Pleuronectes platessa',
    'dab': 'Limanda limanda',
    'dogfish': 'Scyliorhinus canicula',
    'smoothhound': 'Mustelus asterias',
    'thornback': 'Raja clavata',
    'conger': 'Conger conger',
    'ling': 'Molva molva',
    'haddock': 'Melanogrammus aeglefinus',
    'hake': 'Merluccius merluccius',
    'tope': 'Galeorhinus galeus',
    'bull-huss': 'Scyliorhinus stellaris',
    'spurdog': 'Squalus acanthias',
    'blue-shark': 'Prionace glauca',
    'porbeagle': 'Lamna nasus',
    'thresher': 'Alopias vulpinus',
    'bluefin-tuna': 'Thunnus thynnus',
    'turbot': 'Scophthalmus maximus',
    'brill': 'Scophthalmus rhombus',
    'dover-sole': 'Solea solea',
    'lemon-sole': 'Microstomus kitt',
    'scad': 'Trachurus trachurus',
    'weever': 'Echiichthys vipera',
    'gilthead': 'Sparus aurata',
    'red-mullet': 'Mullus surmuletus',
    'golden-grey-mullet': 'Chelon auratus',
    'thin-lipped-mullet': 'Chelon ramada',
    'john-dory': 'Zeus faber',
    'corkwing': 'Symphodus melops',
    'cuckoo-wrasse': 'Labrus mixtus',
    'goldsinny': 'Ctenolabrus rupestris',
    'tompot': 'Parablennius gattorugine',
    'shanny': 'Lipophrys pholis',
    'rockling': 'Gaidropsarus vulgaris',
    'poor-cod': 'Trisopterus minutus',
    'sandeel': 'Hyperoplus lanceolatus',
    'herring': 'Clupea harengus',
    'blonde-ray': 'Raja brachyura',
    'small-eyed-ray': 'Raja microocellata',
    'spotted-ray': 'Raja montagui',
    'undulate-ray': 'Raja undulata',
    'stingray': 'Dasyatis pastinaca',
    'tub-gurnard': 'Chelidonichthys lucerna',
    'grey-gurnard': 'Eutrigla gurnardus',
    'anglerfish': 'Lophius piscatorius',
    'sea-scorpion': 'Taurulus bubalis',
    'dragonet': 'Callionymus lyra',
    'triggerfish': 'Balistes capriscus',
    'common-skate': 'Dipturus spp.',
    'sand-smelt': 'Atherina presbyter',
    'rock-goby': 'Gobius paganellus',
    'butterfish': 'Pholis gunnellus',
    'lumpsucker': 'Cyclopterus lumpus',
    'pipefish': 'Syngnathus acus',
    'torsk': 'Brosme brosme',
    'megrim': 'Lepidorhombus whiffiagonis',
    'topknot': 'Zeugopterus punctatus',
    'cuckoo-ray': 'Leucoraja naevus',
    'electric-ray': 'Torpedo marmorata',
    'angel-shark': 'Squatina squatina',
    'mako': 'Isurus oxyrinchus'
  };
  SPECIES.forEach(sp => { sp.latin = LATIN[sp.id] || ''; });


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
    plaice: 1.25, dab: 1.2, dogfish: .45, smoothhound: .5, thornback: .9, conger: .45,
    // Version 6 fish
    'grass-carp': 1.3, 'leather-carp': 2.1, 'ghost-carp': 2.0, koi: 1.9, goldfish: 1.9, 'golden-tench': 1.9,
    'silver-bream': 1.5, bullhead: 1.3, stickleback: 1.1, 'stone-loach': .8, pumpkinseed: 2.0, sturgeon: .6,
    'arctic-charr': 1.0, 'brook-trout': 1.2, 'sea-trout': 1.1, smelt: .6, 'twaite-shad': 1.0,
    ling: .5, haddock: 1.0, hake: .7, tope: .45, 'bull-huss': .55, spurdog: .4, 'blue-shark': .4, porbeagle: .9,
    thresher: .5, 'bluefin-tuna': 1.9, turbot: 2.2, brill: 1.6, 'dover-sole': .9, 'lemon-sole': 1.0, scad: .85,
    weever: .8, gilthead: 1.8, 'red-mullet': 1.2, 'golden-grey-mullet': 1.1, 'thin-lipped-mullet': 1.1,
    'john-dory': 1.6, corkwing: 1.5, 'cuckoo-wrasse': 1.3, goldsinny: 1.4, tompot: 1.0, shanny: .9, rockling: .6,
    'poor-cod': .9, sandeel: .3, herring: .85, 'blonde-ray': 1.0, 'small-eyed-ray': .9, 'spotted-ray': .9,
    'undulate-ray': .9, stingray: 1.2, 'tub-gurnard': 1.0, 'grey-gurnard': .9, anglerfish: 1.8,
    'sea-scorpion': 1.2, dragonet: .7, triggerfish: 2.0, 'common-skate': 1.0,
    'sand-smelt': .6, 'rock-goby': 1.2, butterfish: .3, lumpsucker: 2.6, pipefish: .05, torsk: 1.0,
    megrim: .9, topknot: 1.4, 'cuckoo-ray': .9, 'electric-ray': 1.6, 'angel-shark': .8, mako: .7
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

  return { SPECIES, GROUPS, RARITIES, MAX_SCORE, match, drawFish };
})();
