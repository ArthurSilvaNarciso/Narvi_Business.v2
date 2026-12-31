import json,sys
P=json.load(open('saida/palavras.json')); w=lambda i:P[i]['ini']; f=lambda i:P[i]['fim']
q=[('preco',0,dict(imp=[2])),('mito',w(6)-.1,dict(tr='glitch',imp=[10])),('como',w(14)-.1,dict(tr='soco')),('envia',w(20)-.08,dict(tr='chicote')),
('desenha',w(29)-.1,dict(tr='laminas')),('testa',w(41)-.1,dict(tr='zoom',leg=1,escura=1,legY=1660)),('zero',w(53)-.1,dict(tr='soco',imp=[55])),
('rua',w(57)-.1,dict(tr='chicote')),('cta',w(65)-.12,dict(tr='laminas',imp=[66],palavra='SITE'))]
L=[]
for i,(t,a,o) in enumerate(q): L.append(dict(tipo=t,ini=round(max(0,a),3),fim=round(q[i+1][1] if i+1<len(q) else P[-1]['fim']+1.8,3),**o))
json.dump(dict(palavras=P,planos=L,cfg={}),open('saida/filme.json','w'),ensure_ascii=False)
print([(l['tipo'],l['ini']) for l in L],L[-1]['fim'])
