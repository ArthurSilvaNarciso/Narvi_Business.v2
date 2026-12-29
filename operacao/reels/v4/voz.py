#!/usr/bin/env python3
"""Prepara a narração: python voz.py narracao.(mp3|wav) roteiro.txt saida_dir  -> voz.wav + palavras.json (tempo exato de cada palavra)."""
import os,sys,json,re,subprocess,difflib,unicodedata,numpy as np,soundfile as sf
from faster_whisper import WhisperModel
SR=44100
def ler(p,sr): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
norm=lambda w: re.sub(r'\W','',unicodedata.normalize('NFD',w.lower()).encode('ascii','ignore').decode())
arq,rot,out=sys.argv[1:4]; dramas=set(map(int,sys.argv[4].split(','))) if len(sys.argv)>4 else set()
ws=open(rot,encoding='utf-8').read().split()
s,_=WhisperModel('small',compute_type='int8').transcribe(ler(arq,16000),language='pt',word_timestamps=True)
h=[(w.word.strip(),float(w.start),float(w.end)) for a in s for w in a.words]
A=[norm(w) for w in ws];B=[norm(w[0]) for w in h]; T=[None]*len(ws)
for op,a0,a1,b0,b1 in difflib.SequenceMatcher(None,A,B,autojunk=False).get_opcodes():
    if op=='equal':
        for k in range(a1-a0): T[a0+k]=[h[b0+k][1],h[b0+k][2]]
    elif a1>a0:
        if b1>b0: t0,t1=h[b0][1],h[b1-1][2]
        else: t0=h[b0-1][2] if b0 else 0; t1=h[b0][1] if b0<len(h) else t0+.3
        L=[len(A[i])+1 for i in range(a0,a1)]; c=t0
        for i,l in zip(range(a0,a1),L): d=(t1-t0)*l/sum(L); T[i]=[c,c+d]; c+=d
# encurta pausas (ritmo de reel); índices em "dramas" mantêm a pausa antes da palavra
x=ler(arq,SR); alvo=.16; cortes=[]
for i in range(1,len(T)):
    g=T[i][0]-T[i-1][1]; m=.42 if i in dramas else alvo
    if g>m+.05: meio=T[i-1][1]+m*.6; cortes.append((meio,meio+g-m))
y=[];p=0;f=int(.008*SR)
for a,b in cortes:
    seg=x[p:int(a*SR)].copy(); 
    if len(seg)>2*f: seg[-f:]*=np.linspace(1,0,f); seg[:f]*=np.linspace(0,1,f)
    y.append(seg);p=int(b*SR)
y.append(x[p:]);y=np.concatenate(y)
rm=lambda t: t-sum(min(t,b)-a for a,b in cortes if t>a)
v=float(os.environ.get('VEL','1.05')); T=[[rm(a)/v,rm(b)/v] for a,b in T]
sf.write(out+'/voz_crua.wav',y,SR)
subprocess.run(['ffmpeg','-y','-v','error','-i',out+'/voz_crua.wav','-af',f'atempo={v},highpass=f=80,equalizer=f=3500:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=6:release=90:makeup=3,alimiter=limit=0.95','-ar',str(SR),out+'/voz.wav'],check=True)
P=[{'w':w,'ini':round(a,3),'fim':round(b,3)} for w,(a,b) in zip(ws,T)]
json.dump(P,open(out+'/palavras.json','w'),ensure_ascii=False,indent=0)
print(len(P),'palavras',P[-1]['fim']); print(' '.join(f"{i}:{p['w']}@{p['ini']:.2f}" for i,p in enumerate(P)))
