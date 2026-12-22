#!/usr/bin/env python3
"""Trata as fotos do cliente no PADRÃO DE FOTOS NARVI antes de entrar na prévia.

Uso:
    python fotos.py entrada/ saida_img/ [--hero 3]

- Corrige a rotação do celular (EXIF), descarta repetidas e as muito pequenas.
- As N primeiras (hero) saem com 3840 px no lado maior (4K); as demais com 2400 px.
- Foto menor que o alvo: deve passar ANTES pelo upscale de IA da Higgsfield
  (upscale_image, 4K). Se não passou, este script amplia com Lanczos + nitidez leve
  e marca "upscale-local" no relatório, para o agente refazer com IA.
- Exporta JPEG qualidade 95, cor 4:4:4 (sem perda de cor), progressivo, 400 dpi.
- Gera relatorio.json com tamanho, nitidez e o que foi feito em cada foto.
Ordem: os arquivos entram em ordem alfabética; renomeie 01-, 02-... para escolher o hero.
"""
import hashlib, json, os, sys
from PIL import Image, ImageFilter, ImageOps, ImageStat

HERO, GALERIA, DPI, QUAL = 3840, 2400, (400, 400), 95
EXT = (".jpg", ".jpeg", ".png", ".webp", ".heic")


def nitidez(im):
    g = im.convert("L").resize((800, int(800 * im.height / im.width)))
    return round(ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0], 1)


def tratar(entrada, saida, n_hero=3):
    os.makedirs(saida, exist_ok=True)
    arqs = sorted(a for a in os.listdir(entrada) if a.lower().endswith(EXT))
    vistos, rel, i = set(), [], 0
    for a in arqs:
        p = os.path.join(entrada, a)
        h = hashlib.md5(open(p, "rb").read()).hexdigest()
        if h in vistos:
            rel.append({"arquivo": a, "status": "repetida, descartada"}); continue
        vistos.add(h)
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        lado = max(im.size)
        if lado < 600:
            rel.append({"arquivo": a, "status": f"pequena demais ({im.size}), descartada"}); continue
        i += 1
        alvo = HERO if i <= n_hero else GALERIA
        acao = "reduzida"
        if lado < alvo:
            acao = "upscale-local (refazer com IA se ficar mole)"
            f = alvo / lado
            im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
            im = im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2))
        elif lado > alvo:
            f = alvo / lado
            im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
        else:
            acao = "mantida"
        nome = f"{i:02d}.jpg"
        im.save(os.path.join(saida, nome), "JPEG", quality=QUAL, subsampling=0, optimize=False,
                progressive=True, dpi=DPI)
        rel.append({"arquivo": a, "saida": nome, "uso": "hero" if i <= n_hero else "galeria",
                    "original": f"{lado}px", "final": f"{max(im.size)}px", "dpi": 400,
                    "nitidez": nitidez(im), "acao": acao, "vertical": im.height > im.width})
    json.dump(rel, open(os.path.join(saida, "relatorio.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for r in rel:
        print(r)
    return rel


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(1)
    n = int(sys.argv[sys.argv.index("--hero") + 1]) if "--hero" in sys.argv else 3
    tratar(sys.argv[1], sys.argv[2], n)
