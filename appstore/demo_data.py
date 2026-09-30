#!/usr/bin/env python3
# Dados de DEMONSTRACAO para os prints da App Store.
# Tudo ficticio: nome, contas, valores. Nada aqui vem das financas reais.
import sqlite3, sys, json, time

DB = sys.argv[1]
YEAR = 2026
CUR_M = 8  # setembro

_id = [1700000000000]
def uid():
    _id[0] += 7
    return str(_id[0])

def E(desc, cat, amt, paid='yes', fixed=False, dia=None, card=False, extra=None):
    e = {"id": uid(), "desc": desc, "cat": cat, "amt": amt, "previsto": amt,
         "paid": paid, "isFixed": fixed, "cur": "EUR"}
    if dia: e["dia"] = dia
    if card: e["paidViaCard"] = True
    if extra: e.update(extra)
    return e

def mes_vazio():
    return {"entries": [], "loans": [], "savings": [], "futureDebts": [],
            "salaryConfig": {"base": 0, "kmRate": 0.13, "kmDriven": 0, "extras": []}}

SAL = 2400.0

# ── Contas ────────────────────────────────────────────────────────────────
ACC_C = "acc_demo_corrente"
ACC_P = "acc_demo_poupanca"
ACC_K = "acc_demo_cartao"

config = {
    "accounts": {"novobanco": 0, "novobanco_poupanca": 0, "revolut": 0},
    "bankNames": {"novobanco": "", "novobanco_poupanca": "", "revolut": ""},
    "emergencyGoal": 6000, "emergencyVal": 0, "creditLimit": 0,
    "countryCode": "pt", "profession": "employee",
    "accountsList": [
        {"id": ACC_C, "name": "Conta Corrente", "type": "checking", "cur": "EUR",
         "balance": 3240.50, "cardColor": "blue", "iban": "", "accNumber": "", "isDefault": True},
        {"id": ACC_P, "name": "Poupança", "type": "savings", "cur": "EUR",
         "balance": 8500.00, "cardColor": "green", "iban": "", "accNumber": "", "isDefault": False},
        {"id": ACC_K, "name": "Cartão Gold", "type": "cartao", "cur": "EUR",
         "balance": 0, "cardColor": "dark", "iban": "", "accNumber": "",
         "isDefault": False, "creditLimit": 2500},
    ],
}

# ── Parcelamentos ─────────────────────────────────────────────────────────
P1, P2, P3, P4, P5 = ("inst_demo_1", "inst_demo_2", "inst_demo_3",
                      "inst_demo_4", "inst_demo_5")

def parcelas(pid, base, n, ano0, mes0, pagas):
    out = []
    for i in range(n):
        mm = mes0 + i
        a, m = ano0 + mm // 12, mm % 12
        p = {"id": pid + "_p" + str(i + 1), "num": i + 1, "ano": a, "mes": m,
             "dia": 8, "valor": base, "pago": i < pagas,
             "valorPago": base if i < pagas else None,
             "dataPago": ("%d-%02d-08" % (a, m + 1)) if i < pagas else None,
             "entryId": None, "custom": False}
        out.append(p)
    return out

installments = [
    {"id": P1, "desc": "iPhone 17 Pro", "note": "", "totalParcelas": 12, "baseAmt": 89.90,
     "cat": "extra", "isFixed": False, "paidViaCard": False, "status": "active",
     "startYear": YEAR, "startMonth": 5, "payments": [],
     "parcelas": parcelas(P1, 89.90, 12, YEAR, 5, 4)},
    {"id": P2, "desc": "Sofá da sala", "note": "", "totalParcelas": 10, "baseAmt": 64.50,
     "cat": "extra", "isFixed": False, "paidViaCard": False, "status": "active",
     "startYear": YEAR, "startMonth": 3, "payments": [],
     "parcelas": parcelas(P2, 64.50, 10, YEAR, 3, 6)},
    # Setembro pago em todos os planos: um so item por pagar custa os 6
    # pontos do bonus "zero pendentes" e derrubava o ecra inicial de 80 para 72.
    {"id": P3, "desc": "Máquina de lavar", "note": "", "totalParcelas": 10, "baseAmt": 45.20,
     "cat": "extra", "isFixed": False, "paidViaCard": False, "status": "active",
     "startYear": YEAR, "startMonth": 6, "payments": [],
     "parcelas": parcelas(P3, 45.20, 10, YEAR, 6, 3)},
    {"id": P4, "desc": "Bicicleta elétrica", "note": "", "totalParcelas": 8, "baseAmt": 52.50,
     "cat": "extra", "isFixed": False, "paidViaCard": False, "status": "active",
     "startYear": YEAR, "startMonth": 7, "payments": [],
     "parcelas": parcelas(P4, 52.50, 8, YEAR, 7, 2)},
    # Acaba este mes: mostra o plano quase completo, com o anel cheio.
    {"id": P5, "desc": "Curso de inglês", "note": "", "totalParcelas": 6, "baseAmt": 78.00,
     "cat": "extra", "isFixed": False, "paidViaCard": False, "status": "active",
     "startYear": YEAR, "startMonth": 3, "payments": [],
     "parcelas": parcelas(P5, 78.00, 6, YEAR, 3, 6)},
]
for p in installments:
    p["payments"] = [{"id": x["id"], "amt": x["valor"], "date": x["dataPago"]}
                     for x in p["parcelas"] if x["pago"]]

# ── Ano ───────────────────────────────────────────────────────────────────
data = {str(m): mes_vazio() for m in range(12)}

