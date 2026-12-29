import json,sys,subprocess,os
from playwright.sync_api import sync_playwright
AQ=os.path.dirname(os.path.abspath(__file__));m=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files']);g=b.new_page(viewport={'width':1080,'height':1920});g.on('pageerror',lambda e:print('ERRO',e));g.goto('file://'+AQ+'/filme.html');g.wait_for_function('window.PRONTO',timeout=90000)
    D=g.evaluate('DUR')
    if m=='q':
        ts=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else [D*(i+.5)/40 for i in range(40)]
        for i,t in enumerate(ts): g.evaluate(f'render({t})');g.screenshot(path=f'saida/q{i:02}.jpg',type='jpeg',quality=85)
        print(D,len(ts))
    elif m=='sfx': json.dump(dict(sfx=g.evaluate('SFX'),dur=D,cen=g.evaluate('CEN.map(c=>c.ini)')),open('saida/sfx.json','w'));print(D)
    else:
        a,z,o=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',o+'.tmp.mp4'],stdin=subprocess.PIPE)
        for i in range(a,z): g.evaluate(f'render({i/30})');ff.stdin.write(g.screenshot(type='jpeg',quality=93))
        ff.stdin.close();ff.wait();assert ff.returncode==0;os.replace(o+'.tmp.mp4',o)
    b.close()
