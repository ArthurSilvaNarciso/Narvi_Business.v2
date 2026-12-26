# Lighthouse — auditoria de SEO técnico e performance (labs)

> **Labs:** não é usado pelos agentes em produção até o Chefe adotar (ver aba "APIs" do CRM).

Audita uma prévia, uma página do nosso site ou o site de um cliente e devolve **notas de SEO, Performance, Acessibilidade e Boas práticas** + a lista do que corrigir, **em português**. Roda local, com o Chrome/Chromium da máquina, sem conta, sem chave e sem custo.

Serve para:
- conferir cada prévia antes de mandar ao cliente (ex.: travar envio se SEO < 90);
- conferir as páginas do site da Narvi depois de mudanças de SEO;
- gerar um diagnóstico do site atual do lead para a abordagem ("seu site tira 42 em celular").

| Item | Valor |
|---|---|
| Projeto | [GoogleChrome/lighthouse](https://github.com/GoogleChrome/lighthouse) · [npm](https://www.npmjs.com/package/lighthouse) |
| Licença | Apache-2.0 |
| Versões fixadas | `lighthouse@13.9.1` (25/12/2026) · `chrome-launcher@1.2.3` |
| Requisitos | Node 22+ e Chrome ou Chromium instalado |

## Instalação
```bash
cd operacao/labs/lighthouse
npm ci            # usa o package-lock.json (versões fixas)
# se o Chrome não for achado sozinho:
export CHROME_PATH=/usr/bin/google-chrome
```

## Exemplos
```bash
# pasta de prévia ou do site (sobe um servidor só em 127.0.0.1, nada é publicado)
node auditar.mjs ../../../public/site-para-marcenaria

# um arquivo HTML
node auditar.mjs caminho/da/previa/index.html --saida relatorios/cliente-x

# site no ar (modo desktop)
node auditar.mjs https://exemplo.com.br --desktop

# trava (código de saída 2) se SEO ficar abaixo de 90 — útil antes de enviar prévia
node auditar.mjs caminho/da/previa --min-seo 90
```

Saída (pasta `relatorio-lighthouse/` por padrão):
- `resumo.md` — notas e lista do que corrigir, do mais importante para o menos;
- `relatorio.html` — relatório completo do Lighthouse em pt-BR (abrir no navegador);
- `relatorio.json` — dados brutos para robôs/painel.

## Teste feito (26/12/2026, 2 CPUs, sem GPU)
- `public/site-para-marcenaria`: Performance 100 · Acessibilidade 100 · Boas práticas 96 · SEO 100 — em ~6 s.
- Página de teste com imagem sem `alt`: Acessibilidade 87 e SEO 91, apontou "Os elementos de imagem não têm atributos `[alt]`"; `--min-seo 95` saiu com código 2.

## Observações
- Modo padrão é **celular** (o que o Google usa para ranquear). `--desktop` para comparar.
- Nota de performance varia um pouco entre rodadas (rede/CPU); compare tendências, não 1 ponto.
- Não envia telemetria (relatório de erros desligado por padrão no uso programático).
