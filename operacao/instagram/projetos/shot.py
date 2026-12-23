from playwright.sync_api import sync_playwright as P
S={'indep':'https://independenciaplanejados.com.br','platore':'https://platoremovelaria.com.br','stay':'https://staymoveisartesanais.com.br','narvi':'https://narvibusiness.com'}
with P() as p:
    b=p.chromium.launch()
    for n,u in S.items():
        for m,(w,h) in {'d':(1440,900),'c':(390,844)}.items():
            try:
                g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2,ignore_https_errors=False);g.goto(u,wait_until='networkidle',timeout=30000);g.wait_for_timeout(2500);g.screenshot(path=f'port/{n}_{m}.png');print(n,m,g.title(),g.url)
                if m=='d':print('   ',g.evaluate("document.body.innerText.slice(0,260)").replace('\n',' | '))
            except Exception as e:print(n,m,'ERRO',str(e)[:120])
            g.close()
    b.close()
