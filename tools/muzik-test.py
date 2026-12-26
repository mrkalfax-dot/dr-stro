# Müzik, gösteri kipi ve gizli şekiller. İsteğe bağlı: python3 tools/muzik-test.py sayma.mjpeg (1-2-3-4, 4-3-2-1 gösteren el görüntüsü)
import subprocess,sys,time,os,wave,struct,math,random,tempfile
from playwright.sync_api import sync_playwright
K=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');D=tempfile.mkdtemp();bad=0
def ck(n,ok,x=''):
    global bad;bad+=not ok;print('ok  ' if ok else 'HATA',n,x)
W=D+'/ritim.wav';R=44100;random.seed(1)
with wave.open(W,'wb') as f: # dakikada 120 vuruş ve üstünde ezgi
    f.setparams((1,2,R,0,'NONE',''));d=[]
    for i in range(R*8):
        t=i/R;b=t%.5;v=.75*math.sin(2*math.pi*(50*b+18*(1-math.exp(-b*30))/6))*math.exp(-b*11)+.10*math.sin(2*math.pi*[440,554,659,880][int(t*2)%4]*t);d.append(struct.pack('<h',int(max(-1,min(1,v))*30000)))
    f.writeframes(b''.join(d))
open(D+'/bozuk.mp3','wb').write(b'bu bir sarki degil'*50)
s=subprocess.Popen([sys.executable,'-m','http.server','9076'],cwd=K,stdout=-3,stderr=-3);time.sleep(1)
A=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']
U='http://localhost:9076/?s=.03&n=800'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--use-fake-ui-for-media-stream']);c=b.new_context(viewport={'width':402,'height':812},service_workers='block');g=c.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.goto(U)
    ck('girişte müzik ve göz düğmesi yok',g.evaluate("['#bMus','#bEye'].every(k=>getComputedStyle(document.querySelector(k)).display==='none')"));g.click('#goTouch')
    vis=lambda k:g.evaluate("k=>{const e=document.querySelector(k),s=getComputedStyle(e);return s.visibility==='visible'&&+s.opacity>.9}",k)
    g.click('#bMus');g.wait_for_timeout(400);ck('müzik penceresi açılıyor',vis('#mus') and g.evaluate("document.querySelector('#musOff').hidden"));g.mouse.click(200,500);g.wait_for_timeout(400);ck('dışına dokununca kapanıyor',not vis('#mus'))
    def pick(f):
        g.click('#bMus');g.wait_for_timeout(300)
        with g.expect_file_chooser() as fc:g.click('#musFile')
        fc.value.set_files(f)
    pick(W);g.wait_for_timeout(1500)
    J="""ms=>new Promise(r=>{const t0=performance.now();let v=0,mx=0,mn=9,sp=0,fin=true;const f=()=>{const m=__t.st.mus;v+=m[1]>0;mx=Math.max(mx,m[0]);mn=Math.min(mn,m[0]);sp=Math.max(sp,...__t.st.sp);fin=fin&&m.every(Number.isFinite);performance.now()-t0<ms?requestAnimationFrame(f):r([v,+mx.toFixed(2),+mn.toFixed(2),+sp.toFixed(2),fin])};f()})"""
    q=g.evaluate(J,6000);ck('şarkının vuruşları yakalanıyor (6 sn, 12 beklenir)',10<=q[0]<=14 and q[1]>.6 and q[2]<.35 and q[4],q);ck('düğme yanıyor',g.evaluate("document.querySelector('#bMus').classList.contains('lit')&&__t.snd.music==='file'"))
    g.click('#bSnd');q=g.evaluate(J,3000);ck('ses kapalıyken de ritim sürüyor',q[0]>=4,q);g.click('#bSnd')
    g.click('#bMus');g.wait_for_timeout(300);g.click('#musOff');g.wait_for_timeout(1500);ck('müzik kapanıyor',g.evaluate("__t.snd.music===''&&__t.st.mus.every(v=>v<.05)"),g.evaluate('__t.st.mus'))
    pick(D+'/bozuk.mp3');g.wait_for_timeout(1200);ck('bozuk dosya anlatılıyor',g.evaluate("document.querySelector('#msg.on')?.textContent.includes('çalınamadı')&&__t.snd.music===''"),g.evaluate("document.querySelector('#msg').textContent"))
    g.click('#bMus');g.wait_for_timeout(300);g.click('#musMic');g.wait_for_timeout(1000);q=g.evaluate(J,4000);ck('mikrofon dinleniyor',g.evaluate("__t.snd.music==='mic'") and q[3]>.3,q)
    g.click('#bBack');g.wait_for_timeout(300);ck('geri dönünce mikrofon kapanıyor',g.evaluate("__t.snd.music===''"))
    # gösteri kipi
    g.click('#goTouch');g.click('#bEye');g.wait_for_timeout(3000);ck('gösteri kipinde ekran boş',not vis('#top') and not vis('#dock') and g.evaluate("!document.querySelector('#msg.on')"));g.mouse.click(200,300);g.wait_for_timeout(600);ck('dokununca düğmeler geliyor',vis('#top') and vis('#dock'));g.mouse.click(200,300);g.wait_for_timeout(600);ck('yeniden dokununca gidiyor',not vis('#top'))
    g.mouse.move(200,300);g.mouse.down();g.mouse.move(120,400,steps=5);g.mouse.up();g.wait_for_timeout(500);ck('sürüklemek düğmeleri getirmiyor',not vis('#top'));g.mouse.click(376,30);g.wait_for_timeout(500);ck('gizli düğmeye yanlışlıkla basılmıyor',g.evaluate('__t.snd.on'))
    g.keyboard.press('Escape');g.wait_for_timeout(600);ck('Esc kipten çıkarıyor, oyunda kalıyor',vis('#top') and g.evaluate("document.body.classList.contains('play')"));g.keyboard.press('h');g.wait_for_timeout(600);ck('H tuşu',not vis('#top'));g.keyboard.press('h')
    # gizli şekiller
    F="for(const k of %s){__t.tp.pose=k;__t.frame(40)}"
    g.goto('http://localhost:9076/?test&s=.05&n=3000');g.click('#goTouch');g.evaluate('__t.frame(120)');g.evaluate(F%"['point','two','three','four']"+"__t.frame(200)");ck('1-2-3-4 ejderha',g.evaluate('__t.st.sec[0]>.95&&__t.st.gal<.05&&!__t.E.err()&&__t.E.read().every(Number.isFinite)'));g.evaluate('__t.frame(620)');ck('süresi dolunca gidiyor',g.evaluate('__t.st.sec[0]===0&&__t.st.gal>.9'))
    g.evaluate(F%"['three','two','point']"+"__t.frame(200)");ck('4-3-2-1 kılıçlar',g.evaluate('__t.st.sec[1]>.95&&__t.E.read().every(Number.isFinite)'));g.evaluate("__t.tp.pose='fist';__t.frame(170)");ck('yumruk gizli şekli bitiriyor',g.evaluate('__t.st.sec[1]<.05&&__t.charge===1'));g.evaluate("__t.tp.pose='open';__t.frame(400)")
    g.evaluate("__t.tp.pose='open';__t.frame(330)");g.evaluate(F%"['point','two','horns','three','four']"+"__t.frame(150)");ck('araya başka hareket girince sayılmıyor',g.evaluate('__t.st.sec.every(v=>v===0)'));g.evaluate("__t.tp.pose='open';__t.frame(330)")
    g.evaluate(F%"['point','two','three','four']"+"__t.frame(260);__t.tp.pose='thumb';__t.frame(120)");ck('başka hareket gizli şekli bekletmiyor',g.evaluate('__t.st.sec[0]<.05&&__t.st.warp>.9'));g.evaluate("__t.tp.pose='open';__t.frame(330)")
    g.evaluate(F%"['point','three','two','four','open','two']"+"__t.frame(150)");ck('yanlış sıra açmıyor',g.evaluate('__t.st.sec.every(v=>v===0)'));ck('sayfa hatası yok',not E,E);b.close()
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--deny-permission-prompts']);g=b.new_page();g.goto(U);g.click('#goTouch');g.click('#bMus');g.wait_for_timeout(300);g.click('#musMic');g.wait_for_timeout(900);ck('mikrofon izni yoksa anlatılıyor',g.evaluate("document.querySelector('#msg.on')?.textContent.includes('Mikrofon')&&__t.snd.music===''"),g.evaluate("document.querySelector('#msg').textContent"));b.close()
    if len(sys.argv)>1:
      b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=A+['--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+os.path.abspath(sys.argv[1])]);g=b.new_page(viewport={'width':300,'height':500});g.goto(U);g.click('#goCam')
      q=g.evaluate("""()=>new Promise(r=>{const o=[],t0=performance.now();let p='';const f=()=>{const s=__t.st.sec,k=__t.gest+(s[0]>.5?' EJDERHA':s[1]>.5?' KILIÇ':'');if(k!==p){o.push(k);p=k}performance.now()-t0<48000?requestAnimationFrame(f):r(o.join(', '))};f()})""");ck('gerçek elle gizli şekiller','EJDERHA' in q and 'KILIÇ' in q,q);b.close()
finally: s.kill()
print('SONUÇ',bad,'HATA');sys.exit(bad>0)
