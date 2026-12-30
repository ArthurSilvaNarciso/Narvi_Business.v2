# Prévia de site para móveis planejados (padrão Narvi)

O modelo é o site da Independência Móveis Planejados, que já foi vendido e está no ar
(`base.html`). Toda prévia de marcenaria ou loja de planejados sai deste padrão: muda
só o que é do cliente.

## Passo a passo (agente de prévias)

1. **Fotos do cliente**: pegar de 8 a 14 fotos de ambientes prontos no Instagram ou no
   Google Maps da empresa (nunca de outra empresa, nunca de banco de imagens). Hero = os
   3 melhores ambientes, horizontais, nítidos, de tipos diferentes.
2. **Upscale de IA** nas fotos com menos de 2400 px (hero: menos de 3840 px):
   Higgsfield `media_import_url` + `upscale_image` em 4K. Conferir se a foto não ficou
   com cara de IA (texto, rosto, linhas tortas). Se ficou, usar a original.
3. **Tratamento**: `python fotos.py brutas/ img/ --hero 3`
   (3840 px no hero, 2400 px na galeria, JPEG 95, cor 4:4:4, 400 dpi, sem repetidas).
4. **Config**: copiar `exemplo.json` para `cliente.json` e preencher com dados REAIS do
   Google/Instagram (nome, cidade, WhatsApp, endereço, nota, nº de avaliações, avaliações
   copiadas do Google com o primeiro nome do autor). Sem avaliação real, deixe a lista
   vazia: a seção sai sozinha. Nunca inventar depoimento.
5. **Gerar**: `python gerar_previa.py cliente.json saida/`
   (o script trava se sobrar qualquer texto da Independência).
6. **Conferir**: `python conferir.py saida/ cliente.json prints/` tem que dar tudo OK. Depois,
   OLHE todos os prints e passe pelos papéis de `agentes_previa.json`, um por um. Reprovou, corrija e repita.
7. **Empacotar**: `python empacotar.py saida/ publicar/ <slug>`. O site da Narvi bloqueia script dentro do
   HTML; aqui ele vira arquivo separado e as fotos ficam leves para o celular.
8. **Publicar** em `https://narvibusiness.com/previa/<slug>/` pelo Gerenciador de arquivos da Hostinger
   (hPanel, Chrome do Arthur). Criar a pasta `public_html/previa/<slug>` e `img` dentro dela e enviar os
   arquivos (até 3,8 MB por envio). Só mexer na pasta desse cliente. Pediu login: parar e avisar o Arthur.
9. **Conferir publicado**: abrir o link no Chrome e olhar topo, menu, fotos e rolagem até o fim.
10. **Enviar ao cliente**: desde 23/12/2026 o Arthur autorizou o envio automático da prévia que passou por
   toda a revisão. O link já nasce aberto, não precisa compartilhar nada. Registrar na aba "Prévias".

## Fotos pelo Instagram (testado em 30/12/2026, Essência)

Na aba do perfil, com o Chrome do Arthur:
1. JavaScript: role a página de 600 em 600 px (900 ms cada) guardando num `Map` o link do post, `img.currentSrc`
   e `naturalWidth` de cada `a[href*="/p/"] img` (pule os de vídeo). A grade já vem no tamanho original (até 4096 px).
2. Mostre todas numa grade numerada por cima da página, tire um print e escolha de 12 a 19: ambientes prontos,
   arrumados, de tipos diferentes, sem gente, sem texto por cima.
3. Junte as escolhidas num `Blob` só, baixe por um link com `download="<slug>-fotos.bin"` e devolva a lista `n:tamanho`.
4. `device_stage_files` com `C:\\Users\\tutun\\Downloads\\<slug>-fotos.bin`, depois `dividir.py`.
Logo: a foto de perfil do WhatsApp do cliente tem 640 px (elemento `image` dos dados do contato). Recorte o círculo em PNG.

## O que olhar sempre nos prints

- Topo: a 1ª foto é a mais bonita e arrumada (nada de louça, detergente, galão de água).
- Nome gigante com a última letra inteira. Botões com o texto legível.
- `folhas.py` (rodar na pasta que tem `prints/`) junta os prints em duas folhas para olhar de uma vez.

## Regras

- Exclusividade: nada de prévia com este modelo para marcenaria de **Valença - RJ**
  (contrato da Independência).
- A cor de destaque (`acento`) e o peso do nome (`wordmark_peso`: `forte-fino`, `fino-forte`, `igual`)
  saem do logo do cliente. As faixas diagonais são da Independência: não use `faixas`.
- 400 dpi é a marcação de impressão pedida pelo Arthur; no site o que conta é o
  tamanho em pixels (3840/2400).
