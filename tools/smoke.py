#!/usr/bin/env python3
"""TAARRUZ smoke test: opens the game in headless Chrome, plays every menu, mode, spell and rune
from the keyboard and the touch screen, and fails on any page error or if the 3D swords do not draw.
Run from the repo root:  python3 tools/smoke.py   (needs: pip install playwright, and Chrome)."""
import asyncio, math, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8790
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    fails, errs = [], []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
            pg = await b.new_page(viewport={'width': 390, 'height': 844})
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            def check(name, ok, extra=''):
                print(('ok   ' if ok else 'FAIL ') + name + (('  ' + str(extra)) if extra and not ok else ''))
                if not ok: fails.append(name)
            await pg.goto(f'http://localhost:{PORT}/index.html')
            await pg.wait_for_timeout(3500)
            check('title is TAARRUZ', (await pg.title()) == 'TAARRUZ')
            perf = ''
            for _ in range(12):   # the self test runs a couple of seconds in; give it time on a slow machine
                perf = await pg.evaluate("document.querySelector('#perf').textContent")
                if ' px' in perf or 'sade mod' in perf: break
                await pg.wait_for_timeout(1000)
            check('3D swords draw (self test)', ' px' in perf and 'sade mod' not in perf, perf)
            await pg.click('#goTouch'); await pg.wait_for_timeout(400)
            await pg.mouse.move(60, 260); await pg.mouse.down()
            for i in range(14):
                await pg.mouse.move(60 + 22 * i, 260 + 60 * math.sin(i / 2)); await pg.wait_for_timeout(30)
            await pg.mouse.up(); await pg.wait_for_timeout(300)
            # every sheet and tab
            await pg.click('#bMenu'); await pg.wait_for_timeout(200)
            for sel in ['#bPal', '#bBook', '#bSet']:
                await pg.click(sel); await pg.wait_for_timeout(250)
            await pg.click('#bPal'); await pg.click('#bShuf'); await pg.wait_for_timeout(200)
            await pg.click('.tabs [data-t=lkPal]'); await pg.click('#bPshuf'); await pg.wait_for_timeout(200)
            await pg.click('#typeGrid button[data-i="2"]'); await pg.click('#palGrid button[data-i="3"]')
            await pg.click('#bBook'); await pg.click('#shBook .tabs [data-t=bkHelp]'); await pg.wait_for_timeout(200)
            check('help text in the book', await pg.evaluate("document.querySelectorAll('#bkHelp .help li').length > 10"))
            await pg.click('#bSet'); await pg.wait_for_timeout(200)
            for tab, sels in (('stBuyu', ['#bMcol']), ('stSes', ['#bSilent']),
                              ('stEl', ['#bShake', '#bCvd', '#bHand', '#bGhost', '#bDebug', '#bDiag'])):
                await pg.click(f'#shSet .tabs [data-t={tab}]'); await pg.wait_for_timeout(150)
                for sel in sels:
                    await pg.click(sel); await pg.wait_for_timeout(100)
            check('every settings tab opens', await pg.evaluate("document.querySelectorAll('#shSet > .tab').length") == 4)
            await pg.mouse.click(200, 40); await pg.wait_for_timeout(200)
            # keyboard: every gesture stand-in, spell and rune
            for k in ['1', '2', '4', '5', '6', '7', '8', '9', 'g', ' ', '3', 'q', 'e', 'x', 'h', 'j', 'u', 'ArrowRight', 'ArrowLeft']:
                await pg.keyboard.press(k); await pg.wait_for_timeout(220)
            # each game mode
            for m in ['adv', 'time', 'surv', 'daily', 'rune']:
                await pg.keyboard.press('0'); await pg.wait_for_timeout(300)
                if not await pg.evaluate("document.querySelector('#gameStart').classList.contains('show')"):
                    await pg.keyboard.press('0'); await pg.wait_for_timeout(300)
                await pg.click(f'#gmList button[data-m={m}]'); await pg.wait_for_timeout(4200)
                st = await pg.evaluate("[window.__kf.game.phase, document.body.classList.contains('menu')]")
                check(f'game mode {m} plays and the menu folds away', st[0] == 'play' and not st[1])
                for k in ['q', 'x', ' ', '3', 'u']:
                    await pg.keyboard.press(k); await pg.wait_for_timeout(250)
                await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150)
                await pg.keyboard.press('0'); await pg.wait_for_timeout(200)
            # nothing you can SEE may keep switching while you play: the glow and the sky are
            # settled in the first seconds and then left alone, or it reads as a fault
            await pg.evaluate("window.__log = []; setInterval(() => window.__log.push([performance.now(), bloomOn() ? 1 : 0, bgQ]), 250);")
            await pg.wait_for_timeout(14000)
            log = await pg.evaluate("window.__log")
            t0 = log[0][0] if log else 0
            flips = sum(1 for a, b in zip(log, log[1:]) if a[1:] != b[1:] and b[0] - t0 > 9000)
            check('glow and sky stop changing once settled', flips == 0, flips)

            # sounds render without errors
            snd = await pg.evaluate("window.__sndTest ? window.__sndTest() : 'no test hook'")
            check('every sound plays', snd == 'ok')
            await pg.wait_for_timeout(500)
            check('no page errors', not errs)
            for e in errs[:15]: print('   ', e)
            await b.close()
    finally:
        srv.terminate()
    print('\n' + ('ALL GOOD' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
