// Change the name or motto here, then run `node scripts/check.mjs` to find the few places
// (page title, share text, README) that still hold the old name.
const BRAND = { name: 'Apni Khidki', motto: 'Pehle view, phir flat' };

// Every area of the site. lat and lng are the centre of its map; data files load only when the area is chosen.
// Girgaon and Grant Road sit side by side, so they share a folder. Each has its own 3D map.
const GG = 'areas/girgaon-grantroad';
const AREAS = {
  byculla: { name: 'Byculla', dir: 'areas/byculla', data: ['data.js'], lat: 18.9765, lng: 72.833, near: 1, start: 'baya', feat: ['seventh', 'aranya', 'ksa'], n: 28, pic: 'areas/byculla/images/places/skyline.jpg', say: 'Mill lands turning into towers, close to Rani Baug and three railway stations.' },
  girgaon: { name: 'Girgaon', dir: GG, data: ['shared.js', 'girgaon.js'], city: 'city-girgaon.js', street: 'street-girgaon.jpg', lat: 18.9537, lng: 72.8195, start: 'pres1', feat: ['krishvi', 'prestige', 'renaissance'], n: 39, pic: GG + '/images/places/girgaon.jpg', say: 'Old wadis and new towers beside Chowpatty and Marine Drive.' },
  grantroad: { name: 'Grant Road', dir: GG, data: ['shared.js', 'grantroad.js'], city: 'city-grantroad.js', street: 'street-grantroad.jpg', lat: 18.9625, lng: 72.8165, start: 'empire', feat: ['empire', 'odyssey', 'aplite'], n: 29, pic: GG + '/images/places/grantroad.jpg', say: 'Nana Chowk, Gamdevi and Lamington Road, between two railway stations.' },
  agripada: { name: 'Agripada', dir: 'areas/agripada', data: ['data.js'], lat: 18.9748, lng: 72.8252, start: 'burjqadri', feat: ['beaconhill', 'burjqadri', 'nathaniresidency'], n: 51, pic: 'areas/agripada/images/places/agripada.jpg', say: 'Close-set lanes between Mahalaxmi, Byculla and Mumbai Central, with new towers going up.' },
  mazgaon: { name: 'Mazgaon', dir: 'areas/mazgaon', data: ['data.js'], lat: 18.9697, lng: 72.8405, start: 'eiffel', feat: ['agahall', 'ajwaa', 'azara'], n: 68, pic: 'areas/mazgaon/images/places/mazgaon.jpg', say: 'Old lanes and new towers between Byculla and the docks, around a hill garden.' },
  dongri: { name: 'Dongri', dir: 'areas/dongri', data: ['data.js'], lat: 18.9587, lng: 72.836, start: 'fatimaheights', feat: ['fatimaheights', 'sauda', 'alfatema'], n: 35, pic: 'areas/dongri/images/places/dongri.jpg', say: 'Dense lanes between J J Hospital and Sandhurst Road, with slim towers rising out of them.' },
};
for (const k in AREAS) AREAS[k].id = k;

// Links look like #girgaon-projects. Older links without an area, such as #projects, open Byculla.
const whereTo = () => { let h = location.hash.slice(1); try { h = decodeURIComponent(h).replace('/', '-'); } catch {} const [a, ...r] = h.split('-'); return AREAS[a] ? [a, r.join('-') || 'projects'] : [h && h !== 'home' ? 'byculla' : '', h || 'home']; };
let AREA = AREAS.byculla;
if (typeof document !== 'undefined') {
  // after switching area the page reloads: pick up where the visitor was going
  try { const g = sessionStorage.getItem('apnikhidki-go'); sessionStorage.removeItem('apnikhidki-go'); if (g && location.hash !== g) location.hash = g; } catch {}
  let last = ''; try { last = localStorage.getItem('apnikhidki-area'); } catch {}
  AREA = AREAS[whereTo()[0] || last] || AREAS.byculla;
  try { localStorage.setItem('apnikhidki-area', AREA.id); } catch {}
  for (const f of ['js/common.js', ...AREA.data.map(f => `${AREA.dir}/${f}`), 'js/prices.js', 'js/app.js']) { const e = document.createElement('script'); e.src = f; e.async = false; document.head.append(e); }
}

// If someone opens the site in the middle of an update, their browser can mix an old page with new code
// and nothing works. When the pages don't start, reload once to get matching files.
self.addEventListener?.('load', () => {
  try {
    if (self.siteReady) sessionStorage.removeItem('apnikhidki-retry');
    else if (!sessionStorage.getItem('apnikhidki-retry')) { sessionStorage.setItem('apnikhidki-retry', '1'); setTimeout(() => location.reload(), 1500); }
  } catch {}
});

// Buildings you can walk inside. To remove one from the site, delete its line here and its folder in inside/
const INSIDE = {
  seventh: 'inside/seventh-avenue/index.html',
};
