#!/usr/bin/env python3
"""Sesi dinleyemiyoruz, ama çevrimdışı hesaplayıp dalga biçimine bakabiliyoruz: sessiz mi,
kırpıyor mu, girişte tıklama var mı, müziğin baskın notası beklenen makamda mı.
Depo kökünden çalıştır: python3 tools/audio.py"""
import os, sys, time, asyncio, subprocess
from playwright.async_api import async_playwright
PORT = 8871
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = []
def check(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + ('  ' + str(info) if info != '' and not ok else ''))
    if not ok: fails.append(name)
srv = subprocess.Popen([sys.executable,'-m','http.server',str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
# Sesi gerçekten dinleyemem, ama çevrimdışı hesaplayıp dalga biçimini inceleyebilirim:
# sessiz mi, kırpıyor mu, girişte tıklama var mı, temel frekans doğru mu.
RENDER = """async (what) => {
  const SR = 44100, LEN = 10;
  const oc = new OfflineAudioContext(1, SR*LEN, SR);
  const real = snd.ctx; const keys = ['bus','fxBus','fxWet','musBus','musWet','revIn','nb','air','airF','chg'];
  const back = {}; for (const k of keys) back[k] = snd[k];
  const bs = {...snd};
  snd.ctx = oc; buildAudio(oc); window.__sndForce = 1;
  const oldVol = S.vol, oldMus = S.music; S.vol = 1; S.music = 1;
  if (what === 'music') { snd.musT = 0; snd.musN = 0; for (let i=0;i<6;i++){ snd.musT = 0; musicTick(); } }
  else { boom(0.7,60); whoosh(0.5,0.6); crackle(0.2,0.5,30,1); blades(0.12,5); superSound(); }
  const buf = await oc.startRendering();
  const d = buf.getChannelData(0);
  window.__sndForce = 0; S.vol = oldVol; S.music = oldMus; snd.ctx = real; for (const k of keys) snd[k] = back[k];
  let peak=0, sum=0, clip=0, maxJump=0, prev=0;
  for (let i=0;i<d.length;i++){ const v=d[i], a=Math.abs(v); if(a>peak)peak=a; sum+=v*v; if(a>=0.999)clip++;
    const j=Math.abs(v-prev); if(j>maxJump)maxJump=j; prev=v; }
  // en yüksek genlikli 2 saniyede baskın frekans (kaba DFT)
  let best=0, bf=0;
  for (let f=60; f<900; f+=1) { let re=0, im=0; const n=Math.min(d.length, SR*4);
    for (let i=SR; i<n; i+=4){ const w=2*Math.PI*f*i/SR; re+=d[i]*Math.cos(w); im+=d[i]*Math.sin(w); }
    const m=re*re+im*im; if(m>best){best=m;bf=f;} }
  return { peak:+peak.toFixed(3), rms:+Math.sqrt(sum/d.length).toFixed(4), clipped:clip, maxJump:+maxJump.toFixed(3), domHz:bf };
}"""
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':402,'height':812})
        pg=await ctx.new_page()
        pg.on('pageerror', lambda e: print('  ERR', str(e)[:160]))
        await pg.goto(f'http://localhost:{PORT}/index.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelector('#goTouch').click()"); await pg.wait_for_timeout(800)
        for what in ('music','fx'):
            r = await pg.evaluate(RENDER, what)
            print('     %-6s tepe %.3f · rms %.4f · kırpma %d · en sert sıçrama %.3f · baskın %d Hz'
                  % (what, r['peak'], r['rms'], r['clipped'], r['maxJump'], r['domHz']))
            check(what + ': sesli', r['rms'] > 0.004, r['rms'])
            check(what + ': kırpmıyor', r['clipped'] == 0 and r['peak'] < 0.95, [r['clipped'], r['peak']])
            # sert bir sıçrama kulakta tıklama demektir; yumuşak zarf bunu engeller
            check(what + ': tıklama yok', r['maxJump'] < 0.12, r['maxJump'])
            if what == 'music':
                check('müzik hicaz perdelerinde', any(abs(r['domHz'] - h) < 6 for h in
                      (146.8, 155.6, 185.0, 196.0, 220.0, 233.1, 261.6, 293.7, 311.1, 370.0, 392.0, 440.0, 466.2, 523.3, 587.3, 622.3, 740.0, 784.0)), r['domHz'])
        await b.close()
asyncio.run(m()); srv.terminate()

print('\n' + ('ALL GOOD' if not fails else f'{len(fails)} FAILED'))
sys.exit(1 if fails else 0)
