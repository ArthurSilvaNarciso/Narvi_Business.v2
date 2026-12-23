#!/usr/bin/env python3
"""Trilha e efeitos originais, sincronizados com o filme: python som.py -> saida/musica.wav e saida/efeitos.wav"""
import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;J=json.load(open('saida/sfx.json'));P={p['tipo']:p for p in json.load(open('saida/filme.json'))['planos']};D=J['dur'];N=int(D*SR);rg=np.random.default_rng(4)
T=lambda d:np.arange(int(d*SR))/SR
flt=lambda x,k,f:sosfilt(butter(2,np.array(f)/(SR/2),k,output='sos'),x)
no=lambda d:rg.normal(0,1,int(d*SR))
def varre(d,f0,f1,q=.5):
    x=no(d);n=len(x);o=np.zeros(n);B=1024;w=np.hanning(2*B)
    for i in range(0,n-2*B,B):
        f=f0*(f1/f0)**(i/n);S=np.fft.rfft(x[i:i+2*B]*w);fr=np.fft.rfftfreq(2*B,1/SR);o[i:i+2*B]+=np.fft.irfft(S*np.exp(-(np.log2((fr+1)/f)/q)**2))
    return o/(abs(o).max()+1e-9)
def tom(f,d,k=8,h=(1,.3,.1)): t=T(d);return sum(a*np.sin(2*np.pi*f*(i+1)*t) for i,a in enumerate(h))*np.exp(-t*k)*np.minimum(1,t*400)
t=T(1.8);boom=np.tanh(1.8*np.sin(2*np.pi*(38*t+ 9*(1-np.exp(-t*9))))*np.exp(-t*2.4))+.5*flt(no(1.8),'low',900)*np.exp(-t*11)
def E(n):
    if n=='whoosh': x=varre(.42,350,4200);return x*np.sin(np.pi*np.linspace(0,1,len(x)))**1.6*.8
    if n=='suga': x=varre(.4,300,7000);return x*np.linspace(0,1,len(x))**2.2*.85
    if n=='laminas': x=varre(.5,900,6500,.35);e=np.linspace(0,1,len(x));return x*(np.sin(np.pi*e)**1.3)*(.7+.3*np.sin(e*60))*.8
    if n=='boom': return boom*.95
    if n=='hit': t=T(.5);return np.tanh(2.4*np.sin(2*np.pi*(52*t+5*(1-np.exp(-t*30))))*np.exp(-t*8))*.75+.35*flt(no(.5),'high',2500)*np.exp(-t*50)
    if n=='glitch': x=np.sign(np.sin(2*np.pi*np.repeat(rg.uniform(90,1900,22),int(.014*SR))*np.arange(22*int(.014*SR))/SR));return flt(x*np.repeat(rg.random(22)>.3,int(.014*SR)),'low',5200)*.32
    if n=='alarme': t=T(1.5);return flt(np.sign(np.sin(2*np.pi*np.where((t*4)%1<.5,740,560)*t)),'low',2300)*.16*np.minimum(1,(1.5-t)*6)
    if n=='queda': t=T(1.9);return np.sin(2*np.pi*np.cumsum(900*np.exp(-t*1.25))/SR)*.17*np.minimum(1,t*9)*np.minimum(1,(1.9-t)*9)
    if n=='scratch': x=np.concatenate([varre(.13,500,3800,.4),varre(.16,3600,350,.4)]);return x*.7
    if n=='risco': x=varre(.2,1200,5200,.4);return x*np.sin(np.pi*np.linspace(0,1,len(x)))*.6
    if n=='papel': x=flt(no(.35),'band',[1800,8000]);return x/abs(x).max()*np.hanning(len(x))*(.5+.5*np.sin(np.arange(len(x))*.004)**2)*.6
    if n=='clique': t=T(.09);return (np.sin(2*np.pi*1700*t)*np.exp(-t*110)+.6*no(.09)*np.exp(-t*300))*.55
    if n=='tecla': t=T(.06);return (flt(no(.06),'band',[1400,5200])*np.exp(-t*150)*1.1+.35*np.sin(2*np.pi*rg.uniform(280,360)*t)*np.exp(-t*90))*.5
    if n=='pop': t=T(.12);return np.sin(2*np.pi*np.cumsum(380+900*t/.12)/SR)*np.exp(-t*26)*.6
    if n=='coracao': a=tom(660,.3,14);b=tom(990,.55,9);o=np.zeros(len(b)+int(.09*SR));o[:len(a)]+=a;o[int(.09*SR):]+=b;return o*.4
    if n=='msg': a=tom(1175,.2,20);b=tom(1568,.4,13);o=np.zeros(len(b)+int(.07*SR));o[:len(a)]+=a;o[int(.07*SR):]+=b;return o*.32
    if n=='desfaz': x=varre(.7,5200,300,.6);t=T(.7)[:len(x)];return x*np.exp(-t*4)*.7
    if n=='encaixe': t=T(.13);return (np.sin(2*np.pi*rg.uniform(150,240)*t)*np.exp(-t*42)+.55*flt(no(.13),'band',[900,3600])*np.exp(-t*75))*.8
    if n=='liga': t=T(.5);return np.sin(2*np.pi*120*t)*np.exp(-t*7)*.2+tom(1760,.5,9)*.16
    if n=='confete': x=boom[:int(.6*SR)]*.4;return x+sum(np.pad(tom(f,.4,10),(int(k*.045*SR),0))[:len(x)] if 0 else np.concatenate([np.zeros(int(k*.045*SR)),tom(f,.6,9)])[:len(x)] for k,f in enumerate((784,988,1175,1568,1976)))*.17
    if n=='certo': o=np.zeros(int(.6*SR));a=tom(880,.25,14);b=tom(1319,.5,8);o[:len(a)]+=a;o[int(.08*SR):int(.08*SR)+len(b)]+=b;return o*.34
    if n=='envia': x=varre(.28,700,4800);o=np.zeros(int(.7*SR));o[:len(x)]+=x*np.hanning(len(x))*.5;b=tom(1319,.5,9);o[int(.13*SR):int(.13*SR)+len(b)]+=b*.35;return o
