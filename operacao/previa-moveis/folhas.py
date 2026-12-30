from PIL import Image
import glob
for n in('pc','cel'):
    f=sorted(glob.glob(f'prints/{n}-[0-9]*.jpg'));w,h=(480,300) if n=='pc' else (200,433);c=4 if n=='pc' else 10
    S=Image.new('RGB',(c*(w+4),-(-len(f)//c)*(h+4)),'red')
    for i,x in enumerate(f): S.paste(Image.open(x).resize((w,h)),(i%c*(w+4),i//c*(h+4)))
    S.save(f'folha-{n}.jpg',quality=88);print(n,len(f),S.size)
