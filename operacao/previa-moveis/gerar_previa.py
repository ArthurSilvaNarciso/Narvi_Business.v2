#!/usr/bin/env python3
"""Gera a prévia do site de uma loja de móveis planejados no PADRÃO NARVI.

O modelo é o site já vendido (Independência Móveis Planejados, base.html).
Troca nome, cidade, WhatsApp, cores, fotos, projetos, avaliações e FAQ do cliente.

Uso:
    python gerar_previa.py cliente.json saida/
A pasta de saída recebe index.html, logo-circulo.svg e img/ (as fotos já tratadas
por fotos.py devem estar em <pasta do json>/img/ ou em "pasta_fotos" do json).
"""
import copy, html, json, os, re, shutil, sys
from urllib.parse import quote
from bs4 import BeautifulSoup

AQUI = os.path.dirname(os.path.abspath(__file__))
VERMELHOS = ["#E31E24", "#E9203F", "#E8262C", "#e31e24", "#e9203f", "#e8262c"]
NUM_MODELO = "5524998420898"


def wa(num, texto):
    return f"https://wa.me/{num}?text={quote(texto, safe='')}"


def clarear(hexcor, f=0.45):
    h = hexcor.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    r, g, b = (int(c + (255 - c) * f) for c in (r, g, b))
    return f"#{r:02X}{g:02X}{b:02X}"


def monograma(letras, cor):
    letras = html.escape(letras[:2].upper())
    tam = 420 if len(letras) == 1 else 330
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">'
            f'<circle cx="500" cy="500" r="500" fill="#fff"/>'
            f'<circle cx="500" cy="500" r="430" fill="none" stroke="{cor}" stroke-width="34"/>'
            f'<text x="500" y="500" dy=".35em" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" '
            f'font-weight="700" font-size="{tam}" fill="#1E1E1E">{letras}</text></svg>')