def poe(m,a,x,g=1):
    a=int(max(0,a)*SR);L=min(len(x),len(m)-a)
    if L>0:m[a:a+L]+=x[:L]*g
fx=np.zeros(N)
for a,n,g in J['sfx']:poe(fx,a,E(n),g)
# música: tensão -> entra batida no orçamento -> silêncio no "E você?" -> tensão -> refrão quando o site aparece
bpm=126;b=60/bpm;t0=P['papeis']['ini'];sil=P['silencio'];mo=P['monta']['ini'];m=np.zeros(N);pump=np.ones(N)
k=T(.32);kick=np.tanh(2*np.sin(2*np.pi*(47*k+7*(1-np.exp(-k*34))))*np.exp(-k*9))*.9;cl_=flt(no(.24),'band',[900,6500]);cl_=cl_/abs(cl_).max()*np.exp(-T(.24)*20)*.55;hat=flt(no(.05),'high',7500);hat=hat/abs(hat).max()*np.exp(-T(.05)*75)*.2;oh=flt(no(.17),'high',7000);oh=oh/abs(oh).max()*np.exp(-T(.17)*17)*.17
hz=lambda n:440*2**((n-69)/12)
def pad(ns,d,cut): t=T(d);x=sum(2*((hz(n)*q*t+rg.random())%1)-1 for n in ns for q in(.995,1,1.006));return flt(x/len(ns)/3,'low',cut)*np.minimum(1,t*18)*np.minimum(1,(d-t)*18)
def baixo(n,d): t=T(d);f=hz(n);return flt(np.tanh(1.6*np.sin(2*np.pi*f*t)+.6*np.sign(np.sin(2*np.pi*f*t))*np.exp(-t*7)),'low',900)*np.minimum(1,t*300)*np.minimum(1,(d-t)*60)*.45
def pluck(n): t=T(.3);f=hz(n);return flt((2*((f*t)%1)-1)+.5*np.sin(4*np.pi*f*t),'low',3600)*np.exp(-t*15)*.17
AC=[(57,60,64,69),(53,57,60,65),(60,64,67,72),(55,59,62,67)];BX=[33,29,36,31]
def bloco(ini,fim,cheio):
    i=0
    while ini+i*b/4<fim-.02:
        a=ini+i*b/4;c=(i//16)%4;s=i%16
        if s%4==0: poe(m,a,kick);n=int(.24*SR);q=int(a*SR);z=min(N,q+n);pump[q:z]=np.minimum(pump[q:z],np.linspace(.25,1,n)[:z-q])
        if s in(4,12):poe(m,a,cl_)
        if s%4==2:poe(m,a,oh if cheio else hat)
        elif i%2:poe(m,a,hat,.7)
        if s in((0,3,6,8,11,14) if cheio else (0,6,8,14)):poe(m,a,baixo(BX[c],b/4*(2.6 if s in(0,8) else 1.6)),.95)
        if cheio and s in(0,2,3,5,6,8,10,11,13,14):poe(m,a,pluck(AC[c][(i*3)%4]+(12 if s>7 else 0)))
        if s==0:poe(pd,a,pad(AC[c],min(b*4,fim-a),2300 if cheio else 950),.34 if cheio else .22)
        i+=1
pd=np.zeros(N);t=T(t0);dr=(np.sin(2*np.pi*55*t)+.6*np.sin(2*np.pi*58.3*t)+.4*np.sin(2*np.pi*110*t+np.sin(t*4)))*.2*np.where(t<P['freeze']['ini'],1,.35);poe(m,0,dr);[poe(m,x,kick,.55) for x in np.arange(0,P['freeze']['ini'],b/2)]
bloco(t0,sil['ini'],0);u=T(mo-P['mapa']['ini']);poe(m,P['mapa']['ini'],(np.sin(2*np.pi*49*u)+.5*np.sin(2*np.pi*51.9*u))*.24);[poe(m,x,kick*.9,.6) for x in np.arange(P['mapa']['ini'],mo-.2,b)];rs=varre(1.3,300,8000);poe(m,mo-1.3,rs*np.linspace(0,1,len(rs))**2.4*.5)
bloco(mo,D-.75,1);poe(m,D-.75,boom,.5);poe(pd,D-.75,pad(AC[0],.75,2300),.3)
m+=pd*pump;imp=no(.9)*np.exp(-T(.9)*6);rev=fftconvolve(pd+fx*.5,flt(imp,'high',500))[:N];rev=rev/abs(rev).max();m+=rev*.05
m*=np.where(np.arange(N)/SR>=sil['ini'],np.where(np.arange(N)/SR<P['mapa']['ini'],0,1),1)
m*=np.minimum(1,(D-np.arange(N)/SR)*4)
sf.write('saida/musica.wav',np.tanh(m*.8)*.85,SR);sf.write('saida/efeitos.wav',np.tanh(fx*.85),SR)
