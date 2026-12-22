#!/usr/bin/env python3
"""Uçtan uca test. Gerçek el modeli, kamera yerine verilen el videosunu (mjpeg) okur.
Kullanım: python3 tools/test.py el.mjpeg [iki-el.mjpeg]"""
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
    async def page(url, init=None):
      c = await b.new_context(viewport={'width': 402, 'height': 700}); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)))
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
        for _ in range(120): seen.add((await g.evaluate('()=>{__t.frame(3,1/45);return [__t.gest,__t.st.push>.3]}'))[0])
        ck('gerçek elden jest çıkıyor', 'open' in seen and 'fist' in seen, sorted(seen))
        ck('parçacıklar sağlam', await g.evaluate('__t.E.read().every(Number.isFinite)&&!__t.E.err()'))
    if len(sys.argv) > 2:
      b2 = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS[:-1] + ['--use-file-for-fake-video-capture=' + os.path.abspath(sys.argv[2])]); g = await b2.new_page(); await g.goto(U + '?test&s=.5&n=6000'); await g.click('#goCam')
      for _ in range(80):
        await g.wait_for_timeout(250)
        if await g.evaluate('(__t.trk.two||0)>12'): break
      for _ in range(40): await g.evaluate('__t.frame(4,1/40)'); await g.wait_for_timeout(20)
      r = await g.evaluate('[__t.trk.two,__t.trk.reads,__t.st.two]'); ck('gerçek iki el, köprü', r[0] > 12 and r[2] > .9, r); await b2.close()
    g = await page(U + '?test&s=.5&n=6000'); await g.click('#goTouch')
    for q in ('open', 'fist', 'point', 'two', 'horns', 'pinch', 'three'):
      await g.evaluate(f"__t.tp.pose='{q}';__t.frame(90)"); ck('poz ' + q, await g.evaluate('__t.gest') == q)
      ck('  tanıma ' + q, await g.evaluate(f"import('./hand.js').then(H=>H.classify(H.buildPose(H.POSE.{q})))") == q)
    await g.evaluate("__t.tp.pose='open';__t.frame(90);__t.tp.pose='whirl';__t.frame(100)"); ck('parmaktan fışkırma, patlama yok', await g.evaluate('[...__t.st.jt].some(v=>v>0)&&__t.st.hold===1'))
    await g.evaluate('__t.frame(130)'); ck('girdap', await g.evaluate('__t.st.wh>.8'), await g.evaluate('__t.st.wh'))
    await g.evaluate("__t.tp.pose='ball';__t.frame(170)"); ck('alev topu', await g.evaluate('__t.st.ball>.9&&__t.st.fly===0'))
    r = await g.evaluate("(()=>{let f=0,h=0;for(let i=0;i<9;i++){__t.tp.x=i*-.03;__t.tp.y=.05+i*.02;__t.step(1/60);}for(let i=0;i<120;i++){__t.step(1/60);f|=__t.st.fly>.5;h|=__t.st.rel<.1;}return [f,h]})()"); ck('fırlıyor ve patlıyor', r == [1, 1], r)
    await g.evaluate("__t.tp.x=0;__t.tp.y=.05;__t.tp.pose='ball';__t.frame(260);for(let i=0;i<60;i++){__t.tp.x=i*.003;__t.step(1/60)}"); ck('yavaş harekette fırlamıyor', await g.evaluate('__t.st.ball>.9&&__t.st.fly===0'))
    await g.evaluate("__t.tp.pose='point';__t.tp.x=0;__t.frame(60);for(let i=0;i<120;i++){__t.tp.x=Math.sin(i*.075)*.25;__t.step(1/60)}"); ck('hızlı çizerken el dağılmıyor', await g.evaluate("(()=>{const P=__t.E.read(),C=__t.st.C;let n=0;for(let i=0;i<P.length;i+=4)if(Math.hypot(P[i]-C[0],P[i+1]-C[1],P[i+2]-C[2])<.9)n++;return n/(P.length/4)})()") > .25)
    await g.evaluate("__t.tp.x=0;__t.tp.y=.05");await g.evaluate("__t.tp.pose='duo';__t.frame(160)"); ck('iki el köprüsü', await g.evaluate('__t.st.two>.95&&__t.st.form2===1'))
    await g.evaluate("__t.tp.pose='ice';__t.frame(160)"); ck('buz ve tek ele dönüş', await g.evaluate('__t.st.ice>.9&&__t.st.two<.01'))
    await g.evaluate("__t.tp.pose='fist';__t.frame(130);__t.tp.pose='open';__t.frame(4)"); ck('yumruk açılınca patlıyor', await g.evaluate('__t.st.hold<.2&&__t.charge===0'))
    await g.evaluate('__t.frame(260)'); ck('patlamadan sonra el toplanıyor', await g.evaluate("(()=>{const P=__t.E.read(),C=__t.st.C;let n=0;for(let i=0;i<P.length;i+=4)if(Math.hypot(P[i]-C[0],P[i+1]-C[1],P[i+2]-C[2])<2.6)n++;return n/(P.length/4)})()") > .4)
    a = await g.evaluate("""async()=>{const {createSound}=await import('./sound.js');const c=new OfflineAudioContext(2,44100*4,44100),s=createSound();s.test(c);s.tick(1,1,1);s.boom(1);s.zap();s.rise();s.suck();s.pop();s.glass();const d=(await c.startRendering()).getChannelData(0);let p=0,r=0;for(const v of d){p=Math.max(p,Math.abs(v));r+=v*v}return [p,Math.sqrt(r/d.length)]}"""); ck('ses var ve kırpmıyor', a[1] > .01 and a[0] < 1, a)
    g = await page(U + '?s=.4&n=3000'); await g.wait_for_timeout(4000); ck('normal döngü dönüyor', await g.evaluate('__t.st.t>.3'), await g.evaluate('__t.st.t'))
    g = await page(U + 'eski/'); await g.wait_for_timeout(2000); ck('eski sürüm açılıyor', await g.evaluate("!!document.querySelector('#stage canvas')"))
    ck('sayfa hatası yok', not errs, errs[:3]); ck('dışarı bağlantı yok', not ext, ext[:3]); await b.close()
try: asyncio.run(main())
finally: srv.kill()
print('HEPSİ GEÇTİ' if not bad else f'{len(bad)} HATA'); sys.exit(bool(bad))
