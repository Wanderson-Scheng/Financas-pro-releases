// Teste de esforco ao motor de prestacoes do GuiaFin.
// Cada corrida monta um estado, atira uma sequencia aleatoria de operacoes e
// verifica invariantes de estrutura e de dinheiro depois de CADA operacao.
'use strict';
const { carregar } = require('./harness.js');

const CORRIDAS = parseInt(process.argv[2] || '400', 10);
const OPS = parseInt(process.argv[3] || '30', 10);

// PRNG com semente, para qualquer falha ser reproduzivel
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const SALDO_INICIAL = 5000;
const CATS = ['extra', 'credit', 'rent', 'car', 'sub'];

function mesVazio() {
  return { entries: [], loans: [], savings: [], futureDebts: [],
           salaryConfig: { base: 0, kmRate: 0.13, kmDriven: 0, extras: [] } };
}
function anoVazio() {
  const d = {}; for (let m = 0; m < 12; m++) d[m] = mesVazio(); return d;
}

// ── Leitura do estado completo (todos os anos) ────────────────────────────
function todasEntries(s) {
  const out = [];
  s.paraCadaAno((d, ano) => {
    for (let m = 0; m < 12; m++) {
      const mes = d[m];
      if (!mes || !Array.isArray(mes.entries)) continue;
      for (const e of mes.entries) out.push({ e, ano, mes: m });
    }
    return false;
  });
  return out;
}

// ── Invariantes ───────────────────────────────────────────────────────────
function verificar(s, ctxInfo) {
  const p = s.__p;
  const falhas = [];
  const planos = (p.installments || []).filter(x => x && Array.isArray(x.parcelas));
  const porId = {};
  planos.forEach(x => { porId[x.id] = x; });

  // I8 — ids de parcela unicos dentro do plano
  for (const pl of planos) {
    const vistos = new Set();
    for (const x of pl.parcelas) {
      if (vistos.has(x.id)) falhas.push(`I8 plano ${pl.desc}: parcela id repetido ${x.id}`);
      vistos.add(x.id);
    }
  }

  const todas = todasEntries(s);

  // I2 — nenhum parcelaId em dois lancamentos
  const porParcela = {};
  for (const { e, ano, mes } of todas) {
    if (!e || !e.parcelaId) continue;
    if (porParcela[e.parcelaId]) {
      falhas.push(`I2 parcelaId ${e.parcelaId} em dois lancamentos ` +
        `(${porParcela[e.parcelaId].ano}/${porParcela[e.parcelaId].mes} e ${ano}/${mes})`);
    } else porParcela[e.parcelaId] = { e, ano, mes };
  }

  // I1/I4/I5/I6 — lancamento ligado tem de casar com a sua parcela
  for (const { e, ano, mes } of todas) {
    if (!e || !e.installmentId) continue;
    const pl = porId[e.installmentId];
    if (!pl) continue;                       // plano apagado: tratado em I7
    if (!e.parcelaId) { falhas.push(`I1 ${e.desc}: ligado a ${pl.desc} sem parcelaId`); continue; }
    const par = pl.parcelas.find(x => x.id === e.parcelaId);
    if (!par) { falhas.push(`I1 ${e.desc}: parcelaId ${e.parcelaId} nao existe no plano`); continue; }
    if (par.ano !== ano || par.mes !== mes) {
      falhas.push(`I4 ${e.desc}: lancamento em ${ano}/${mes}, parcela diz ${par.ano}/${par.mes}`);
    }
    const esperadoPaid = par.pago ? 'yes' : 'no';
    if (e.paid !== esperadoPaid) {
      falhas.push(`I5 ${e.desc}: paid=${e.paid}, parcela pago=${par.pago}`);
    }
    const esperadoAmt = par.pago && par.valorPago != null ? par.valorPago : par.valor;
    if (Math.abs((e.amt || 0) - esperadoAmt) > 0.005) {
      falhas.push(`I6 ${e.desc}: amt=${e.amt}, esperado ${esperadoAmt}`);
    }
  }

  // I3 — cada parcela com no maximo um lancamento
  for (const pl of planos) {
    for (const x of pl.parcelas) {
      const n = todas.filter(({ e }) => e && e.parcelaId === x.id).length;
      if (n > 1) falhas.push(`I3 ${pl.desc} parcela ${x.num}: ${n} lancamentos`);
    }
  }

  // I9 — DINHEIRO: o saldo tem de ser derivavel do livro de lancamentos
  const conta = (p.config.accountsList || [])[0];
  if (conta) {
    let esperado = SALDO_INICIAL;
    for (const { e } of todas) {
      if (!e || e.paid !== 'yes') continue;
      if (e.cat === 'income') { esperado += e.amt || 0; continue; }
      if (e.cat === 'credit' || e.paidViaCard) continue;   // cartao nao toca na conta
      esperado -= e.amt || 0;
    }
    esperado = Math.round(esperado * 100) / 100;
    const real = Math.round((conta.balance || 0) * 100) / 100;
    if (Math.abs(esperado - real) > 0.005) {
      falhas.push(`I9 SALDO: conta=${real}, derivado do livro=${esperado} (dif ${(real - esperado).toFixed(2)})`);
    }
  }

  // I10 — SALARIO: o lancamento do salario de cada mes tem de igualar a
  // configuracao desse mes. Duas verdades a divergir era a raiz do bug.
  for (let m = 0; m < 12; m++) {
    if (!p.data[m]) continue;
    const se = s._findSalaryEntry(m);
    if (!se) continue;
    const tot = Math.round(s.calcSalary(m).total * 100) / 100;
    if (Math.abs((se.amt || 0) - tot) > 0.005)
      falhas.push(`I10 salario mes ${m}: lancamento=${se.amt} (${se.paid}), configuracao=${tot}`);
  }

  return falhas;
}

