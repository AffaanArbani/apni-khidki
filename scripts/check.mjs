// Quick health check: node scripts/check.mjs
// Makes sure the data is complete, every file it points to exists, and the brand name matches everywhere.
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(f, 'utf8'), bad = [], has = (f, why) => fs.existsSync(f) || bad.push(`Missing file: ${f} (${why})`);
const open = id => { // read one area the way the browser does
  const box = {}; box.self = box; vm.createContext(box);
  const run = code => vm.runInContext(code, box), a = (run(read('js/config.js') + ';self.BRAND = BRAND; self.AREAS = AREAS'), box.AREAS[id || 'byculla']);
  if (id) run(`AREA = AREAS.${id};` + read('js/common.js') + a.data.map(f => read(`${a.dir}/${f}`)).join('\n') + ';self.D = { P, T, S, PHOTO, STREET, TEXT, SCENE, PAGEOF, PRICE }');
  return box;
};
const { BRAND, AREAS } = open();

for (const f of ['index.html', 'README.md']) if (!read(f).includes(BRAND.name)) bad.push(`${f} doesn't mention "${BRAND.name}". Update the name there too.`);
if (!read('index.html').match(/<title>(.*?)<\/title>/)[1].includes(BRAND.name)) bad.push('The <title> in index.html has a different name.');
for (const [, f] of read('index.html').matchAll(/(?:src|href)="((?!https?:|#|mailto:)[^"]+)"/g)) has(f, 'index.html');

for (const f of ['js/config.js', 'js/common.js', 'js/app.js', 'js/scene.js', 'js/vendor/three.min.js', 'css/style.css']) has(f, 'the site needs it');

for (const [id, a] of Object.entries(AREAS)) {
  for (const f of [...a.data, a.city || 'city.js', `images/places/${a.street || 'street.jpg'}`]) has(`${a.dir}/${f}`, id); has(a.pic, id);
  const { P, T, S, PHOTO, STREET } = open(id).D, ids = new Set();
  if (a.n !== P.length) bad.push(`${a.name}: js/config.js says ${a.n} projects, but there are ${P.length}`);
  for (const i of a.feat) if (!P.some(p => p.id === i)) bad.push(`${a.name}: featured project "${i}" doesn't exist`);
  if (!T.some(t => t.id === a.start)) bad.push(`${a.name}: first tower "${a.start}" doesn't exist`);
  for (const p of P) {
    if (ids.has(p.id)) bad.push(`Two projects use the id "${p.id}"`); ids.add(p.id);
    if (!/^[a-z0-9]+$/.test(p.id)) bad.push(`${p.id}: use only small letters and numbers in ids`);
    for (const k of ['n', 'w', 'a', 'b', 'c', 'p', 'h', 'fac', 'st']) if (p[k] === undefined) bad.push(`${p.id}: "${k}" is missing`);
    for (const k of [].concat(p.ps ?? [], p.fs ?? [])) if (typeof k === 'string' && !S[k]) bad.push(`${p.id}: source "${k}" isn't in S`);
    for (const h of p.h) if (!S[h[3]]) bad.push(`${p.id}: price source "${h[3]}" isn't in S`);
    if (!p.np && !PHOTO[p.id]) has(`${a.dir}/images/models/${p.id}.jpg`, p.id);
    if (p.v && !T.some(t => t.id === p.v)) bad.push(`${p.id}: tower "${p.v}" isn't in T`);
  }
  for (const [k, v] of Object.entries(PHOTO)) { if (!ids.has(k)) bad.push(`Photo for unknown project "${k}"`); has(v[0], 'photo'); }
  for (const k of Object.keys(STREET)) if (!ids.has(k)) bad.push(`Street view for unknown project "${k}"`);
  console.log(`${a.name}: ${P.length} projects, ${T.length} towers, ${Object.keys(PHOTO).length} photos, ${Object.keys(STREET).length} street views`);
}
if (bad.length) { console.error('\n' + bad.join('\n')); process.exit(1); }
console.log('All good.');
