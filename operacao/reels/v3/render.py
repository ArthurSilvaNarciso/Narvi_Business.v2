import json,sys,subprocess,os,time
from playwright.sync_api import sync_playwright
AQ=os.path.dirname(os.path.abspath(__file__));F=json.load(open('saida/filme.json'))
def abre(p):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']);pg=b.new_page(viewport={'width':1080,'height':1920})
    pg.on('pageerror',lambda e:print('ERRO',e));pg.on('console',lambda m:print(m.text) if m.type=='error' else None)
    pg.add_init_script('window.FILME='+json.dumps(F,ensure_ascii=False));pg.goto('file://'+AQ+'/filme.html');pg.wait_for_function('window.PRONTO',timeout=120000);pg.evaluate('document.fonts.load("900 40px Arc").then(()=>document.fonts.ready).then(()=>1)');pg.wait_for_timeout(500);return b,pg
modo=sys.argv[1]
with sync_playwright() as p:
    b,pg=abre(p)
    if modo=='quadros':
        for q in map(float,sys.argv[2].split(',')):
            t0=time.time();pg.evaluate(f'render({q})');pg.screenshot(path=f'saida/q_{q:05.2f}.jpg',type='jpeg',quality=88);print(q,'%.2fs'%(time.time()-t0))
    elif modo=='sfx': json.dump(dict(sfx=pg.evaluate('SFX'),dur=pg.evaluate('DUR')),open('saida/sfx.json','w'))
    else:
        a,z,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        ff=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',out+'.tmp.mp4'],stdin=subprocess.PIPE)
        for i in range(a,z): pg.evaluate(f'render({i/30})');ff.stdin.write(pg.screenshot(type='jpeg',quality=92))
        ff.stdin.close();ff.wait();assert ff.returncode==0;os.replace(out+'.tmp.mp4',out)
    b.close()
