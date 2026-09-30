// Prova de que _cacheAnos fica obsoleto depois de setYear().
'use strict';
const { carregar } = require('./harness.js');

const s = carregar({});
const p = s.__p;
const vazio = () => { const d = {}; for (let m = 0; m < 12; m++)
  d[m] = { entries: [], loans: [], savings: [], futureDebts: [],
           salaryConfig: { base: 0, kmRate: .13, kmDriven: 0, extras: [] } }; return d; };

p.curYear = 2026; p.curMonth = 0; p.data = vazio();
p.installments = [];
p.config.accountsList = [{ id: 'acc1', name: 'Conta', type: 'checking', cur: 'EUR',
                           balance: 5000, isDefault: true }];
s.save(); s.saveInstallments();

// Plano todo em 2026: Fev a Mai
const pl = { id: 'plY', desc: 'Y', totalParcelas: 4, baseAmt: 100, note: '',
  payments: [], startYear: 2026, startMonth: 1, isFixed: false, cat: 'extra',
  paidViaCard: false, status: 'active' };
pl.parcelas = s._novasParcelas(pl);
p.installments.push(pl);
s.sincronizarPlano(pl);
s.saveInstallments();

// 1) Ir para 2027 e pagar a #1 (que vive em Fev/2026, ou seja NOUTRO ano).
//    Isto faz _anoDoDisco('2026') cachear o objeto lido do disco.
s.setYear(2027);
s.togglePagaParcela('plY', pl.parcelas[0].id);

// 2) Voltar a 2026. O setYear faz data=loadData(), um objeto NOVO — mas
//    _cacheAnos['2026'] continua a apontar para o objeto antigo.
s.setYear(2026);

// 3) Pagar a #2 (Mar/2026), agora no ano corrente. Escreve em `data`.
s.togglePagaParcela('plY', pl.parcelas[1].id);

// 4) Sair de 2026. A partir daqui, quem ler 2026 usa o cache obsoleto.
s.setYear(2027);

console.log('parcelas no plano:');
for (const x of pl.parcelas) console.log('  #' + x.num, x.ano + '/' + (x.mes + 1), 'pago=' + x.pago);

function pagosEm(obj, etiqueta) {
  if (!obj) { console.log(etiqueta, '-> (nulo)'); return; }
  const out = [];
  for (let m = 0; m < 12; m++)
    for (const e of (obj[m] && obj[m].entries) || [])
      if (e.parcelaId) out.push('#' + e.installmentNum + ':' + e.paid);
  console.log(etiqueta, '->', out.join(' ') || '(vazio)');
}

const doDisco = JSON.parse(s.localStorage.getItem('fp_fin_2026_v18'));
pagosEm(doDisco, 'DISCO 2026          ');
pagosEm(s._getYearData(2026), 'via _getYearData(2026)');

const mesmo = s._getYearData(2026) === doDisco;
console.log('\ndiagnostico:');
console.log('  o disco tem a #2 paga?      ', JSON.stringify(doDisco[2].entries.map(e => e.paid)));
console.log('  o que _getYearData devolve? ', JSON.stringify((s._getYearData(2026)[2].entries || []).map(e => e.paid)));
console.log('  sao o mesmo objeto?         ', mesmo);
