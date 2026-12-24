#!/usr/bin/env python3
"""Revisão automática da prévia. Uso: python conferir.py saida/ cliente.json [pasta_prints] [endereço publicado]
Sai com erro se algo reprovar. Os prints são para o revisor OLHAR (agentes_previa.json)."""
import json, os, re, sys
from bs4 import BeautifulSoup
from PIL import Image
from playwright.sync_api import sync_playwright

pasta, cfg = os.path.abspath(sys.argv[1]), json.load(open(sys.argv[2], encoding="utf-8"))
prints = sys.argv[3] if len(sys.argv) > 3 else "prints"; os.makedirs(prints, exist_ok=True)
h = open(f"{pasta}/index.html", encoding="utf-8").read(); s = BeautifulSoup(h, "html.parser"); R = []
def ok(nome, cond, det=""): R.append((bool(cond), nome, det))
num = re.sub(r"\D", "", cfg["whatsapp"]); num = num if num.startswith("55") else "55" + num
txt = s.get_text(" ")
ok("nada do modelo", not re.search(r"Independ|Valença|98420898", h))
ok("nome da empresa", cfg["empresa"] in txt); ok("cidade", cfg["cidade"] in txt)
was = set(re.findall(r"wa\.me/(\d+)", h)); ok("WhatsApp certo em todos os links", was == {num}, str(was))
ok("aviso de prévia", "Prévia feita pela Narvi" in txt)
ok("fora do Google", "noindex" in h); ok("sem iframe", not s.find("iframe"))
ok("sem texto provisório", not re.search(r"lorem|exemplo|xxx|undefined|None\b|\{\{", txt, re.I))
ids = {e["id"] for e in s.select("[id]")}
ok("menu aponta para seções que existem", all(a["href"][1:] in ids for a in s.select('a[href^="#"]')))
cards = [i["src"] for i in s.select(".port img")]
ok("8+ projetos, número par, sem foto repetida", len(cards) >= 8 and len(cards) % 2 == 0 and len(set(cards)) == len(cards), str(len(cards)))
ok("todas as imagens com descrição", all(i.has_attr("alt") for i in s.find_all("img")))
av = [f.get_text(strip=True) for f in (s.select_one(".marq-t") or s).select("blockquote")]
ok("avaliações iguais às copiadas do Google", all(any(a["texto"] in t for a in cfg.get("avaliacoes", [])) for t in av))
for f in sorted({i["src"] for i in s.find_all("img") if i["src"].startswith("img/")}):
    im = Image.open(f"{pasta}/{f}"); w = im.width
    ok(f"{f} grande", w >= (3840 if f in [i["src"] for i in s.select("#heroMid img")] else 2000) or im.height >= 2400, f"{im.size}")
    ok(f"{f} até 4 MB", os.path.getsize(f"{pasta}/{f}") < 4e6)
with sync_playwright() as p:
    exe = next((e for e in ("/usr/bin/google-chrome", "/usr/bin/chromium") if os.path.exists(e)), None)
    b = p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
    for nome, w, alt, mob in (("pc", 1440, 900, False), ("tablet", 820, 1180, True), ("cel", 390, 844, True), ("cel-pequeno", 360, 640, True)):
        pg = b.new_context(viewport={"width": w, "height": alt}, has_touch=mob, is_mobile=mob).new_page(); er = []
        pg.on("pageerror", lambda e: er.append(str(e))); pg.on("console", lambda m: er.append(m.text) if "Content Security" in m.text else None); pg.goto(sys.argv[4] if len(sys.argv) > 4 else f"file://{pasta}/index.html"); pg.wait_for_timeout(3000)
        ok(f"{nome}: sem erro de script", not er, str(er)[:200])
        ok(f"{nome}: sem rolagem lateral", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        r = pg.evaluate("(()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('wordmark'));const b=r.getBoundingClientRect();return b.left>=-2&&b.right<=innerWidth+2})()")
        ok(f"{nome}: nome gigante inteiro na tela", r)
        H = pg.evaluate("document.documentElement.scrollHeight"); y = n = 0
        while y < H and nome in ("pc", "cel"):
            pg.evaluate(f"window._lenis?_lenis.scrollTo({y},{{immediate:true}}):scrollTo(0,{y})"); pg.wait_for_timeout(1300)
            pg.screenshot(path=f"{prints}/{nome}-{n:02d}.jpg", type="jpeg", quality=82); y += alt - 60; n += 1
        ruins = pg.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length"); ok(f"{nome}: nenhuma imagem quebrada", ruins == 0)
        pg.locator("[data-abre-menu]:visible").first.click(); pg.wait_for_timeout(1200); ok(f"{nome}: menu abre", pg.evaluate("document.getElementById('menu').classList.contains('aberto')"))
    b.close()
for c, n, d in R: print("OK  " if c else "ERRO", n, d if not c else "")
mal = sum(not c for c, *_ in R); print(f"\n{len(R)-mal}/{len(R)} aprovados"); sys.exit(1 if mal else 0)
