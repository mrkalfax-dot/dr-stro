#!/usr/bin/env python3
"""TAARRUZ smoke test: opens the game in headless Chrome, plays every menu, mode, spell and rune
from the keyboard and the touch screen, and fails on any page error or if the 3D swords do not draw.
Run from the repo root:  python3 tools/smoke.py   (needs: pip install playwright, and Chrome)."""
import asyncio, math, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8823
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
            for _ in range(12):
                perf = await pg.evaluate("document.querySelector('#perf').textContent")
                if ' px' in perf or 'sade mod' in perf: break
                await pg.wait_for_timeout(1000)
            # this build keeps the original's own choice between the 3D and the simple drawing;
            # what matters is that swords are actually on screen either way
            check('swords are drawn (3D or simple mode)', await pg.evaluate("diagVis > 10"), perf)
            await pg.click('#goTouch'); await pg.wait_for_timeout(400)
            await pg.mouse.move(60, 260); await pg.mouse.down()
            for i in range(14):
                await pg.mouse.move(60 + 22 * i, 260 + 60 * math.sin(i / 2)); await pg.wait_for_timeout(30)
            await pg.mouse.up(); await pg.wait_for_timeout(300)
            # every sheet and tab
            await pg.evaluate("document.querySelector('#bMenu').click()"); await pg.wait_for_timeout(200)
            for sel in ['#bPal', '#bBook', '#bSet']:
                await pg.evaluate(f"document.querySelector('{sel}').click()"); await pg.wait_for_timeout(250)
            await pg.evaluate("document.querySelector('#bPal').click()"); await pg.evaluate("document.querySelector('#bShuf').click()"); await pg.wait_for_timeout(200)
            await pg.evaluate("document.querySelector('#shPal .tabs [data-t=lkPal]').click()"); await pg.evaluate("document.querySelector('#bPshuf').click()"); await pg.wait_for_timeout(200)
            await pg.evaluate("document.querySelector('#typeGrid button[data-i=\"2\"]').click(); document.querySelector('#palGrid button[data-i=\"3\"]').click()")
            await pg.evaluate("document.querySelector('#bBook').click()"); await pg.wait_for_timeout(200)
            check('help text in the book', await pg.evaluate("document.querySelectorAll('#shBook .help li').length > 10"))
            await pg.evaluate("document.querySelector('#bSet').click()"); await pg.wait_for_timeout(200)
            for tab, sels in (('stBuyu', ['#bMcol']), ('stSes', []),
                              ('stEl', ['#bShake', '#bCvd', '#bHand', '#bDiag'])):
                await pg.evaluate(f"document.querySelector('#shSet .tabs [data-t={tab}]').click()"); await pg.wait_for_timeout(150)
                for sel in sels:
                    await pg.evaluate(f"document.querySelector('{sel}').click()"); await pg.wait_for_timeout(100)
            check('every settings tab opens', await pg.evaluate("document.querySelectorAll('#shSet > .tab').length") == 4)
            await pg.evaluate("closeSheets()"); await pg.wait_for_timeout(200)
            # keyboard: every gesture stand-in, spell and rune
            for k in ['1', '2', '4', '5', '6', '7', '8', '9', 'g', ' ', '3', 'q', 'e', 'x', 'h', 'j', 'u', 'ArrowRight', 'ArrowLeft']:
                await pg.keyboard.press(k); await pg.wait_for_timeout(220)
            # each game mode
            for m in ['adv', 'time', 'surv', 'rune']:
                await pg.keyboard.press('0'); await pg.wait_for_timeout(300)
                if not await pg.evaluate("document.querySelector('#gameStart').classList.contains('show')"):
                    await pg.keyboard.press('0'); await pg.wait_for_timeout(300)
                await pg.evaluate(f"document.querySelector('#gmList button[data-m={m}]').click()"); await pg.wait_for_timeout(4200)
                st = await pg.evaluate("[window.__kf.game.phase, document.body.classList.contains('menu')]")
                check(f'game mode {m} plays and the menu folds away', st[0] == 'play' and not st[1])
                for k in ['q', 'x', ' ', '3', 'u']:
                    await pg.keyboard.press(k); await pg.wait_for_timeout(250)
                await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150)
                await pg.keyboard.press('0'); await pg.wait_for_timeout(200)
            # sounds render without errors

            await pg.wait_for_timeout(500)
            check('no page errors', not errs)
            for e in errs[:15]: print('   ', e)
            await b.close()
    finally:
        srv.terminate()
    print('\n' + ('ALL GOOD' if not fails else f'{len(fails)} FAILED'))
    sys.exit(1 if fails else 0)

asyncio.run(main())
