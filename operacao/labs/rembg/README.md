# rembg — recorte de fundo (labs)

> **Labs:** não é usado pelos agentes em produção até o Chefe adotar (ver aba "APIs" do CRM).

Remove o fundo de fotos localmente, sem conta, sem chave e sem custo por imagem. Serve para:
- recortar produto/móvel para prévias, cards de feed e catálogo (fundo transparente ou cor da marca);
- recortar pessoa/modelo para compor capas de Reels e anúncios;
- padronizar fotos de loja em tela quadrada com margem.

| Item | Valor |
|---|---|
| Projeto | [danielgatis/rembg](https://github.com/danielgatis/rembg) · [PyPI](https://pypi.org/project/rembg/) |
| Licença do código | MIT |
| Versão fixada | `rembg[cpu,cli]==2.0.98` (publicada em 24/12/2026) |
| Modelo padrão aqui | `isnet-general-use` (Apache-2.0, ~170 MB, baixado 1x do release oficial do rembg) |

## ⚠️ Licença dos modelos
O modelo **padrão do próprio rembg 2.0.98 é o `bria-rmbg` (BRIA RMBG 2.0), licença CC BY-NC 4.0 — proibido para uso comercial**. Por isso o `recortar.py` só aceita modelos liberados:

| Modelo | Licença | Uso |
|---|---|---|
| `isnet-general-use` (padrão) | Apache-2.0 | produto, objeto, pessoa — melhor custo/qualidade em CPU |
| `u2net_human_seg` | Apache-2.0 | pessoas (mais rápido) |
| `u2net` / `silueta` | Apache-2.0 | genérico / mínimo |
| `birefnet-general(-lite)` | MIT | borda mais fina, mas pede 4 GB+ de RAM livre |

Nunca use `rembg i` sem `-m` (cairia no modelo não comercial).

## Instalação (ambiente isolado)
```bash
python3 -m venv .venv-rembg
.venv-rembg/bin/pip install "rembg[cpu,cli]==2.0.98"
export U2NET_HOME="$HOME/.cache/narvi-rembg"   # onde os modelos ficam guardados
```

## Exemplos
```bash
# 1 foto -> PNG transparente
.venv-rembg/bin/python recortar.py foto.jpg recorte.png

# pasta inteira (jpg/png/webp) -> PNGs transparentes
.venv-rembg/bin/python recortar.py fotos/ recortes/

# card quadrado de loja/feed, fundo na cor da marca, margem de 60 px
.venv-rembg/bin/python recortar.py foto.jpg card.jpg --fundo "#F4F1EA" --margem 60 --quadrado

# só pessoas
.venv-rembg/bin/python recortar.py modelo.jpg modelo.png -m u2net_human_seg
```

## Teste do Scout (25/12/2026, nuvem, 2 CPUs, sem GPU)
- `isnet-general-use`: modelo carrega em 0,3 s; **~2,5 s por foto** (480×360 a 624×1350). Recorte limpo de pessoa e carro, incluindo boné, cabelo e mãos.
- `u2net_human_seg`: ~0,9 s por foto; bom para pessoa.
- `birefnet-general-lite` e `bria-rmbg`: estouraram a memória do ambiente de teste (8 GB).
- Limites: cabelo muito solto e objetos translúcidos (vidro) podem precisar de retoque manual.
