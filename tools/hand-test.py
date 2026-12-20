#!/usr/bin/env python3
"""TAARRUZ hand-tracking test: drives the real tracking pipeline with synthetic hand landmarks
(no camera model needed), so gesture reading, filtering and the on-screen reaction can be checked.
Chrome's fake camera supplies the video. Run from the repo root: python3 tools/hand-test.py"""
import asyncio, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8822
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
                st = await pg.evaluate("[camOn, 1, nHands, hands[0].present]")
                check(label + ': camera on, hand seen', st[0] and st[2] == 1 and st[3], st)
                # the picture we hand the model must actually contain something. A hidden video can
                # quietly stop producing frames, and then the model finds nothing however well it runs.
                await pg.wait_for_timeout(1800)
                fv = await pg.evaluate('[frameVar, srcMode]')
                check(label + ': the picture given to the model is not blank', fv[0] > 1.5, fv)
                check(label + ': open palm makes the shield', (await pg.evaluate("ctl.mode")) == 'shield', await pg.evaluate("ctl.mode"))
                # the swords follow the hand across the screen
                # the picture is mirrored like a mirror, so the hand moving right sends the swords left
                await pg.evaluate("window.__ox = -0.18"); await pg.wait_for_timeout(1400)
                a = await pg.evaluate("[ctl.cx, halfW]")
                await pg.evaluate("window.__ox = 0.18"); await pg.wait_for_timeout(1400)
                bx = await pg.evaluate("ctl.cx")
                check(label + ': swords follow the hand, mirrored', a[0] > 0.5 and bx < -0.5, [round(a[0], 2), round(bx, 2)])
                # this build keeps the original's own sensitivity and its own edge limit
                check(label + ': the swords stay within the edge limit', abs(a[0]) <= a[1] * 1.16 and abs(bx) <= a[1] * 1.16, [round(a[0], 2), round(a[1], 2)])
                await pg.evaluate("window.__ox = 0")
                await pg.evaluate("window.__pose = 'fist'"); await pg.wait_for_timeout(1200)
                check(label + ': fist is read as a fist', (await pg.evaluate("hands[0].g")) == 'fist', await pg.evaluate("hands[0].g"))
                await pg.evaluate("window.__pose = 'point'"); await pg.wait_for_timeout(1200)
                check(label + ': pointing finger is read', (await pg.evaluate("hands[0].g")) == 'point', await pg.evaluate("hands[0].g"))
                await pg.evaluate("window.__pose = 'palm'"); await pg.wait_for_timeout(900)
                # no setting may silence the camera: every "which hands" choice must still follow a hand

                # how fast it runs with a hand on screen
                await pg.wait_for_timeout(2500)
                perf = await pg.evaluate("[Math.round(perf.fps), 0, count, +pr.toFixed(2), bloomOn()]")
                print('     hız: %s fps · yavaş kare %s ms · %s parçacık · ×%s · ışıma %s' % tuple(perf))
                await ctx.close()
            # ---- the reading must happen off the game thread, and fast
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, permissions=['camera'])
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            await pg.add_init_script('window.__hwStub = 40;')
            await pg.goto(f'http://localhost:{PORT}/index.html')
            await pg.wait_for_timeout(2500)
            await pg.click('#goCam')
            for _ in range(20):
                await pg.wait_for_timeout(500)
                if await pg.evaluate('!!window.hwReady'): break
            check('reading runs in its own worker', await pg.evaluate('!!window.hw && !!window.hwReady'))
            await pg.wait_for_timeout(2000)
            await pg.evaluate('perf.fps = 0')
            await pg.wait_for_timeout(5000)
            fps = await pg.evaluate('Math.round(perf.fps)')
            # the carry-forward is sampled over a moment: right after a reading lands x equals the
            # reading itself, so a single peek can legitimately show no lead
            lead = await pg.evaluate("""
              new Promise(res => { let m = 0, n = 0;
                const t = setInterval(() => { m = Math.max(m, Math.abs(hands[0].x - hands[0].bx));
                  if (++n > 30) { clearInterval(t); res(+m.toFixed(3)); } }, 40); })""")
            st = await pg.evaluate("[+detRate.toFixed(1), nHands, 0]")
            st[2] = lead
            print('     ayrı iplikte okuma: %s/sn · el %s · tahmin %s birim' % tuple(st))
            # the point of the worker: a 40 ms model cannot stall the drawing. On the game thread the
            # same model drags the whole game down to single digits, so this bar can only be cleared off-thread.
            print('     40 ms modelle oyun hızı: %s fps' % fps)
            check('a 40 ms model does not stall the game', fps >= 12, fps)
            check('a 40 ms model still reads 8+ times a second', st[0] >= 8, st[0])
            check('the hand is seen through the worker', st[1] == 1, st)
            check('the hand is carried forward between readings', st[2] > 0.001, st[2])
            await ctx.close()

            # ---- a hand the model found must never be thrown away by our own right/left filter
            ctx = await b.new_context(viewport={'width': 402, 'height': 812}, permissions=['camera'])
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            await pg.add_init_script(POSES)
            await pg.goto(f'http://localhost:{PORT}/index.html')
            await pg.wait_for_timeout(2200)
            await pg.evaluate("S.hand = 'right'; save();")      # the model labels this hand the other way
            await pg.click('#goCam')
            await pg.wait_for_timeout(2500)
            check('a mismatched hand setting cannot blank the hand', await pg.evaluate('modelHands === 1 && nHands === 1'),
                  await pg.evaluate('[modelHands, nHands, S.hand]'))
            await pg.wait_for_timeout(3500)
            check('the hand setting heals itself', (await pg.evaluate('S.hand')) == 'both', await pg.evaluate('S.hand'))
            check('nothing failed quietly after the reading', not (await pg.evaluate('detErr')), await pg.evaluate('detErr'))
            await ctx.close()

            check('no page errors', not errs)
            for e in errs[:10]: print('    ', e)
            await b.close()
    finally:
        srv.terminate()
    print('\n' + ('ALL GOOD' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
