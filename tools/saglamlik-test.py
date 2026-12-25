# Beklenmedik durumlar: ekran kartı kaybı, geç açılan kamera, yarım kalan indirme, üst üste basış, yavaş cihaz.
# Kullanım: python3 tools/saglamlik-test.py el.mjpeg
import asyncio,subprocess,sys,time,re,os
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=subprocess.Popen([sys.executable,'-m','http.server','9078'],cwd=R,stdout=-3,stderr=-3);time.sleep(1);bad=0
def ck(n,v,e=''):
    global bad;bad+=not v;print('ok  ' if v else 'HATA',n,e)
# kalite yöneticisi: düzenli yavaş karede kalite dibe inip kalmamalı
M=open(R+'/main.js').read();G=re.search(r"const fr = \[\];.*?\n(function govern.*?\n\})",M,re.S)
js="let lv=0;const TEST=false,LAD=Array.from({length:7},(_,i)=>[1,1-i*.1]),resOf=l=>1-l*.1,E={scale:1,max:1,setScale(v){this.scale=v},setCount(){}},mem={},localStorage={setItem(k,v){mem[k]=v}};"+G.group(0)+"\nconst D=+process.argv[1];for(let i=0;i<9000;i++)govern(D);console.log(lv,locked,JSON.stringify(mem))"
for d in('33','24'):
    r=subprocess.run(['node','-e',js,d],capture_output=True,text=True).stdout.strip();ck(f'düzenli {d} ms karede kalite korunuyor',r.startswith('0 true') and all(v in '0' for v in re.findall(r':(\d)',r)),r)
