# Reels v3 (3D de verdade, 13 planos, efeitos sonoros sincronizados)
1. `npm i` · `pip install playwright faster-whisper kokoro-onnx soundfile scipy --break-system-packages` · `mkdir -p saida`
2. Texto em `narr.txt` (corrido, para o alinhamento) e em `frases.txt` (uma frase por linha; `[0.85]` no começo da linha = mais emoção).
   Voz padrão desde 23/12/2026: **Chatterbox pt-BR** (licença MIT, grátis, uso comercial liberado):
   `python3 -m venv --system-site-packages cbv && cbv/bin/pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu && cbv/bin/pip install transformers==5.2.0 diffusers librosa safetensors omegaconf conformer pyloudnorm resemble-perth einops pykakasi onnx faster-whisper soundfile huggingface_hub "setuptools<81" && cbv/bin/pip install --no-deps chatterbox-tts==0.1.7 s3tokenizer`
   `cbv/bin/python voz_nova.py frases.txt narracao.wav voz_ref.wav` (baixa ~3,2 GB de modelo na 1ª vez; em 2 CPUs leva de 10 a 20 min; rode em segundo plano). Ele gera até 4 tomadas por frase e escolhe a melhor. Leia o log: frase com nota abaixo de 0,90 ou palavra trocada = reescreva a frase e rode de novo.
   Reserva, só se o modelo não baixar: `voz_gratis.py` (Kokoro, Apache-2.0).
3. `VEL=1.15 python voz.py narracao.wav narr.txt saida 48,50` alinha cada palavra (o último argumento são índices de palavras antes das quais a pausa é mantida).
4. `planos.py` define os planos pelos índices das palavras (tipos: queda, freeze, papeis, chapado, celular, busca, galeria, silencio, mapa, monta, gratis, pronto, cta; transições: chicote, sobe, zoom, soco, glitch, laminas). Os textos grandes de cada plano ficam em `src.js`.
5. `./faz.sh saida/reel.mp4` renderiza e mixa (-14 LUFS). Antes, confira quadros: `python render.py quadros 1,5,9 && python folha.py`.
Ao postar: rótulo de IA ligado (voz sintética). Nada de cliente, número ou depoimento inventado.
