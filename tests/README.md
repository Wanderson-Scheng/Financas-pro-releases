# Teste de esforço ao motor de prestações

Corre o motor do GuiaFin **sem interface**, em Node, e atira-lhe sequências
aleatórias de operações a verificar invariantes depois de cada uma.

## Como correr

```sh
node fuzz.js 600 40          # 600 corridas de 40 operações
SEMENTE=24757 node fuzz.js   # uma só semente, com a história toda
node repro2.js               # o caso do cache de anos, isolado
```

Aponta a outro ficheiro com `GUIAFIN_HTML=/caminho/index.html`, útil para
testes de mutação (estragar algo de propósito e confirmar que o teste apanha).

## Como funciona

O `harness.js` avalia o `<script>` da app num contexto V8 com um DOM falso.
O truque é o `getComputedStyle` devolver `display:'none'`: todas as funções de
render saem na primeira linha, ficam gratuitas, e sobra a lógica de dados pura.
Uma ponte no fim do script expõe as globais (`data`, `config`, `installments`,
`curYear`, `curMonth`), que de outro modo ficam presas no escopo do script.

Cada corrida usa um contexto NOVO — reavaliar o script no mesmo contexto faz
colidir os `const` de topo.

## Invariantes

- **I1** lançamento ligado a um plano tem `parcelaId` que existe nesse plano
- **I2** nenhum `parcelaId` aparece em dois lançamentos
- **I3** cada parcela tem no máximo um lançamento
- **I4** o lançamento está no ano/mês que a parcela indica
- **I5** `entry.paid` acompanha `parcela.pago`
- **I6** `entry.amt` é o valor que a parcela manda
- **I8** ids de parcela únicos dentro do plano
- **I9** **dinheiro**: o saldo da conta tem de ser derivável do livro de
  lançamentos (saldo inicial − pagos que saem da conta + receitas pagas)

## Cuidados aprendidos

Duas "falhas" iniciais eram do próprio arnês, não da app:

1. A troca de ano tem de usar o **`setYear()` da app**, não uma reimplementação:
   ele também reaponta a variável `KEY` que o `save()` usa.
2. `apagarPlano(p, false)` não é usado pela app (os dois sítios reais passam
   `true`). Com `false` as pagas saem sem devolver o dinheiro — caminho morto,
   mas dava 86 falsos positivos.

## O que isto já apanhou

`setYear()` não invalidava o cache `_cacheAnos`, e o `save()` não o acertava.
Resultado: ler um ano que não o corrente podia devolver estado velho — e como o
`paraCadaAno` **regrava** o que lê, o obsoleto sobrescrevia o correto.
Antes da correção: 783 de 1000 corridas falhavam, com lançamentos duplicados na
mesma parcela, parcelas no mês errado e saldo divergente. Depois: 0 em 3000.

## 17/09/2026 — formulários, salário, persistência, reset

O arnês passou a ter elementos persistentes por id (`s.__el('fDia').value=…`)
e temporizadores controlados (`s.__marcar()` / `s.__flush()`), por isso o
fuzzer já usa os formulários reais: `openModal`+`saveEntry`,
`openParcelamentoModal`+`saveParcelamento`, e o ecrã do salário.

Invariantes novos:
- **I10** o lançamento do salário de cada mês = a configuração desse mês
- **P1** no fim de cada corrida a app é fechada e reaberta; o que estava em
  memória tem de sobreviver. **Não chamar `save()` antes de reabrir** — isso
  escondia precisamente o bug que o P1 existe para apanhar.

Bugs apanhados e confirmados por mutação:
- mudar o dia/valor de um plano não era gravado no ano corrente
  (`sincronizarPlano` não marcava `mudou` para o dia e ninguém chamava `save`)
- o editor de lançamento de uma prestação era desfeito pela sincronização —
  e o saldo já tinha mexido (I9)
- o render do salário forçava o lançamento a igualar a configuração e mexia
  no saldo: num mês novo um "Salário" lançado à mão ficava a 0

Cenários isolados: `repro_data.js`, `repro_salario.js`, `repro_reset.js`.
