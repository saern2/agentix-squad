import assert from 'node:assert/strict';
import fs from 'node:fs';
import { facts, launchBlockers, launchWithout, proof } from '../lib/facts.ts';
import { price, terms } from '../lib/offer.ts';

/* Every open fact, empty slot and unfinished item is reported, and closing one removes exactly it. */
const open = launchBlockers();
const missing = Object.entries(facts).find(([, f]) => !f.value);
if (missing) { missing[1].value = 'test'; assert.equal(launchBlockers().length, open.length - 1); missing[1].value = null; }
if (!proof.projects.length && !launchWithout.projects) { launchWithout.projects = true; assert.equal(launchBlockers().length, open.length - 1); launchWithout.projects = false; }

/* Price and guarantee are worded only in lib/offer.ts (the n8n payload keeps its historic label). */
for (const dir of ['app', 'lib']) for (const file of fs.readdirSync(dir, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && f !== 'offer.ts')) {
  const src = fs.readFileSync(`${dir}/${file}`, 'utf8').replace(/^.*existing Google Sheet rows use it.*$/m, '');
  assert.doesNotMatch(src, /\$1,?000|\b(14|30)-day/, `${dir}/${file} states the price or guarantee itself; import lib/offer.ts`);
}
assert(terms.billing.startsWith(price));
console.log(`Passed: launch gate and single-source trust terms. ${open.length} launch items still open.`);
