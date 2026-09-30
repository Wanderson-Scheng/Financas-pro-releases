'use strict';
const { carregar } = require('./harness.js');
const s = carregar({});
const p = s.__p;
// iCloud falso com uma copia antiga la dentro
const kv = new Map();
s.Capacitor = { Plugins: { ICloudKV: {
  get: async ({ key }) => ({ value: kv.get(key) }),
  set: async ({ key, value }) => { kv.set(key, value); },
  remove: async ({ key }) => { kv.delete(key); },
  synchronize: async () => {},
} } };
p.config.accountsList = [{ id: 'a', name: 'Conta', type: 'checking', cur: 'EUR', balance: 777, isDefault: true }];
p.config.icloudSync = true;
p.data[8].entries.push({ id: 'x', desc: 'Jantar ferias', cat: 'extra', amt: 90, paid: 'yes' });
s.save();
s.localStorage.setItem('fp_lang', 'pt'); s.localStorage.setItem('fp_theme', 'dark');
s.localStorage.setItem('fp_user_pin', 'hash');
kv.set('guiafin_sync', JSON.stringify({ ts: Date.now(), snap: { fp_config_v17: 'velho' } }));
console.log('ANTES  chaves:', s.__store.size, '| iCloud tem copia:', kv.has('guiafin_sync'));

const respostas = [false, true];   // nao exportar; sim, recomecar
s.confirm = () => respostas.shift();
(async () => {
  await s.recomecarDoZero();
  console.log('DEPOIS chaves:', [...s.__store.keys()].join(', '));
  console.log('       iCloud tem copia:', kv.has('guiafin_sync'));
  // "reabrir" a app e religar o iCloud: o pull nao pode trazer nada
  const s2 = carregar(Object.fromEntries(s.__store));
  s2.Capacitor = s.Capacitor;
  s2.__p.config.icloudSync = true;
  const puxou = await s2.icloudPull(false);
  console.log('REABRIR + religar iCloud: pull trouxe dados?', puxou,
    '| lancamentos em Set:', (s2.__p.data[8].entries || []).length,
    '| contas:', (s2.__p.config.accountsList || []).length);
})();