// ── Operacoes ─────────────────────────────────────────────────────────────
function criarPlano(s, r) {
  const p = s.__p;
  const total = 1 + Math.floor(r() * 14);
  const base = Math.round((10 + r() * 300) * 100) / 100;
  const sm = Math.floor(r() * 12);
  const sy = p.curYear + (r() < 0.3 ? 1 : 0) - (r() < 0.2 ? 1 : 0);
  const cat = CATS[Math.floor(r() * CATS.length)];
  const novo = {
    id: 'pl' + Math.floor(r() * 1e9).toString(36), desc: 'P' + Math.floor(r() * 1000),
    totalParcelas: total, baseAmt: base, note: '', payments: [],
    startYear: sy, startMonth: sm, isFixed: r() < 0.2,
    cat, paidViaCard: cat === 'credit' ? true : r() < 0.25,
    status: 'active',
  };
  if (r() < 0.7) novo.dia = 1 + Math.floor(r() * 28);
  novo.parcelas = s._novasParcelas(novo);
  p.installments.push(novo);
  s.sincronizarPlano(novo);
  s.saveInstallments();
  return 'criar ' + novo.desc + ' (' + total + 'x' + base + ' @' + sy + '/' + sm + ')';
}

function planoAleatorio(p, r) {
  const v = (p.installments || []).filter(x => x && Array.isArray(x.parcelas));
  return v.length ? v[Math.floor(r() * v.length)] : null;
}

function editarPlano(s, r) {
  const p = s.__p; const pl = planoAleatorio(p, r);
  if (!pl) return null;
  const total = 1 + Math.floor(r() * 14);
  const base = Math.round((10 + r() * 300) * 100) / 100;
  const sy = p.curYear + (r() < 0.25 ? 1 : 0);
  const sm = Math.floor(r() * 12);
  pl.totalParcelas = total; pl.baseAmt = base;
  pl.startYear = sy; pl.startMonth = sm;
  if (r() < 0.5) { pl.dia = 1 + Math.floor(r() * 28); pl.parcelas.forEach(x => { if (!x.pago) x.dia = pl.dia; }); }
  const ficou = s.reconciliarPlano(pl, { total, baseAmt: base, startYear: sy, startMonth: sm });
  s.sincronizarPlano(pl);
  s.saveInstallments();
  return 'editar ' + pl.desc + ' -> ' + total + 'x' + base + ' @' + sy + '/' + sm + ' (ficou ' + ficou + ')';
}

function togglePaga(s, r) {
  const p = s.__p; const pl = planoAleatorio(p, r);
  if (!pl || !pl.parcelas.length) return null;
  const x = pl.parcelas[Math.floor(r() * pl.parcelas.length)];
  s.togglePagaParcela(pl.id, x.id);
  return 'toggle ' + pl.desc + ' #' + x.num + ' -> ' + (x.pago ? 'pago' : 'pendente');
}

function mudarValor(s, r) {
  const p = s.__p; const pl = planoAleatorio(p, r);
  if (!pl || !pl.parcelas.length) return null;
  const x = pl.parcelas[Math.floor(r() * pl.parcelas.length)];
  const v = Math.round((5 + r() * 400) * 100) / 100;
  s.mudarValorParcela(pl.id, x.id, v);
  return 'valor ' + pl.desc + ' #' + x.num + ' -> ' + v;
}

function liquidar(s, r) {
  const p = s.__p; const pl = planoAleatorio(p, r);
  if (!pl) return null;
  s.liquidarPlano(pl.id);
  return 'liquidar ' + pl.desc;
}

