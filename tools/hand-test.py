#!/usr/bin/env python3
"""TAARRUZ hand-tracking test: drives the real tracking pipeline with synthetic hand landmarks
(no camera model needed), so gesture reading, filtering and the on-screen reaction can be checked.
Chrome's fake camera supplies the video. Run from the repo root: python3 tools/hand-test.py"""
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8791
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

# an open palm, a fist and a pointing finger, as MediaPipe gives them (21 points, 0..1 across the picture)
POSES = """
window.__poses = {
  palm: [[.50,.80],[.42,.76],[.37,.70],[.34,.64],[.31,.59],[.45,.62],[.44,.54],[.43,.49],[.43,.45],[.50,.60],[.50,.51],[.50,.46],[.50,.42],[.55,.62],[.56,.54],[.57,.49],[.57,.45],[.59,.66],[.61,.60],[.62,.56],[.63,.52]],
  fist: [[.50,.80],[.44,.76],[.40,.72],[.42,.69],[.45,.68],[.45,.66],[.45,.61],[.47,.65],[.46,.68],[.50,.65],[.50,.60],[.51,.64],[.50,.67],[.54,.66],[.55,.61],[.54,.65],[.53,.68],[.58,.68],[.59,.64],[.58,.67],[.57,.70]],
  point:[[.50,.80],[.44,.76],[.40,.72],[.42,.69],[.45,.68],[.45,.62],[.44,.54],[.43,.49],[.43,.44],[.50,.65],[.50,.60],[.51,.64],[.50,.67],[.54,.66],[.55,.61],[.54,.65],[.53,.68],[.58,.68],[.59,.64],[.58,.67],[.57,.70]]
};
window.__pose = 'palm'; window.__ox = 0; window.__oy = 0;
window.__testVision = () => ({
  close() {},
  detectForVideo() {
    const p = window.__poses[window.__pose];
    if (!p) return { landmarks: [], handednesses: [] };
    return { landmarks: [p.map(q => ({ x: q[0] + window.__ox, y: q[1] + window.__oy, z: 0 }))],
             handednesses: [[{ categoryName: 'Right', score: 0.97 }]] };
  }
});
"""

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    fails, errs = [], []
    def check(name, ok, extra=''):
        print(('ok   ' if ok else 'FAIL ') + name + (('  ' + str(extra)) if extra else ''))
        if not ok: fails.append(name)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME, args=[
                '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
            for label, vw, vh in (('telefon', 390, 844), ('bilgisayar', 1440, 810)):
                print('--- ' + label + ' ---')
                ctx = await b.new_context(viewport={'width': vw, 'height': vh}, permissions=['camera'])
                pg = await ctx.new_page()
                pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
                await pg.add_init_script(POSES)
                await pg.goto(f'http://localhost:{PORT}/index.html')
                await pg.wait_for_timeout(2500)
                await pg.click('#goCam')
                await pg.wait_for_timeout(2500)
                st = await pg.evaluate("[camOn, HT.del, nHands, hands[0].present]")
                check(label + ': camera on, hand seen', st[0] and st[2] == 1 and st[3], st)
                check(label + ': open palm makes the shield', (await pg.evaluate("ctl.mode")) == 'shield', await pg.evaluate("ctl.mode"))
                # the swords follow the hand across the screen
                # the picture is mirrored like a mirror, so the hand moving right sends the swords left
                await pg.evaluate("window.__ox = -0.18"); await pg.wait_for_timeout(1400)
                a = await pg.evaluate("[ctl.cx, halfW]")
                await pg.evaluate("window.__ox = 0.18"); await pg.wait_for_timeout(1400)
                bx = await pg.evaluate("ctl.cx")
                check(label + ': swords follow the hand, mirrored', a[0] > 0.5 and bx < -0.5, [round(a[0], 2), round(bx, 2)])
                check(label + ': a small hand move stays on screen', abs(a[0]) < a[1] and abs(bx) < a[1], [round(a[0], 2), round(a[1], 2)])
                await pg.evaluate("window.__ox = 0")
                await pg.evaluate("window.__pose = 'fist'"); await pg.wait_for_timeout(1200)
                check(label + ': fist is read as a fist', (await pg.evaluate("hands[0].g")) == 'fist', await pg.evaluate("hands[0].g"))
                await pg.evaluate("window.__pose = 'point'"); await pg.wait_for_timeout(1200)
                check(label + ': pointing finger is read', (await pg.evaluate("hands[0].g")) == 'point', await pg.evaluate("hands[0].g"))
                await pg.evaluate("window.__pose = 'palm'"); await pg.wait_for_timeout(900)
                # no setting may silence the camera: every "which hands" choice must still follow a hand
                for hv in ('one', 'right', 'left', 'both'):
                    await pg.evaluate(f"S.hand = '{hv}'"); await pg.wait_for_timeout(700)
                    check(label + f': hand still followed with Eller={hv}', (await pg.evaluate("nHands")) == 1)
                await pg.evaluate("S.sens = 2"); await pg.evaluate("window.__ox = -0.1"); await pg.wait_for_timeout(1000)
                sx = await pg.evaluate("[ctl.cx, halfW]")
                check(label + ': highest sensitivity keeps the hand on screen', abs(sx[0]) < sx[1], [round(sx[0], 2), round(sx[1], 2)])
                await pg.evaluate("S.sens = 1.2; window.__ox = 0")
                # how fast it runs with a hand on screen
                await pg.wait_for_timeout(2500)
                perf = await pg.evaluate("[Math.round(perf.fps), Math.round(perf.p90), count, +pr.toFixed(2), bloomOn()]")
                print('     hız: %s fps · yavaş kare %s ms · %s parçacık · ×%s · ışıma %s' % tuple(perf))
                await ctx.close()
            # ---- the off-thread path: the real plumbing (worker, frame transfer, results), with a stand-in model
            print('--- ayrı iş parçacığı ---')
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, permissions=['camera'])
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            await pg.add_init_script("window.__mpBases = ['/tools/fake-vision'];")
            await pg.goto(f'http://localhost:{PORT}/index.html')
            await pg.wait_for_timeout(2500)
            await pg.click('#goCam')
            await pg.wait_for_timeout(5000)
            st = await pg.evaluate("[HW.ready, HW.dead, nHands, ctl.mode, Math.round(perf.fps)]")
            check('tracking runs beside the page and finds the hand', st[0] and not st[1] and st[2] == 1 and st[3] == 'shield', st)
            # a slow model must not cost the picture any more
            await pg.evaluate("HW.w.postMessage({cmd:'cost'}); window.__slow = 1")
            await pg.evaluate("() => { const w = HW.w; w.postMessage({ cmd: 'setcost' }); }")
            await pg.wait_for_timeout(3000)
            fps = await pg.evaluate("Math.round(perf.fps)")
            check('picture keeps running while the hand is read', fps >= 25, fps)
            # and if that side dies, the game must carry on by itself
            await pg.evaluate("workerDrop('test')"); await pg.wait_for_timeout(1200)
            check('a failure there falls back without crashing', await pg.evaluate("HW.dead === true && camOn === true"))
            await ctx.close()

            # ---- the model cannot be reached at all: the loading ring must come down and the game stay usable
            print('--- model yok ---')
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, permissions=['camera'])
            pg = await ctx.new_page()
            await pg.add_init_script("window.__mpBases = ['/yok-boyle-bir-yer'];")
            await pg.goto(f'http://localhost:{PORT}/index.html')
            await pg.wait_for_timeout(2500)
            await pg.click('#goCam')
            gone = False
            for _ in range(20):
                await pg.wait_for_timeout(1000)
                if not await pg.evaluate("!!document.querySelector('#prep.show')"): gone = True; break
            check('loading ring always comes down', gone)
            check('the game still runs after that', await pg.evaluate("perf.fps > 5 && !!renderer"))
            await ctx.close()

            check('no page errors', not errs)
            for e in errs[:10]: print('    ', e)
            await b.close()
    finally:
        srv.terminate()
    print('\n' + ('ALL GOOD' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
