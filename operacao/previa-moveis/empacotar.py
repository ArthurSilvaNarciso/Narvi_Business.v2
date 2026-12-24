#!/usr/bin/env python3
"""Deixa a prévia pronta para narvibusiness.com/previa/<slug>/. Uso: python empacotar.py saida/ publicar/ <slug>
O site da Narvi bloqueia script dentro do HTML e scripts do unpkg: aqui eles viram app.js e lenis.min.js."""
import os, re, shutil, sys
from PIL import Image
src, dst, slug = os.path.abspath(sys.argv[1]), os.path.join(os.path.abspath(sys.argv[2]), sys.argv[3]), sys.argv[3]
url = f"https://narvibusiness.com/previa/{slug}/"
shutil.rmtree(dst, ignore_errors=True); os.makedirs(f"{dst}/img")
h = open(f"{src}/index.html", encoding="utf-8").read()
js = re.findall(r"<script>(.*?)</script>", h, re.S)
h = re.sub(r"<script>.*?</script>\s*", "", h, flags=re.S)
h = re.sub(r'https://unpkg\.com/lenis@[^"]+', "lenis.min.js", h)
h = re.sub(r'<meta name="claude:[^>]*>\s*', "", h)
if "noindex" not in h: h = h.replace("<title>", '<meta name="robots" content="noindex,nofollow">\n<title>', 1)
if re.search(r'\son[a-z]+="', h): sys.exit("ERRO: há onclick/onload no HTML; o site da Narvi bloqueia")
h = h.replace("</body>", '<script defer src="app.js"></script>\n</body>', 1)
open(f"{dst}/app.js", "w", encoding="utf-8").write("\n".join(js))
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), "lenis.min.js"), dst)
hero = re.search(r'id="heroMid".*?src="([^"]+)"', h, re.S); hero = hero.group(1) if hero else "img/01.jpg"
for f in sorted(set(re.findall(r'(?:src|href)="((?:img/)?[\w.-]+\.(?:jpe?g|png|webp|svg))"', h))):
    if f.startswith("img/") and f.lower().endswith((".jpg", ".jpeg")):
        i = Image.open(f"{src}/{f}"); icc = i.info.get("icc_profile"); i = i.convert("RGB")
        m = 3840 if f == hero or i.width > 2400 and f'"{f}"' in h[h.find('id="heroMid"'):h.find('id="heroMid"')+1500] else 2400
        if i.width > m: i = i.resize((m, round(i.height * m / i.width)), Image.LANCZOS)
        i.save(f"{dst}/{f}", quality=80, progressive=True, dpi=(400, 400), icc_profile=icc)
    else: shutil.copy(f"{src}/{f}", f"{dst}/{f}")
i = Image.open(f"{dst}/{hero}").convert("RGB"); w, a = i.size; c = min(a, round(w * 630 / 1200)); t = (a - c) // 2
i.crop((0, t, w, t + c)).resize((1200, 630), Image.LANCZOS).save(f"{dst}/capa.jpg", quality=84)
if 'property="og:image"' not in h: h = h.replace("</head>", f'<meta property="og:image" content="{url}capa.jpg"/>\n<meta property="og:url" content="{url}"/>\n</head>', 1)
open(f"{dst}/index.html", "w", encoding="utf-8").write(h)
print(url, round(sum(os.path.getsize(os.path.join(r, x)) for r, _, fs in os.walk(dst) for x in fs) / 1e6, 1), "MB")
