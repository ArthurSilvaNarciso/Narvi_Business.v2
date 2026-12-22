#!/usr/bin/env python3
"""Robôs da Narvi: um robô por alvo real (lead, cliente, cobrança, prévia, site, número, reel).
Programa, não IA: lê as abas do CRM exportadas em JSON e diz o que precisa de atenção.
Nunca manda mensagem nem muda nada: só gera a lista de alertas.

  python robos.py pasta_json/ [dd/mm/aaaa]  -> imprime JSON {"total":N, "por_tipo":{...}, "alertas":[...], "linhas":[...]}
Cada arquivo da pasta é a saída de readCells de uma aba ("Base.json", "Móveis.json", "Cobrança.json"...):
{"rows": {"1": [cabeçalho...], "2": [...], ...}}
"""
import datetime as dt, json, os, re, sys

pasta = sys.argv[1]
HOJE = dt.datetime.strptime(sys.argv[2], "%d/%m/%Y").date() if len(sys.argv) > 2 else dt.date.today()


def aba(nome):
    p = os.path.join(pasta, nome + ".json")
    if not os.path.exists(p): return [], []
    r = json.load(open(p, encoding="utf-8")); r = r.get("value", r).get("rows", r.get("rows", {}))
    ks = sorted(r, key=int)
    if not ks: return [], []
    cab = [str(x or "") for x in r[ks[0]]]
    return cab, [(int(k), r[k]) for k in ks[1:] if r[k] and any(v not in (None, "") for v in r[k])]


def col(cab, padrao):
    for i, h in enumerate(cab):
        if re.search(padrao, h, re.I): return i
    return -1


def v(lin, i):
    if i < 0 or i >= len(lin) or lin[i] is None: return ""
    x = lin[i]
    return str(x.get("shown") or x.get("date") or x.get("time") or "") if isinstance(x, dict) else str(x)


def data(s):
    m = re.search(r"(\d{1,2})/(\d{1,2})(?:/(\d{4}))?", s)
    if not m: return None
    try:
        d = dt.date(int(m.group(3) or HOJE.year), int(m.group(2)), int(m.group(1)))
    except ValueError:
        return None
    return d.replace(year=d.year - 1) if not m.group(3) and (d - HOJE).days > 60 else d


def uteis(a, b):
    n, d = 0, a
    while d < b:
        d += dt.timedelta(days=1)
        if d.weekday() < 6: n += 1
    return n


robos, alertas = [], []


def robo(tipo, alvo, estado, alerta="", prio=3):
    robos.append([tipo, alvo, estado, alerta, HOJE.strftime("%d/%m")])
    if alerta: alertas.append({"prio": prio, "tipo": tipo, "alvo": alvo, "alerta": alerta})


# leads (Base e Móveis): cadência e resposta
for nome in ("Base", "Móveis"):
    cab, linhas = aba(nome)
    ie, isx, iu, iw = col(cab, "empresa"), col(cab, "status"), col(cab, "último contato"), col(cab, "whatsapp")
    for n, l in linhas:
        emp, st, uc = v(l, ie), v(l, isx).lower(), v(l, iu)
        alvo = f"{nome} {n}: {emp} ({v(l, iw)})"; d = data(uc)
        if st in ("", "novo"):
            robo("lead", alvo, "na fila para a 1ª mensagem"); continue
        if re.search(r"respond|quer prévia|interess", st):
            dias = (HOJE - d).days if d else 0
            robo("lead", alvo, st, f"respondeu e está há {dias} dias sem resposta nossa" if dias >= 1 else "", 1 if dias >= 1 else 3)
        elif st in ("enviado",) and d:
            u = uteis(d, HOJE); nxt = "D2" if "abertura" in uc.lower() else "D5" if "D2" in uc else "D10" if "D5" in uc else ""
            alvo_d = {"D2": 2, "D5": 3, "D10": 5}.get(nxt, 99)
            robo("lead", alvo, f"{st}, {u} dia(s) útil(eis) desde o último contato",
                 f"follow-up {nxt} atrasado" if u > alvo_d + 1 else "", 2)
        else:
            robo("lead", alvo, st)

# cobranças
cab, linhas = aba("Cobrança")
ic, iv, ivc, ist = col(cab, "cliente"), col(cab, "valor"), col(cab, "venc"), col(cab, "status")
for n, l in linhas:
    st = v(l, ist).lower(); d = data(v(l, ivc)); alvo = f"{v(l, ic)} R$ {v(l, iv)}"
    if "pago" in st: robo("cobrança", alvo, "pago"); continue
    if d is None: robo("cobrança", alvo, st or "sem data", "vencimento sem data definida", 2); continue
    atraso = (HOJE - d).days
    robo("cobrança", alvo, f"vence {d:%d/%m}" if atraso < 0 else f"{atraso} dia(s) de atraso",
         "atrasado 15+ dias: decidir com o Arthur" if atraso >= 15 else ("vence em até 2 dias" if -2 <= atraso <= 0 else ""), 1)

# prévias esperando o Arthur
cab, linhas = aba("Prévias")
ie, ist, idt = col(cab, "empresa"), col(cab, "status"), col(cab, "data")
for n, l in linhas:
    st = v(l, ist); d = data(v(l, idt)); dias = (HOJE - d).days if d else 0
    robo("prévia", v(l, ie), st, f"prévia esperando o Arthur há {dias} dias" if "aguard" in st.lower() and dias >= 2 else "", 2)

# números de WhatsApp
cab, linhas = aba("Números")
for n, l in linhas:
    st = v(l, 5)
    robo("número", f"{v(l, 1)} {v(l, 0)}", st, "número pausado por aviso do WhatsApp" if st.upper().startswith("PAUSADO") else "", 1)

# reels
cab, linhas = aba("Reels")
idt, ist = col(cab, "data"), col(cab, "status")
hoje_reels = sum(1 for _, l in linhas if v(l, idt).startswith(HOJE.strftime("%d/%m")) and "postado" in v(l, ist).lower())
for n, l in linhas[-60:]:
    robo("reel", f"Reels {n}: {v(l, col(cab, 'tema'))}", v(l, ist))

por = {}
for r in robos: por[r[0]] = por.get(r[0], 0) + 1
alertas.sort(key=lambda a: a["prio"])
print(json.dumps({"total": len(robos), "por_tipo": por, "reels_hoje": hoje_reels, "alertas": alertas,
                  "linhas": [r for r in robos if r[3]] }, ensure_ascii=False))
