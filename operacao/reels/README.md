# Reels da Narvi (motion feito só com código)

Motor: `reel.html` desenha cada quadro a partir de um roteiro JSON; `render_reel.py` filma
1080x1920 a 30 fps e junta uma trilha própria gerada no script (sem música de terceiros).

    pip install playwright numpy --break-system-packages && python -m playwright install chromium
    python render_reel.py roteiro.json reel.mp4 --quadros 1.5,6,12   # confere quadros
    python render_reel.py roteiro.json reel.mp4                      # vídeo final (~1 min)

## Cenas (campo "tipo", "dur" em segundos)
- `gancho`  {eyebrow, linhas[]}            texto grande palavra por palavra + mascote
- `dor`     {titulo, itens[]}              itens com ✕; comece o item com "✓ " para virar ✓ (mito x verdade, antes/depois)
- `virada`  {eyebrow, titulo, tela?}       celular entrando com o site modelo (assets/modelo-celular.jpg)
- `conversa`{eyebrow, titulo, msgs[{de:"cliente"|"narvi", txt}]}  ilustração genérica, sem nome de cliente real
- `passos`  {titulo, passos[[título, texto]]}
- `cta`     {titulo, texto, palavra}

`*palavra*` = destaque verde-limão. Reel bom: 15 a 25 s, gancho em até 2 s, uma história
(problema → virada → como funciona → chamada). Nada de preço, número inventado, cliente ou
depoimento inventado, logo de outra marca. Área segura: nada importante nos 300 px de baixo
nem nos 150 px da direita (botões do Instagram).
