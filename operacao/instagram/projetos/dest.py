import re
s=open('carr.py').read();s=s[:s.index("with P() as p:")]
exec(s)
css2=css.replace('height:1350px','height:1920px').replace('top:470px;width:860px','top:760px;width:880px').replace('right:66px;top:655px;width:262px','right:66px;top:1010px;width:300px').replace('bottom:56px','bottom:250px').replace('.k{position:absolute;left:74px;top:72px','.k{position:absolute;left:74px;top:290px')
def pj(v,k,nome,txt,site,im):return f'<body style="{v};--y:345px;--f:104px"><div class="k" style="font-size:36px">{k}</div><h1>{nome}</h1><div class="s" style="top:590px;font-size:42px">{txt}</div><div class="d"><u><i></i><i></i><i></i>&nbsp;&nbsp;{site}</u><img src="{B}port/{im}_d.png"></div><div class="c"><img src="{B}port/{im}_c.png"></div>'+rod('')
tx=lambda v,h,p,m=1,f=138:f'<body style="{v};--y:330px;--f:{f}px"><h1>{h}</h1><div class="s" style="top:{760 if h.count("<br>")<3 else 880}px;right:{430 if m else 74}px;font-size:48px;line-height:1.3">{p}</div>'+(f'<img src="{mas}" style="position:absolute;right:-20px;top:860px;height:1090px">' if m else '')+rod('')
def passo(v,n,h,p):return f'<body style="{v};--y:640px;--f:128px"><div style="position:absolute;left:62px;top:300px;font-weight:900;font-stretch:125%;font-size:300px;line-height:1;letter-spacing:-.05em;color:var(--a)">{n}</div><h1>{h}</h1><div class="s" style="top:930px;font-size:52px">{p}</div>'+rod('')
sv=''.join(f'<div style="padding:26px 0;border-top:4px solid rgba(7,19,12,.22);font-weight:900;font-stretch:118%;font-size:62px;letter-spacing:-.02em">{x}</div>' for x in['Sites','Automações','IA no WhatsApp','Projetos 3D','Identidade visual','Vídeos','Redes sociais'])
T={'1-projetos-a':pj(L,'Site · Valença, RJ','Independência<br>Planejados','Projetos em tela cheia, contato a um toque.','independenciaplanejados.com.br','indep'),
'1-projetos-b':pj(C,'Site com orçamento · Embu das Artes, SP','Stay Móveis<br>Artesanais','O cliente escolhe a peça, a cor e monta o orçamento.','staymoveisartesanais.com.br','stay'),
'1-projetos-c':pj(G,'Catálogo virtual · Carmo do Cajuru, MG','Platore<br>Movelaria','A coleção inteira num link, com lista de seleção.','platoremovelaria.com.br','platore'),
'2-como-funciona-a':passo(G,'1','Manda<br>as fotos','Do seu trabalho, dos produtos ou do espaço. Pode ser do Instagram mesmo.'),
'2-como-funciona-b':passo(C,'2','Vê a prévia<br>grátis','A gente monta o site com as suas fotos. Você olha antes de pagar qualquer coisa.'),
'2-como-funciona-c':passo(L,'3','Site no ar','Gostou? A gente coloca no ar com o nome da sua empresa.'),
'3-servicos':f'<body style="{L};--y:300px;--f:120px"><h1>O que a<br>Narvi faz</h1><div style="position:absolute;left:74px;right:74px;top:610px">{sv}</div>'+rod(''),
'4-contato':tx(G,'Fala com<br>a gente','WhatsApp<br><b style="color:#B8FF4F;font-size:62px">(24) 99294-2401</b><br><br>Segunda a sábado,<br>das 8h às 20h')}
I={'projetos':'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>','como-funciona':'<path d="M4 6h10M4 12h10M4 18h6"/><path d="M15 17l2.500 2.500L22 14"/>','servicos':'<rect x="3" y="3" width="7.500" height="7.500" rx="1.500"/><rect x="13.500" y="3" width="7.500" height="7.500" rx="1.500"/><rect x="3" y="13.500" width="7.500" height="7.500" rx="1.500"/><rect x="13.500" y="13.500" width="7.500" height="7.500" rx="1.500"/>','contato':'<path d="M21 11.500a8.500 8.500 0 0 1-12.600 7.400L3 21l2-5.300A8.500 8.500 0 1 1 21 11.500z"/>'}
for i,(k,p) in enumerate(I.items(),1):T[f'capa-{i}-{k}']=f'<body style="{G}"><svg viewBox="0 0 24 24" width="400" height="400" style="position:absolute;left:340px;top:760px" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">{p}</svg>'
with P() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1080,'height':1920})
    for n,h in T.items():
        open('t.html','w').write('<meta charset=utf8>'+css2+h);g.goto(f'file://{B}port/t.html');g.wait_for_timeout(400);g.screenshot(path=f'destaques/{n}.jpg',type='jpeg',quality=93)
    b.close()
