import json,sys
P=json.load(open('saida/palavras.json')); w=lambda i:P[i]['ini']; f=lambda i:P[i]['fim']
# reel 07-google: "Você perdeu um cliente agora" (presença no Google para negócio local)
q=[('perdeu',0,dict(imp=[1])),('nem',w(5)-.1,dict(tr='glitch',imp=[7])),('busca',w(9)-.1,dict(tr='sobe',consulta='barbearia perto de mim')),
('tres',w(19)-.1,dict(tr='zoom',imp=[20])),('site',w(24)-.08,dict(tr='chicote',leg=1,escura=1,legY=1680)),('presenca',w(39)-.1,dict(tr='soco',imp=[43])),
('monta',w(44)-.1,dict(tr='laminas')),('previa',w(63)-.1,dict(tr='zoom',imp=[68])),('cta',w(72)-.12,dict(tr='laminas',imp=[73],palavra='GOOGLE'))]
L=[]
for i,(t,a,o) in enumerate(q): L.append(dict(tipo=t,ini=round(max(0,a),3),fim=round(q[i+1][1] if i+1<len(q) else P[-1]['fim']+1.8,3),**o))
json.dump(dict(palavras=P,planos=L,cfg={}),open('saida/filme.json','w'),ensure_ascii=False)
print([(l['tipo'],l['ini']) for l in L],L[-1]['fim'])
