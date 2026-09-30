// Arnes headless para o motor do GuiaFin.
// Cada carregar() constroi um contexto NOVO: os `const` de topo do script
// colidiriam se fosse reavaliado no mesmo contexto, e cada corrida do fuzzer
// tem de comecar isolada da anterior.
'use strict';
const fs = require('fs');
const vm = require('vm');

const HTML = process.env.GUIAFIN_HTML ||
  '/Users/wandersonscheng/Codigos.py/guiafin/ios_app/www/index.html';

function extrairScript(html) {
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
  let m, maior = '';
  while ((m = re.exec(html))) if (m[1].length > maior.length) maior = m[1];
  return maior;
}

// Le e extrai uma so vez; o custo por corrida fica no eval.
const FONTE = extrairScript(fs.readFileSync(HTML, 'utf8'));

// `let`/`const` de topo vivem no escopo do script, nao no objeto global.
// Esta ponte, avaliada no mesmo escopo, da acesso de leitura E escrita.
const PONTE = `
;globalThis.__p = {
  get data(){return data}, set data(v){data=v},
  get config(){return config}, set config(v){config=v},
  get installments(){return installments}, set installments(v){installments=v},
  get curYear(){return curYear}, set curYear(v){curYear=v},
  get curMonth(){return curMonth}, set curMonth(v){curMonth=v},
};`;

function noOp() {}

function fakeEl() {
  const alvo = {
    style: new Proxy({ setProperty: noOp, removeProperty: noOp, getPropertyValue: () => '' },
      { get(t, k) { return k in t ? t[k] : ''; }, set(t, k, v) { t[k] = v; return true; } }),
    dataset: {},
    classList: { add: noOp, remove: noOp, toggle: noOp, contains: () => false },
    value: '', textContent: '', innerHTML: '', checked: false,
    children: [], childNodes: [], options: [], files: [],
    appendChild: (x) => x, removeChild: (x) => x, remove: noOp,
    setAttribute: noOp, removeAttribute: noOp, getAttribute: () => null,
    addEventListener: noOp, removeEventListener: noOp, click: noOp,
    focus: noOp, blur: noOp, scrollIntoView: noOp, closest: () => null,
    querySelector: () => fakeEl(), querySelectorAll: () => [],
    insertAdjacentHTML: noOp,
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 }),
    getContext: () => null,
  };
  return new Proxy(alvo, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'symbol') return undefined;
      return noOp;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}

function carregar(estadoInicial) {
  const store = new Map();
  const timers = new Map(); let timerSeq = 0;
  for (const [k, v] of Object.entries(estadoInicial || {})) {
    store.set(k, typeof v === 'string' ? v : JSON.stringify(v));
  }

  const lsBase = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => store.clear(),
    key: (i) => { const ks = Array.from(store.keys()); return i < ks.length ? ks[i] : null; },
    get length() { return store.size; },
  };
  // Object.keys(localStorage) aparece no codigo do import/limpeza de anos
  const localStorage = new Proxy(lsBase, {
    ownKeys() { return Array.from(store.keys()); },
    getOwnPropertyDescriptor() { return { enumerable: true, configurable: true, value: undefined }; },
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'string' && store.has(k)) return store.get(k);
      return undefined;
    },
  });

  // Elementos persistentes por id: um formulario preenchido pelo teste tem de
  // ser o mesmo objeto que a app le depois (value, checked, dataset).
  const porId = new Map();
  const documento = new Proxy({
    getElementById: (id) => { if (!porId.has(id)) porId.set(id, fakeEl()); return porId.get(id); },
    querySelector: () => fakeEl(),
    querySelectorAll: () => [],
    createElement: () => fakeEl(),
    createTextNode: () => fakeEl(),
    addEventListener: noOp, removeEventListener: noOp,
    body: fakeEl(), documentElement: fakeEl(), head: fakeEl(),
    readyState: 'complete',
  }, { get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : noOp); } });

  const ctx = {
    document: documento,
    localStorage,
    // O render sai na primeira linha com isto — e o que torna o arnes viavel.
    getComputedStyle: () => ({ display: 'none', getPropertyValue: () => '' }),
    MutationObserver: class { observe() {} disconnect() {} },
    // Temporizadores em fila: o teste decide quando disparam (__flush). O
    // salario grava com 400ms de atraso, e e nesse intervalo que mora o bug.
    setTimeout: (fn, ms) => { const id = ++timerSeq; timers.set(id, fn); return id; },
    clearTimeout: (id) => { timers.delete(id); },
    setInterval: () => 0, clearInterval: noOp,
    requestAnimationFrame: () => 0,
    navigator: { language: 'pt-PT', userAgent: 'node', onLine: true },
    location: { href: 'file:///', search: '', hash: '', reload: noOp },
    matchMedia: () => ({ matches: false, addEventListener: noOp, addListener: noOp }),
    Chart: class { constructor() {} destroy() {} update() {} },
    alert: noOp, confirm: () => true, prompt: () => null,
    fetch: () => Promise.reject(new Error('sem rede')),
    crypto: require('crypto').webcrypto,
    console: { log: noOp, warn: noOp, error: noOp, info: noOp },
    Capacitor: undefined,
    // A app remenda o setter de .value destes protos (virgula decimal)
    HTMLInputElement: class { get value() { return this._v || ''; } set value(v) { this._v = v; } },
    HTMLTextAreaElement: class { get value() { return this._v || ''; } set value(v) { this._v = v; } },
    HTMLSelectElement: class { get value() { return this._v || ''; } set value(v) { this._v = v; } },
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    Node: class {}, Element: class {},
  };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;

  const sandbox = vm.createContext(ctx);
  vm.runInContext(FONTE + PONTE, sandbox, { filename: 'guiafin.js', timeout: 60000 });
  sandbox.__store = store;
  sandbox.__el = (id) => documento.getElementById(id);
  // So os temporizadores criados DEPOIS de marcar — os do arranque (notificacoes,
  // iCloud) nao interessam ao teste e podem tocar em plugins que nao existem.
  sandbox.__marcar = () => { sandbox.__marca = timerSeq; };
  sandbox.__flush = () => {
    for (let volta = 0; volta < 20; volta++) {
      const ids = [...timers.keys()].filter(id => id > (sandbox.__marca || 0));
      if (!ids.length) return;
      for (const id of ids) { const fn = timers.get(id); timers.delete(id); try { typeof fn === 'function' && fn(); } catch (e) {} }
    }
  };
  return sandbox;
}

module.exports = { carregar };
