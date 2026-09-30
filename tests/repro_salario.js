// Cenarios do salario ao mudar de mes.
'use strict';
const { carregar } = require('./harness.js');

const vazio = () => { const d = {}; for (let m = 0; m < 12; m++)
  d[m] = { entries: [], loans: [], savings: [], futureDebts: [],
           salaryConfig: { base: 0, kmRate: .13, kmDriven: 0, extras: [] } }; return d; };

function montar() {
  const s = carregar({});
  const p = s.__p;
  p.curYear = 2026; p.curMonth = 8;                 // Setembro
  p.data = vazio(); p.installments = [];
  p.config.accountsList = [{ id: 'acc1', name: 'Conta', type: 'checking', cur: 'EUR', balance: 1000, isDefault: true }];
  s.save(); s.__marcar();
  return s;
}
const saldo = s => s.__p.config.accountsList[0].balance;
const sal = (s, m) => {
  const e = (s.__p.data[m].entries || []).find(x => x.isSalary || /^sal[áa]rio$/i.test((x.desc || '').trim()));
  return e ? `${e.amt} (${e.paid})` : '—';
};
const linha = (s, rot) => console.log(`  ${rot.padEnd(46)} saldo=${saldo(s)}  set=${sal(s, 8)}  out=${sal(s, 9)}  base set/out=${s.__p.data[8].salaryConfig.base}/${s.__p.data[9].salaryConfig.base}`);

console.log('\n=== S1: salario 2400 em Setembro, recebido; ir para Outubro');
{
  const s = montar();
  s.updateSalaryBase('2400'); linha(s, 'base 2400 em Set');
  s.toggleSalaryPaid(); linha(s, 'marcar recebido');
  s.selectMonth(9); linha(s, 'selectMonth(Out)');
  s.selectMonth(8); linha(s, 'voltar a Set');
}

console.log('\n=== S2: escrever o salario e mudar de mes antes dos 400ms');
{
  const s = montar();
  s.updateSalaryBase('2400'); s.toggleSalaryPaid();
  s.liveSalaryBase('2500');                 // a escrever em Setembro...
  s.selectMonth(9);                          // ...e muda para Outubro logo a seguir
  s.__flush();                               // agora o temporizador dispara
  linha(s, 'digitou 2500 em Set, trocou, flush');
}

console.log('\n=== S3: salario recebido, pessoa corrige o valor no editor (bonus: 2500)');
{
  const s = montar();
  s.updateSalaryBase('2400'); s.toggleSalaryPaid();
  linha(s, 'antes');
  const e = s.__p.data[8].entries.find(x => x.isSalary);
  s.openModal(e); s.__el('fAmt').value = '2500'; s.saveEntry();
  linha(s, 'editor: 2500 gravado');
  s.renderAll(); linha(s, 'um render depois');
  s.renderAll(); linha(s, 'outro render');
}

console.log('\n=== S4: Outubro novo, pessoa lanca "Salário" 2400 recebido pelo editor');
{
  const s = montar();
  s.selectMonth(9);
  s.openModal(null, 'income');
  s.__el('fDesc').value = 'Salário'; s.__el('fCat').value = 'income';
  s.__el('fAmt').value = '2400'; s.__el('fPaid').value = 'yes';
  s.saveEntry();
  linha(s, 'gravado (antes do render)');
  s.renderAll(); linha(s, 'depois de um render');
}