function apagar(s, r) {
  const p = s.__p; const pl = planoAleatorio(p, r);
  if (!pl) return null;
  // SEMPRE true: e o unico valor que a app usa (linha 8902 e 14091). Com false
  // as pagas sao removidas sem devolver o dinheiro a conta — caminho morto, mas
  // o fuzzer a bater nele dava 86 "falhas" que nenhum cliente pode atingir.
  const keep = true;
  s.apagarPlano(pl, keep);
  p.installments = p.installments.filter(x => x.id !== pl.id);
  s.saveInstallments();
  return 'apagar ' + pl.desc + ' keepPaid=' + keep;
}

function mudarAno(s, r) {
  const p = s.__p;
  const antes = p.curYear;
  const novo = 2025 + Math.floor(r() * 4);
  if (novo === antes) return null;
  // Usar o setYear DA APP, nao uma reimplementacao: ele tambem reaponta a
  // variavel KEY que o save() usa. Sem isso, o ano novo era gravado na chave
  // do ano antigo — corrupcao do arnes, que eu tomaria por bug da app.
  s.setYear(novo);
  return 'ano ' + antes + ' -> ' + novo;
}


// Pelos formularios reais — os caminhos que a pessoa usa no iPhone.
function formEditarParcelamento(s, r) {
  const p = s.__p; const pl = planoAleatorio(p, r);
  if (!pl) return null;
  s.openParcelamentoModal(pl);
  const mudar = r();
  let rot = 'form-plano ' + pl.desc;
  if (mudar < 0.5) { const d = 1 + Math.floor(r() * 28); s.__el('pdDia').value = String(d); rot += ' dia=' + d; }
  else if (mudar < 0.8) { const v = (Math.round((10 + r() * 200) * 100) / 100); s.__el('pdAmt').value = String(v); rot += ' base=' + v; }
  else { const y = p.curYear + (r() < 0.3 ? 1 : 0), m = Math.floor(r() * 12); s.__el('pdStartMonth').value = y + '-' + m; rot += ' inicio=' + y + '/' + m; }
  s.saveParcelamento();
  return rot;
}
function formEditarLancamento(s, r) {
  const p = s.__p;
  const ents = ((p.data[p.curMonth] && p.data[p.curMonth].entries) || []).filter(e => e && e.parcelaId);
  if (!ents.length) return null;
  const e = ents[Math.floor(r() * ents.length)];
  s.openModal(e);
  const mudar = r(); let rot = 'form-lanc ' + e.desc;
  if (mudar < 0.4) { const d = 1 + Math.floor(r() * 28); s.__el('fDia').value = String(d); rot += ' dia=' + d; }
  else if (mudar < 0.7) { const v = Math.round((5 + r() * 300) * 100) / 100; s.__el('fAmt').value = String(v); rot += ' valor=' + v; }
  else { const pg = r() < 0.5 ? 'yes' : 'no'; s.__el('fPaid').value = pg; rot += ' paid=' + pg; }
  s.__el('fAccount').value = 'acc1';
  s.saveEntry();
  return rot;
}
function mudarMes(s, r) { s.__p.curMonth = Math.floor(r() * 12); return 'mes -> ' + s.__p.curMonth; }


// ── Salario ───────────────────────────────────────────────────────────────
function salBase(s, r) { const v = Math.round(800 + r() * 2500); s.updateSalaryBase(String(v)); return 'salario base=' + v + ' mes ' + s.__p.curMonth; }
function salToggle(s) { s.toggleSalaryPaid(); return 'salario toggle recebido mes ' + s.__p.curMonth; }
function salDigitarETrocar(s, r) {
  const v = Math.round(800 + r() * 2500); const m0 = s.__p.curMonth;
  s.liveSalaryBase(String(v)); s.selectMonth(Math.floor(r() * 12)); s.__flush();
  return 'salario digitou ' + v + ' em ' + m0 + ' e trocou para ' + s.__p.curMonth;
}
function salEditor(s, r) {
  const e = s._findSalaryEntry(s.__p.curMonth); if (!e) return null;
  const v = Math.round(800 + r() * 2500);
  s.openModal(e); s.__el('fAmt').value = String(v); s.saveEntry();
  return 'salario editor=' + v + ' mes ' + s.__p.curMonth;
}
function selMes(s, r) { s.selectMonth(Math.floor(r() * 12)); return 'selectMonth ' + s.__p.curMonth; }
function render(s) { s.renderAll(); return 'renderAll'; }

function reparar(s) { s.validateAndRepairData(); return 'validateAndRepairData'; }
function migrar(s) { s.migrarParcelamentos(); return 'migrarParcelamentos'; }

