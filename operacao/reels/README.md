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

## Reel v2 (narração + trilha + motion) — padrão a partir de 22/12/2026

`python build_reel2.py roteiro-queda.json saida.mp4` (ou `--quadros 1,5,9` para conferir antes).
- Voz pt-BR: Piper (`pip install piper-tts --break-system-packages`), baixada sozinha do Hugging Face na 1ª vez. É voz sintética: ao postar, ligar "Rótulo de IA" no Instagram. Melhor ainda: a voz gravada do Arthur.
- Cenas de `reel2.html`: `queda` (gráfico despencando, gancho de quebra de padrão), `titulo`, `busca` (Google no celular), `site` (site rolando no celular), `lista`, `zap` (conversa), `cta` (comentário digitando + mascote). Cada cena tem `fala`; a duração sai da fala.
- Legenda palavra por palavra sincronizada, câmera com chicote/zoom/tremor, celular em 3D, partículas, impacto e whoosh nas trocas.
- Áudio: trilha original gerada no script (sem direitos de terceiros), música abaixa sob a voz (sidechain), master -14 LUFS / -1 dBTP.
- `agentes_reels.json`: os 117 papéis da linha de produção (pesquisa → pauta → gancho/roteiro → arte → voz → trilha → motion → qualidade → publicação → métricas).
- Regras: nada de número, cliente ou depoimento inventado; demonstrações marcadas "Demonstração"; prévia grátis + R$ 500 + R$ 50/mês só quando citado certo.
