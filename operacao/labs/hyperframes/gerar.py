#!/usr/bin/env python3
"""Gera a composição HyperFrames (projeto/index.html) a partir de um JSON simples.
Uso: python3 gerar.py exemplo.json  &&  ./render.sh saida/teste.mp4
LABS: não é usado em produção até o Chefe adotar."""
import json, sys, html
c = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "exemplo.json", encoding="utf-8"))
dur = float(c.get("dur", 3))
sub = html.escape(c.get("sub", ""))
titulo = c.get("titulo", "")  # aceita <br>
pagina = f"""<!doctype html>
<html lang="pt-BR" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
  * {{ margin:0; padding:0; box-sizing:border-box; }}
  html, body {{ width:1080px; height:1920px; overflow:hidden; background:{c.get('fundo','#0d0f14')}; }}
  #root {{ width:100%; height:100%; display:flex; align-items:center; justify-content:center;
          font-family:"Inter", system-ui, sans-serif; }}
  #titulo {{ color:{c.get('texto','#fff')}; font-size:110px; font-weight:800; letter-spacing:-0.03em;
            line-height:1.05; text-align:center; }}
  #sub {{ position:absolute; bottom:520px; color:{c.get('destaque','#7cf2c4')}; font-size:44px; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{dur}" data-width="1080" data-height="1920">
  <h1 id="titulo" class="clip" data-start="0" data-duration="{dur}" data-track-index="0">{titulo}</h1>
  <p id="sub" class="clip" data-start="0" data-duration="{dur}" data-track-index="1">{sub}</p>
</div>
<script>
  window.__timelines = window.__timelines || {{}};
  const tl = gsap.timeline({{ paused: true }});
  tl.fromTo("#titulo", {{opacity:0, y:120, scale:.9, filter:"blur(10px)"}},
                       {{opacity:1, y:0, scale:1, filter:"blur(0px)", duration:.6, ease:"power4.out"}}, 0.1);
  tl.fromTo("#sub", {{opacity:0, y:40}}, {{opacity:1, y:0, duration:.4, ease:"back.out(2)"}}, 0.7);
  tl.to("#titulo", {{scale:1.06, duration:{max(dur-1.1,0.1)}, ease:"none"}}, 1.1);
  window.__timelines["main"] = tl;
  tl.seek(0);
</script>
</body>
</html>
"""
open("projeto/index.html", "w", encoding="utf-8").write(pagina)
print("ok projeto/index.html", dur, "s")
