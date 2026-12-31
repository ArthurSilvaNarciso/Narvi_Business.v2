import json,sys
P=json.load(open('saida/palavras.json')); w=lambda i:P[i]['ini']; f=lambda i:P[i]['fim']
q=[('corrida',0,dict(imp=[3])),('dorme',w(4)-.1,dict(tr='glitch',imp=[7])),('noite',w(8)-.1,dict(tr='chicote',leg=1,legY=1660)),('manha',w(17)-.1,dict(tr='sobe')),
('ia',w(27)-.1,dict(tr='zoom',imp=[32])),('chat',w(36)-.08,dict(tr='laminas',leg=1,escura=1,legY=1660)),('filtro',w(47)-.1,dict(tr='soco',imp=[53])),
('nichos',w(55)-.1,dict(tr='chicote',imp=[62])),('previa',w(63)-.1,dict(tr='laminas',leg=1,escura=1,legY=1700)),('cta',w(75)-.12,dict(tr='zoom',imp=[76],palavra='ATENDE'))]
L=[]
for i,(t,a,o) in enumerate(q): L.append(dict(tipo=t,ini=round(max(0,a),3),fim=round(q[i+1][1] if i+1<len(q) else P[-1]['fim']+.95,3),**o))
json.dump(dict(palavras=P,planos=L,cfg={}),open('saida/filme.json','w'),ensure_ascii=False)
print([(l['tipo'],l['ini']) for l in L],L[-1]['fim'])
