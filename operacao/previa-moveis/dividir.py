#!/usr/bin/env python3
"""Separa o .bin baixado do Chrome em fotos. Uso: python -I dividir.py fotos.bin brutas/ "2:49508 3:690802 ..." (a lista que o JavaScript devolveu)."""
import os, sys
from PIL import Image, ImageDraw
b = open(sys.argv[1], "rb").read(); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
itens = [tuple(map(int, x.split(":"))) for x in sys.argv[3].split()]
if sum(s for _, s in itens) != len(b): sys.exit("ERRO: o tamanho não bate, baixe de novo")
W = Image.new("RGB", (7 * 300, -(-len(itens) // 7) * 400), "white"); p = 0
for i, (k, s) in enumerate(itens):
    f = f"{out}/{k:02d}.jpg"; open(f, "wb").write(b[p:p + s]); p += s
    im = Image.open(f).convert("RGB"); print(k, im.size); im.thumbnail((296, 396))
    x, y = i % 7 * 300, i // 7 * 400; W.paste(im, (x, y)); ImageDraw.Draw(W).text((x + 5, y + 5), str(k), fill="red", font_size=36)
W.save("folha-fotos.jpg")
