from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files']);c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.6,is_mobile=True,has_touch=True);g=c.new_page()
    g.goto('https://independenciaplanejados.com.br');g.wait_for_timeout(3000)
    for y in range(0,4200,300): g.evaluate(f'window.scrollTo(0,{y})');g.wait_for_timeout(250)
    g.evaluate('window.scrollTo(0,0)');g.wait_for_timeout(1500)
    for i in range(60):
        k=i/59;k=k*k*(3-2*k);y=int(k*2050);g.evaluate(f'window.scrollTo(0,{y})');g.wait_for_timeout(140);g.screenshot(path=f'rol/{i:02}.jpg',type='jpeg',quality=88)
    b.close()
