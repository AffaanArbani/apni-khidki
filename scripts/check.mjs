// Quick health check: node scripts/check.mjs
// Makes sure the data is complete, every file it points to exists, and the brand name matches everywhere.
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(f, 'utf8'), bad = [], has = (f, why) => fs.existsSync(f) || bad.push(`Missing file: ${f} (${why})`);
const box = {}; box.self = box; vm.createContext(box);
vm.runInContext(read('js/config.js') + ';self.BRAND = BRAND; self.AREAS = AREAS; self.AREA = AREA', box);
const { BRAND, AREAS, AREA } = box;

for (const f of ['index.html', 'README.md']) if (!read(f).includes(BRAND.name)) bad.push(`${f} doesn't mention "${BRAND.name}". Update the name there too.`);
if (!read('index.html').match(/<title>(.*?)<\/title>/)[1].includes(BRAND.name)) bad.push('The <title> in index.html has a different name.');
for (const [, f] of read('index.html').matchAll(/(?:src|href)="((?!https?:|#|mailto:)[^"]+)"/g)) has(f, 'index.html');

for (const f of ['js/app.js', 'js/scene.js', 'js/vendor/three.min.js', 'css/style.css']) has(f, 'the site needs it');

for (const [id, a] of Object.entries(AREAS)) {
  has(`${a.dir}/data.js`, id); has(`${a.dir}/city.js`, id);
  if (a !== AREA) continue; // data.js files are read against the active area
  vm.runInContext(read(`${a.dir}/data.js`) + ';self.D = { P, T, S, PHOTO, STREET }', box);
  const { P, T, S, PHOTO, STREET } = box.D, ids = new Set();
  for (const p of P) {
    if (ids.has(p.id)) bad.push(`Two projects use the id "${p.id}"`); ids.add(p.id);
    if (!/^[a-z0-9]+$/.test(p.id)) bad.push(`${p.id}: use only small letters and numbers in ids`);
    for (const k of ['n', 'w', 'a', 'b', 'c', 'p', 'h', 'fac', 'st']) if (p[k] === undefined) bad.push(`${p.id}: "${k}" is missing`);
    for (const k of [].concat(p.ps ?? [], p.fs ?? [])) if (typeof k === 'string' && !S[k]) bad.push(`${p.id}: source "${k}" isn't in S`);
    if (p.v && !T.some(t => t.id === p.v)) bad.push(`${p.id}: tower "${p.v}" isn't in T`);
  }
  for (const [k, v] of Object.entries(PHOTO)) { if (!ids.has(k)) bad.push(`Photo for unknown project "${k}"`); has(v[0], 'photo'); }
  for (const k of Object.keys(STREET)) if (!ids.has(k)) bad.push(`Street view for unknown project "${k}"`);
  console.log(`${a.name}: ${P.length} projects, ${T.length} towers, ${Object.keys(PHOTO).length} photos, ${Object.keys(STREET).length} street views`);
}
if (bad.length) { console.error('\n' + bad.join('\n')); process.exit(1); }
console.log('All good.');
