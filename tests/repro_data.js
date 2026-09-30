// Reproduz: mudar a data de uma prestacao faz ela sumir / nao ficar gravada.
'use strict';
const { carregar } = require('./harness.js');

const vazio = () => { const d = {}; for (let m = 0; m < 12; m++)
  d[m] = { entries: [], loans: [], savings: [], futureDebts: [],
           salaryConfig: { base: 0, kmRate: .13, kmDriven: 0, extras: [] } }; return d; };

function montar() {
  const s = carregar({});
  const p = s.__p;
  p.curYear = 2026; p.curMonth = 9;               // Outubro
  p.data = vazio(); p.installments = [];
  p.config.accountsList = [{ id: 'acc1', name: 'Conta', type: 'checking', cur: 'EUR', balance: 1000, isDefault: true }];
  s.save();
  const pl = { id: 'plA', desc: 'Telemovel', totalParcelas: 3, baseAmt: 50, note: '', payments: [],
    startYear: 2026, startMonth: 9, isFixed: false, cat: 'extra', paidViaCard: false, status: 'active', dia: 5 };
  pl.parcelas = s._novasParcelas(pl);
  p.installments.push(pl); s.sincronizarPlano(pl); s.saveInstallments();
  return s;
}

// "fechar e reabrir": nova instancia da app com o mesmo localStorage
function reabrir(s) {
  const estado = Object.fromEntries(s.__store);
  const s2 = carregar(estado);
  return s2;
}

function estado(s, rot) {
  const p = s.__p;
  const pl = p.installments.find(x => x.id === 'plA');
  const out = [];
  s.paraCadaAno((d, ano) => { for (let m = 0; m < 12; m++)
    for (const e of (d[m] && d[m].entries) || []) if (e.installmentId === 'plA')
      out.push(`${ano}/${m + 1} dia=${e.dia} ${e.desc}`); return false; });
  console.log(`\n[${rot}] curYear=${p.curYear} curMonth=${p.curMonth + 1}`);
  console.log('  parcelas:', pl ? pl.parcelas.map(x => `#${x.num} ${x.ano}/${x.mes + 1} dia=${x.dia}`).join(' | ') : 'PLANO SUMIU');
  console.log('  lancamentos:'); out.forEach(l => console.log('   ', l));
  if (!out.length) console.log('    (nenhum)');
}

// ── A) Editor de lancamento: Movimentos > prestacao > Editar > dia ─────────
console.log('========== A) mudar o DIA pelo editor de lancamento ==========');
{
  const s = montar();
  estado(s, 'antes');
  const e = s.__p.data[9].entries.find(x => x.installmentId === 'plA');
  s.openModal(e);                                  // preenche o formulario como a app
  s.__el('fDia').value = '20';                     // a pessoa escolhe dia 20
  s.saveEntry();
  estado(s, 'depois de gravar (mesma sessao)');
  estado(reabrir(s), 'depois de fechar e reabrir');
}

// ── B) Editar parcelamento: mudar o mes de inicio ──────────────────────────
console.log('\n========== B) mudar o MES DE INICIO no editar parcelamento ==========');
{
  const s = montar();
  const pl = s.__p.installments[0];
  s.openParcelamentoModal(pl);
  s.__el('pdStartMonth').value = '2026-11';         // Dezembro
  s.saveParcelamento();
  estado(s, 'depois de gravar (mesma sessao)');
  estado(reabrir(s), 'depois de fechar e reabrir');
}

// ── C) Editar parcelamento: mudar o dia ────────────────────────────────────
console.log('\n========== C) mudar o DIA no editar parcelamento ==========');
{
  const s = montar();
  const pl = s.__p.installments[0];
  s.openParcelamentoModal(pl);
  s.__el('pdDia').value = '25';
  s.saveParcelamento();
  estado(s, 'depois de gravar (mesma sessao)');
  estado(reabrir(s), 'depois de fechar e reabrir');
}

// ── D) Editor de lancamento: marcar PAGO e mudar VALOR — o saldo acompanha? ──
console.log('\n========== D) editor: pago + valor 80 (saldo 1000 -> 920) ==========');
{
  const s = montar();
  const e = s.__p.data[9].entries.find(x => x.installmentId === 'plA');
  s.openModal(e);
  s.__el('fPaid').value = 'yes';
  s.__el('fAmt').value = '80';
  s.__el('fAccount').value = 'acc1';
  s.saveEntry();
  const ver = (x, rot) => {
    const pl = x.__p.installments[0]; const par = pl.parcelas[0];
    const en = x.__p.data[9].entries.find(y => y.parcelaId === par.id);
    console.log(`  [${rot}] saldo=${x.__p.config.accountsList[0].balance} parcela pago=${par.pago} valor=${par.valor} | entry paid=${en && en.paid} amt=${en && en.amt}`);
  };
  ver(s, 'mesma sessao');
  ver(reabrir(s), 'reaberto');
}
