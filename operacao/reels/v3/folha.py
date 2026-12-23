import glob,sys
from PIL import Image
fs=sorted(glob.glob('saida/q_*.jpg'));n=len(fs);c=5;L=-(-n//c);s=Image.new('RGB',(400*c,711*L))
for i,f in enumerate(fs): s.paste(Image.open(f).resize((400,711)),((i%c)*400,(i//c)*711))
s.save('saida/folha.jpg',quality=88)
