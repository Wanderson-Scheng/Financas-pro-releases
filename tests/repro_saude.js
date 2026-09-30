'use strict';
const { carregar } = require('./harness.js');
const vazio = () => { const d={}; for(let m=0;m<12;m++) d[m]={entries:[],loans:[],savings:[],futureDebts:[],
  salaryConfig:{base:0,kmRate:.13,kmDriven:0,extras:[]}}; return d; };
const s = carregar({});
const p = s.__p;
p.curYear=2026; p.curMonth=9; p.data=vazio(); p.installments=[];
p.config.accountsList=[{id:'a',name:'Conta',type:'checking',cur:'EUR',balance:0,isDefault:true}];
// Setembro fica VAZIO (reset). Outubro e Novembro com dados diferentes.
const por=(m,inc,gasto)=>{
  p.data[m].entries.push({id:'i'+m,desc:'Salário',cat:'income',amt:inc,previsto:inc,paid:'yes',isSalary:true});
  p.data[m].entries.push({id:'g'+m,desc:'Gastos',cat:'extra',amt:gasto,previsto:gasto,paid:'yes'});
  p.data[m].salaryConfig.base=inc;
};
por(9, 2000, 500);    // Outubro: gasta 25%
por(10, 2000, 1800);  // Novembro: gasta 90%
s.save();
const ler = () => (s.document.getElementById('healthMeters').innerHTML||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,90);
p.curMonth=10; s.renderHealthScore(); const nov=ler();
p.curMonth=9;  s.renderHealthScore(); const out=ler();
console.log('Novembro ->', nov);
console.log('Outubro  ->', out);
// Voltar a um mes cujo ANTERIOR esta vazio tem de redesenhar os medidores.
const ok = out.includes('25%') && out.includes('1.500') && out !== nov;
console.log(ok ? '\nOK: os medidores acompanham o mes' : '\nFALHOU: medidores presos no mes anterior');
process.exit(ok ? 0 : 1);