# Gastos a descer ao longo do ano: a sobra sobe, a linha do grafico sobe, e
# setembro (o mes dos prints) fica o melhor mes — "^ vs Agosto" em vez de "v".
VAR = [1.16, 1.11, 1.14, 1.07, 1.09, 1.03, 1.05, 0.99, 0.88, 1.0, 1.0, 1.0]

PONTUAIS = [
    ("Revisão do carro", 420.00),
    ("Dentista", 380.00),
    ("Óculos novos", 340.00),
    ("Fim de semana no Porto", 300.00),
    ("Bilhetes de concerto", 250.00),
    ("Roupa de verão", 200.00),
    ("Material escolar", 150.00),
    ("Jantar de aniversário", 90.00),
    None,   # setembro fica limpo: e o mes dos prints
]

for m in range(CUR_M + 1):
    d = data[str(m)]
    d["salaryConfig"]["base"] = SAL
    v = VAR[m]
    ents = [
        E("Salário", "income", SAL, dia=25, extra={"isSalary": True}),
        E("Renda", "rent", 620.00, fixed=True, dia=5),
        E("Eletricidade", "util", round(58.40 * v, 2), fixed=True, dia=12),
        E("Internet + TV", "internet", 39.99, fixed=True, dia=15),
        E("Seguro do carro", "insurance", 42.50, fixed=True, dia=10),
        E("Ginásio", "sub", 29.90, fixed=True, dia=3),
        E("Netflix", "sub", 13.49, fixed=True, dia=20),
        E("Supermercado", "extra", round(172.30 * v, 2), dia=7),
        E("Combustível", "car", round(68.00 * v, 2), dia=14),
        E("Restaurante", "credit", round(38.60 * v, 2), dia=18, card=True),
        E("Farmácia", "extra", round(21.15 * v, 2), dia=22),
    ]
    # Uma despesa pontual por mes, a diminuir ao longo do ano. Sem isto a curva
    # DESCIA: as prestacoes so entram a meio do ano e pesavam mais do que a
    # poupanca nos gastos correntes, o que dava a mensagem errada no print.
    if m < len(PONTUAIS) and PONTUAIS[m]:
        nome, val = PONTUAIS[m]
        ents.append(E(nome, "extra", val, dia=16))
    d["entries"] = ents

# prestacoes como lancamentos nos meses certos
for p in installments:
    for x in p["parcelas"]:
        if x["ano"] != YEAR or x["mes"] > CUR_M:
            continue
        e = E("%s (%d/%d)" % (p["desc"], x["num"], p["totalParcelas"]),
              p["cat"], x["valor"], paid=("yes" if x["pago"] else "no"), dia=x["dia"])
        e["installmentId"] = p["id"]
        e["parcelaId"] = x["id"]
        e["installmentNum"] = x["num"]
        x["entryId"] = e["id"]
        data[str(x["mes"])]["entries"].append(e)

# Setembro sem nada pendente. O bonus de "zero pendentes" e tudo-ou-nada (6
# pontos), por isso um unico item por pagar derrubava a pontuacao abaixo de
# Agosto e o ecra inicial mostrava "gastou 3% menos" ao lado de um "v 4" a
# vermelho — parece um erro. O estado "por pagar" mostra-se nos Movimentos.
# e um pagamento de fatura do cartao
data[str(CUR_M)]["entries"].append(E("Pagamento fatura", "cardpay", 38.60, dia=2))

# poupanca do mes
for m in range(CUR_M + 1):
    data[str(m)]["savings"] = [{"id": uid(), "desc": "Poupança mensal", "amt": 250.00}]

# ── 2027: so as prestacoes que passam o ano ───────────────────────────────
d27 = {str(m): mes_vazio() for m in range(12)}
for p in installments:
    for x in p["parcelas"]:
        if x["ano"] != YEAR + 1:
            continue
        e = E("%s (%d/%d)" % (p["desc"], x["num"], p["totalParcelas"]),
              p["cat"], x["valor"], paid="no", dia=x["dia"])
        e["installmentId"] = p["id"]
        e["parcelaId"] = x["id"]
        e["installmentNum"] = x["num"]
        x["entryId"] = e["id"]
        d27[str(x["mes"])]["entries"].append(e)

# ── Escrever ──────────────────────────────────────────────────────────────
def put(c, k, v):
    c.execute("INSERT OR REPLACE INTO ItemTable (key,value) VALUES (?,?)",
              (k, v.encode("utf-16-le")))

c = sqlite3.connect(DB)
put(c, "fp_config_v17", json.dumps(config, ensure_ascii=False))
put(c, "fp_fin_%d_v18" % YEAR, json.dumps(data, ensure_ascii=False))
put(c, "fp_fin_%d_v18" % (YEAR + 1), json.dumps(d27, ensure_ascii=False))
put(c, "fp_installments_v17", json.dumps(installments, ensure_ascii=False))
put(c, "fp_username_v17", "Sofia")
put(c, "fp_goal_v17", json.dumps(
    {"val": 8500, "goal": 15000, "title": "Viagem ao Japão", "icon": "✈️"}, ensure_ascii=False))
put(c, "fp_tutorial_v17", "1")
put(c, "fp_recent_expanded", "1")
# O PIN fica como esta: ja foi criado (1234) e apaga-lo obrigava a repetir o
# ecra de criacao a cada nova escrita destes dados.
c.commit()

tot = sum(e["amt"] for e in data[str(CUR_M)]["entries"]
          if e["cat"] != "income" and e["paid"] == "yes")
print("setembro — receita %.2f  gastos pagos %.2f  sobra %.2f" % (SAL, tot, SAL - tot))
print("lancamentos em setembro:", len(data[str(CUR_M)]["entries"]))
print("planos:", [(p["desc"], sum(1 for x in p["parcelas"] if x["pago"]), p["totalParcelas"])
                  for p in installments])
