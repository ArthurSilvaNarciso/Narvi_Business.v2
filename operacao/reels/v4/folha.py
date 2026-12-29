import sys,glob
from PIL import Image
fs=sorted(glob.glob('saida/q[0-9][0-9].jpg'))[:int(sys.argv[1])];c=int(sys.argv[2]);w=int(sys.argv[3]);hh=w*16//9
W=Image.new('RGB',(c*w,-(-len(fs)//c)*hh))
for i,f in enumerate(fs): W.paste(Image.open(f).resize((w-4,hh-4)),(i%c*w,i//c*hh))
W.save('saida/folha.jpg',quality=88)
