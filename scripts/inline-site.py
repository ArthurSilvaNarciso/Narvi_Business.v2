"""
Empacota o site já compilado numa única página HTML autossuficiente.

Todo o CSS, o JavaScript e os assets binários viram data URI embutidos, de forma
que o arquivo abre sozinho, sem servidor e sem rede — útil para enviar uma
prévia por mensagem ou publicar como artifact.

Uso:  npm run build && python scripts/inline-site.py
Saída: narvi-site.html na raiz (fora do controle de versão)
"""

import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
SAIDA = ROOT / "narvi-site.html"

MIME = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
}

FONTES = (
    "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900"
    "&family=Montserrat:wght@300;400;500;600;700;800;900&display=swap"
)


def main() -> None:
    indice = DIST / "index.html"
    if not indice.exists():
        raise SystemExit("dist/ não encontrado — rode `npm run build` primeiro")

    html = indice.read_text(encoding="utf-8")
    js_nome = re.search(r'src="/assets/(index-[^"]+\.js)"', html).group(1)
    css_nome = re.search(r'href="/assets/(index-[^"]+\.css)"', html).group(1)
    js = (DIST / "assets" / js_nome).read_text(encoding="utf-8")
    css = (DIST / "assets" / css_nome).read_text(encoding="utf-8")

    for asset in sorted((DIST / "assets").iterdir()):
        mime = MIME.get(asset.suffix)
        if not mime:
            continue
        uri = f"data:{mime};base64," + base64.b64encode(asset.read_bytes()).decode()
        js = js.replace(f'"/assets/{asset.name}"', json.dumps(uri))
        css = css.replace(f"/assets/{asset.name}", uri)

    if "/assets/" in js:
        raise SystemExit("sobrou referência a asset no JS — algum tipo não está no mapa MIME")

    SAIDA.write_text(
        "<title>narvi business</title>\n"
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        f'<link rel="stylesheet" href="{FONTES}">\n'
        f"<style>\n{css}\n</style>\n"
        '<div id="root"></div>\n'
        f'<script type="module">\n{js}\n</script>\n',
        encoding="utf-8",
    )
    print(f"{SAIDA.name}: {SAIDA.stat().st_size / 1048576:.2f} MB")


if __name__ == "__main__":
    main()
