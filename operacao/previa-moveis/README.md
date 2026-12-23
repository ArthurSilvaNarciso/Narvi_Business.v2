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
7. **Publicar** como artifact (pasta `saida/` inteira) e registrar na aba "Prévias" do CRM.
8. **Enviar ao cliente**: desde 23/12/2026 o Arthur autorizou o envio automático da prévia que passou por
   toda a revisão. Só envie se o link abrir para qualquer pessoa (`read` = `public`). Artifact novo nasce
   privado e só o Arthur muda isso (Compartilhar > qualquer pessoa com o link).

## Regras

- Exclusividade: nada de prévia com este modelo para marcenaria de **Valença - RJ**
  (contrato da Independência).
- A cor de destaque (`acento`) e o peso do nome (`wordmark_peso`: `forte-fino`, `fino-forte`, `igual`)
  saem do logo do cliente. As faixas diagonais são da Independência: não use `faixas`.
- 400 dpi é a marcação de impressão pedida pelo Arthur; no site o que conta é o
  tamanho em pixels (3840/2400).
