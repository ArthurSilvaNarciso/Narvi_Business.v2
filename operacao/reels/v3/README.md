# Reels v3 (3D de verdade, 13 planos, efeitos sonoros sincronizados)
1. `npm i` · `pip install playwright faster-whisper kokoro-onnx soundfile scipy --break-system-packages` · `mkdir -p saida`
2. Texto em `narr.txt`. Voz: ElevenLabs v4 Turbo no Higgsfield (padrão de qualidade, voz Andre, stability 0.35, ~1,35 crédito) ou `voz_gratis.py`.
3. `python voz.py narracao.mp3 narr.txt saida 48,50` alinha cada palavra (o último argumento são índices de palavras antes das quais a pausa é mantida).
4. `planos.py` define os planos pelos índices das palavras (tipos: queda, freeze, papeis, chapado, celular, busca, galeria, silencio, mapa, monta, gratis, pronto, cta; transições: chicote, sobe, zoom, soco, glitch, laminas). Os textos grandes de cada plano ficam em `src.js`.
5. `./faz.sh saida/reel.mp4` renderiza e mixa (-14 LUFS). Antes, confira quadros: `python render.py quadros 1,5,9 && python folha.py`.
Ao postar: rótulo de IA ligado (voz sintética). Nada de cliente, número ou depoimento inventado.
