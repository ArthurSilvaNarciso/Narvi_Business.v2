#!/usr/bin/env python3
"""Recorte de fundo (labs) da Narvi — adaptador do rembg com modelo de licença comercial.

Uso:
  python recortar.py entrada.jpg saida.png                 # PNG transparente
  python recortar.py fotos/ recortes/                      # pasta inteira (jpg/png/webp)
  python recortar.py foto.jpg card.png --fundo "#FF5A28" --margem 60 --quadrado

Só aceita modelos com licença que permite uso comercial. O padrão do rembg 2.0.98
(bria-rmbg) é CC BY-NC 4.0 — NÃO COMERCIAL — e por isso é bloqueado aqui.
"""
import argparse, os, sys, time
from pathlib import Path

# modelo -> licença dos pesos (todas permitem uso comercial)
MODELOS = {
    "isnet-general-use": "Apache-2.0",   # padrão: bom em produto/objeto, leve (~170 MB), roda em CPU
    "u2net": "Apache-2.0",
    "u2net_human_seg": "Apache-2.0",     # pessoas
    "silueta": "Apache-2.0",             # versão mínima (~40 MB)
    "birefnet-general-lite": "MIT",      # mais fino, pede ~4 GB+ de RAM
    "birefnet-general": "MIT",
}
EXT = {".jpg", ".jpeg", ".png", ".webp"}


def cor(hexa):
    h = hexa.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def processar(sessao, remove, Image, ent, sai, a):
    img = Image.open(ent)
    img.load()
    out = remove(img, session=sessao, post_process_mask=True)  # RGBA
    if a.margem or a.quadrado or a.fundo:
        caixa = out.getchannel("A").getbbox()
        if caixa:
            out = out.crop(caixa)
        w, h = out.size
        W, H = w + 2 * a.margem, h + 2 * a.margem
        if a.quadrado:
            W = H = max(W, H)
        tela = Image.new("RGBA", (W, H), cor(a.fundo) if a.fundo else (0, 0, 0, 0))
        tela.paste(out, ((W - w) // 2, (H - h) // 2), out)
        out = tela
    sai.parent.mkdir(parents=True, exist_ok=True)
    if sai.suffix.lower() in {".jpg", ".jpeg"}:
        out.convert("RGB").save(sai, quality=92)
    else:
        out.save(sai)


def main():
    p = argparse.ArgumentParser(description="Remove o fundo de fotos (rembg, modelo comercial).")
    p.add_argument("entrada")
    p.add_argument("saida")
    p.add_argument("-m", "--modelo", default="isnet-general-use", choices=sorted(MODELOS))
    p.add_argument("--fundo", help="cor de fundo em hex (ex.: #FFFFFF). Sem isso, fica transparente.")
    p.add_argument("--margem", type=int, default=0, help="margem em px ao redor do recorte")
    p.add_argument("--quadrado", action="store_true", help="centraliza numa tela quadrada (feed/loja)")
    a = p.parse_args()

    from PIL import Image
    from rembg import new_session, remove

    ent, sai = Path(a.entrada), Path(a.saida)
    if ent.is_dir():
        pares = [(f, sai / (f.stem + ".png")) for f in sorted(ent.iterdir()) if f.suffix.lower() in EXT]
    else:
        pares = [(ent, sai)]
    if not pares:
        sys.exit("Nenhuma imagem encontrada.")

    t0 = time.time()
    sessao = new_session(a.modelo)
    print(f"modelo {a.modelo} ({MODELOS[a.modelo]}) carregado em {time.time() - t0:.1f}s")
    for e, s in pares:
        t = time.time()
        processar(sessao, remove, Image, e, s, a)
        print(f"ok {e.name} -> {s} ({time.time() - t:.1f}s)")


if __name__ == "__main__":
    main()