r=subprocess.run(['node','-e',js.replace('govern(D)','govern(lv<2?33:16.7)'),'0'],capture_output=True,text=True).stdout.strip();ck('işe yarayan düşürme kalıyor',r.startswith('2 ') and ':2' in r,r)
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+os.path.abspath(sys.argv[1])]);E=[]
    async def page(q='?s=.15&n=1500',init=''):
      c=await b.new_context(viewport={'width':300,'height':500},service_workers='block');g=await c.new_page();g.on('pageerror',lambda e:E.append(str(e)[:200]))
      if init:await g.add_init_script(init)
      await g.goto('http://localhost:9078/'+q);await g.wait_for_timeout(500);return g
    g=await page();await g.evaluate("window.eski=1");await g.evaluate("(()=>{const x=__t.E.gl.getExtension('WEBGL_lose_context');x.loseContext();setTimeout(()=>x.restoreContext(),600)})()");await g.wait_for_timeout(3000)
    ck('ekran kartı kaybından dönüyor',await g.evaluate("!window.eski&&!__t.E.gl.isContextLost()"));await g.context.close()
    slow="const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.S=[];navigator.mediaDevices.getUserMedia=async c=>{await new Promise(r=>setTimeout(r,1500));const s=await o(c);S.push(s);return s}"
    for ad,adim in(('dokunmaya geçince',['#goTouch']),('dokun ve geri',['#goTouch','#bBack'])):
      g=await page(init=slow);await g.click('#goCam')
      for a in adim:await g.wait_for_timeout(250);await g.click(a)
      await g.wait_for_timeout(2600);r=await g.evaluate("[__t.live,S.every(s=>s.getTracks().every(t=>t.readyState==='ended')),document.querySelector('#goCam').disabled]");ck('kamera açılırken '+ad,r==['touch' if len(adim)==1 else 'demo',True,False],r);await g.context.close()
    g=await page();n=[1]
    async def kes(r):
      if n[0]:await r.abort()
      else:await r.continue_()
    await g.context.close();c=await b.new_context(viewport={'width':300,'height':500},service_workers='block');g=await c.new_page();await c.route('**/hand_landmarker.task',kes);await g.goto('http://localhost:9078/?s=.15&n=1500');await g.click('#goCam');await g.wait_for_timeout(6000);a=await g.evaluate('__t.trk.state');n[0]=0;await g.click('#bBack');await g.wait_for_timeout(300);await g.click('#goCam');await g.wait_for_timeout(7000)
    r=await g.evaluate('[__t.trk.state,__t.trk.found>5]');ck('yarım kalan model ikinci denemede iniyor',a=='hata' and r==['hazır',True],[a,r]);await c.close()
    g=await page('?test&s=.15&n=1500');await g.click('#goTouch');P="document.querySelector('#gl').dispatchEvent(new PointerEvent('pointerdown',{pointerId:%d,bubbles:true}))";U="document.querySelector('#gl').dispatchEvent(new PointerEvent('pointerup',{pointerId:%d,bubbles:true}))";pose=lambda:g.evaluate('__t.tp.pose')
    await g.click('#gs [data-g=two]');await g.evaluate(P%1);await g.wait_for_timeout(300);await g.evaluate(U%1);await g.wait_for_timeout(200);await g.evaluate(P%1);await g.wait_for_timeout(1300);x=await pose();await g.evaluate(U%1);await g.wait_for_timeout(1100);ck('üst üste basınca şekil korunuyor',[x,await pose()]==['fist','two'],[x,await pose()])
    await g.evaluate(P%1);await g.wait_for_timeout(300);await g.evaluate(P%2);await g.wait_for_timeout(300);await g.evaluate(U%2);x=await pose();await g.evaluate(U%1);await g.wait_for_timeout(1100);ck('ikinci parmak bozmuyor',[x,await pose()]==['fist','two'],[x,await pose()])
    await g.evaluate(P%1);await g.wait_for_timeout(300);await g.evaluate(U%1);await g.wait_for_timeout(200);await g.click('#gs [data-g=open]');await g.wait_for_timeout(1100);ck('patlamadan sonra seçilen kalıyor',await pose()=='open')
    await g.evaluate('document.activeElement.blur()');await g.keyboard.press('4');await g.keyboard.down(' ');await g.wait_for_timeout(100);await g.evaluate("dispatchEvent(new Event('blur'))");await g.wait_for_timeout(1100);ck('odak gidince yumruk takılmıyor',await pose()=='four',await pose());await g.context.close()
    g=await page();await g.click('#goTouch');await g.wait_for_timeout(500)
    r=await g.evaluate("(async()=>{__t.snd.suspend(true);await new Promise(r=>setTimeout(r,300));const a=__t.snd.state;__t.snd.boom(1);dispatchEvent(new Event('pointerup'));await new Promise(r=>setTimeout(r,400));return [a,__t.snd.state]})()");ck('kesilen ses dokununca dönüyor',r==['suspended','running'],r);await g.context.close()
    # v111
    g=await page('?test&s=.2&n=2000');await g.click('#goTouch')
    r=await g.evaluate("(()=>{__t.frame(100);__t.h[0].goal[3]=NaN;__t.st.J[3]=NaN;__t.frame(5);__t.h[0].goal[3]=0;__t.frame(90);const P=__t.E.read();return [__t.st.J.every(Number.isFinite),P.every(Number.isFinite),__t.st.C.every(Number.isFinite)]})()");ck('bozuk veriden el toparlanıyor',all(r),r)
    r=await g.evaluate("""async()=>{const {createSound}=await import('./sound.js?t');const S=['open','four','dna'];const run=async(k,sn=8)=>{const c=new OfflineAudioContext(1,44100*sn,44100),s=createSound();s.test(c,true);for(let i=1;i<sn*20;i++)c.suspend(i*.05).then(()=>{s.tick(k==='fist'&&i<80?Math.min(1,i/30):0,k&&k!=='fist'?{[k]:i<80?Math.min(1,i/10):0}:{});c.resume()});const t=performance.now(),d=(await c.startRendering()).getChannelData(0),ms=performance.now()-t;const rms=(a,b)=>Math.sqrt(d.slice(a*44100,b*44100).reduce((x,y)=>x+y*y,0)/((b-a)*44100));return {ms:Math.round(ms),acik:+rms(2,4).toFixed(4),kapali:+rms(7,8).toFixed(4)}};const o={};for(const k of ['',...S,'fist'])o[k||'sessiz']=await run(k);return o}""");ck('sesler açılıp kapanıyor',all(r[k]['acik']>.004 and r[k]['kapali']<r[k]['acik']*.15 for k in('open','four','dna','fist')) and r['sessiz']['acik']<1e-4,r)
    r=await g.evaluate("(async()=>{document.querySelector('#bSnd').click();await new Promise(r=>setTimeout(r,1000));dispatchEvent(new Event('pointerup'));await new Promise(r=>setTimeout(r,200));const a=__t.snd.state;document.querySelector('#bSnd').click();await new Promise(r=>setTimeout(r,300));return [a,__t.snd.state]})()");ck('kapalı ses motoru uyuyor, açınca dönüyor',r==['suspended','running'],r)
    await g.keyboard.press('Escape');ck('Esc girişe dönüyor',await g.evaluate("__t.live==='demo'"));await g.context.close()
    g=await page(init="Object.defineProperty(navigator,'mediaDevices',{value:undefined})");await g.click('#goCam');await g.wait_for_timeout(300);ck('kamerasız tarayıcı anlatılıyor','Safari ya da Chrome' in await g.inner_text('#introE'));await g.context.close()
    g=await page();await g.click('#goCam');await g.wait_for_timeout(5000);await g.evaluate("document.querySelector('#cam').pause()");await g.wait_for_timeout(600);n=await g.evaluate('__t.trk.found');await g.wait_for_timeout(2500);ck('duraklayan kamera sürüyor',await g.evaluate('__t.trk.found')>n+5);await g.context.close()
    c=await b.new_context(viewport={'width':2560,'height':1440},device_scale_factor=2);g=await c.new_page();await g.goto('http://localhost:9078/?test&n=500');r=await g.evaluate("[__t.E.gl.canvas.width*__t.E.gl.canvas.height,__t.E.resize(1)]");ck('dev ekranda çizim sınırlı, boş yere kurulmuyor',r[0]<4.3e6 and r[1] is False,r);await c.close()
    c=await b.new_context(viewport={'width':300,'height':500});g=await c.new_page();await g.add_init_script("HTMLCanvasElement.prototype.getContext=(o=>function(t,...a){return t==='webgl2'?null:o.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)");await g.goto('http://localhost:9078/');await g.wait_for_timeout(500);ck('3B açılamazsa ölü düğme kalmıyor',await g.evaluate("getComputedStyle(document.querySelector('#go')).display")=='none',await g.evaluate("document.querySelector('#msg').textContent"));await c.close()
    ck('sayfa hatası yok',not E,E);await b.close();print('SONUÇ',bad,'HATA')
try:asyncio.run(m())
finally:s.kill()
