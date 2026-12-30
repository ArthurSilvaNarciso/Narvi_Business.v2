# Reels v4: tipografia + objeto (pedido do Arthur em 29/12/2026)
Referência de ESTRUTURA: @somosmenoo (581 seguidores, 16 reels; um com 121 mil views e 1.163 envios). Aprendemos a estrutura e o ritmo. Nunca copie frase, imagem, marca, cor-limão ou roteiro dele.

## A estrutura (33 a 42 s, 95 a 115 palavras)
1. 0 a 4 s · gancho do contra: "Se eu abrisse uma <negócio>, <o contrário do que todo dono pensa>." Um objeto do ramo, grande, girando ou se montando. Sem logo.
2. 4 a 12 s · por quê: uma cena do dia a dia em 3 imagens, com uma palavra seca no fim ("fechada.").
3. 12 a 21 s · a conta: valor de uma venda × vezes = número grande subindo. Sempre "conta de exemplo" na tela. Nunca prometa resultado.
4. 21 a 27 s · eu faria assim: a solução funcionando no celular (site real de cliente com crédito, ou tela marcada como simulação).
5. 27 a 33 s · fundo verde: "Quer um desse?" "Primeiro a gente faz. Depois você decide." "A prévia é grátis."
6. final · "Comenta: <palavra>", com a palavra sendo digitada.
Ritmo: algo novo na tela a cada 0,8 a 1,2 s; fundo preto > branco > preto > verde; legenda palavra por palavra (linha fina + palavra pesada, destaque em verde); objeto em cima, legenda no meio, 400 px livres embaixo para a interface do Instagram.

## Como fazer
1. `pip install playwright faster-whisper soundfile scipy pillow --break-system-packages`.
2. `frases.txt` (uma frase por linha) e `narr.txt` (tudo corrido, as MESMAS palavras).
3. Voz (uma narração só, qualquer motor, em `narracao.wav`):
   - Voz aprovada pelo Arthur em 30/12/2026: **Julian**, ElevenLabs v4, no SITE do Higgsfield (o conector é outra conta, sem crédito).
     Chrome do Arthur > higgsfield.ai/audio > Model "ElevenLabs v4" > Select voice > Julian > cole o roteiro > Generate (~2,8 créditos).
     O endereço do mp3 está nas propriedades React da linha do histórico; baixe com curl. Nunca compre crédito nem assine plano.
   - Voz gratuita (Chatterbox, Kokoro) foi REPROVADA. Sem crédito = sem reel.
   Transcreva e confira TODOS os números. "são cento" já saiu como "sempre": troque a frase quando embolar.
4. Em `filme.js`, cada `cena(fundo, índice da 1ª palavra, legendas, desenho)` é presa às palavras de `narr.txt`: refaça os índices e DESENHE objetos novos do ramo do dia (SVG/HTML). As cenas de calendário, calculadora, cartões 1 e 2, celular, vitrine e comentário podem ser reaproveitadas; o objeto do gancho e a cena do dia a dia são sempre novos.
5. `DRAMAS=13,68,102 ./faz.sh narracao.wav x quadros` gera a folha de 40 quadros em saida/folha.jpg. Olhe tudo. Depois `./faz.sh narracao.wav saida/reel.mp4` (DRAMAS = índices de palavras que mantêm a pausa antes).
6. Transcreva o vídeo pronto e compare com o roteiro.