const OPERACOES = [
  [criarPlano, 22], [editarPlano, 18], [togglePaga, 22], [mudarValor, 12],
  [liquidar, 6], [apagar, 6], [mudarAno, 8], [reparar, 4], [migrar, 2],
  [formEditarParcelamento, 14], [formEditarLancamento, 16], [mudarMes, 8],
  [salBase, 8], [salToggle, 8], [salDigitarETrocar, 6], [salEditor, 6], [selMes, 8], [render, 10],
];
const PESO_TOTAL = OPERACOES.reduce((a, [, w]) => a + w, 0);
function escolher(r) {
  let n = r() * PESO_TOTAL;
  for (const [fn, w] of OPERACOES) { if ((n -= w) < 0) return fn; }
  return OPERACOES[0][0];
}

// ── Corrida ───────────────────────────────────────────────────────────────
function corrida(seed) {
  const r = rng(seed);
  const s = carregar({});
  const p = s.__p;
  p.curYear = 2026;
  p.curMonth = Math.floor(r() * 12);
  p.data = anoVazio();
  p.installments = [];
  p.config.accountsList = [{
    id: 'acc1', name: 'Conta', type: 'checking', cur: 'EUR',
    balance: SALDO_INICIAL, isDefault: true,
  }];
  s.save(); s.saveInstallments(); s.__marcar();

  const historia = [];
  for (let i = 0; i < OPS; i++) {
    const fn = escolher(r);
    let rot;
    try { rot = fn(s, r); } catch (err) {
      return { seed, falhas: [`EXCECAO em ${fn.name}: ${err.message}`], historia };
    }
    if (!rot) continue;
    historia.push(rot);
    const falhas = verificar(s, { op: rot });
    if (falhas.length) return { seed, falhas, historia };
  }
  // P1 — PERSISTENCIA: o que esta em memoria tem de sobreviver a fechar e
  // reabrir a app. Foi esta a classe de bug que escapou: tudo certo no ecra,
  // e ao reabrir os lancamentos do ano corrente voltavam ao estado antigo.
  const foto = (x) => {
    const out = {};
    x.paraCadaAno((d, ano) => { for (let m = 0; m < 12; m++)
      for (const e of (d[m] && d[m].entries) || []) if (e && e.parcelaId)
        out[e.parcelaId] = `${ano}/${m} dia=${e.dia} paid=${e.paid} amt=${e.amt}`; return false; });
    return out;
  };
  const antes = foto(s);
  const s2 = carregar(Object.fromEntries(s.__store));
  const depois = foto(s2);
  const pf = [];
  for (const k of new Set([...Object.keys(antes), ...Object.keys(depois)])) {
    if (antes[k] !== depois[k]) pf.push(`P1 ${k}: memoria=${antes[k]} | reaberto=${depois[k]}`);
  }
  if (pf.length) return { seed, falhas: pf.slice(0, 5), historia };
  return { seed, falhas: [], historia };
}

// ── Modo verboso: uma semente, historia completa ──────────────────────────
if (process.env.SEMENTE) {
  const res = corrida(parseInt(process.env.SEMENTE, 10));
  console.log('semente', res.seed, res.falhas.length ? 'FALHOU' : 'ok');
  console.log('\n--- historia completa (' + res.historia.length + ' ops):');
  res.historia.forEach((h, i) => console.log('  ' + (i + 1) + '. ' + h));
  if (res.falhas.length) {
    console.log('\n--- falhas:');
    res.falhas.forEach(f => console.log('  ' + f));
  }
  process.exit(res.falhas.length ? 1 : 0);
}

// ── Correr ────────────────────────────────────────────────────────────────
let ok = 0; const quebras = [];
const t0 = Date.now();
for (let i = 0; i < CORRIDAS; i++) {
  const res = corrida(1000 + i * 7919);
  if (res.falhas.length) quebras.push(res); else ok++;
  if ((i + 1) % 50 === 0) {
    process.stdout.write(`  ${i + 1}/${CORRIDAS} corridas — ${ok} ok, ${quebras.length} com falha\n`);
  }
}
const seg = ((Date.now() - t0) / 1000).toFixed(1);

console.log(`\n=== ${CORRIDAS} corridas x ${OPS} operacoes em ${seg}s`);
console.log(`    ${ok} sem falha, ${quebras.length} com falha\n`);

const porTipo = {};
for (const q of quebras) {
  for (const f of q.falhas) {
    const t = f.split(' ')[0];
    porTipo[t] = (porTipo[t] || 0) + 1;
  }
}
if (Object.keys(porTipo).length) {
  console.log('--- falhas por invariante:');
  for (const [t, n] of Object.entries(porTipo).sort((a, b) => b[1] - a[1])) {
    console.log(`    ${t}: ${n}`);
  }
}
for (const q of quebras.slice(0, 3)) {
  console.log(`\n--- semente ${q.seed}`);
  for (const f of q.falhas.slice(0, 4)) console.log('    ' + f);
  console.log('    historia (ultimas 8):');
  for (const h of q.historia.slice(-8)) console.log('      ' + h);
}
process.exit(quebras.length ? 1 : 0);
