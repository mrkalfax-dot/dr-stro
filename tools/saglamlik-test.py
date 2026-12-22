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
    g=await page();n=[0]
    async def kes(r):
      n[0]+=1
      if n[0]<=2:await r.abort()
      else:await r.continue_()
    await g.context.close();c=await b.new_context(viewport={'width':300,'height':500},service_workers='block');g=await c.new_page();await c.route('**/hand_landmarker.task',kes);await g.goto('http://localhost:9078/?s=.15&n=1500');await g.click('#goCam');await g.wait_for_timeout(6000);a=await g.evaluate('__t.trk.state');await g.click('#bBack');await g.wait_for_timeout(300);await g.click('#goCam');await g.wait_for_timeout(7000)
    r=await g.evaluate('[__t.trk.state,__t.trk.found>5]');ck('yarım kalan model ikinci denemede iniyor',a=='hata' and r==['hazır',True],[a,r]);await c.close()
    g=await page('?test&s=.15&n=1500');await g.click('#goTouch');P="document.querySelector('#gl').dispatchEvent(new PointerEvent('pointerdown',{pointerId:%d,bubbles:true}))";U="document.querySelector('#gl').dispatchEvent(new PointerEvent('pointerup',{pointerId:%d,bubbles:true}))";pose=lambda:g.evaluate('__t.tp.pose')
    await g.click('#gs [data-g=two]');await g.evaluate(P%1);await g.wait_for_timeout(300);await g.evaluate(U%1);await g.wait_for_timeout(200);await g.evaluate(P%1);await g.wait_for_timeout(1300);x=await pose();await g.evaluate(U%1);await g.wait_for_timeout(1100);ck('üst üste basınca şekil korunuyor',[x,await pose()]==['fist','two'],[x,await pose()])
    await g.evaluate(P%1);await g.wait_for_timeout(300);await g.evaluate(P%2);await g.wait_for_timeout(300);await g.evaluate(U%2);x=await pose();await g.evaluate(U%1);await g.wait_for_timeout(1100);ck('ikinci parmak bozmuyor',[x,await pose()]==['fist','two'],[x,await pose()])
    await g.evaluate(P%1);await g.wait_for_timeout(300);await g.evaluate(U%1);await g.wait_for_timeout(200);await g.click('#gs [data-g=open]');await g.wait_for_timeout(1100);ck('patlamadan sonra seçilen kalıyor',await pose()=='open')
    await g.evaluate('document.activeElement.blur()');await g.keyboard.press('4');await g.keyboard.down(' ');await g.wait_for_timeout(100);await g.evaluate("dispatchEvent(new Event('blur'))");await g.wait_for_timeout(1100);ck('odak gidince yumruk takılmıyor',await pose()=='four',await pose());await g.context.close()
    g=await page();await g.click('#goTouch');await g.wait_for_timeout(500)
    r=await g.evaluate("(async()=>{__t.snd.suspend(true);await new Promise(r=>setTimeout(r,300));const a=__t.snd.state;__t.snd.boom(1);dispatchEvent(new Event('pointerup'));await new Promise(r=>setTimeout(r,400));return [a,__t.snd.state]})()");ck('kesilen ses dokununca dönüyor',r==['suspended','running'],r);await g.context.close()
    ck('sayfa hatası yok',not E,E);await b.close();print('SONUÇ',bad,'HATA')
try:asyncio.run(m())
finally:s.kill()
