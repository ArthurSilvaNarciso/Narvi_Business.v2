# HyperFrames (labs) — vídeo/motion por HTML

> **LABS:** não é usado pelos agentes em produção até o Chefe adotar (ver aba **APIs** do CRM).
> Não substitui `operacao/reels/` — é uma alternativa avaliada para cartelas, aberturas e motion de Reels.

**O que é:** [HyperFrames](https://github.com/heygen-com/hyperframes) (HeyGen) transforma uma página HTML + animação GSAP em MP4.
Licença **Apache-2.0** (sem taxa por render nem limite comercial), ~111 mil estrelas, pacote npm oficial `hyperframes`.
Não precisa de conta nem chave para renderizar localmente (conta só para "share"/estúdio online, que **não** usamos).

**Por que pode melhorar a Narvi:** hoje o `reels/v3/render.py` faz a captura quadro a quadro com Playwright na mão.
O HyperFrames já traz render paralelo, checagem de layout/contraste (`check`), `snapshot` de quadros,
detecção de batida da música (`beats`) e legendas via Whisper — menos código nosso para manter.

## Instalação (versão fixa)
Requisitos: Node 22.19+ e FFmpeg.
```bash
cd operacao/labs/hyperframes
npm ci                     # instala hyperframes@0.10.68 exatamente (package-lock.json)
npx hyperframes telemetry disable   # opcional: o render.sh já desliga por variável de ambiente
```

## Exemplo (3 s vertical 1080×1920)
```bash
python3 gerar.py exemplo.json        # gera projeto/index.html a partir do JSON
./render.sh saida/teste.mp4          # qualidade padrão "looks" (CRF 16); use "draft" para testar rápido
```
Edite `exemplo.json` (título aceita `<br>`, subtítulo, duração, cores) para outra cartela.

**Testado em 24/12/2026** (2 CPUs, 8 GB, sem GPU): 3 s a 30 fps renderizados em ~10 s, MP4 de 1080×1920 correto,
animação de entrada (blur + subida) e subtítulo com efeito "back" ok. Um aviso `404` não bloqueante (recurso opcional do navegador) aparece no log e pode ser ignorado.

## Cuidados
- Não rode `npx hyperframes init` sem `--skip-skills`: por padrão ele oferece instalar skills em `~/.claude/skills`.
- Não use `share`, `publish`, `auth login`, templates "Pro" nem modelos de mídia hospedados (pagos/conta).
- GSAP vem do jsDelivr fixado em 3.15.0 (licença gratuita da GSAP/Webflow, uso comercial permitido).
- Composições devem ser determinísticas: nada de `Math.random()`, `Date.now()` ou fetch.
- Ao postar vídeo com voz sintética: rótulo de IA ligado.
