import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

const html = readFileSync('index.html', 'utf8');
const split = html.split('<script type="module">');
assert.equal(split.length, 2, 'Expected a single website entry script');
const js = split[1].split('</script>')[0];
new Function(js);
const data = name => JSON.parse(js.match(new RegExp('const '+name+'=(\\[[^\\n]*\\]|\\{[^\\n]*\\});'))[1]);
const products = data('products');
const cakes = data('cakes');
const posters = data('posterMap');
assert.equal(new Set(products.map(p => p.id)).size, products.length, 'Duplicate product IDs');
assert.equal(products.length, 177, 'Unexpected product count');
assert.equal(cakes.length, 15, 'Unexpected cake gallery size');
assert.equal(Object.keys(posters).length, 13, 'Unexpected featured artwork count');
assert.ok(Object.keys(posters).every(id => products.some(p => p.id === id)), 'Artwork without a product');
assert.ok(!/decorstudios/i.test(html), 'Excluded partnership found');
const ids = [...split[0].matchAll(/\\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML IDs');
const required = [...new Set([...cakes.map(x => x.file), ...Object.values(posters).map(x => x.file), ...Array.from(split[0].matchAll(/data-photo="([^"]+)"/g), m => m[1])])].map(p => 'royal-preview/'+p);
required.push('royal-logo.png');
const root = process.argv.includes('--dist') ? 'dist' : 'public';
const missing = required.filter(p => !existsSync(resolve(root,p)) || statSync(resolve(root,p)).size === 0);
if (missing.length) {
  console.error('Missing or empty release assets in '+root+':\n'+missing.map(p=>'  '+p).join('\n'));
  console.error('Restore the complete approved photo pack before deployment.');
  process.exitCode = 1;
} else {
  if (root === 'dist') assert.ok(existsSync('dist/index.html'), 'Build index missing');
  console.log('PASS: '+products.length+' products, '+cakes.length+' cake designs, '+Object.keys(posters).length+' artworks, '+required.length+' required image files.');
  console.log('PASS: JavaScript syntax, unique IDs and catalogue mappings.');
  console.log('Asset presence check only; confirm publication rights and browser behavior separately.');
}
