import json,sys
P=json.load(open('saida/palavras.json')); w=lambda i:P[i]['ini']; f=lambda i:P[i]['fim']
q=[('queda',0,dict(letreiro='VERMELHO EM TUDO · SEM SINAL DE VOLTA ·',imp=[1,4])),('freeze',w(5)-.12,dict(tr='glitch',imp=[9])),('papeis',w(10)-.06,dict(tr='sobe')),('chapado',w(16)-.12,dict(tr='soco',imp=[19])),
('celular',w(20)-.08,dict(tr='chicote',imp=[27])),('busca',w(31)-.06,dict(tr='laminas',leg=1,escura=1,legY=1610,consulta='móveis planejados',demo=1,res=[['Sua Marcenaria','Site com fotos e orçamento'],['Outra marcenaria','Sem site'],['Mais uma','Sem site']])),
('galeria',w(43)-.04,dict(tr='zoom',leg=1,legY=1530)),('silencio',w(51)-.1,dict(tr='corte')),('mapa',w(53)-.12,dict(tr='soco',imp=[59],leg=1,legY=1500)),('monta',w(61)-.1,dict(tr='laminas',leg=1,legY=1640)),
('gratis',w(73)-.1,dict(tr='soco',imp=[74])),('pronto',w(76)-.1,dict(tr='chicote',leg=1,escura=1,legY=1655)),('cta',w(82)-.12,dict(tr='laminas',imp=[83],palavra='PRÉVIA'))]
L=[]
for i,(t,a,o) in enumerate(q): L.append(dict(tipo=t,ini=round(max(0,a),3),fim=round(q[i+1][1] if i+1<len(q) else P[-1]['fim']+.95,3),**o))
json.dump(dict(palavras=P,planos=L,cfg={}),open('saida/filme.json','w'),ensure_ascii=False)
print([(l['tipo'],l['ini']) for l in L],L[-1]['fim'])
