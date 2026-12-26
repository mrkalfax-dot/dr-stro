# Gösteri kipi ve gizli şekiller. İsteğe bağlı: python3 tools/gizli-test.py sayma.mjpeg (1-2-3-4, sonra avuç ve 4 gösteren el görüntüsü)
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
K=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');bad=0
def ck(n,ok,x=''):
    global bad;bad+=not ok;print('ok  ' if ok else 'HATA',n,x)
s=subprocess.Popen([sys.executable,'-m','http.server','9076'],cwd=K,stdout=-3,stderr=-3);time.sleep(1)
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']
U='http://localhost:9076/?s=.03&n=800'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--use-fake-ui-for-media-stream']);c=b.new_context(viewport={'width':402,'height':812},service_workers='block');g=c.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.goto(U)
    ck('girişte göz düğmesi, oyunda müzik düğmesi yok',g.evaluate("!document.querySelector('#bMus')&&['#bEye'].every(k=>getComputedStyle(document.querySelector(k)).display==='none')"));g.click('#goTouch')
    vis=lambda k:g.evaluate("k=>{const e=document.querySelector(k),s=getComputedStyle(e);return s.visibility==='visible'&&+s.opacity>.9}",k)
    # gösteri kipi
    g.click('#bEye');g.wait_for_timeout(3000);ck('gösteri kipinde ekran boş',not vis('#top') and not vis('#dock') and g.evaluate("!document.querySelector('#msg.on')"));g.mouse.click(200,300);g.wait_for_timeout(600);ck('dokununca düğmeler geliyor',vis('#top') and vis('#dock'));g.mouse.click(200,300);g.wait_for_timeout(600);ck('yeniden dokununca gidiyor',not vis('#top'))
    g.mouse.move(200,300);g.mouse.down();g.mouse.move(120,400,steps=5);g.mouse.up();g.wait_for_timeout(500);ck('sürüklemek düğmeleri getirmiyor',not vis('#top'));g.mouse.click(376,30);g.wait_for_timeout(500);ck('gizli düğmeye yanlışlıkla basılmıyor',g.evaluate('__t.snd.on'))
    g.keyboard.press('Escape');g.wait_for_timeout(600);ck('Esc kipten çıkarıyor, oyunda kalıyor',vis('#top') and g.evaluate("document.body.classList.contains('play')"));g.keyboard.press('h');g.wait_for_timeout(600);ck('H tuşu',not vis('#top'));g.keyboard.press('h')
    # gizli şekiller
    F="for(const k of %s){__t.tp.pose=k;__t.frame(40)}"
    g.goto('http://localhost:9076/?test&s=.05&n=3000');g.click('#goTouch');g.evaluate('__t.frame(120)');g.evaluate(F%"['point','two','three','four']"+"__t.frame(200)");ck('1-2-3-4 ejderha',g.evaluate('__t.st.sec[0]>.95&&__t.st.gal<.05&&!__t.E.err()&&__t.E.read().every(Number.isFinite)'));g.evaluate('__t.frame(620)');ck('süresi dolunca gidiyor',g.evaluate('__t.st.sec[0]===0&&__t.st.gal>.9'))
    P="for(const k of %s){document.querySelector('#gs [data-g='+k+']').click();__t.frame(50)}"
    g.evaluate("__t.tp.pose='two';__t.frame(60);__t.tp.pose='four';__t.frame(200)");ck('başka hareketten sonra dört: galaksi',g.evaluate('__t.st.gal>.9&&__t.st.sec[1]===0'))
    g.evaluate(P%"['open','four']"+"__t.frame(130)");ck('avuç sonra dört: kılıçlar',g.evaluate('__t.st.sec[1]>.95&&__t.E.read().every(Number.isFinite)&&!__t.E.err()'));g.evaluate("__t.tp.pose='fist';__t.frame(170)");ck('yumruk gizli şekli bitiriyor',g.evaluate('__t.st.sec[1]<.05&&__t.charge===1'));g.evaluate("__t.tp.pose='open';__t.frame(400)")
    g.click('#bBack');g.click('#goTouch');g.evaluate('__t.frame(150)');g.evaluate(P%"['four']"+"__t.frame(150)");ck('şeritten doğrudan dört: galaksi',g.evaluate('__t.st.gal>.9&&__t.st.sec[1]===0'))
    g.evaluate(P%"['three','two','point']"+"__t.frame(150)");ck('4-3-2-1 artık bir şey açmıyor',g.evaluate('__t.st.sec.every(v=>v===0)'))
    g.evaluate("__t.tp.pose='open';__t.frame(330)");g.evaluate(F%"['point','two','horns','three','four']"+"__t.frame(150)");ck('araya başka hareket girince sayılmıyor',g.evaluate('__t.st.sec.every(v=>v===0)'));g.evaluate("__t.tp.pose='open';__t.frame(330)")
    g.evaluate(F%"['point','two','three','four']"+"__t.frame(260);__t.tp.pose='thumb';__t.frame(120)");ck('başka hareket gizli şekli bekletmiyor',g.evaluate('__t.st.sec[0]<.05&&__t.st.warp>.9'));g.evaluate("__t.tp.pose='open';__t.frame(330)")
    g.evaluate(F%"['point','three','two','four','open','two']"+"__t.frame(150)");ck('yanlış sıra açmıyor',g.evaluate('__t.st.sec.every(v=>v===0)'));ck('sayfa hatası yok',not E,E);b.close()
    if len(sys.argv)>1:
      b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+os.path.abspath(sys.argv[1])]);g=b.new_page(viewport={'width':300,'height':500});g.goto(U);g.click('#goCam')
      q=g.evaluate("""()=>new Promise(r=>{const o=[],t0=performance.now();let p='';const f=()=>{const s=__t.st.sec,k=__t.gest+(s[0]>.5?' EJDERHA':s[1]>.5?' KILIÇ':'');if(k!==p){o.push(k);p=k}performance.now()-t0<48000?requestAnimationFrame(f):r(o.join(', '))};f()})""");ck('gerçek elle gizli şekiller','EJDERHA' in q and 'KILIÇ' in q,q);b.close()
finally: s.kill()
print('SONUÇ',bad,'HATA');sys.exit(bad>0)
