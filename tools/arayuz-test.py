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
      await g.context.close()
    g=await page(402,812);await g.context.grant_permissions(['clipboard-read','clipboard-write']);q=await g.evaluate("(()=>{const r=document.querySelector('h1').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");await g.mouse.move(*q);await g.mouse.down();await g.wait_for_timeout(900);await g.mouse.up();await g.wait_for_timeout(300);ck('ada basılı tutunca rapor',(await g.evaluate('navigator.clipboard.readText()')).startswith('TAARRUZ v'));await g.context.close()
    # klavye ve dokunma: on üç şeklin hepsi seçilince yıldız yanıyor
    g=await page(402,812,'?test&s=.2&n=3000');await g.keyboard.press('Tab');f=[]
    for _ in range(4):f.append(await g.evaluate("document.activeElement.id"));await g.keyboard.press('Tab')
    ck('klavye sırası giriş',f==['goCam','goTouch','bFull','bSnd'],f)
    F="[!!document.fullscreenElement,document.querySelector('#bFull').classList.contains('on'),document.body.classList.contains('play')].join()"
    await g.click('#goTouch');await g.click('#bFull');await g.wait_for_timeout(700);ck('düğmeyle tam ekran',await g.evaluate(F)=='true,true,true')
    await g.keyboard.press('Escape');await g.wait_for_timeout(100);ck('Esc oyunu kapatmıyor',await g.evaluate("document.body.classList.contains('play')"));await g.evaluate("document.fullscreenElement&&document.exitFullscreen()");await g.wait_for_timeout(700);ck('tam ekrandan çıkış',await g.evaluate(F)=='false,false,true')
    await g.evaluate("document.activeElement.blur()");await g.keyboard.press('f');await g.wait_for_timeout(700);ck('F tuşu',await g.evaluate(F)=='true,true,true');await g.click('#bFull');await g.wait_for_timeout(700);ck('düğmeyle çıkış',await g.evaluate(F)=='false,false,true');await g.click('#bBack');await g.wait_for_timeout(600)
    for w,hh in((402,812),(1440,820),(844,390)): # v117'de bulunan hatalar bir daha dönmesin
      cc=await b.new_context(viewport={'width':w,'height':hh},service_workers='block');q=await cc.new_page();await q.goto('http://localhost:9075/?test&s=.1&n=3000')
      over=await q.evaluate("(()=>{const m=document.querySelector('#msg'),r=e=>document.querySelector(e).getBoundingClientRect();m.textContent='iPhone tam ekranı düğmeyle açtırmıyor. Safari\\'de Paylaş simgesine, sonra “Ana Ekrana Ekle”ye dokun. Oyunu oradan açınca adres çubuğu olmaz.';const a=r('#msg'),h=r('h1'),c=r('#goCam'),x=(p,q)=>p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom;const o=x(a,h)||x(a,c);m.textContent='';return o})()");ck(f'{w}×{hh} mesaj ad ve düğmeyi örtmüyor',not over)
      await q.click('#goTouch');await q.click('#gs [data-g=rings]');await q.evaluate("__t.frame(500)");ck(f'{w}×{hh} büyük halka tamamlanıyor',await q.evaluate("__t.st.join>.95&&__t.st.jp>.9"))
      await q.evaluate("document.querySelector('#gs').scrollLeft=0");await q.mouse.move(w/2,hh-40);await q.mouse.wheel(0,400);await q.wait_for_timeout(400);ck(f'{w}×{hh} tekerlek şeridi kaydırıyor',await q.evaluate("(g=>g.scrollWidth<=g.clientWidth||g.scrollLeft>100)(document.querySelector('#gs'))"))
      await q.evaluate("document.querySelector('#gs [data-g=sun]').click();__t.frame(90)");await q.click('#bBack');await q.evaluate("__t.frame(780)");ck(f'{w}×{hh} giriş gösterisi temiz',await q.evaluate("__t.st.m4.every(v=>v===0)&&!__t.tp.m"))
      await q.click('#bSnd');await q.reload();ck(f'{w}×{hh} ses tercihi hatırlanıyor',await q.evaluate("document.querySelector('#bSnd').classList.contains('off')&&!__t.snd.on"));await q.click('#bSnd');await q.reload();ck(f'{w}×{hh} ses yeniden açık',await q.evaluate("__t.snd.on"))
      await q.goto('http://localhost:9075/?test&s=abc&n=-5');ck(f'{w}×{hh} bozuk adres ayarı',await q.evaluate("!!window.__t&&__t.E.count>1000"));await cc.close()
    for st,want in((False,False),(True,True)): # iPhone: tarayıcıda yol gösterir, ana ekrandan açılınca düğme yok
      cc=await b.new_context(viewport={'width':402,'height':700},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/27.2 Mobile/15E148 Safari/604.1',service_workers='block');q=await cc.new_page();await q.add_init_script("for(const k of ['fullscreenEnabled','webkitFullscreenEnabled'])Object.defineProperty(document,k,{value:false});Object.defineProperty(navigator,'standalone',{value:%s})"%str(st).lower());await q.goto('http://localhost:9075/?s=.15&n=1500');await q.wait_for_timeout(500)
      ck('iPhone, ana ekran '+str(st),await q.evaluate("document.querySelector('#bFull').hidden")==want)
      if not st:await q.click('#bFull');await q.wait_for_timeout(500);ck('iPhone yol gösteriyor','Ana Ekrana Ekle' in await q.evaluate("document.querySelector('#msg.on').textContent"));await q.screenshot(path='/tmp/ui/fs.png')
      await cc.close()
    await g.click('#goTouch');await g.evaluate("document.activeElement.blur();__t.frame(80)");await g.keyboard.press('4');await g.evaluate("__t.frame(150)");ck('rakamla şekil',await g.evaluate("__t.shape==='four'"))
    await g.keyboard.down(' ');await g.evaluate("__t.frame(150)");await g.keyboard.up(' ');await g.evaluate("__t.frame(5)");ck('boşlukla patlama',await g.evaluate('__t.st.drift>.05||__t.st.kick>0||__t.st.hold===0'));await g.evaluate("__t.frame(260)")
    for k in ['open','two','ball','point','three','thumb','shaka','duo','rings','glass','solar','bird','sun','pinch','horns','ice']:
      await g.evaluate(f"document.querySelector('#gs [data-g={k}]').click();__t.frame(230)");ck('şekil ve şerit: '+k,await g.evaluate("[__t.shape,document.querySelector('#gs .on')?.dataset.g].join()")==f'{k},{k}')
    await g.context.close()
    # gerçek el: yönlendirme ve yıldız
    g=await page(300,500);await g.click('#goCam');L=[];t=time.time()
    while time.time()-t<34:
      v=await g.evaluate("[document.querySelector('#say.on')?.textContent||'',document.querySelector('#hint.on:not(.hid)')?.textContent.trim()||'','',document.querySelector('#gs .on')?.dataset.g||'-',__t.want].join(' | ')")
      if not L or L[-1]!=v:L.append(v)
      await g.wait_for_timeout(120)
    print('\n'.join(L));S=' '.join(L);ck('kendiliğinden öneri çıkmıyor',all(x.endswith('| ') for x in L));ck('gerçek elle şerit yanıyor',all(f'| {k} |' in S for k in('open','fist','ball')))
    await g.click('#gs [data-g=two]');await g.wait_for_timeout(500);ck('dokununca gösteriyor',await g.evaluate("document.querySelector('#hint').classList.contains('on')"));await g.wait_for_timeout(7500);ck('gösterim kendiliğinden kapanıyor',not await g.evaluate("document.querySelector('#hint').classList.contains('on')"))
    for _ in range(4):
      await g.click('#bBack');await g.wait_for_timeout(400);await g.click('#goCam');await g.wait_for_timeout(1500)
    n=await g.evaluate('__t.trk.found');await g.wait_for_timeout(4000);ck('kamera 4 kez kapatılıp açıldı',await g.evaluate('__t.trk.found')>n+10)
    await g.evaluate("(()=>{const t=document.querySelector('#cam').srcObject.getVideoTracks()[0];t.stop();t.onended()})()");await g.wait_for_timeout(2500);n=await g.evaluate('__t.trk.found');await g.wait_for_timeout(3500);ck('kamera kesilince toparlanıyor',await g.evaluate('__t.trk.found')>n+10)
    for w,h in((500,300),(300,500),(700,400),(300,500)):await g.set_viewport_size({'width':w,'height':h});await g.wait_for_timeout(500)
    ck('ekran döndürme',await g.evaluate("(()=>{const c=document.querySelector('#gl');return !__t.E.err()&&Math.abs(c.width/c.height-300/500)<.03})()"))
    c=await g.context.new_cdp_session(g);await c.send('HeapProfiler.collectGarbage');a=await g.evaluate('performance.memory.usedJSHeapSize/1e6');await g.wait_for_timeout(60000);await c.send('HeapProfiler.collectGarbage');z=await g.evaluate('performance.memory.usedJSHeapSize/1e6');ck('bir dakikada bellek şişmiyor',z-a<3,[round(a,1),round(z,1)]);ck('parçacıklar sağlam',await g.evaluate('__t.E.read().every(Number.isFinite)'))
    ck('rapor temiz','hata: yok' in await g.evaluate('__t.diag()'));print((await g.evaluate('__t.diag()')).split('\n')[3]);await g.context.close()
    g=await page(402,812,reduced_motion='reduce');await g.click('#goTouch');await g.wait_for_timeout(500);ck('az hareket ayarı',await g.evaluate('__t.st.shake===0'));await g.context.close()
    c=await b.new_context(viewport={'width':402,'height':700});g=await c.new_page();g.on('pageerror',lambda e:E.append('çevrimdışı '+str(e)[:200]));await g.goto('http://localhost:9075/?s=.15&n=1500');await g.evaluate('navigator.serviceWorker.ready');await g.wait_for_timeout(2500);await g.reload();await g.click('#goCam');await g.wait_for_timeout(6000);await c.set_offline(True);s.kill();await g.reload();await g.wait_for_timeout(1500);await g.click('#goCam');await g.wait_for_timeout(9000);ck('çevrimdışı açılıyor ve eli okuyor',await g.evaluate('__t.trk.found')>5,await g.evaluate('__t.trk.state+__t.trk.err'));await c.close();s2=subprocess.Popen([sys.executable,'-m','http.server','9075'],cwd='/home/claude/dr-stro',stdout=-3,stderr=-3);time.sleep(1)
    await b.close()
    b2=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--deny-permission-prompts']);g=await (await b2.new_context(viewport={'width':402,'height':812},service_workers='block')).new_page();await g.goto('http://localhost:9075/?s=.15&n=1500');await g.click('#goCam');await g.wait_for_timeout(1200);ck('izin reddi anlatılıyor','Kamera izni kapalı' in await g.inner_text('#introE'));await g.screenshot(path='/tmp/ui/red.png');await b2.close()
    ck('sayfa hatası yok',not E,E);print('SONUÇ',bad,'HATA');s2.kill()
try:asyncio.run(m())
finally:s.kill()
