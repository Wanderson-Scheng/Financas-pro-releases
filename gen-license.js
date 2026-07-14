/**
 * FinançasPro — License Generator
 * Usage: node gen-license.js [count]
 * Example: node gen-license.js 10   → generates 10 unique .fplic files
 *
 * KEEP THIS FILE AND THE SECRET PRIVATE — never distribute it.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Must match LICENSE_SECRET in main.js
const LICENSE_SECRET = 'FP2026-SCHENG-X9K2-PRIVATE-7Q4R-KEY';

function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = crypto.randomInt(0, 16);
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function generateLicense() {
  const id = uuidv4();
  const issued = new Date().toISOString();
  const sig = crypto
    .createHmac('sha256', LICENSE_SECRET)
    .update(`${id}|${issued}`)
    .digest('hex');
  return { id, issued, machine: null, activated: null, sig };
}

const count = parseInt(process.argv[2]) || 1;
const outDir = path.join(__dirname, 'licenses_generated');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

console.log(`\nFinançasPro — Generating ${count} license(s)...\n`);

for (let i = 0; i < count; i++) {
  const lic = generateLicense();
  const filename = `FP-${lic.id.substring(0, 8).toUpperCase()}.fplic`;
  const filepath = path.join(outDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(lic, null, 2), 'utf8');
  console.log(`  ✓ ${filename}  (id: ${lic.id})`);
}

console.log(`\nSaved to: ${outDir}\n`);
console.log('Send one .fplic file per customer. Keep this folder safe.\n');
