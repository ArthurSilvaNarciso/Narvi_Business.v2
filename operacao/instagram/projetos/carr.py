from playwright.sync_api import sync_playwright as P
import os
B='./'
css=f"""<style>@font-face{{font-family:A;src:url({B}r3/archivo.woff2);font-weight:100 900;font-stretch:62% 125%}}*{{margin:0;box-sizing:border-box}}
body{{width:1080px;height:1350px;overflow:hidden;font-family:A;position:relative;background:var(--b);color:var(--t)}}
h1{{position:absolute;left:72px;top:var(--y,132px);font-weight:900;font-stretch:125%;font-size:var(--f,96px);line-height:.96;letter-spacing:-.035em}}h1 b{{color:var(--a)}}
.k{{position:absolute;left:74px;top:72px;font-size:32px;font-weight:700;opacity:.85}}.s{{position:absolute;left:74px;right:74px;font-size:38px;font-weight:600;line-height:1.28}}
.n{{position:absolute;left:72px;right:72px;bottom:56px;display:flex;justify-content:space-between;align-items:center;font-size:32px;font-weight:800}}.n span{{display:flex;align-items:center;gap:16px}}.n img{{width:58px;height:58px;border-radius:50%}}
.d{{position:absolute;left:72px;top:470px;width:860px;border-radius:22px;overflow:hidden;background:#111;box-shadow:0 34px 70px rgba(0,0,0,.42)}}.d u{{display:flex;align-items:center;gap:11px;height:46px;padding:0 20px;text-decoration:none;color:#c9d2cc;font-size:22px;font-weight:600}}.d u i{{width:14px;height:14px;border-radius:50%;background:#55605a}}.d img{{display:block;width:100%}}
.c{{position:absolute;right:66px;top:655px;width:262px;border:9px solid #0b0d0c;border-radius:44px;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.5);background:#0b0d0c}}.c img{{display:block;width:100%;border-radius:35px}}
</style>"""
logo=f'{B}marca/narvi-perfil-1080.png';mas=f'{B}r3/assets/mascote.webp'
rod=lambda t:f'<div class="n"><span><img src="{logo}">narvibusiness</span><span>{t}</span></div>'
G='--b:radial-gradient(90% 80% at 85% 45%,#0f7a4b,#052416 75%);--t:#fff;--a:#B8FF4F';L='--b:#B8FF4F;--t:#07130C;--a:#0b5a34';C='--b:#E9EEE4;--t:#0b2a1b;--a:#0f7a4b'
def proj(v,n,k,nome,txt,site,im):return f'<body style="{v}"><div class="k">{k}</div><h1>{nome}</h1><div class="s" style="top:352px">{txt}</div><div class="d"><u><i></i><i></i><i></i>&nbsp;&nbsp;{site}</u><img src="{B}port/{im}_d.png"></div><div class="c"><img src="{B}port/{im}_c.png"></div>'+rod('Arrasta →')
S=[f'<body style="{G};--y:150px;--f:128px"><h1>Projetos<br>que já estão<br><b>no ar.</b></h1><div class="s" style="top:560px;right:480px">Três projetos que a gente fez. Abre, mexe, confere.</div><img src="{mas}" style="position:absolute;right:20px;top:520px;height:900px">'+rod(''),
proj(L,1,'Site · Valença, RJ','Independência<br>Planejados','Projetos em tela cheia, contato a um toque.','independenciaplanejados.com.br','indep'),
proj(C,2,'Site com orçamento · Embu das Artes, SP','Stay Móveis<br>Artesanais','O cliente escolhe a peça, a cor e monta o orçamento.','staymoveisartesanais.com.br','stay'),
proj(G,3,'Catálogo virtual · Carmo do Cajuru, MG','Platore<br>Movelaria','A coleção inteira num link, com lista de seleção.','platoremovelaria.com.br','platore'),
f'<body style="{L};--y:140px;--f:150px"><h1>O próximo<br>pode ser<br>o seu.</h1><div class="s" style="top:630px;right:470px;font-size:44px">A gente monta a prévia grátis. Você vê pronto e só depois decide.</div><div style="position:absolute;left:72px;top:930px;background:#07130C;color:#B8FF4F;font-weight:900;font-stretch:115%;font-size:52px;padding:34px 46px;border-radius:26px">Comenta PRÉVIA</div><img src="{mas}" style="position:absolute;right:-10px;top:520px;height:900px">'+rod('')]
with P() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1080,'height':1350})
    for i,h in enumerate(S,1):
        open(f't{i}.html','w').write('<meta charset=utf8>'+css+h);g.goto(f'file://{B}port/t{i}.html');g.wait_for_timeout(500);g.screenshot(path=f'projetos-{i}.jpg',type='jpeg',quality=93)
    b.close()