def gerar(cfg_path, saida):
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    base_dir = os.path.dirname(os.path.abspath(cfg_path))
    emp, curto = cfg["empresa"], cfg.get("curto", cfg["empresa"].split()[0])
    art = cfg.get("artigo", "a")  # "a Independência" / "o Studio X"
    cid, uf = cfg["cidade"], cfg["uf"]
    num = re.sub(r"\D", "", cfg["whatsapp"])
    num = num if num.startswith("55") else "55" + num
    fone = cfg.get("whatsapp_exibir") or f"({num[2:4]}) {num[4:9]}-{num[9:]}"
    acento = cfg.get("acento", "#E31E24")
    cidades = cfg.get("cidades") or [cid]
    fotos = cfg["fotos"]  # lista de arquivos dentro de img/, na ordem de qualidade (melhores primeiro)
    slot = cfg.get("slots", {})
    f = lambda k, i: slot.get(k, fotos[i % len(fotos)])
    projetos = cfg["projetos"]
    avals = cfg.get("avaliacoes", [])
    nota, n_av = cfg.get("nota", "5,0"), cfg.get("n_avaliacoes", len(avals))
    wm = cfg.get("wordmark", curto.upper())
    corte = cfg.get("wordmark_corte", max(1, len(wm) // 2))
    q_maps = quote(f"{emp} {cid}")
    endereco = cfg.get("endereco", f"{cid} - {uf}")

    src = open(os.path.join(AQUI, "base.html"), encoding="utf-8").read()
    # cores: todo o vermelho do modelo vira a cor de destaque do cliente
    for v in VERMELHOS:
        src = src.replace(v, acento)
    src = src.replace("--acento-claro:#FF6B70", f"--acento-claro:{clarear(acento)}")
    src = src.replace(".wordmark .ch:nth-child(n+7) i", f".wordmark .ch:nth-child(n+{corte + 1}) i")
    src = src.replace(NUM_MODELO, num)
    s = BeautifulSoup(src, "html.parser")

    # ---- head ----
    titulo = f"{emp} | Móveis Planejados em {cid} - {uf}"
    desc = cfg.get("descricao") or (f"Móveis planejados sob medida em {cid} e região: cozinhas, closets, painéis de TV, "
                                    f"quartos e home office. Peça seu orçamento pelo WhatsApp.")
    s.title.string = titulo
    for m in s.find_all("meta"):
        p = m.get("property") or m.get("name")
        if p in ("description", "og:description"): m["content"] = desc
        elif p == "og:title": m["content"] = titulo
        elif p == "robots": m["content"] = "noindex,nofollow"  # prévia não aparece no Google
        elif p in ("og:image", "og:url"): m.decompose()
    for l in s.find_all("link", rel="canonical"): l.decompose()
    for l in s.find_all("link", rel="icon"):
        l["href"] = "logo-circulo.svg"
    for l in s.find_all("link", rel="preload"): l["href"] = f"img/{fotos[0]}"
    ld = {"@context": "https://schema.org", "@type": "FurnitureStore", "name": emp, "telephone": "+" + num,
          "address": {"@type": "PostalAddress", "addressCountry": "BR", "addressLocality": cid, "addressRegion": uf,
                      "streetAddress": endereco}, "areaServed": cidades, "description": desc, "image": f"img/{fotos[0]}"}
    if n_av: ld["aggregateRating"] = {"@type": "AggregateRating", "ratingValue": nota.replace(",", "."), "reviewCount": n_av}
    if cfg.get("instagram"): ld["sameAs"] = [f"https://instagram.com/{cfg['instagram']}"]
    s.find("script", type="application/ld+json").string = "\n" + json.dumps(ld, ensure_ascii=False) + "\n"

    def txt(el, t):
        if el is not None: el.string = t

    # ---- logo / topo / menu ----
    for img in s.find_all("img", src=re.compile("logo-circulo")):
        img["src"] = "logo-circulo.svg"
        if img.get("alt"): img["alt"] = f"Logo {emp}"
    for span in s.select(".top-logo > span"):
        span.clear(); span.append(emp); sm = s.new_tag("small"); sm.string = f"{cid} - {uf}"; span.append(sm)
    nm = s.select_one(".pillnav .nm")
    for c in list(nm.children):
        if isinstance(c, str): c.extract()
    nm.append(curto)
    rod = s.select(".menu-rod > *")
    txt(rod[0], f"WhatsApp {fone}"); txt(rod[1], endereco); txt(rod[2], cfg.get("horario", "Atendimento de segunda a sábado"))

    # ---- hero ----
    mid = s.find(id="heroMid"); mid.clear()
    for i, fo in enumerate(slot.get("hero", fotos[:3])):
        im = s.new_tag("img", src=f"img/{fo}", alt=f"Projeto da {emp}" if art == "a" else f"Projeto do {emp}")
        im["class"] = ["sl", "on"] if i == 0 else ["sl"]
        if i == 0: im["fetchpriority"] = "high"
        else: im["loading"] = "lazy"
        mid.append(im)
    w = s.find(id="wordmark"); w.string = wm; w["aria-label"] = emp
    txt(s.select_one(".hero-base p"), cfg.get("hero_texto", f"Cozinhas, closets, painéis de TV e quartos sob medida em {cid} e região, com acabamento impecável e entrega no prazo combinado."))

    # ---- intro ----
    txt(s.select_one(".intro-txt h2"), cfg.get("intro_titulo", "Móveis que aproveitam cada espaço com muito bom gosto."))
    txt(s.select_one(".intro-txt p"), cfg.get("intro_texto", f"{art.upper()} {curto} projeta, fabrica e monta móveis planejados para casas, apartamentos e empresas. Você aprova o projeto antes da produção e recebe tudo instalado, no prazo combinado."))
    ii = s.select_one(".intro-img img"); ii["src"] = f"img/{f('intro', 3)}"; ii["alt"] = f"Ambiente planejado por {emp}"

    # ---- portfólio ----
    for sp in s.select("#projetos .giga-t span"): sp.string = f"Projetos d{art} {curto}"
    port = s.select_one(".port"); modelo = copy.copy(port.select_one(".card")); port.clear()
    for p in projetos:
        c = copy.copy(modelo)
        link = wa(num, f'Olá! Vi no site o projeto "{p["titulo"]}" e quero um orçamento parecido.')
        for a in c.find_all("a"): a["href"] = link
        c.select_one(".card-img")["aria-label"] = f"Orçar projeto parecido: {p['titulo']}"
        im = c.select_one(".card-img img"); im["src"] = f"img/{p['foto']}"; im["alt"] = p["titulo"]
        c.select_one(".card-h h3").string = p["titulo"]
        dl = c.select_one("dl"); dl.clear()
        for k, v in (("Ambiente", p.get("ambiente", "")), ("Destaque", p.get("destaque", ""))):
            if v:
                dt = s.new_tag("dt"); dt.string = k; dd = s.new_tag("dd"); dd.string = v; dl.append(dt); dl.append(dd)
        port.append(c)

    # ---- processo / cursor ----
    cur = s.find(id="cursorImg")
    for im, fo in zip(cur.find_all("img"), slot.get("cursor", (fotos[4:] + fotos)[:5])): im["src"] = f"img/{fo}"

    # ---- manifesto ----
    linhas = cfg.get("mani_titulo", ["Profissionalismo.", "Pontualidade e bom gosto."])
    for sp, t in zip(s.select("#maniH .l > span"), linhas): sp.string = t
    mi = s.select_one(".mani-img img"); mi["src"] = f"img/{f('mani', 2)}"; mi["alt"] = f"Projeto d{art} {emp}"
    ps = s.select(".mani-t p")
    mt = cfg.get("mani_textos", [f"Da cozinha ao closet, do painel da sala ao quarto: {art} {curto} projeta e fabrica cada móvel sob medida, pensando no espaço e na rotina de quem vai usar.",
                                 "Os clientes destacam o atendimento, a qualidade dos móveis e a entrega dentro do prazo."])
    for p_, t in zip(ps, mt): p_.string = t
    txt(s.select_one(".mani-t .pill-t"), f"Fale com {art} {curto}")

    # ---- por que ----
    pb = s.select_one(".porque-bg img"); pb["src"] = f"img/{f('porque', 1)}"
    for sp in s.select(".porque .giga-t span"): sp.string = f"Por que {art} {curto}"
    cards = cfg.get("porque") or [
        {"rot": "Do projeto à montagem", "titulo": "Tudo em um só lugar", "texto": "Projeto, fabricação e montagem com a mesma equipe."},
        {"rot": "Compromisso", "titulo": "Entrega no prazo", "texto": "Pontualidade e o que foi prometido cumprido."},
        {"rot": "Sob medida", "titulo": "Cada espaço aproveitado", "texto": "Projeto pensado para as suas medidas e a sua rotina."},
        {"rot": "Nota no Google", "titulo": f"{nota} no Google", "texto": f"{n_av} avaliações de clientes."}]
    for div, c in zip(s.select(".porque-cards .pc"), cards):
        div.small.string = c["rot"]; div.h3.string = c["titulo"]; div.p.string = c["texto"]

    # ---- avaliações (só reais, copiadas do Google; sem avaliação, a seção sai) ----
    aval = s.find(id="avaliacoes")
    if avals:
        txt(aval.select_one(".nota b"), nota)
        txt(aval.select_one(".nota span"), f"{n_av} avaliações no Google")
        trilhas = aval.select(".marq-t"); fig = copy.copy(trilhas[0].select_one("figure"))
        lista = (avals * 8)[:max(4, len(avals))]
        for t in trilhas:
            t.clear()
            for a in lista:
                fg = copy.copy(fig)
                fg.blockquote.string = f"“{a['texto']}”"
                fg.select_one(".ini").string = a["autor"][:1].upper()
                d = fg.footer.div; d.clear(); d.append(a["autor"]); spn = s.new_tag("span"); spn.string = "Avaliação no Google"; d.append(spn)
                t.append(fg)
        for a in aval.find_all("a", href=re.compile("google.com/maps")):
            a["href"] = f"https://www.google.com/maps/search/?api=1&query={q_maps}"
    else:
        aval.decompose()
        for a in s.select('a[href="#avaliacoes"]'): a.parent.decompose() if a.parent.name == "li" else a.decompose()

    # ---- simulador ----
    sel = s.select_one("select.sim-select"); sel.clear()
    for c in cidades + ["Outra cidade"]:
        o = s.new_tag("option"); o.string = c; sel.append(o)

    # ---- FAQ ----
    faq = cfg.get("faq") or [
        {"p": "Quanto custa um móvel planejado?", "r": f"Depende do ambiente, das medidas e do acabamento. Mande uma foto e as medidas pelo WhatsApp e {art} {curto} envia o orçamento sem compromisso."},
        {"p": "Vocês fazem a medição no local?", "r": "Sim. A medição é feita no local para cada móvel encaixar perfeitamente."},
        {"p": "Posso ver o projeto antes de fabricar?", "r": "Sim. Você vê o projeto, escolhe cores e acabamentos e aprova tudo antes da fabricação."},
        {"p": "Vocês fazem móveis para empresas?", "r": "Sim. Projetamos móveis para lojas, escritórios e consultórios."},
        {"p": "Atendem quais cidades?", "r": f"Atendemos {', '.join(cidades[:-1]) + ' e ' + cidades[-1] if len(cidades) > 1 else cidades[0]}."}]
    det0 = s.select_one(".faq details"); box = det0.parent; modelo_d = copy.copy(det0); box.clear()
    for q in faq:
        d = copy.copy(modelo_d)
        sm = d.summary; i_ = sm.i; sm.clear(); sm.append(q["p"]); sm.append(i_)
        d.p.string = q["r"]; box.append(d)

    # ---- contato ----
    txt(s.select_one(".contato-t p"), f"Mande uma foto e as medidas do espaço e {art} {curto} envia o orçamento sem compromisso pelo WhatsApp.")
    cd = s.select_one(".contato .cidades"); cd.clear()
    for c in cidades:
        sp = s.new_tag("span"); sp.string = c; cd.append(sp)
    ci = s.select_one(".contato-img img"); ci["src"] = f"img/{f('contato', 5)}"

    # ---- rodapé ----
    rb = s.select_one(".rod-brand div"); rb.b.string = emp; rb.span.string = f"{cid} - {uf}"
    rb.em.string = cfg.get("slogan", "Cada projeto feito com cuidado e atenção aos detalhes.")
    s.select_one("footer.rod")["style"] = f"--marca1:#1E1E1E;--marca2:{acento}"
    fr = s.select_one(".rod-map iframe"); fr["title"] = f"Mapa: {emp}"
    fr["src"] = f"https://www.google.com/maps?q={quote(emp + ', ' + endereco)}&output=embed"
    blocos = s.select(".rod .bloco")
    for b in blocos:
        h = b.h4.get_text()
        if h == "WhatsApp": b.a.string = fone
        elif h == "Instagram":
            if cfg.get("instagram"):
                b.a["href"] = f"https://instagram.com/{cfg['instagram']}"; b.a.string = "@" + cfg["instagram"]
            else: b.decompose()
        elif h == "Endereço": b.span.string = endereco
        elif h == "Horário": b.span.string = cfg.get("horario", "Atendimento de segunda a sábado")
    rm = s.find(id="rodMarca"); rm.select_one(".mb").string = wm[:corte]; rm.select_one(".mp").string = wm[corte:]
    base = s.select(".rod-base span"); base[0].string = f"© 2026 {emp} · {cid} - {uf}"

    # ---- mapa: a página de prévia bloqueia iframe de outros sites, então vai um cartão com link ----
    if not cfg.get("mapa_iframe"):
        mapa = s.select_one(".rod-map"); mapa.clear(); mapa["class"] = ["rod-mapa"]
        a = s.new_tag("a", href=f"https://www.google.com/maps/search/?api=1&query={q_maps}", target="_blank", rel="noopener")
        sm = s.new_tag("small"); sm.string = "Onde estamos"; b_ = s.new_tag("b"); b_.string = endereco
        sp = s.new_tag("span"); sp.string = "Abrir no Google Maps →"
        for x in (sm, b_, sp): a.append(x)
        mapa.append(a)

    # ---- as faixas diagonais são da identidade da Independência: só entram se o cliente pedir ----
    if not cfg.get("faixas"):
        for x in s.select(".slx"): x.decompose()
    # peso do nome gigante igual ao do logo: "forte-fino" (padrão), "fino-forte" ou "igual"
    p1, p2 = {"fino-forte": (300, 800), "igual": (700, 700)}.get(cfg.get("wordmark_peso", "forte-fino"), (700, 400))
    s.head.append(s.new_tag("style")); s.head.find_all("style")[-1].string = (
        f".wordmark{{font-weight:{p1}}}.wordmark .ch:nth-child(-n+{corte}) i{{font-weight:{p1};color:#fff}}"
        f".wordmark .ch:nth-child(n+{corte + 1}) i{{font-weight:{p2};color:#fff}}"
        f".rod .rod-marca .mb{{font-weight:{p1};color:#fff!important}}.rod .rod-marca .mp{{font-weight:{p2};color:rgba(255,255,255,.86)!important}}"
        ".wordmark .ch:last-child{padding-right:.05em;margin-right:-.05em}"
        ".pill.linha-p .pill-t,.pill.linha-p .pill-c{color:var(--tinta)}"
        ".rod{--marca1:#fff!important;--marca2:#fff!important}.proc{border-top:0}"
        ".pc small,.card dt,.nota span,.av footer span,.sim-box small{color:#5F594F}"
        ".hero::after{background:linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.08) 35%,rgba(0,0,0,.22) 60%,rgba(0,0,0,.68))}"
        ".rod-mapa a{display:flex;flex-direction:column;justify-content:flex-end;gap:8px;min-height:200px;padding:24px;background:#171717;border:1px solid rgba(255,255,255,.16);color:#F4F2F0}"
        ".rod-mapa small{font-size:12.5px;color:rgba(255,255,255,.66)}.rod-mapa b{font-weight:400;font-size:20px;line-height:1.3}.rod-mapa span{font-size:14px;margin-top:8px}")

    # ---- aviso de prévia ----
    if not s.select_one(".previa"):
        pv = s.new_tag("div"); pv["class"] = ["previa"]; pv.string = f"Prévia feita pela Narvi para {emp}"
        s.body.append(pv)

    out = str(s)
    out = re.sub(r'var WA = "[^"]*", EMPRESA = "[^"]*"', lambda m: f'var WA = "https://wa.me/{num}", EMPRESA = {json.dumps(emp, ensure_ascii=False)}', out)
    # trava: nada do modelo pode sobrar
    restos = [t for t in ("Independ", "Valença", "Adriano", "Higor", "Durval", "98420898", "Ingrid", "Gisela") if t in out]
    if restos:
        raise SystemExit(f"ERRO: sobrou texto do modelo: {restos}")

    os.makedirs(os.path.join(saida, "img"), exist_ok=True)
    open(os.path.join(saida, "index.html"), "w", encoding="utf-8").write(out)
    logo = cfg.get("logo")
    if logo:
        shutil.copy(os.path.join(base_dir, logo), os.path.join(saida, "logo-circulo.svg" if logo.endswith(".svg") else os.path.basename(logo)))
        if not logo.endswith(".svg"):
            out = out.replace("logo-circulo.svg", os.path.basename(logo))
            open(os.path.join(saida, "index.html"), "w", encoding="utf-8").write(out)
    else:
        open(os.path.join(saida, "logo-circulo.svg"), "w").write(monograma(cfg.get("monograma", curto[:1]), acento))
    pasta = os.path.join(base_dir, cfg.get("pasta_fotos", "img"))
    usadas = set(re.findall(r'img/([\w.-]+\.(?:jpe?g|png|webp))', out))
    faltam = [u for u in usadas if not os.path.exists(os.path.join(pasta, u))]
    if faltam:
        raise SystemExit(f"ERRO: fotos que faltam em {pasta}: {faltam}")
    for u in usadas:
        shutil.copy(os.path.join(pasta, u), os.path.join(saida, "img", u))
    print(f"OK: {saida}/index.html · {len(projetos)} projetos · {len(avals)} avaliações · {len(usadas)} fotos")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__); sys.exit(1)
    gerar(sys.argv[1], sys.argv[2])
