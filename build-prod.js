#!/usr/bin/env node
const fs   = require('fs');
const path = require('path');
const { minify } = require('html-minifier-terser');
const JavaScriptObfuscator = require('javascript-obfuscator');

const ROOT    = __dirname;
const SRC     = path.join(ROOT, 'index.html');
const SRC_BAK = path.join(ROOT, 'index.dev.html');
const OUT_DIR = path.join(ROOT, 'dist-src');
const WWW_DIR = path.join(ROOT, 'www');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

async function build() {
  console.log('📦 GuiaFin production build\n');

  // ── Step 0: Safety check — source must be readable (not already minified) ──
  const raw = fs.readFileSync(SRC, 'utf8');
  const lineCount = raw.split('\n').length;
  if (lineCount < 100) {
    console.error('❌ ABORT: index.html has only ' + lineCount + ' lines — looks already processed.');
    console.error('   Restore from index.dev.html or _backups/ before running again.');
    process.exit(1);
  }

  // ── Step 1: Backup source BEFORE any processing ──
  fs.copyFileSync(SRC, SRC_BAK);
  console.log('  ✓ backed up source → index.dev.html (' + lineCount + ' lines)');

  for (const dir of [OUT_DIR, WWW_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  let html = raw;
  const originalSize = Buffer.byteLength(html, 'utf8');
  console.log('  source size: ' + (originalSize / 1024).toFixed(1) + ' KB');

  // ── Step 2: Obfuscate JS (only with --obfuscate flag) ──
  const OBFUSCATE = process.argv.includes('--obfuscate');
  if (OBFUSCATE) {
    console.log('  obfuscating JS...');
    let scriptCount = 0;
    html = html.replace(/<script>([\s\S]*?)<\/script>/gi, (match, code) => {
      if (code.trim().length < 50) return match;
      scriptCount++;
      const result = JavaScriptObfuscator.obfuscate(code, {
        compact: true,
        controlFlowFlattening: false,
        deadCodeInjection: false,
        debugProtection: false,
        disableConsoleOutput: false,
        identifierNamesGenerator: 'mangled',
        renameGlobals: false,
        selfDefending: false,
        stringArray: true,
        stringArrayEncoding: ['base64'],
        stringArrayThreshold: 0.75,
        transformObjectKeys: false,
        unicodeEscapeSequence: false,
      });
      return '<script>' + result.getObfuscatedCode() + '</script>';
    });
    console.log('  obfuscated ' + scriptCount + ' script block(s)');
  } else {
    console.log('  skipping obfuscation (use --obfuscate to enable)');
  }

  // ── Step 3: Minify HTML + CSS (NOT JS — avoids breaking obfuscated code) ──
  console.log('  minifying HTML/CSS...');
  html = await minify(html, {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeScriptTypeAttributes: true,
    removeStyleLinkTypeAttributes: true,
    useShortDoctype: true,
    minifyCSS: true,
    minifyJS: false,
    keepClosingSlash: false,
  });

  // ── Step 4: Write processed output (source already backed up in step 1) ──
  fs.writeFileSync(SRC, html, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'index.html'), html, 'utf8');

  // ── Step 5: Build www/ for Capacitor ──
  console.log('  building www/ for Capacitor...');
  fs.writeFileSync(path.join(WWW_DIR, 'index.html'), html, 'utf8');

  const chartSrc = path.join(ROOT, 'chart.umd.js');
  if (fs.existsSync(chartSrc)) {
    fs.copyFileSync(chartSrc, path.join(WWW_DIR, 'chart.umd.js'));
  }

  const flagsSrc = path.join(ROOT, 'flags');
  if (fs.existsSync(flagsSrc)) {
    copyDir(flagsSrc, path.join(WWW_DIR, 'flags'));
  }

  const finalSize = Buffer.byteLength(html, 'utf8');
  const savings = (((originalSize - finalSize) / originalSize) * 100).toFixed(1);
  console.log('  output size: ' + (finalSize / 1024).toFixed(1) + ' KB  (' + savings + '% smaller)');
  console.log('\n✅ Build complete');
  console.log('   index.html     → processed (Electron)');
  console.log('   www/           → ready for Capacitor');
  console.log('   dist-src/      → archive copy');
  console.log('   index.dev.html → source backup (restore with: cp index.dev.html index.html)\n');
}

build().catch(err => { console.error('Build failed:', err); process.exit(1); });
