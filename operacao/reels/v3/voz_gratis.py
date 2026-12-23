#!/usr/bin/env python3
"""Voz pt-BR gratuita (Kokoro, Apache-2.0): python voz_gratis.py narr.txt saida.wav [pm_santa|pm_alex|pf_dora]
Arquivos em koko/: model.onnx e voices/*.bin de huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (pip install kokoro-onnx soundfile)."""
import sys,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
v=(sys.argv+['pm_santa'])[3];d=os.environ.get('KOKO','koko')
np.savez('/tmp/v.npz',**{v:np.fromfile(f'{d}/{v}.bin',np.float32).reshape(-1,1,256)})
x,sr=Kokoro(f'{d}/model.onnx','/tmp/v.npz').create(open(sys.argv[1]).read(),voice=v,speed=1.12,lang='pt-br');sf.write(sys.argv[2],x,sr)
