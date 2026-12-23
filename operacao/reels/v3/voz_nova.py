#!/usr/bin/env python3
"""Narração pt-BR natural e gratuita (Chatterbox pt-BR, licença MIT, uso comercial ok).
uso: python voz_nova.py narr.txt saida.wav ref.wav   (uma frase por linha; [0.9] no início da linha = mais emoção)
Gera várias tomadas de cada frase, transcreve com Whisper e fica com a mais fiel ao texto e mais próxima do tom da referência."""
import sys,re,os,unicodedata,difflib,numpy as np,torch,librosa,soundfile as sf
from pathlib import Path
from huggingface_hub import hf_hub_download as H
from safetensors.torch import load_file
from chatterbox.mtl_tts import *
from faster_whisper import WhisperModel
A='ResembleAI/chatterbox';B='ResembleAI/Chatterbox-Multilingual-pt-br';D=os.environ.get('CB','cb');torch.set_num_threads(os.cpu_count())
def g(r,f):
    p=f'{D}/{r.split("/")[1]}/{f}'
    return p if os.path.exists(p) else H(r,f,local_dir=os.path.dirname(p))
sem=lambda s:re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).replace('esta ','ta ')
def tom(x,sr=16000):
    o=[]
    for i in range(0,len(x)-640,240):
        s=x[i:i+640]
        if np.sqrt((s**2).mean())<.02:continue
        s=s-s.mean();c=np.correlate(s,s,'full')[639:];k=45+c[45:228].argmax()
        if c[k]>.45*c[0]:o.append(sr/k)
    return np.median(o) if o else 1.
def main(txt,sai,ref,max_t=int(os.environ.get('TOMADAS','4'))):
    ve=VoiceEncoder();ve.load_state_dict(torch.load(g(A,'ve.pt'),map_location='cpu',weights_only=True));ve.eval()
    t3=T3(T3Config.multilingual());st=load_file(g(B,'t3_pt_br.safetensors'));t3.load_state_dict(st);t3.eval()
    s3=S3Gen();s3.load_state_dict(torch.load(g(A,'s3gen_v3.pt'),map_location='cpu',weights_only=True),strict=False);s3.eval()
    g(A,'Cangjie5_TC.json');m=ChatterboxMultilingualTTS(t3,s3,ve,MTLTokenizer(g(A,'grapheme_mtl_merged_expanded_v1.json')),'cpu')
    m.prepare_conditionals(ref);W=WhisperModel('small',compute_type='int8');alvo=tom(librosa.load(ref,sr=16000)[0]);o=[]
    for i,l in enumerate([l.strip() for l in open(txt,encoding='utf-8') if l.strip()]):
        q=re.match(r'\[([\d.]+)\]\s*(.*)',l);ex,f=(float(q[1]),q[2]) if q else (.65,l);mel=None
        for k in range(max_t):
            torch.manual_seed(100*k+i+7);x=m.generate(f,'pt',exaggeration=ex,cfg_weight=.4,temperature=.7).squeeze().numpy()
            x,_=librosa.effects.trim(x,top_db=38,frame_length=1024,hop_length=256);y=librosa.resample(x,orig_sr=m.sr,target_sr=16000)
            t=' '.join(a.text for a in W.transcribe(y,language='pt')[0]);r=difflib.SequenceMatcher(None,sem(f),sem(t)).ratio();d=abs(12*np.log2(tom(y)/alvo));n=r-.02*max(0,d-1.5)-.04*max(0,len(y)/16000-len(f)/11)
            print(i,k,'%.2f %.2f %.1fst'%(n,r,d),t.strip(),flush=True)
            if mel is None or n>mel[0]:mel=(n,x)
            if r>=.97 and d<3 and k>=1:break
        x=mel[1];o+=[x*(.09/np.sqrt((x**2).mean())),np.zeros(int((.28 if f[-1] in '?!' else .16)*m.sr))]
    y=np.concatenate(o);sf.write(sai,y/max(1,abs(y).max()/.97),m.sr);print('ok',sai,round(len(y)/m.sr,1),'s')
main(*sys.argv[1:4])
