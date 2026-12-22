import asyncio,subprocess,sys,time,json,os
from playwright.async_api import async_playwright
s=subprocess.Popen([sys.executable,'-m','http.server','9075'],cwd='/home/claude/dr-stro',stdout=-3,stderr=-3);time.sleep(1)
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream'];AX=open('/tmp/fonts/node_modules/axe-core/axe.min.js').read();bad=0
def ck(n,v,e=''):
    global bad;bad+=not v;print('ok  ' if v else 'HATA',n,e)
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture=/tmp/cam/kurgu.mjpeg'])
    E=[]
    async def page(w,h,q='?s=.15&n=1500',**k):
      c=await b.new_context(viewport={'width':w,'height':h},service_workers='block',**k);g=await c.new_page();g.on('pageerror',lambda e:E.append(str(e)[:200]));await g.goto('http://localhost:9075/'+q);await g.wait_for_timeout(500);return g
    async def axe(g,n):
      await g.evaluate(AX);r=await g.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target+' '+(n.any[0]?.message||'')).slice(0,3).join(' | ')))");ck('erişilebilirlik '+n,not r,r)
    async def fit(g,n):
      r=await g.evaluate("""()=>{const o=[],W=innerWidth,H=innerHeight,vis=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return r.width&&s.visibility!='hidden'&&s.display!='none'};
       for(const e of document.querySelectorAll('h1,#go>*,#top button,#miniB,#bMoves,#hint.on,#shX,h2')){if(!vis(e)||e.closest('#intro')&&document.body.classList.contains('play'))continue;const r=e.getBoundingClientRect();if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1)o.push((e.id||e.tagName)+' taşıyor '+[r.left,r.top,r.right,r.bottom].map(Math.round));}
       for(const e of document.querySelectorAll('button')){if(!vis(e)||e.closest('#intro')&&document.body.classList.contains('play')||e.closest('dialog:not([open])'))continue;const r=e.getBoundingClientRect();if(r.width<44||r.height<44)o.push('küçük hedef '+(e.id||e.dataset.g)+' '+Math.round(r.width)+'x'+Math.round(r.height))}
       const T=document.querySelector('h1').getBoundingClientRect(),G=document.querySelector('#go').getBoundingClientRect();if(!document.body.classList.contains('play')&&T.bottom>G.top+2)o.push('ad ile yazı üst üste');return o}""");ck('yerleşim '+n,not r,r)
    for n,w,h in (('320x568',320,568),('402x812',402,812),('812x375 yatay',812,375),('820x1180',820,1180),('1440x778',1440,778)):
      g=await page(w,h);await fit(g,'giriş '+n)
      if w in(402,1440):await axe(g,'giriş '+n)
      await g.click('#goTouch');await g.wait_for_timeout(700);await fit(g,'oyun '+n)
      if w in(402,1440):await axe(g,'oyun '+n)
      await g.evaluate('__t.openSheet()');await g.wait_for_timeout(200);await fit(g,'sayfa '+n)
      if w in(402,1440):await axe(g,'sayfa '+n)
      ck('Esc sayfayı kapatıyor '+n,await g.evaluate("new Promise(r=>{document.querySelector('#sheet').addEventListener('close',()=>r(true),{once:true});setTimeout(()=>r(false),1500)})") if await g.keyboard.press('Escape') and 0 else not await g.evaluate("document.querySelector('#sheet').open"));await g.context.close()
    # klavye ve dokunma: on üç şeklin hepsi seçilince yıldız yanıyor
    g=await page(402,812,'?test&s=.2&n=3000');await g.keyboard.press('Tab');f=[]
    for _ in range(3):f.append(await g.evaluate("document.activeElement.id"));await g.keyboard.press('Tab')
    ck('klavye sırası giriş',f==['goCam','goTouch','bSnd'],f)
    await g.click('#goTouch');await g.evaluate("document.activeElement.blur();__t.frame(80)");await g.keyboard.press('4');await g.evaluate("__t.frame(150)");ck('rakamla şekil',await g.evaluate("__t.shape==='four'&&__t.tried.has('four')"))
    await g.keyboard.down(' ');await g.evaluate("__t.frame(120)");await g.keyboard.up(' ');await g.evaluate("__t.frame(5)");ck('boşlukla patlama',await g.evaluate("__t.tried.has('fist')"));await g.evaluate("__t.frame(260)")
    for k in ['open','two','ball','point','three','thumb','duo','rings','pinch','horns','ice']:
      await g.evaluate(f"document.querySelector('#gs [data-g={k}]').click();__t.frame(230)");ck('yıldız: '+k,await g.evaluate(f"__t.tried.has('{k}')"),await g.evaluate("__t.shape"))
    await g.context.close()
    # gerçek el: yönlendirme ve yıldız
    g=await page(300,500);await g.click('#goCam');L=[];t=time.time()
    while time.time()-t<34:
      v=await g.evaluate("[document.querySelector('#say.on')?.textContent||'',document.querySelector('#hint.on:not(.hid)')?.textContent.trim()||'','',__t.tried.size,__t.want].join(' | ')")
      if not L or L[-1]!=v:L.append(v)
      await g.wait_for_timeout(120)
    print('\n'.join(L));ck('gerçek elle yıldız',await g.evaluate("__t.tried.size>=2"),await g.evaluate("[...'open fist two four ball point three thumb duo rings pinch horns ice'.split(' ')].filter(k=>__t.tried.has(k)).join()"));ck('rapor temiz','hata: yok' in await g.evaluate('__t.diag()'));print((await g.evaluate('__t.diag()')).split('\n')[3]);await g.context.close()
    g=await page(402,812,reduced_motion='reduce');await g.click('#goTouch');await g.wait_for_timeout(500);ck('az hareket ayarı',await g.evaluate('__t.st.shake===0'));await g.context.close();await b.close()
    b2=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--deny-permission-prompts']);g=await (await b2.new_context(viewport={'width':402,'height':812},service_workers='block')).new_page();await g.goto('http://localhost:9075/?s=.15&n=1500');await g.click('#goCam');await g.wait_for_timeout(1200);ck('izin reddi anlatılıyor','Kamera izni kapalı' in await g.inner_text('#introE'));await g.screenshot(path='/tmp/ui/red.png');await b2.close()
    ck('sayfa hatası yok',not E,E);print('SONUÇ',bad,'HATA')
try:asyncio.run(m())
finally:s.kill()
