# narvi business

Site institucional da narvi business — empresa de soluções tecnológicas. Página
única, com o mascote camaleão animado em vídeo recortado, construída em React +
Vite + Tailwind.

Produção: https://narvi-virid.vercel.app

---

## Rodando localmente

Requer Node 18 ou superior.

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

| Comando           | O que faz                                            |
| ----------------- | ---------------------------------------------------- |
| `npm run dev`     | Servidor de desenvolvimento com hot reload            |
| `npm run build`   | Checagem de tipos (`tsc -b`) + build de produção      |
| `npm run preview` | Serve o conteúdo de `dist/` para conferir o build     |

---

## Estrutura

```
src/
  App.tsx              Composição das seções
  brand.ts             Cores da marca e itens de navegação
  index.css            Reset + camadas do Tailwind
  assets/
    narvi-mark.png     Símbolo da marca com transparência
    chameleon-stacked.mp4   Mascote: cor em cima, máscara embaixo
    chameleon-still.png     Quadro estático de reserva
  components/
    Nav.tsx            Cabeçalho fixo + menu lateral
    Logo.tsx           Símbolo + lockup NARVI / BUSINESS
    Hero.tsx           Primeira dobra, letreiro de fundo, mascote
    Mascot.tsx         Recomposição do alpha via WebGL
    About.tsx          Sobre + pilares + números
    Solutions.tsx      Seis frentes de atuação
    Testimonials.tsx   Depoimentos
    Faq.tsx            Perguntas frequentes (acordeão)
    Contact.tsx        Formulário + canais de contato
    Footer.tsx         Rodapé
scripts/
  build-mascot.py      Regenera os assets do mascote
  inline-site.py       Empacota o site numa página HTML única
reference/             Material de origem (logo, vídeos brutos do mascote)
```

---

## Identidade visual

Os tokens ficam em [`src/brand.ts`](src/brand.ts) e são a fonte única de verdade
para cor — nada de hex solto pelos componentes.

| Token   | Valor     | Onde aparece                          |
| ------- | --------- | ------------------------------------- |
| `mint`  | `#00FFA9` | Topo do gradiente, detalhes sobre verde escuro |
| `green` | `#00C97F` | Gradientes de ícone                   |
| `deep`  | `#007A4D` | Base do gradiente, rótulos de seção   |
| `ink`   | `#00402A` | Botões e superfícies de destaque      |
| `navy`  | `#0A1220` | Títulos sobre fundo claro, rodapé     |
| `wash`  | `#F2FBF7` | Fundo das seções claras               |

**Tipografia.** Montserrat para títulos e para o lockup da marca (`font-display`),
Inter para texto corrido. Ambas carregadas do Google Fonts em `index.html`.

**Logo.** O arquivo original (`reference/narvi-logo.png`) é RGBA e o camaleão é um
*vazado* no quadrado verde, não um desenho branco — ele só parece branco quando
visto sobre fundo claro. Sobre o verde do site ficaria transparente. Por isso o
símbolo em `src/assets/narvi-mark.png` foi gerado achatando o vazado em branco e
removendo apenas o fundo externo, por preenchimento a partir das bordas. O
"NARVI BUSINESS" ao lado é texto em Montserrat, não imagem, para ficar nítido em
qualquer densidade de tela.

---

## O mascote

Esta é a parte não óbvia do projeto e vale entender antes de mexer.

O mascote precisa aparecer **recortado** sobre o gradiente verde, animado em
loop. O caminho ingênuo — vídeo com fundo branco e `mix-blend-mode: darken` —
não funciona aqui: o modo `darken` compara canal a canal, e como o verde da marca
tem o canal vermelho zerado, todas as partes claras do personagem (o suéter creme,
a camisa, o rosto) seriam substituídas por verde.

O segundo caminho, WebM com canal alpha (VP9), funciona no Chrome mas **falha no
Safari**: o iOS reproduz o arquivo e simplesmente descarta o alpha, pintando a
área recortada de preto sólido. Pior, isso não dispara `onError` — do ponto de
vista do navegador o vídeo carregou perfeitamente.

### Solução adotada

O mascote é um **H.264 comum** (`chameleon-stacked.mp4`, 720×1440), com o quadro
dividido em dois andares:

```
┌─────────────┐
│    cor      │  720×720  RGB sobre preto
├─────────────┤
│   máscara   │  720×720  alpha em tons de cinza
└─────────────┘
```

[`Mascot.tsx`](src/components/Mascot.tsx) desenha os dois andares num `<canvas>`
por um shader WebGL que devolve a máscara ao canal alpha:

```glsl
vec3 rgb = texture2D(u_tex, vec2(v_uv.x, v_uv.y * 0.5)).rgb;
float a   = texture2D(u_tex, vec2(v_uv.x, v_uv.y * 0.5 + 0.5)).r;
gl_FragColor = vec4(rgb * a, a);
```

Um arquivo, um caminho de código, transparência em qualquer lugar onde H.264
toque. De quebra ficou mais leve que o WebM com alpha: 828 KB contra 3,9 MB.

O `<video>` fica no DOM com `muted`, `playsInline` e `autoPlay` — ocultá-lo com
`display: none` impediria a decodificação no iOS, então ele é escondido por
opacidade. Quando o WebGL não está disponível, ou quando o sistema pede
**"reduzir movimento"**, o componente troca pela imagem estática. Se o mascote
aparecer parado num iPhone, confira Ajustes → Acessibilidade → Movimento antes de
supor que é bug.

### Regenerando os assets

```bash
pip install numpy imageio-ffmpeg
python scripts/build-mascot.py
```

O script parte de dois vídeos em `reference/`: o mesmo mascote **sobre branco** e
**sobre preto**. Com os dois, o alpha sai exato por diferença, sem chute de
limiar:

```
sobre_branco = C·a + 255·(1−a)
sobre_preto  = C·a
        ⇒  a = 1 − (sobre_branco − sobre_preto) / 255
```

Há um detalhe: o removedor de fundo que produziu a versão sobre preto **apagou o
celular da mão**, por ele ser cinza claro. O script recupera essa região
identificando o maior componente conectado onde o recorte diz "fundo" mas o
original diz "objeto", descartando a sombra do chão pelo formato (larga e
achatada, contra o celular que é alto).

---

## Deploy

Hospedado na Vercel, projeto `narvi`.

```bash
npx vercel deploy --prod
```

O `.vercelignore` mantém `reference/` e `narvi-site.html` fora do upload.

Para gerar uma prévia em arquivo único, sem servidor:

```bash
npm run build
python scripts/inline-site.py
```

---

## Pendências conhecidas

Estes pontos estão no ar hoje e precisam de decisão antes de divulgar o site:

- **Os depoimentos são fictícios.** Marina Alves, Rafael Teixeira, Juliana Costa e
  as empresas citadas em `Testimonials.tsx` foram inventados como preenchimento.
  Precisam ser substituídos por depoimentos reais e autorizados, ou a seção deve
  sair do ar.
- **Os números institucionais são preenchimento.** "+120 projetos", "98% de
  retenção" e "15 dias até o primeiro entregável", em `About.tsx`.
- **Os dados de contato são falsos.** E-mail, telefone, endereço e CNPJ, em
  `Contact.tsx` e `Footer.tsx`.
- **O formulário não envia nada.** Ele valida os campos e mostra confirmação, mas
  não existe backend — a mensagem é descartada. Falta ligar a um serviço de envio.
- **Textos gerados como ponto de partida.** Títulos e descrições das seções foram
  escritos como rascunho e devem ser revisados por quem conhece a operação.
