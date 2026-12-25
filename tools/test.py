#!/usr/bin/env python3
"""Uçtan uca test. Gerçek el modeli, kamera yerine verilen el videosunu (mjpeg) okur.
Kullanım: python3 tools/test.py el.mjpeg [iki-el.mjpeg] [kurgu.mjpeg]"""
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); bad = []
def ck(n, ok, i=''): print(('ok   ' if ok else 'HATA ') + n, i); ok or bad.append(n)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '9010'], cwd=ROOT, stdout=-3, stderr=-3); time.sleep(1)
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + os.path.abspath(sys.argv[1])]
U = 'http://localhost:9010/'
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []; ext = []
    open_ = []
    async def page(url, init=None):
      while open_: await open_.pop().close() # açık kalan sayfa işlemciyi yiyip ölçümü bozmasın
      c = await b.new_context(viewport={'width': 402, 'height': 700}); open_.append(c); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)))
      g.on('request', lambda r: ext.append(r.url) if not r.url.startswith((U, 'data:', 'blob:')) else None)
      if init: await g.add_init_script(init)
      await g.goto(url); return g
    for name, init, mode in (('ayrı iş parçacığı', None, 'ayrı'), ('yedek yol', 'window.Worker=undefined', 'oyun içi')):
      g = await page(U + '?test&s=.5&n=6000', init); await g.click('#goCam')
      for _ in range(80):
        await g.wait_for_timeout(250)
        if await g.evaluate('__t.trk.reads>25'): break
      r = await g.evaluate('[__t.trk.mode,__t.trk.reads,__t.trk.found,__t.trk.err]'); ck(name + ': gerçek el bulunuyor', r[0] == mode and r[1] > 25 and r[2] > 8 and (init or (r[2] / r[1] > .6 and not r[3])), r)
      if init is None:
        seen = set()
        t1 = time.time()
        while time.time() - t1 < 14: seen.add(await g.evaluate('()=>{__t.frame(1,1/30);return __t.gest}')); await g.wait_for_timeout(25)
        ck('gerçek elden jest çıkıyor', 'open' in seen and 'fist' in seen, sorted(seen))
        ck('parçacıklar sağlam', await g.evaluate('__t.E.read().every(Number.isFinite)&&!__t.E.err()'))
    while open_: await open_.pop().close()
    if len(sys.argv) > 2:
      b2 = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS[:-1] + ['--use-file-for-fake-video-capture=' + os.path.abspath(sys.argv[2])]); g = await b2.new_page(); await g.goto(U + '?test&s=.5&n=6000'); await g.click('#goCam')
      for _ in range(80):
        await g.wait_for_timeout(250)
        if await g.evaluate('__t.frame(2,1/40),(__t.trk.two||0)>12'): break
      for _ in range(40): await g.evaluate('__t.frame(4,1/40)'); await g.wait_for_timeout(20)
      r = await g.evaluate('[__t.trk.two,__t.trk.reads,__t.st.two]'); ck('gerçek iki el, köprü', r[0] > 12 and r[2] > .9, r); await b2.close()
    if len(sys.argv) > 3: # gevşek el, avuç yukarı, savurma, yumruk, açık el: gerçek el fotoğraflarından kurulmuş kamera
      b3 = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS[:-1] + ['--use-file-for-fake-video-capture=' + os.path.abspath(sys.argv[3])]); g = await b3.new_page(viewport={'width': 300, 'height': 500}); await g.goto(U + '?s=.15&n=1500'); await g.click('#goCam')
      for _ in range(80):
        await g.wait_for_timeout(250)
        if await g.evaluate('__t.trk.reads>5'): break
      L = await g.evaluate("""async()=>{const o=[],t0=performance.now();let p='';while(performance.now()-t0<21000){const s=__t.st,k=s.ball>.5?'gezegen':__t.charge>.3?'sıcak':__t.gest;if(k!==p&&k!=='none'){o.push(k);p=k}await new Promise(r=>requestAnimationFrame(r))}return o}""")
      S = ' '.join(L); ck('gerçek el: avuç yukarı, gezegen', S.count('gezegen') in (2, 3), S); ck('gerçek yumruk ısınıyor', 'fist sıcak' in S); ck('gevşek el başka hareket sanılmıyor', not set(L) & {'thumb', 'pinch', 'horns', 'two', 'three', 'four', 'point'} and 'rest' in L); await b3.close()
    g = await page(U + '?test&s=.5&n=6000'); await g.click('#goTouch')
    for q in ('open', 'fist', 'point', 'two', 'horns', 'pinch', 'three', 'four', 'thumb', 'shaka'):
      await g.evaluate(f"__t.tp.pose='{q}';__t.frame(90)"); ck('poz ' + q, await g.evaluate('__t.gest') == q)
      ck('  tanıma ' + q, await g.evaluate(f"import('./hand.js').then(H=>H.classify(H.buildPose(H.POSE.{q})))") == q)
    await g.evaluate("__t.tp.pose='open';__t.frame(150)"); ck('büyü halkası', await g.evaluate('__t.st.ma>.95'))
    red = "(()=>{const P=__t.E.read();let n=0;for(let i=3;i<P.length;i+=4)if(P[i]>.08)n++;return n})()"
    for q in ('open', 'point', 'two', 'horns', 'pinch', 'three', 'four', 'thumb', 'shaka', 'ice', 'duo'):
      await g.evaluate(f"__t.tp.pose='{q}';__t.frame(170)"); n = await g.evaluate(red); ck('kızıl parçacık yok: ' + q, n == 0, n)
    await g.evaluate("__t.tp.pose='thumb';__t.frame(120)"); ck('uzay yolculuğu', await g.evaluate('__t.st.warp>.9'))
    await g.evaluate("__t.tp.pose='ball';__t.frame(170)"); ck('gezegen doğuyor', await g.evaluate('__t.st.ball>.95')); n = await g.evaluate(red); ck('gezegende kızıl yok', n == 0, n)
    r = await g.evaluate("(()=>{let m=0;for(let i=0;i<120;i++){__t.tp.x=i<60?i*.003:.18;__t.step(1/60);m=Math.max(m,Math.hypot(__t.st.bp[0]-__t.st.C[0],__t.st.bp[1]-__t.st.C[1]))}return [m,__t.st.ball]})()"); ck('gezegen elden ayrılmıyor', r[0] < 3 and r[1] > .95, r)
    await g.evaluate("__t.tp.x=0;__t.tp.pose='open';__t.frame(120)"); ck('avuç dönünce parçalar ele dönüyor', await g.evaluate('__t.st.ball===0&&__t.st.ma>.8'))
    await g.evaluate("__t.tp.pose='point';__t.tp.x=0;__t.frame(60);for(let i=0;i<120;i++){__t.tp.x=Math.sin(i*.075)*.25;__t.step(1/60)}"); ck('hızlı çizerken el dağılmıyor', await g.evaluate("(()=>{const P=__t.E.read(),C=__t.st.C;let n=0;for(let i=0;i<P.length;i+=4)if(Math.hypot(P[i]-C[0],P[i+1]-C[1],P[i+2]-C[2])<.9)n++;return n/(P.length/4)})()") > .25)
    await g.evaluate("__t.tp.x=0;__t.tp.y=.05")
    await g.evaluate("__t.tp.x=0;__t.tp.pose='duo';__t.tp.dp=0;__t.frame(200)"); ck('iki el: sarmal zincir', await g.evaluate('__t.st.two>.95&&__t.st.form2===1&&__t.st.dna>.95&&__t.st.join<.05'))
    for q, want in (('point', '1-1'), ('thumb', '0-0')):
      await g.evaluate(f"__t.tp.dp='{q}';__t.frame(90)"); r = await g.evaluate('[__t.st.fk,__t.st.fn,__t.st.dna]'); ck('iki elde yalnız ' + q, r[0] == want and r[1] == 1 and r[2] < .05, r)
    await g.evaluate("__t.tp.dp=0;__t.frame(60)")
    r = await g.evaluate("(()=>{const o=[];for(const x of [0,.05,.09,.13,.17,.26]){__t.tp.x=x;__t.frame(110);o.push(+__t.st.join.toFixed(2))}return o})()"); ck('yaklaştıkça zincir halkaya dönüşüyor', all(a <= b for a, b in zip(r, r[1:])) and r[0] < .05 and r[-1] > .95 and sum(.05 < x < .95 for x in r) >= 1, r)
    r = await g.evaluate("(()=>{let m=1,d=0,p=__t.st.join;for(let i=0;i<150;i++){__t.tp.x=.26-Math.min(.26,i*.0024);__t.step(1/60);m=Math.min(m,__t.st.rel);d=Math.max(d,Math.abs(__t.st.join-p));p=__t.st.join}__t.frame(60);return [m,d,__t.st.join]})()"); ck('yavaş ayrılınca yumuşakça zincire dönüyor', r[0] > .9 and r[1] < .06 and r[2] < .05, r)
    await g.evaluate("__t.tp.x=.3;__t.frame(200)"); r = await g.evaluate("(()=>{let h=0;for(let i=0;i<40;i++){__t.tp.x=Math.max(0,.3-i*.02);__t.step(1/60);h|=__t.st.rel<.15}return [h,__t.st.hot]})()"); ck('hızlı ayrılınca patlıyor', r == [1, 0], r)
    await g.evaluate("__t.tp.x=0;__t.tp.pose='open';__t.frame(200)")
    for i, q in enumerate(('glass', 'solar', 'bird')):
      await g.evaluate(f"__t.tp.pose='duo';__t.tp.m='{q}';__t.frame(260)"); r = await g.evaluate('__t.st.m4'); n = await g.evaluate(red); ck('iki el: ' + q, r[i] > .95 and sum(r) < 1.05 and n == 0 and await g.evaluate('__t.E.read().every(Number.isFinite)&&!__t.E.err()'), [r, n])
    await g.evaluate("__t.tp.m='sun';__t.frame(260)"); ck('iki yumruk: güneş', await g.evaluate('__t.st.m4[3]>.95&&__t.charge===1&&__t.st.hold===1'))
    await g.evaluate("__t.tp.m='';__t.tp.pose='open';__t.frame(5)"); ck('güneş patlıyor', await g.evaluate('__t.st.hold<.2'))
    await g.evaluate("__t.tp.pose='duo';__t.frame(330)"); ck('sonra zincire dönüyor', await g.evaluate('__t.st.m4.every(v=>v===0)&&__t.st.dna>.95'))
    await g.evaluate("__t.tp.x=0;__t.tp.pose='four';__t.frame(200)"); ck('dört parmak: galaksi', await g.evaluate('__t.st.gal>.95&&__t.st.ma===0'))
    await g.evaluate("__t.tp.pose='two';__t.frame(200)"); ck('iki parmak: sonsuzluk', await g.evaluate('__t.st.inf>.95&&__t.st.gal===0'))
    await g.evaluate("__t.tp.pose='ice';__t.frame(160)"); ck('buz ve tek ele dönüş', await g.evaluate('__t.st.ice>.9&&__t.st.two<.01'))
    await g.evaluate("__t.tp.pose='shaka';__t.frame(200)"); ck('başparmak ve serçe: dev dalga', await g.evaluate('__t.st.sea>.95&&__t.st.ma===0'))
    for n, want in ((12, 0), (60, 0), (95, 0)): # kısa ya da yarım yumruk: patlamaz; anlık kapanışta kızıllık da olmaz
      await g.evaluate(f"__t.tp.pose='open';__t.frame(150);__t.tp.pose='fist';__t.frame({n})"); q = await g.evaluate(red); r = await g.evaluate("(()=>{__t.tp.pose='open';let b=0;for(let i=0;i<90;i++){__t.step(1/60);b|=__t.st.hold<.9}return [b,__t.st.heat]})()"); ck(f'{n/60:.1f} sn yumruk patlamıyor', r[0] == want and r[1] < .35 , [q, r])
    await g.evaluate("__t.tp.pose='open';__t.frame(150);__t.tp.pose='fist';__t.frame(150)"); r = [await g.evaluate('__t.st.rage')]; await g.evaluate('__t.frame(320)'); r += await g.evaluate('[__t.st.rage,__t.st.hold]'); ck('yumruk tutuldukça üst kademe', r[0] < .1 and r[1] > .95 and r[2] == 1, r)
    await g.evaluate("__t.tp.pose='open';__t.frame(5)"); ck('üst kademe patlıyor', await g.evaluate('__t.st.hold<.2&&!__t.E.err()&&__t.E.read().every(Number.isFinite)')); await g.evaluate('__t.frame(400)'); ck('sonra eski hâline dönüyor', await g.evaluate('__t.st.rage<.01&&__t.st.hold===1'), await g.evaluate('[__t.st.rage,__t.st.hold]'))
    await g.evaluate("__t.tp.pose='open';__t.frame(60);__t.tp.pose='fist';__t.frame(150);__t.tp.pose='open';__t.frame(4)"); ck('yumruk açılınca patlıyor', await g.evaluate('__t.st.hold<.2&&__t.charge===0'))
    await g.evaluate('__t.frame(45)'); ck('hemen toplanmıyor, süzülüyor', await g.evaluate('__t.st.hold===0&&__t.st.drift>.5'))
    r = await g.evaluate("(()=>{__t.tp.pose='fist';let a=0,b=0;for(let i=1;i<200;i++){__t.step(1/60);if(!a&&__t.st.hold>0)a=i;if(!b&&__t.st.hold===1){b=i;break}}return [a/60,(b-a)/60]})()"); ck('emin olunca 1,02 saniyede toplanıyor', .0 < r[0] < .3 and .9 < r[1] < 1.1, r)
    await g.evaluate('__t.frame(60)'); ck('el yeniden sağlam', await g.evaluate("(()=>{const P=__t.E.read(),C=__t.st.C;let n=0;for(let i=0;i<P.length;i+=4)if(Math.hypot(P[i]-C[0],P[i+1]-C[1],P[i+2]-C[2])<2.6)n++;return n/(P.length/4)})()") > .4)
    a = await g.evaluate("""async()=>{const {createSound}=await import('./sound.js');const c=new OfflineAudioContext(2,44100*4,44100),s=createSound();s.test(c);s.tick(1,{});s.boom(1);s.rise();s.pop();s.bell();s.pluck(2);const d=(await c.startRendering()).getChannelData(0);let p=0,r=0;for(const v of d){p=Math.max(p,Math.abs(v));r+=v*v}return [p,Math.sqrt(r/d.length)]}"""); ck('ses var ve kırpmıyor', a[1] > .01 and a[0] < 1, a)
    g = await page(U + '?s=.4&n=3000'); await g.wait_for_timeout(4000); ck('normal döngü dönüyor', await g.evaluate('__t.st.t>.3'), await g.evaluate('__t.st.t'))
    g = await page(U + '?s=.3&n=2000'); await g.click('#goCam')
    for _ in range(60):
      await g.wait_for_timeout(300)
      if await g.evaluate("__t.h[0].here&&__t.h[0].form>.9"): break
    ck('normal döngüde el oluşuyor', await g.evaluate('__t.h[0].form>.9')); ck('rapor hatasız', 'hata: yok' in await g.evaluate('__t.diag()'), await g.evaluate('__t.diag()'))
    g = await page(U + 'eski/'); await g.wait_for_timeout(2000); ck('eski sürüm açılıyor', await g.evaluate("!!document.querySelector('#stage canvas')"))
    ck('sayfa hatası yok', not errs, errs[:3]); ck('dışarı bağlantı yok', not ext, ext[:3]); await b.close()
try: asyncio.run(main())
finally: srv.kill()
print('HEPSİ GEÇTİ' if not bad else f'{len(bad)} HATA'); sys.exit(bool(bad))
