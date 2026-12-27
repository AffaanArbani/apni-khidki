// Change the name or motto here, then run `node scripts/check.mjs` to find the few places
// (page title, share text, README) that still hold the old name.
const BRAND = { name: 'Apni Khidki', motto: 'Pehle view, phir flat' };

// The area this site shows. lat and lng are the centre of its map; everything in dir belongs to it.
const AREAS = { byculla: { name: 'Byculla', dir: 'areas/byculla', lat: 18.9765, lng: 72.833 } };
const AREA = AREAS.byculla;

// If someone opens the site in the middle of an update, their browser can mix an old page with new code
// and nothing works. When the pages don't start, reload once to get matching files.
self.addEventListener?.('load', () => {
  try {
    if (self.siteReady) sessionStorage.removeItem('apnikhidki-retry');
    else if (!sessionStorage.getItem('apnikhidki-retry')) { sessionStorage.setItem('apnikhidki-retry', '1'); setTimeout(() => location.reload(), 1500); }
  } catch {}
});
